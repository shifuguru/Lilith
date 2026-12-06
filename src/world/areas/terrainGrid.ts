import { Noise } from '../../art/noise';

/** Small helper for authoring ASCII terrain with organic (noise-edged) shapes. */
export class TerrainGrid {
  readonly cells: string[][];
  private readonly noise: Noise;

  constructor(readonly size: number, base: string, seed: number) {
    this.cells = Array.from({ length: size }, () => Array.from({ length: size }, () => base));
    this.noise = new Noise(seed);
  }

  set(x: number, y: number, c: string): void {
    if (x >= 0 && y >= 0 && x < this.size && y < this.size) this.cells[y][x] = c;
  }

  /** Ragged ellipse centred on tile-space (cx, cy). */
  ellipse(cx: number, cy: number, rx: number, ry: number, c: string, ragged = 0.25): void {
    for (let y = 0; y < this.size; y++) {
      for (let x = 0; x < this.size; x++) {
        const dx = (x + 0.5 - cx) / rx;
        const dy = (y + 0.5 - cy) / ry;
        const jitter = (this.noise.value(x * 0.7 + cx, y * 0.7 + cy) - 0.5) * 2 * ragged;
        if (Math.hypot(dx, dy) + jitter < 1) this.cells[y][x] = c;
      }
    }
  }

  rect(x0: number, y0: number, x1: number, y1: number, c: string, ragged = 0.35): void {
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const edge = Math.min(x - x0, x1 - x, y - y0, y1 - y);
        if (edge === 0 && this.noise.value(x * 1.3, y * 1.3) < ragged) continue;
        this.set(x, y, c);
      }
    }
  }

  /** Impassable chasm rim of 2–3 tiles around the map. */
  rim(): void {
    for (let y = 0; y < this.size; y++) {
      for (let x = 0; x < this.size; x++) {
        const d = Math.min(x, y, this.size - 1 - x, this.size - 1 - y);
        const w = 2 + (this.noise.value(x * 0.9, y * 0.9) > 0.55 ? 1 : 0);
        if (d < w) this.cells[y][x] = 'x';
      }
    }
  }

  rows(): string[] {
    return this.cells.map((r) => r.join(''));
  }
}
