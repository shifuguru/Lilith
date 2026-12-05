export const DIRECTIONS = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'] as const;
export type Direction = (typeof DIRECTIONS)[number];

/** Snap a screen-space vector to one of 8 directions (screen y grows downward). */
export function directionOf(x: number, y: number): Direction {
  const angle = Math.atan2(y, x); // 0 = east, +pi/2 = south
  const idx = ((Math.round(angle / (Math.PI / 4)) % 8) + 8) % 8;
  return DIRECTIONS[idx];
}

/** Unit screen-space vector for a direction. */
export function vectorOf(d: Direction): { x: number; y: number } {
  const a = DIRECTIONS.indexOf(d) * (Math.PI / 4);
  return { x: Math.cos(a), y: Math.sin(a) };
}
