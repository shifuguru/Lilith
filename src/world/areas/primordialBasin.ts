import { makeRng } from '../../art/noise';
import { Level, type Rect } from '../level';
import { PROPS, footprintOf, type PropKind, type PropPlacement } from '../props';
import type { AreaDef, Zone } from './areaTypes';
import { BASIN_INTERACTABLES } from './basinInteractions';
import { TerrainGrid } from './terrainGrid';

const SIZE = 44;

/** First explorable region: a ruined desert basin below Eden. Data-driven; add new areas beside this file. */
export function createPrimordialBasin(): AreaDef {
  const seed = 1337;
  const rnd = makeRng(seed);
  const spawn = { x: 22.5, y: 25.5 };

  // ---- terrain ------------------------------------------------------------------
  const t = new TerrainGrid(SIZE, '.', seed);
  t.ellipse(12, 14, 7.5, 6, 'g', 0.3); // oasis moss
  t.ellipse(12, 14, 3.3, 2.5, 'w', 0.18); // pool
  t.rect(25, 9, 36, 19, 's', 0.45); // sanctum paving
  t.ellipse(34, 33, 6.5, 5.5, 'c', 0.3); // petrified grove, cracked earth
  t.ellipse(10, 33, 5, 8, 'c', 0.4); // bone field
  t.ellipse(8, 24, 3.5, 2.5, 'a', 0.3);
  t.ellipse(21, 11, 3.5, 3, 'a', 0.3);
  t.ellipse(38, 24, 3, 3, 'a', 0.3);
  t.rim();
  const layout = t.rows();

  // ---- placement bookkeeping ----------------------------------------------------
  const props: PropPlacement[] = [];
  const blockers: Rect[] = [];
  const keepOut: { x: number; y: number; r: number }[] = [{ ...spawn, r: 2.2 }];
  const solidAt = (x: number, y: number): boolean => {
    const c = layout[Math.floor(y)]?.[Math.floor(x)];
    return c === undefined || c === 'x' || c === 'w' || c === '#';
  };
  const nearSolid = (x: number, y: number, r: number): boolean =>
    solidAt(x - r, y - r) || solidAt(x + r, y - r) || solidAt(x - r, y + r) || solidAt(x + r, y + r);

  const add = (kind: PropKind, x: number, y: number, variant = 0, flip = false): void => {
    const p: PropPlacement = { kind, x, y, variant, flip };
    props.push(p);
    const fp = footprintOf(p);
    if (fp) blockers.push(fp);
  };

  /** Try to place a scattered prop in an ellipse region; skips spots that would crowd paths or other props. */
  const scatter = (
    kind: PropKind,
    count: number,
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    opts: { terrain?: string; margin?: number; variants?: number[] } = {},
  ): void => {
    const margin = opts.margin ?? 0.9;
    let placed = 0;
    for (let tries = 0; tries < count * 40 && placed < count; tries++) {
      const a = rnd() * Math.PI * 2;
      const d = Math.sqrt(rnd());
      const x = cx + Math.cos(a) * d * rx;
      const y = cy + Math.sin(a) * d * ry;
      if (opts.terrain && !opts.terrain.includes(layout[Math.floor(y)]?.[Math.floor(x)] ?? 'x')) continue;
      const variant = opts.variants ? opts.variants[Math.floor(rnd() * opts.variants.length)] : Math.floor(rnd() * PROPS[kind].variants);
      const fp = footprintOf({ kind, x, y, variant });
      const hr = fp ? Math.max(fp.w, fp.h) / 2 : 0.2;
      if (nearSolid(x, y, hr + 0.3)) continue;
      if (keepOut.some((k) => Math.hypot(k.x - x, k.y - y) < k.r + hr)) continue;
      if (fp) {
        const m = margin;
        if (blockers.some((b) => fp.x - m < b.x + b.w && fp.x + fp.w + m > b.x && fp.y - m < b.y + b.h && fp.y + fp.h + m > b.y)) continue;
      }
      add(kind, x, y, variant, rnd() < 0.5);
      placed++;
    }
  };

  // ---- landmark: Sunken Sanctum (ruined walled court + glowing obelisk) ----------
  const gapsX = new Set(['29,19', '30,19', '31,19', '25,14', '25,15']); // entrance + broken west wall
  const wallVariant = (tx: number, ty: number): number => {
    const r = makeRng(tx * 131 + ty * 17)();
    return r < 0.4 ? 0 : r < 0.75 ? 1 : 2;
  };
  for (let x = 25; x <= 35; x++) {
    if (!gapsX.has(`${x},9`) && !(x === 32)) add('wall_x', x + 0.5, 9.5, wallVariant(x, 9));
    if (!gapsX.has(`${x},19`) && !(x === 26 || x === 34)) add('wall_x', x + 0.5, 19.5, wallVariant(x, 19));
  }
  for (let y = 10; y <= 18; y++) {
    if (!gapsX.has(`25,${y}`) && y !== 17) add('wall_y', 25.5, y + 0.5, wallVariant(25, y));
    if (y !== 13 && y !== 14) add('wall_y', 35.5, y + 0.5, wallVariant(35, y));
  }
  for (const [x, y, v] of [[27.5, 11.5, 0], [33.5, 11.5, 1], [27.5, 17.5, 1], [33.5, 17.5, 2]] as const) add('column', x, y, v);
  add('obelisk', 30.5, 14.5);
  add('rubble', 29.2, 15.6, 0); add('rubble', 32.4, 13.2, 1); add('rubble', 28.4, 13.0, 2);
  add('bone', 31.6, 16.4, 1);

  // ---- landmark: the Broken Gate (approach to the sanctum) -----------------------
  add('pylon', 20.5, 17.5, 0);
  add('pylon', 20.5, 22.5, 1, true);
  add('rubble', 20.4, 20.0, 0); add('rubble', 21.3, 20.6, 2); add('rubble', 19.6, 19.3, 1);
  keepOut.push({ x: 20.5, y: 20, r: 1.6 });

  // ---- landmark: Ribcage of the Rejected (spine along gy; ribs arch over it) ------
  for (let i = 0; i < 5; i++) {
    const y = 27.6 + i * 2.1;
    add('rib_a', 9.7, y, i % 3);
    add('rib_b', 13.3, y + 0.15, (i + 1) % 3);
    if (i < 4) add('vertebra', 11.5, y + 1.05, i % 3);
  }
  add('skull', 11.5, 38.9);
  add('bone', 14.8, 31.0, 0); add('bone', 8.0, 36.0, 2); add('bone', 15.5, 35.2, 1);
  keepOut.push({ x: 11.5, y: 33, r: 2.2 });

  // ---- landmark: the Weeping Pool (oasis) ------------------------------------------
  scatter('tree_weeping', 5, 12, 14, 6.2, 5, { terrain: 'g', margin: 1.4 });
  scatter('reed', 22, 12, 14, 4.6, 3.8, { terrain: 'g' });
  scatter('frond', 6, 12, 14, 6.5, 5.5, { terrain: 'g', margin: 0.8 });
  scatter('bulb', 4, 12, 14, 6.5, 5.5, { terrain: 'g', margin: 0.8 });
  scatter('tuft', 14, 12, 14, 7, 6, { terrain: 'g' });

  // ---- landmark: the Petrified Grove --------------------------------------------------
  scatter('tree_stone', 7, 34, 33, 5.8, 4.8, { margin: 1.1 });
  scatter('tree_dead', 8, 34, 33, 6, 5, { margin: 1.0 });
  scatter('rock', 5, 34, 33, 6, 5, { variants: [0, 1] });

  // ---- the wider basin ------------------------------------------------------------------
  // Mesa formation on the east rim
  for (const [x, y, v] of [[39.5, 20.5, 0], [41, 23.5, 2], [39, 27, 1]] as const) add('spire', x, y, v);
  scatter('rock', 6, 39, 24, 2.5, 5, { variants: [1, 2, 3], margin: 0.5 });
  // Rim spires frame the area and hide the world edge
  const rimSpires: [number, number][] = [[4.5, 8], [5, 21], [3.5, 30], [6, 40], [17, 41], [27, 41.2], [38, 40.5], [41, 8], [30, 3.5], [16, 3.8], [8, 3.8], [41.5, 31.5], [24, 3.6]];
  rimSpires.forEach(([x, y], i) => add('spire', x, y, i % 3));
  scatter('rock', 13, 22, 22, 18, 18, { margin: 1.6 });
  scatter('thorn', 26, 22, 22, 19, 19, { terrain: '.ac' });
  scatter('tuft', 30, 22, 22, 19, 19, { terrain: '.' });
  scatter('frond', 8, 22, 26, 17, 12, { terrain: '.', margin: 1.2 });
  scatter('tree_dead', 5, 22, 30, 18, 10, { terrain: '.a', margin: 2.2 });
  scatter('column', 3, 22, 28, 12, 8, { variants: [1, 2], terrain: '.' });
  scatter('bone', 7, 22, 22, 18, 18, { terrain: '.ac' });
  scatter('rubble', 9, 22, 22, 18, 18);
  scatter('bulb', 4, 22, 28, 15, 10, { terrain: '.', margin: 1.2 });

  // ---- flat ground decals (no collision) ----------------------------------------------------
  const decalAt = (kind: PropKind, n: number, allowed: string): void => {
    for (let i = 0; i < n; i++) {
      const x = 2.5 + rnd() * (SIZE - 5);
      const y = 2.5 + rnd() * (SIZE - 5);
      if (!allowed.includes(layout[Math.floor(y)][Math.floor(x)])) continue;
      props.push({ kind, x, y, variant: Math.floor(rnd() * PROPS[kind].variants), flip: rnd() < 0.5 });
    }
  };
  decalAt('pebble', 320, '.cas');
  decalAt('ripple', 170, '.a');
  decalAt('crack', 120, 'c');

  const zones: Zone[] = [
    { id: 'pool', name: 'The Weeping Pool', x: 4, y: 7, w: 16, h: 14 },
    { id: 'sanctum', name: 'The Sunken Sanctum', x: 24, y: 8, w: 13, h: 13 },
    { id: 'bones', name: 'Ribcage of the Rejected', x: 6, y: 26, w: 11, h: 15 },
    { id: 'grove', name: 'The Petrified Grove', x: 27, y: 27, w: 14, h: 12 },
  ];

  return {
    name: 'The Withered Basin',
    seed,
    layout,
    props,
    zones,
    defaultZone: { id: 'basin', name: 'The Withered Basin', x: 0, y: 0, w: SIZE, h: SIZE },
    spawn,
    interactables: BASIN_INTERACTABLES,
    lights: [
      { x: 30.5, y: 14.5, z: 108, r: 150, color: [200, 50, 60], pulse: 0.35 },
      { x: 12, y: 14, z: 6, r: 150, color: [70, 130, 120], pulse: 0.1 },
    ],
  };
}

export function createLevel(area: AreaDef): Level {
  const obstacles = area.props.map(footprintOf).filter((r): r is Rect => r !== null);
  return new Level(area.layout, obstacles, area.spawn);
}
