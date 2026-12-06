/** Data-only prop registry: what exists, how it collides and how it is lit. Art lives in src/art/props.ts. */

export interface PropDef {
  variants: number;
  /** Half extents of the collision footprint (tiles) centred on the anchor. Omit for walk-through decor. */
  hw?: number | number[];
  hh?: number | number[];
  /** Cast shadow length/width in px at light angle; 0 = none. */
  shadow?: { len: number; wid: number };
  /** Gentle wind sway amplitude (radians). */
  sway?: number;
  /** Flat ground decal: drawn under everything, never sorted or shadowed. */
  decal?: boolean;
}

export const PROPS = {
  rock: { variants: 4, hw: [0.3, 0.42, 0.55, 0.8], shadow: { len: 40, wid: 30 } },
  spire: { variants: 3, hw: 0.7, shadow: { len: 150, wid: 50 } },
  wall_x: { variants: 3, hw: 0.5, hh: 0.17, shadow: { len: 40, wid: 22 } },
  wall_y: { variants: 3, hw: 0.17, hh: 0.5, shadow: { len: 40, wid: 22 } },
  column: { variants: 3, hw: 0.22, shadow: { len: 70, wid: 20 } },
  pylon: { variants: 2, hw: 0.55, shadow: { len: 140, wid: 50 } },
  obelisk: { variants: 1, hw: 0.32, shadow: { len: 110, wid: 28 } },
  tree_dead: { variants: 3, hw: 0.18, shadow: { len: 80, wid: 26 } },
  tree_stone: { variants: 2, hw: 0.24, shadow: { len: 90, wid: 30 } },
  tree_weeping: { variants: 2, hw: 0.18, shadow: { len: 70, wid: 40 }, sway: 0.015 },
  frond: { variants: 3, hw: 0.22, shadow: { len: 30, wid: 26 }, sway: 0.02 },
  bulb: { variants: 2, hw: 0.2, shadow: { len: 20, wid: 20 } },
  thorn: { variants: 3, shadow: { len: 20, wid: 20 }, sway: 0.01 },
  tuft: { variants: 3, sway: 0.05 },
  reed: { variants: 2, sway: 0.04, shadow: { len: 10, wid: 14 } },
  rib_a: { variants: 3, hw: 0.16, shadow: { len: 70, wid: 18 } },
  rib_b: { variants: 3, hw: 0.16, shadow: { len: 70, wid: 18 } },
  skull: { variants: 1, hw: 0.95, hh: 0.8, shadow: { len: 90, wid: 70 } },
  vertebra: { variants: 3, hw: 0.2, shadow: { len: 24, wid: 20 } },
  bone: { variants: 3, shadow: { len: 20, wid: 8 } },
  rubble: { variants: 3, shadow: { len: 14, wid: 10 } },
  pebble: { variants: 4, decal: true },
  ripple: { variants: 3, decal: true },
  crack: { variants: 3, decal: true },
} as const satisfies Record<string, PropDef>;

export type PropKind = keyof typeof PROPS;

export interface PropPlacement {
  kind: PropKind;
  /** Anchor in grid space (fractional tiles). */
  x: number;
  y: number;
  variant?: number;
  /** Mirror the sprite horizontally (cosmetic; footprint is unchanged). */
  flip?: boolean;
}

export function propTextureKey(kind: PropKind, variant: number): string {
  return `prop:${kind}:${variant}`;
}

function pick(v: number | number[] | undefined, variant: number): number {
  return Array.isArray(v) ? v[variant % v.length] : (v ?? 0);
}

/** Collision rectangle for a placement, or null for decor/decals. */
export function footprintOf(p: PropPlacement): { x: number; y: number; w: number; h: number } | null {
  const def: PropDef = PROPS[p.kind];
  if (def.hw === undefined) return null;
  const v = p.variant ?? 0;
  const hw = pick(def.hw, v);
  const hh = def.hh === undefined ? hw : pick(def.hh, v);
  return { x: p.x - hw, y: p.y - hh, w: hw * 2, h: hh * 2 };
}
