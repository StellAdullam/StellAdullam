export const GRID_SIZE = 20;

export type GridKeyAction = "move" | "activate" | "dismiss" | null;

export interface GridCoord {
  row: number;
  col: number;
}

export interface ParcelSummary {
  id: string;
  owner: string | null;
  buildingLevel: number;
  isListed?: boolean;
  pricePerShare?: number | string;
  district?: string;
}

export function classifyGridKey(key: string): GridKeyAction {
  switch (key) {
    case "ArrowUp":
    case "ArrowDown":
    case "ArrowLeft":
    case "ArrowRight":
    case "w":
    case "W":
    case "a":
    case "A":
    case "s":
    case "S":
    case "d":
    case "D":
    case "Home":
    case "End":
      return "move";
    case "Enter":
    case " ":
      return "activate";
    case "Escape":
      return "dismiss";
    default:
      return null;
  }
}

export function stepGridCoord(
  row: number,
  col: number,
  key: string,
  gridSize: number = GRID_SIZE,
): GridCoord {
  const max = Math.max(0, gridSize - 1);
  const clamp = (v: number) => Math.max(0, Math.min(max, v));

  switch (key) {
    case "ArrowUp":
    case "w":
    case "W":
      return { row: clamp(row - 1), col: clamp(col) };
    case "ArrowDown":
    case "s":
    case "S":
      return { row: clamp(row + 1), col: clamp(col) };
    case "ArrowLeft":
    case "a":
    case "A":
      return { row: clamp(row), col: clamp(col - 1) };
    case "ArrowRight":
    case "d":
    case "D":
      return { row: clamp(row), col: clamp(col + 1) };
    case "Home":
      return { row: clamp(row), col: 0 };
    case "End":
      return { row: clamp(row), col: max };
    default:
      return { row: clamp(row), col: clamp(col) };
  }
}

export function coordToIndex(
  row: number,
  col: number,
  gridSize: number = GRID_SIZE,
): number {
  return row * gridSize + col;
}

export function indexToCoord(
  index: number,
  gridSize: number = GRID_SIZE,
): GridCoord {
  const safe = Math.max(0, Math.min(gridSize * gridSize - 1, index));
  return { row: Math.floor(safe / gridSize), col: safe % gridSize };
}

const LEVEL_NAMES = ["Vacant", "Residential", "Commercial", "Skyscraper"];

export function formatParcelAnnouncement(
  property: ParcelSummary | null,
  coords: GridCoord,
): string {
  if (!property) {
    return `Tile row ${coords.row}, column ${coords.col}. Empty parcel.`;
  }
  const levelName = LEVEL_NAMES[property.buildingLevel] ?? `Level ${property.buildingLevel}`;
  const ownerLabel = !property.owner
    ? "Unowned"
    : property.owner === "GBTREASURY"
      ? "Treasury"
      : `${property.owner.slice(0, 6)}...${property.owner.slice(-4)}`;
  const districtPart = property.district ? `, district ${property.district}` : "";
  const valuationPart =
    property.isListed && property.pricePerShare !== undefined
      ? `, listed for ${property.pricePerShare} LAND`
      : "";
  return `Tile row ${coords.row}, column ${coords.col}${districtPart}. ${levelName}, owner ${ownerLabel}${valuationPart}. Press Enter or Space to inspect.`;
}
