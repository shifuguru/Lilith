import type { Level } from './level';

/** Does a square of half-extent `r` centred on (x, y) overlap any solid tile or obstacle? */
export function collides(level: Level, x: number, y: number, r: number): boolean {
  const x0 = Math.floor(x - r);
  const x1 = Math.floor(x + r);
  const y0 = Math.floor(y - r);
  const y1 = Math.floor(y + r);
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      if (level.isSolid(tx, ty)) return true;
    }
  }
  for (const o of level.obstacles) {
    if (x + r > o.x && x - r < o.x + o.w && y + r > o.y && y - r < o.y + o.h) return true;
  }
  return false;
}

/** Move by (dx, dy) in grid space, resolving each axis separately so entities slide along walls. */
export function moveWithCollision(
  level: Level,
  x: number,
  y: number,
  dx: number,
  dy: number,
  r: number,
): { x: number; y: number } {
  let nx = x;
  let ny = y;
  if (!collides(level, x + dx, y, r)) nx = x + dx;
  if (!collides(level, nx, y + dy, r)) ny = y + dy;
  return { x: nx, y: ny };
}
