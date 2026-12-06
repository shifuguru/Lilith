import Phaser from 'phaser';
import { Noise, makeRng, mix, css, type Rng, type RGB } from './noise';
import { PAL } from './palette';

export type Ctx = CanvasRenderingContext2D;
export type Pt = [number, number];

/** Where the ground anchor sits inside each generated prop texture (fractions of its size). */
export const ANCHORS = new Map<string, { x: number; y: number }>();

export const SHADE_LEFT = 0.88; // face toward +gy (screen lower-left): lit by the low sun
export const SHADE_RIGHT = 0.5; // face toward +gx (screen lower-right): in shadow
export const SHADE_TOP = 1.08;

const grainNoise = new Noise(77);

export function makeTexture(
  scene: Phaser.Scene,
  key: string,
  w: number,
  h: number,
  ax: number,
  ay: number,
  draw: (ctx: Ctx, rng: Rng) => void,
  seed: number,
): void {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const tex = scene.textures.createCanvas(key, w, h)!;
  const ctx = tex.getContext();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  draw(ctx, makeRng(seed));
  tex.refresh();
  ANCHORS.set(key, { x: ax / w, y: ay / h });
}

export function iso(ax: number, ay: number) {
  return (x: number, y: number, z: number): Pt => [ax + (x - y) * 32, ay + (x + y) * 16 - z];
}

export function poly(ctx: Ctx, pts: Pt[], fill: string, stroke?: string, lw = 1): void {
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.stroke();
  }
}

export const shade = (c: RGB, k: number): RGB => [c[0] * k, c[1] * k, c[2] * k];

