"use client";

import React, {
  useState,
  useCallback,
  useRef,
  useEffect,
  useMemo,
} from "react";
import { AnimatePresence } from "framer-motion";
import "./CityMap.css";
import { GameProperty } from "../../types/game.types";
import { PropertyPanel } from "./PropertyPanel";
import { PropertyTooltip, TooltipPosition } from "./PropertyTooltip";
import { addressToHSL, addressToGlow } from "../../lib/colorHash";
import {
  generateMockGrid,
  BUILDING_LABELS,
  BUILDING_NAMES,
  abbreviateAddress,
  getGridCoords,
} from "../../lib/mockProperties";
import { useMapEvents } from "../../hooks/useMapEvents";
import {
  GRID_SIZE,
  classifyGridKey,
  stepGridCoord,
  coordToIndex,
  indexToCoord,
  formatParcelAnnouncement,
} from "../../lib/gridKeyboardNav";
import { GridAccessibilityOverlay } from "./GridAccessibilityOverlay";

// ── Constants ────────────────────────────────────────────────────────────────

const FLASH_DURATION = 700; // ms — matches CSS animation duration

// ── PropertyTile ─────────────────────────────────────────────────────────────

interface PropertyTileProps {
  property: GameProperty;
  isSelected: boolean;
}

const PropertyTile = React.memo(function PropertyTile({
  property,
  isSelected,
}: PropertyTileProps) {
  const { row, col } = getGridCoords(property.id);
  const bgColor = addressToHSL(property.owner);
  const glowColor = addressToGlow(property.owner);
  const isTreasury = !property.owner || property.owner === "GBTREASURY";
  const isUnowned = !property.owner;

  const tooltipLines = [
    `📍 (${row}, ${col})`,
    `👤 ${abbreviateAddress(property.owner)}`,
    `🏗 ${BUILDING_NAMES[property.buildingLevel]}`,
  ];
  if (property.isListed) {
    tooltipLines.push(`💰 ${property.pricePerShare} LAND`);
  }
  const tooltip = tooltipLines.join("\n");

  const tileClasses = ["city-tile", isSelected && "tile-selected"]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      key={property.id}
      data-property-id={property.id}
      data-tooltip={tooltip}
      className={tileClasses}
      style={
        {
          backgroundColor: isUnowned ? "var(--tile-empty)" : bgColor,
          "--tile-glow-color": glowColor,
          opacity: isUnowned ? 0.45 : isTreasury ? 0.7 : 1,
        } as React.CSSProperties
      }
      role="gridcell"
      aria-label={`Tile ${row},${col} — ${abbreviateAddress(property.owner)} — ${BUILDING_NAMES[property.buildingLevel]}${property.isListed ? " — For Sale" : ""}`}
    >
      {property.buildingLevel > 0 && (
        <span className={`tile-badge tile-badge-${property.buildingLevel}`}>
          {BUILDING_LABELS[property.buildingLevel]}
        </span>
      )}

      {property.buildingLevel === 0 && !isUnowned && !isTreasury && (
        <span className="tile-badge tile-badge-0">{BUILDING_LABELS[0]}</span>
      )}

      {property.isListed && <span className="tile-listed-dot" />}
    </div>
  );
});

// ── Component ────────────────────────────────────────────────────────────────

