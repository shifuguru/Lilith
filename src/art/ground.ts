import Phaser from 'phaser';
import { TILE_H, TILE_W, screenToGrid } from '../iso/projection';
import type { Level } from '../world/level';
import { Noise, makeRng, mix, smoothstep, type RGB } from './noise';
import { PAL } from './palette';

export const GROUND_KEY = 'ground';
/** Baked at half resolution (then upscaled) to keep start-up fast and texture memory small on phones. */
export const GROUND_SCALE = 0.5;

const CLASS_OF: Record<string, number> = { '.': 0, c: 1, s: 2, g: 3, a: 4, w: 5, x: 6, '#': 4 };
const N = 7;

export interface GroundInfo {
  /** World-space top-left of the baked image. */
  originX: number;
  originY: number;
  width: number;
  height: number;
}

/** Paints the whole ground as one continuous illustration so no tile seams are visible. */
export function paintGround(scene: Phaser.Scene, level: Level, seed: number): GroundInfo {
  const W = level.width;
  const H = level.height;
  const worldW = (W + H) * (TILE_W / 2);
  const worldH = (W + H) * (TILE_H / 2);
  const cw = Math.ceil(worldW * GROUND_SCALE);
  const ch = Math.ceil(worldH * GROUND_SCALE);
  const originX = -H * (TILE_W / 2);

  const tex = scene.textures.createCanvas(GROUND_KEY, cw, ch)!;
  const ctx = tex.getContext();
  const img = ctx.createImageData(cw, ch);
  const data = img.data;

  const nWarp = new Noise(seed + 1);
  const nDune = new Noise(seed + 2);
  const nTone = new Noise(seed + 3);
  const nEdge = new Noise(seed + 4);
  const cls = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) cls[y * W + x] = CLASS_OF[level.terrain[y][x]] ?? 0;

  const hash = (ix: number, iy: number, k: number): number => {
    let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(k, 2147483647);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };

  /** Jittered-grid cellular distance: returns [F1, F2, cellId-hash]. */
  const cellular = (x: number, y: number): [number, number, number] => {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    let f1 = 9;
    let f2 = 9;
    let id = 0;
    for (let j = -1; j <= 1; j++) {
      for (let i = -1; i <= 1; i++) {
        const cx = ix + i + hash(ix + i, iy + j, 1);
        const cy = iy + j + hash(ix + i, iy + j, 2);
        const d = Math.hypot(cx - x, cy - y);
        if (d < f1) {
          f2 = f1;
          f1 = d;
          id = hash(ix + i, iy + j, 3);
        } else if (d < f2) f2 = d;
      }
    }
    return [f1, f2, id];
  };

  const w = new Float32Array(N);
  const col: RGB = [0, 0, 0];
  const acc: RGB = [0, 0, 0];
  const rng = makeRng(seed + 9);
  const bg = PAL.bg;

  const ridged = (x: number, y: number): number => 1 - Math.abs(nDune.fbm(x, y, 3) * 2 - 1);
  const dune = (gx: number, gy: number): number => ridged(gx * 0.045 + gy * 0.015, gy * 0.07 - gx * 0.01) * 6 + nDune.fbm(gx * 0.3, gy * 0.3, 2) * 0.8;

  for (let py = 0; py < ch; py++) {
    for (let px = 0; px < cw; px++) {
      const o = (py * cw + px) * 4;
      const g = screenToGrid(px / GROUND_SCALE + originX, py / GROUND_SCALE);
      const gx = g.x;
      const gy = g.y;
      if (gx < 0 || gy < 0 || gx >= W || gy >= H) continue;

      // organic border between terrain classes
      const wx = gx + (nWarp.fbm(gx * 0.35, gy * 0.35, 3) - 0.5) * 1.5;
      const wy = gy + (nWarp.fbm(gx * 0.35 + 40, gy * 0.35 + 40, 3) - 0.5) * 1.5;
      w.fill(0);
      const fx = wx - 0.5;
      const fy = wy - 0.5;
      const ix = Math.floor(fx);
      const iy = Math.floor(fy);
      const tx = fx - ix;
      const ty = fy - iy;
      for (let j = 0; j < 2; j++) {
        for (let i = 0; i < 2; i++) {
          const cx = Math.min(W - 1, Math.max(0, ix + i));
          const cy = Math.min(H - 1, Math.max(0, iy + j));
          w[cls[cy * W + cx]] += (i ? tx : 1 - tx) * (j ? ty : 1 - ty);
        }
      }

      const tone = nTone.fbm(gx * 0.08, gy * 0.08, 3); // broad light/dark drift (cloud-shadow feel)
      const fine = nTone.fbm(gx * 2.2, gy * 2.2, 2);
      const grain = (rng() - 0.5) * 0.07;

      const water = w[5];
      const isWater = water > 0.42;
      let total = 0;
      acc[0] = acc[1] = acc[2] = 0;
      const sharpen = (v: number): number => smoothstep(0.3, 0.7, v + (fine - 0.5) * 0.35);

      for (let c = 0; c < N; c++) {
        if (c === 5) continue;
        const s = sharpen(w[c]);
        if (s < 0.01) continue;
        if (c === 0 || c === 6) {
          // sand with lit dune slopes
          const d = 0.6;
          const lit = (dune(gx, gy) - dune(gx - d, gy - d * 0.3)) * 1.1;
          const base = mix(PAL.sandMid, PAL.sandLight, Math.min(1, Math.max(0, fine * 1.2 + lit * 0.5 - 0.1)));
          const shade = Math.min(1, Math.max(0, 0.55 + lit * 0.8));
          const ripple = Math.sin((gx * 1.9 + gy * 0.6) * 3.1 + fine * 9) * 0.5 + 0.5;
          const m = mix(PAL.sandDark, base, 0.35 + shade * 0.65);
          const k = 1 + (ripple - 0.5) * 0.06 * (1 - Math.abs(lit));
          col[0] = m[0] * k; col[1] = m[1] * k; col[2] = m[2] * k;
        } else if (c === 1) {
          const [f1, f2, id] = cellular(gx / 2.4, gy / 2.4);
          const edge = f2 - f1;
          const plate = mix(PAL.crackedLight, PAL.sandMid, id * 0.5 + fine * 0.3);
          const crack = 1 - smoothstep(0.03, 0.12, edge) * smoothstep(0.35, 0.6, fine + 0.15);
          const m = mix(plate, PAL.crackedDark, crack * 0.6);
          col[0] = m[0]; col[1] = m[1]; col[2] = m[2];
        } else if (c === 2) {
          // worn flagstones, partly buried in drifted sand
          const row = Math.floor(gy / 1.1);
          const u = gx / 1.4 + (row % 2) * 0.5 + (hash(row, 7, 5) - 0.5) * 0.4;
          const cx = Math.floor(u);
          const eu = Math.min(u - cx, 1 - (u - cx)) * 1.4;
          const ev = Math.min(gy / 1.1 - row, 1 - (gy / 1.1 - row)) * 1.1;
          const mortar = 1 - smoothstep(0.025, 0.08, Math.min(eu, ev));
          const slab = mix(PAL.stoneMid, PAL.stoneLight, hash(cx, row, 11) * 0.8 + fine * 0.3);
          const worn = smoothstep(0.42, 0.6, nEdge.fbm(gx * 0.45, gy * 0.45, 3));
          const stone = mix(slab, PAL.stoneDark, mortar * 0.5);
          const m = mix(stone, mix(PAL.sandMid, PAL.sandLight, fine), worn);
          col[0] = m[0]; col[1] = m[1]; col[2] = m[2];
        } else if (c === 3) {
          const p = smoothstep(0.35, 0.7, nEdge.fbm(gx * 0.7, gy * 0.7, 3));
          const m = mix(PAL.mossDark, PAL.mossLight, p * 0.8 + fine * 0.3);
          col[0] = m[0]; col[1] = m[1]; col[2] = m[2];
        } else {
          const m = mix(PAL.ashDark, PAL.ashLight, fine * 0.9 + nTone.fbm(gx * 0.6, gy * 0.6, 2) * 0.4);
          col[0] = m[0]; col[1] = m[1]; col[2] = m[2];
        }
        acc[0] += col[0] * s; acc[1] += col[1] * s; acc[2] += col[2] * s;
        total += s;
      }
      let r: number, gg: number, b: number;
      if (total > 0.001) {
        r = acc[0] / total; gg = acc[1] / total; b = acc[2] / total;
      } else {
        r = PAL.sandMid[0]; gg = PAL.sandMid[1]; b = PAL.sandMid[2];
      }

      // wet shoreline darkening, then water
      const wet = smoothstep(0.12, 0.42, water);
      r *= 1 - wet * 0.45; gg *= 1 - wet * 0.4; b *= 1 - wet * 0.35;
      if (isWater) {
        const depth = smoothstep(0.42, 0.95, water);
        const bands = Math.sin((gx * 2.2 - gy * 1.4) * 2.6 + nWarp.fbm(gx, gy, 2) * 9) * 0.5 + 0.5;
        const m = mix(mix(PAL.waterLight, PAL.waterDeep, depth * 0.9), PAL.waterLight, bands * 0.18);
        const lipLight = 1 - smoothstep(0.42, 0.5, water);
        r = m[0] + lipLight * 30; gg = m[1] + lipLight * 34; b = m[2] + lipLight * 28;
      }

      // lighting: broad drift + grain
      const k = 0.82 + tone * 0.34 + grain;
      r *= k; gg *= k; b *= k;

      // the world's edge sinks into haze
      const d = Math.min(gx, gy, W - gx, H - gy);
      const edgeNoise = nEdge.fbm(gx * 0.5, gy * 0.5, 2) * 1.6;
      const f = smoothstep(0.4, 5.2, d + edgeNoise - 0.8);
      r = bg[0] + (r - bg[0]) * f; gg = bg[1] + (gg - bg[1]) * f; b = bg[2] + (b - bg[2]) * f;
      // soft anti-aliased silhouette against the background
      const a = smoothstep(0, 0.6, d);

      data[o] = r; data[o + 1] = gg; data[o + 2] = b; data[o + 3] = a * 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  tex.refresh();
  return { originX, originY: 0, width: worldW, height: worldH };
}
