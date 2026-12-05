/** Isometric (2:1 dimetric) projection between grid space and screen space. */
export const TILE_W = 64;
export const TILE_H = 32;

export interface Vec2 {
  x: number;
  y: number;
}

/** Grid coords (fractional tiles) -> screen pixels. */
export function gridToScreen(gx: number, gy: number): Vec2 {
  return { x: ((gx - gy) * TILE_W) / 2, y: ((gx + gy) * TILE_H) / 2 };
}

/** Screen pixels -> grid coords (fractional tiles). */
export function screenToGrid(sx: number, sy: number): Vec2 {
  return { x: sx / TILE_W + sy / TILE_H, y: sy / TILE_H - sx / TILE_W };
}

/** Depth key: larger = nearer the camera = drawn later. */
export function depthOf(gx: number, gy: number): number {
  return gx + gy;
}
