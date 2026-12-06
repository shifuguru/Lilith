/**
 * Terrain legend (one char per tile):
 *  '.' sand   'c' cracked earth   's' flagstone   'g' oasis moss   'a' ash rock
 *  'w' water (solid)   'x' chasm edge (solid)   '#' solid rock
 */
export type Tile = 0 | 1;

export const FLOOR: Tile = 0;
export const SOLID: Tile = 1;

export const SOLID_CHARS = new Set(['#', 'w', 'x']);

/** Axis-aligned obstacle in grid space (top-left corner + size, in tiles). */
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

const DEFAULT_LAYOUT = ['###', '#.#', '###'];

export class Level {
  readonly tiles: Tile[][];
  readonly terrain: string[][];
  readonly width: number;
  readonly height: number;
  readonly spawn: { x: number; y: number };
  readonly obstacles: Rect[];

  constructor(layout: string[] = DEFAULT_LAYOUT, obstacles: Rect[] = [], spawn = { x: 1.5, y: 1.5 }) {
    this.terrain = layout.map((row) => [...row]);
    this.tiles = this.terrain.map((row) => row.map((c) => (SOLID_CHARS.has(c) ? SOLID : FLOOR)));
    this.height = this.tiles.length;
    this.width = this.tiles[0].length;
    this.obstacles = obstacles;
    this.spawn = spawn;
  }

  /** Out-of-bounds counts as solid. */
  isSolid(tx: number, ty: number): boolean {
    if (tx < 0 || ty < 0 || tx >= this.width || ty >= this.height) return true;
    return this.tiles[ty][tx] === SOLID;
  }

  terrainAt(tx: number, ty: number): string {
    return this.terrain[Math.min(this.height - 1, Math.max(0, ty))]?.[Math.min(this.width - 1, Math.max(0, tx))] ?? '.';
  }
}
