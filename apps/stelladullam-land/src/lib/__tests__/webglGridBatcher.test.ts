import { describe, test, expect } from "bun:test";
import {
  WebGLGridBatcher,
  TOTAL_GRID_TILES,
  evaluateFrameBudget,
  type TileRenderState,
} from "../webglGridBatcher";

function create400Tiles(): TileRenderState[] {
  const tiles: TileRenderState[] = [];
  for (let i = 0; i < TOTAL_GRID_TILES; i++) {
    const row = Math.floor(i / 20);
    const col = i % 20;
    tiles.push({
      id: i,
      row,
      col,
      districtId: Math.floor(row / 5) * 4 + Math.floor(col / 5),
      owner: i % 3 === 0 ? `GOWNER${i}` : null,
      buildingLevel: i % 4,
      isSelected: false,
      isListed: i % 7 === 0,
    });
  }
  return tiles;
}

describe("WebGLGridBatcher (400-tile grid optimization)", () => {
  test("caches static terrain once and batches 400 tiles into <= 2 draw calls", () => {
    const batcher = new WebGLGridBatcher(400);
    const tiles = create400Tiles();

    const firstFrame = batcher.renderFrame(tiles);
    expect(firstFrame.staticCacheVersion).toBe(1);
    expect(firstFrame.drawCalls).toBeLessThanOrEqual(2);
    expect(firstFrame.dirtyTilesUpdated).toBe(400);

    // Camera pan/zoom with no tile mutations must NOT rebuild static cache or dirty tiles
    const panFrame = batcher.renderFrame(tiles, true);
    expect(panFrame.staticCacheVersion).toBe(1);
    expect(panFrame.dirtyTilesUpdated).toBe(0);
    expect(panFrame.drawCalls).toBeLessThanOrEqual(2);
  });

  test("only invalidates dynamic tiles whose state actually changed", () => {
    const batcher = new WebGLGridBatcher(400);
    const tiles = create400Tiles();
    batcher.renderFrame(tiles);

    // Mutate only 2 tiles
    tiles[10] = { ...tiles[10], isSelected: true };
    tiles[250] = { ...tiles[250], buildingLevel: 5 };

    const nextFrame = batcher.renderFrame(tiles);
    expect(nextFrame.dirtyTilesUpdated).toBe(2);
    expect(nextFrame.staticCacheVersion).toBe(1);
  });

  test("reduces memory footprint by >= 30% compared to individual sprite rendering", () => {
    const batcher = new WebGLGridBatcher(400);
    batcher.renderFrame(create400Tiles());
    const stats = batcher.getMemoryStats();

    expect(stats.memoryReductionPercent).toBeGreaterThanOrEqual(30);
    expect(stats.totalDrawCalls).toBeLessThanOrEqual(2);
  });

  test("maintains 60 FPS frame budget (<16.67ms/frame) across 120 pan/zoom frames", () => {
    const batcher = new WebGLGridBatcher(400);
    const tiles = create400Tiles();
    batcher.renderFrame(tiles);

    const frameDurations: number[] = [];
    for (let f = 0; f < 120; f++) {
      const t0 = performance.now();
      batcher.renderFrame(tiles, true);
      frameDurations.push(performance.now() - t0);
    }

    const report = evaluateFrameBudget(frameDurations);
    expect(report.frameCount).toBe(120);
    expect(report.meets60FpsTarget).toBe(true);
    expect(report.estimatedFps).toBe(60);
  });
});