export function CityMap() {
  // ── State ────────────────────────────────────────────────────────────────
  const [properties, setProperties] = useState<GameProperty[]>(() =>
    generateMockGrid(),
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
  const [hoveredProperty, setHoveredProperty] = useState<GameProperty | null>(
    null,
  );
  const [tooltipPos, setTooltipPos] = useState<TooltipPosition | null>(null);
  const [isTooltipVisible, setIsTooltipVisible] = useState(false);
  const hoverTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const leaveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flashTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);

  // ── Hover interaction with debounce/delay ────────────────────────────────
  const handleGridMouseMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const target = (e.target as HTMLElement).closest<HTMLElement>(
        "[data-property-id]",
      );
      if (!target) {
        if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
        leaveTimeoutRef.current = setTimeout(
          () => setIsTooltipVisible(false),
          100,
        );
        return;
      }

      const propertyId = target.dataset.propertyId;
      const prop = properties.find((p) => p.id === propertyId) ?? null;
      const x = e.clientX;
      const y = e.clientY;

      if (leaveTimeoutRef.current) clearTimeout(leaveTimeoutRef.current);

      if (hoveredProperty?.id !== propertyId) {
        if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
        hoverTimeoutRef.current = setTimeout(() => {
          setHoveredProperty(prop);
          setTooltipPos({ x, y });
          setIsTooltipVisible(true);
        }, 300);
      } else {
        setTooltipPos({ x, y });
      }
    },
    [properties, hoveredProperty],
  );

  const handleGridMouseLeave = useCallback(() => {
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    leaveTimeoutRef.current = setTimeout(() => {
      setIsTooltipVisible(false);
      setHoveredProperty(null);
    }, 100);
  }, []);

  const focusedCoord = useMemo(
    () => (focusedIndex !== null ? indexToCoord(focusedIndex, GRID_SIZE) : null),
    [focusedIndex],
  );

  const focusedProperty = useMemo(
    () => (focusedIndex !== null ? (properties[focusedIndex] ?? null) : null),
    [focusedIndex, properties],
  );

  const liveAnnouncement = useMemo(
    () =>
      focusedCoord
        ? formatParcelAnnouncement(focusedProperty, focusedCoord)
        : "",
    [focusedCoord, focusedProperty],
  );

  const handleGridKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      const action = classifyGridKey(e.key);
      if (!action) return;
      e.preventDefault();

      if (action === "dismiss") {
        if (selectedId) {
          setSelectedId(null);
        } else {
          setFocusedIndex(null);
        }
        return;
      }

      const currentIdx = focusedIndex ?? 0;
      if (action === "move") {
        const cur = indexToCoord(currentIdx, GRID_SIZE);
        const next = stepGridCoord(cur.row, cur.col, e.key, GRID_SIZE);
        setFocusedIndex(coordToIndex(next.row, next.col, GRID_SIZE));
        return;
      }

      if (action === "activate") {
        const prop = properties[currentIdx];
        if (prop) {
          setSelectedId(prop.id);
        }
      }
    },
    [focusedIndex, properties, selectedId],
  );

  // ── Derived ──────────────────────────────────────────────────────────────
  const selectedProperty = useMemo(
    () =>
      selectedId ? (properties.find((p) => p.id === selectedId) ?? null) : null,
    [selectedId, properties],
  );

  const stats = useMemo(() => {
    let owned = 0;
    let listed = 0;
    let treasury = 0;
    for (const p of properties) {
      if (!p.owner || p.owner === "GBTREASURY") {
        treasury++;
      } else {
        owned++;
        if (p.isListed) listed++;
      }
    }
    return { owned, listed, treasury, total: properties.length };
  }, [properties]);

  // ── Property update handler ──────────────────────────────────────────────
  const handlePropertyChange = useCallback((updated: GameProperty) => {
    setProperties((prev) =>
      prev.map((p) => (p.id === updated.id ? updated : p)),
    );
  }, []);

  // ── Real-time events ────────────────────────────────────────────────────
  const { lastEvent } = useMapEvents(properties, handlePropertyChange);

  // Flash the tile via direct DOM manipulation (avoids setState in effect)
  useEffect(() => {
    if (!lastEvent) return;
    if (lastEvent.propertyId === selectedId) return;

    const grid = gridRef.current;
    if (!grid) return;

    const tile = grid.querySelector<HTMLElement>(
      `[data-property-id="${lastEvent.propertyId}"]`,
    );
    if (!tile) return;

    tile.classList.add("tile-flash");

    if (flashTimeoutRef.current) {
      clearTimeout(flashTimeoutRef.current);
    }
    flashTimeoutRef.current = setTimeout(() => {
      tile.classList.remove("tile-flash");
    }, FLASH_DURATION);
  }, [lastEvent, selectedId]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (flashTimeoutRef.current) clearTimeout(flashTimeoutRef.current);
    };
  }, []);

  // ── Event delegation click handler ───────────────────────────────────────
  const handleGridClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const target = (e.target as HTMLElement).closest<HTMLElement>(
      "[data-property-id]",
    );
    if (!target) return;

    const propertyId = target.dataset.propertyId!;

    // Toggle selection: clicking same tile deselects
    setSelectedId((prev) => (prev === propertyId ? null : propertyId));
  }, []);

  // ── Close panel ──────────────────────────────────────────────────────────
  const handleClosePanel = useCallback(() => {
    setSelectedId(null);
  }, []);

  // ── Render ───────────────────────────────────────────────────────────────
  return (
    <div className="relative flex-1 flex flex-col">
      {/* ── Map Header ──────────────────────────────────────────────────── */}
      <div className="map-header">
        <h1>
          <span className="text-land-accent mr-2">◈</span>
          City Map
        </h1>
        <div className="map-stats">
          <div className="map-stat">
            <span className="map-stat-value">{stats.owned}</span>
            <span className="map-stat-label">Owned</span>
          </div>
          <div className="map-stat">
            <span className="map-stat-value">{stats.listed}</span>
            <span className="map-stat-label">Listed</span>
          </div>
          <div className="map-stat">
            <span className="map-stat-value">{stats.treasury}</span>
            <span className="map-stat-label">Treasury</span>
          </div>
        </div>
      </div>

      {/* ── Legend ───────────────────────────────────────────────────────── */}
      <div className="map-legend">
        <div className="legend-item">
          <div className="legend-swatch bg-(--land-gold)" />
          Treasury
        </div>
        <div className="legend-item">
          <div className="legend-swatch bg-(--tile-empty)" />
          Unowned
        </div>
        <div className="legend-item">
          <div className="legend-swatch bg-[hsl(210, 60%, 42%)]" />
          Player-owned
        </div>
        <div className="legend-item">
          <div className="legend-swatch bg-(--land-gold) rounded-[50%] w-2 h-2" />
          For Sale
        </div>
        <div className="legend-item ml-auto">
          <span className="text-land-fg-subtle text-[9px]">
            V=Vacant · R=Residential · C=Commercial · S=Skyscraper
          </span>
        </div>
      </div>

      {/* ── Grid ────────────────────────────────────────────────────────── */}
      <div className="city-map-wrapper">
        {/* Single click handler on the container — event delegation */}
        <div
          ref={gridRef}
          className="city-grid"
          tabIndex={0}
          onClick={handleGridClick}
          onKeyDown={handleGridKeyDown}
          onFocus={() => {
            if (focusedIndex === null) setFocusedIndex(0);
          }}
          onMouseMove={handleGridMouseMove}
          onMouseLeave={handleGridMouseLeave}
          role="grid"
          aria-label="StellAdullam City property grid"
          aria-activedescendant={
            focusedProperty ? `city-tile-${focusedProperty.id}` : undefined
          }
        >
          {properties.map((prop, idx) => {
            const { row, col } = getGridCoords(prop.id);
            const bgColor = addressToHSL(prop.owner);
            const glowColor = addressToGlow(prop.owner);
            const isSelected = prop.id === selectedId;
            const isTreasury = !prop.owner || prop.owner === "GBTREASURY";
            const isUnowned = !prop.owner;

            // Build tooltip text
            const tooltipLines = [
              `📍 (${row}, ${col})`,
              `👤 ${abbreviateAddress(prop.owner)}`,
              `🏗 ${BUILDING_NAMES[prop.buildingLevel]}`,
            ];
            if (prop.isListed) {
              tooltipLines.push(`💰 ${prop.pricePerShare} LAND`);
            }
            const tooltip = tooltipLines.join("\n");

            const isFocused = idx === focusedIndex;
            const tileClasses = ["city-tile", isSelected && "tile-selected", isFocused && "tile-focused"]
              .filter(Boolean)
              .join(" ");

            return (
              <div
                key={prop.id}
                id={`city-tile-${prop.id}`}
                data-property-id={prop.id}
                data-tooltip={tooltip}
                className={tileClasses}
                style={
                  {
                    backgroundColor: isUnowned ? "var(--tile-empty)" : bgColor,
                    "--tile-glow-color": glowColor,
                    opacity: isUnowned ? 0.45 : isTreasury ? 0.7 : 1,
                  } as React.CSSProperties
                }
                role="gridcell"
                aria-label={`Tile ${row},${col} — ${abbreviateAddress(prop.owner)} — ${BUILDING_NAMES[prop.buildingLevel]}${prop.isListed ? " — For Sale" : ""}`}
              >
                {/* Building Level Badge */}
                {prop.buildingLevel > 0 && (
                  <span
                    className={`tile-badge tile-badge-${prop.buildingLevel}`}
                  >
                    {BUILDING_LABELS[prop.buildingLevel]}
                  </span>
                )}

                {/* Vacant label for level 0 — only on non-empty tiles to reduce clutter */}
                {prop.buildingLevel === 0 && !isUnowned && !isTreasury && (
                  <span className="tile-badge tile-badge-0">
                    {BUILDING_LABELS[0]}
                  </span>
                )}

                {/* Listed-for-sale amber dot */}
                {prop.isListed && <span className="tile-listed-dot" />}
              </div>
            );
          })}
        </div>
      </div>

      <GridAccessibilityOverlay
        announcement={liveAnnouncement}
        focusedCoord={focusedCoord}
      />

      {/* ── Property Hover Card Tooltip ──────────────────────────────────── */}
      <PropertyTooltip
        property={hoveredProperty}
        position={tooltipPos}
        visible={isTooltipVisible}
      />

      {/* ── Property Detail Panel ────────────────────────────────────────── */}
      <AnimatePresence>
        {selectedProperty && (
          <PropertyPanel
            key={selectedProperty.id}
            property={selectedProperty}
            onPropertyUpdate={handlePropertyChange}
            viewerAddress={null}
            isConnected={false}
            onClose={handleClosePanel}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
