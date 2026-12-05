export type Tile = 0 | 1;

export const FLOOR: Tile = 0;
export const SOLID: Tile = 1;

/** Temporary test chamber. '#' = solid ruin/pillar, '.' = floor. */
const LAYOUT = [
  '####################',
  '#..................#',
  '#..................#',
  '#...##.......#.....#',
  '#...##.......#.....#',
  '#.............#....#',
  '#..................#',
  '#.......#..........#',
  '#.......#....##....#',
  '#..#...........#...#',
  '#..................#',
  '#......##..........#',
  '#......##......#...#',
  '#..................#',
  '#..................#',
  '####################',
];

export class Level {
  readonly tiles: Tile[][];
  readonly width: number;
  readonly height: number;
  readonly spawn = { x: 10.5, y: 6.5 };

  constructor(layout: string[] = LAYOUT) {
    this.tiles = layout.map((row) => [...row].map((c) => (c === '#' ? SOLID : FLOOR)));
    this.height = this.tiles.length;
    this.width = this.tiles[0].length;
  }

  /** Out-of-bounds counts as solid. */
  isSolid(tx: number, ty: number): boolean {
    if (tx < 0 || ty < 0 || tx >= this.width || ty >= this.height) return true;
    return this.tiles[ty][tx] === SOLID;
  }
}
