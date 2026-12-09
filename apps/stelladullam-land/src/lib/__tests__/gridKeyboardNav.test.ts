import { describe, it, expect } from "bun:test";
import {
  GRID_SIZE,
  classifyGridKey,
  stepGridCoord,
  coordToIndex,
  indexToCoord,
  formatParcelAnnouncement,
} from "../gridKeyboardNav";

describe("gridKeyboardNav", () => {
  it("classifies arrows, WASD, Enter/Space, and Escape correctly", () => {
    expect(classifyGridKey("ArrowRight")).toBe("move");
    expect(classifyGridKey("w")).toBe("move");
    expect(classifyGridKey("Enter")).toBe("activate");
    expect(classifyGridKey(" ")).toBe("activate");
    expect(classifyGridKey("Escape")).toBe("dismiss");
    expect(classifyGridKey("Tab")).toBeNull();
  });

  it("steps and clamps coordinates across the 20x20 grid", () => {
    expect(stepGridCoord(0, 0, "ArrowUp")).toEqual({ row: 0, col: 0 });
    expect(stepGridCoord(0, 0, "ArrowLeft")).toEqual({ row: 0, col: 0 });
    expect(stepGridCoord(0, 0, "d")).toEqual({ row: 0, col: 1 });
    expect(stepGridCoord(0, 0, "s")).toEqual({ row: 1, col: 0 });
    expect(stepGridCoord(19, 19, "ArrowDown")).toEqual({ row: 19, col: 19 });
    expect(stepGridCoord(5, 7, "Home")).toEqual({ row: 5, col: 0 });
    expect(stepGridCoord(5, 7, "End")).toEqual({ row: 5, col: GRID_SIZE - 1 });
  });

  it("converts between coordinates and flat index symmetrically", () => {
    const idx = coordToIndex(4, 13, 20);
    expect(idx).toBe(93);
    expect(indexToCoord(idx, 20)).toEqual({ row: 4, col: 13 });
  });

  it("formats accessible screen-reader parcel announcements", () => {
    const msg = formatParcelAnnouncement(
      { id: "p-42", owner: "GABCDEF1234567890WXYZ", buildingLevel: 2, isListed: true, pricePerShare: 250 },
      { row: 2, col: 2 },
    );
    expect(msg).toContain("row 2, column 2");
    expect(msg).toContain("Commercial");
    expect(msg).toContain("250 LAND");
  });
});