/** Weathering pass confined to what has already been drawn: blotches, speckle, base occlusion. */
export function weather(
  ctx: Ctx,
  rng: Rng,
  w: number,
  h: number,
  opts: { dark?: RGB; light?: RGB; amount?: number; ao?: number; baseY?: number; aoHeight?: number } = {},
): void {
  const dark = opts.dark ?? PAL.stoneDark;
  const light = opts.light ?? PAL.stoneLight;
  const amount = opts.amount ?? 1;
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  const blotches = Math.round((w * h) / 900) * amount;
  for (let i = 0; i < blotches; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const r = 4 + rng() * 14;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const c = rng() < 0.5 ? dark : light;
    g.addColorStop(0, css(c, 0.16));
    g.addColorStop(1, css(c, 0));
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const specks = Math.round((w * h) / 22) * amount;
  for (let i = 0; i < specks; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const n = grainNoise.value(x * 0.08, y * 0.08);
    ctx.fillStyle = rng() < 0.55 ? css(dark, 0.22 + n * 0.2) : css(light, 0.14 + n * 0.14);
    ctx.fillRect(x, y, 1 + (rng() < 0.2 ? 1 : 0), 1);
  }
  const ao = opts.ao ?? 0.45;
  if (ao > 0) {
    const by = opts.baseY ?? h;
    const ah = opts.aoHeight ?? h * 0.3;
    const g = ctx.createLinearGradient(0, by - ah, 0, by);
    g.addColorStop(0, 'rgba(10,6,8,0)');
    g.addColorStop(1, `rgba(10,6,8,${ao})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, by - ah, w, ah + 4);
  }
  ctx.restore();
}

/** Irregular faceted mass (rock, spire). Light comes from the screen's upper left. */
export function faceted(
  ctx: Ctx,
  rng: Rng,
  ax: number,
  ay: number,
  rx: number,
  h: number,
  opts: { topScale?: number; facets?: number; base: RGB; strata?: boolean; lean?: number },
): void {
  const n = opts.facets ?? 9;
  const topScale = opts.topScale ?? 0.6;
  const lean = opts.lean ?? 0;
  const bottom: Pt[] = [];
  const top: Pt[] = [];
  const ang0 = rng() * Math.PI;
  for (let i = 0; i < n; i++) {
    const a = ang0 + (i / n) * Math.PI * 2;
    const j = 0.82 + rng() * 0.36;
    const j2 = 0.5 + rng() * 0.7;
    bottom.push([ax + Math.cos(a) * rx * j, ay + Math.sin(a) * rx * 0.5 * j]);
    const th = h * (0.62 + rng() * 0.55);
    top.push([ax + lean + Math.cos(a) * rx * topScale * j2, ay - th + Math.sin(a) * rx * 0.5 * topScale * j2]);
  }
  const faces: { idx: number; k: number }[] = [];
  for (let i = 0; i < n; i++) {
    const a = ang0 + ((i + 0.5) / n) * Math.PI * 2;
    const facing = Math.sin(a); // >0 = faces camera
    if (facing < -0.35) continue;
    const lit = -Math.cos(a) * 0.55 + 0.5 + facing * 0.12;
    faces.push({ idx: i, k: Math.min(1.1, Math.max(0.35, 0.4 + lit * 0.7)) });
  }
  // back faces first so silhouettes stay solid
  poly(ctx, top, css(shade(opts.base, 0.5)));
  for (const f of faces) {
    const i = f.idx;
    const j = (i + 1) % n;
    poly(ctx, [bottom[i], bottom[j], top[j], top[i]], css(shade(opts.base, f.k)), 'rgba(18,12,12,0.55)', 1);
    // chisel facets within each face for a hand-painted planar look
    const mid: Pt = [(bottom[i][0] + bottom[j][0] + top[i][0] + top[j][0]) / 4, (bottom[i][1] + bottom[j][1] + top[i][1] + top[j][1]) / 4];
    const split = (a: Pt, b: Pt, c: Pt, d: Pt, k: number) => poly(ctx, [a, b, c, d], css(shade(opts.base, f.k * k)));
    split(bottom[i], bottom[j], mid, [(bottom[i][0] + mid[0]) / 2, (bottom[i][1] + mid[1]) / 2], 0.9 + rng() * 0.1);
    split(top[i], top[j], [(top[j][0] + mid[0]) / 2, (top[j][1] + mid[1]) / 2], mid, 1.05 + rng() * 0.1);
  }
  poly(ctx, top, css(shade(opts.base, 1.1 + rng() * 0.08)), 'rgba(18,12,12,0.4)', 1);
  if (opts.strata) {
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    const bands = 5 + Math.floor(rng() * 4);
    for (let b = 1; b < bands; b++) {
      const yy = ay - (h * b) / bands + (rng() - 0.5) * 6;
      ctx.strokeStyle = css(PAL.stoneDark, 0.22 + rng() * 0.2);
      ctx.lineWidth = 1 + rng() * 2.5;
      ctx.beginPath();
      ctx.moveTo(ax - rx * 1.3, yy);
      for (let x = -rx * 1.3; x <= rx * 1.3; x += 6) ctx.lineTo(ax + x, yy + Math.sin(x * 0.13 + b) * 2 + x * 0.1);
      ctx.stroke();
    }
    ctx.restore();
  }
}

/** Straight-edged tapering block (walls, pylons, plinths). Footprint is in tiles around the anchor. */
export function prism(
  ctx: Ctx,
  rng: Rng,
  ax: number,
  ay: number,
  o: {
    x0: number; x1: number; y0: number; y1: number; h: number;
    base: RGB; taper?: number; courses?: number; jag?: number; cap?: boolean;
  },
): void {
  const P = iso(ax, ay);
  const t = o.taper ?? 1;
  const cx = (o.x0 + o.x1) / 2;
  const cy = (o.y0 + o.y1) / 2;
  const tx0 = cx + (o.x0 - cx) * t;
  const tx1 = cx + (o.x1 - cx) * t;
  const ty0 = cy + (o.y0 - cy) * t;
  const ty1 = cy + (o.y1 - cy) * t;
  const H = o.h;
  const right: Pt[] = [P(o.x1, o.y1, 0), P(o.x1, o.y0, 0), P(tx1, ty0, H), P(tx1, ty1, H)];
  const left: Pt[] = [P(o.x0, o.y1, 0), P(o.x1, o.y1, 0), P(tx1, ty1, H), P(tx0, ty1, H)];
  const topFace: Pt[] = [P(tx0, ty0, H), P(tx1, ty0, H), P(tx1, ty1, H), P(tx0, ty1, H)];
  poly(ctx, left, css(shade(o.base, SHADE_LEFT)));
  poly(ctx, right, css(shade(o.base, SHADE_RIGHT)));
  poly(ctx, topFace, css(shade(o.base, SHADE_TOP)));

  const face = (f: Pt[], k: number, ux: number) => {
    // f = [bottom A, bottom B, top B, top A]
    const at = (u: number, v: number): Pt => [
      f[0][0] + (f[1][0] - f[0][0]) * u + ((f[3][0] - f[0][0]) + ((f[2][0] - f[1][0]) - (f[3][0] - f[0][0])) * u) * v,
      f[0][1] + (f[1][1] - f[0][1]) * u + ((f[3][1] - f[0][1]) + ((f[2][1] - f[1][1]) - (f[3][1] - f[0][1])) * u) * v,
    ];
    const n = o.courses ?? Math.max(3, Math.round(H / 14));
    ctx.save();
    for (let c = 0; c < n; c++) {
      const v0 = c / n;
      const v1 = (c + 1) / n;
      const tone = (rng() - 0.5) * 0.14;
      poly(ctx, [at(0, v0), at(1, v0), at(1, v1), at(0, v1)], css(shade(o.base, k * (1 + tone))));
      ctx.strokeStyle = 'rgba(14,9,10,0.5)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      const a = at(0, v1);
      const b = at(1, v1);
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.stroke();
      ctx.strokeStyle = css(shade(o.base, k * 1.3), 0.35);
      ctx.beginPath();
      ctx.moveTo(a[0], a[1] + 1);
      ctx.lineTo(b[0], b[1] + 1);
      ctx.stroke();
      const blocks = Math.max(1, Math.round(ux));
      for (let bI = 0; bI < blocks; bI++) {
        const u = (bI + (c % 2 ? 0.5 : 0) + 0.15 + rng() * 0.2) / blocks;
        if (u <= 0.02 || u >= 0.98) continue;
        const p0 = at(u, v0);
        const p1 = at(u, v1);
        ctx.strokeStyle = 'rgba(14,9,10,0.4)';
        ctx.beginPath();
        ctx.moveTo(p0[0], p0[1]);
        ctx.lineTo(p1[0], p1[1]);
        ctx.stroke();
      }
    }
    ctx.restore();
  };
  face(left, SHADE_LEFT, (o.x1 - o.x0) * 2);
  face(right, SHADE_RIGHT, (o.y1 - o.y0) * 2);

  const jag = o.jag ?? 0;
  if (jag > 0) {
    // knock the top off along a broken, stepped profile
    const xs = [left[0][0], right[1][0]];
    const minX = Math.min(...xs) - 4;
    const maxX = Math.max(...xs) + 4;
    const topY = Math.min(...topFace.map((p) => p[1])) - 4;
    let level = H * (1 - jag * (0.35 + rng() * 0.3));
    const edge: Pt[] = [];
    for (let x = minX; x <= maxX; x += 3 + rng() * 5) {
      level += (rng() - 0.5) * H * jag * 0.35;
      level = Math.max(H * (1 - jag), Math.min(H * (1 - jag * 0.1), level));
      edge.push([x, ay - level + (x - ax) * 0.0]);
    }
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.moveTo(minX, topY - 8);
    for (const p of edge) ctx.lineTo(p[0], p[1]);
    ctx.lineTo(maxX, topY - 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    // broken edge highlight
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    ctx.strokeStyle = css(shade(o.base, 1.25), 0.55);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    edge.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1] + 1) : ctx.moveTo(p[0], p[1] + 1)));
    ctx.stroke();
    ctx.restore();
  }
}

export function lineAlong(ctx: Ctx, input: Pt[], widthFn: (t: number) => number, c: RGB, outline = true): void {
  // resample densely so stacked discs read as one continuous, smoothly tapering stroke
  const pts: Pt[] = [];
  for (let i = 0; i < input.length - 1; i++) {
    const a = input[i];
    const b = input[i + 1];
    const steps = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.8));
    for (let k = 0; k < steps; k++) pts.push([a[0] + ((b[0] - a[0]) * k) / steps, a[1] + ((b[1] - a[1]) * k) / steps]);
  }
  pts.push(input[input.length - 1]);
  const n = pts.length;
  if (outline) {
    ctx.fillStyle = 'rgba(18,12,12,0.75)';
    pts.forEach((p, i) => {
      ctx.beginPath();
      ctx.arc(p[0], p[1], widthFn(i / (n - 1)) + 1.4, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  ctx.fillStyle = css(c);
  pts.forEach((p, i) => {
    ctx.beginPath();
    ctx.arc(p[0], p[1], widthFn(i / (n - 1)), 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = css(shade(c, 0.62), 0.4);
  pts.forEach((p, i) => {
    const r = widthFn(i / (n - 1));
    ctx.beginPath();
    ctx.arc(p[0] + r * 0.3, p[1] + r * 0.3, r * 0.65, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = css(shade(c, 1.25), 0.55);
  pts.forEach((p, i) => {
    const r = widthFn(i / (n - 1));
    ctx.beginPath();
    ctx.arc(p[0] - r * 0.28, p[1] - r * 0.28, r * 0.35, 0, Math.PI * 2);
    ctx.fill();
  });
}

export { mix };
