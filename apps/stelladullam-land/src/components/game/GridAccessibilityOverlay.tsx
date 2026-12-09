"use client";

import React from "react";
import type { GridCoord } from "../../lib/gridKeyboardNav";

export interface GridAccessibilityOverlayProps {
  announcement: string;
  focusedCoord: GridCoord | null;
}

export const GridAccessibilityOverlay: React.FC<GridAccessibilityOverlayProps> = ({
  announcement,
  focusedCoord,
}) => {
  return (
    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-neutral-400">
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {announcement}
      </div>
      <div className="flex items-center gap-2 font-mono">
        <span className="px-2 py-0.5 rounded bg-white/5 border border-white/10 text-neutral-300">
          {focusedCoord
            ? `Focus: (${focusedCoord.row}, ${focusedCoord.col})`
            : "Focus grid to navigate"}
        </span>
        <span aria-hidden="true">
          Arrows / WASD: Move · Enter / Space: Inspect · Esc: Close
        </span>
      </div>
    </div>
  );
};
