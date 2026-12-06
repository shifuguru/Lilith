import { css, makeRng, mix, type RGB } from '../noise';

/** Colours and proportions for one humanoid character. Reuse with different looks for future people. */
export interface HumanoidLook {
  skin: RGB;
  hair: RGB;
  hairLight: RGB;
  bodice: RGB;
  skirt: RGB;
  trim: RGB; // belt / fringe
  /** 0..1 how far the hair falls down the back (1 = mid-back). */
  hairLength?: number;
}

export interface HumanoidPose {
  /** Screen-space facing angle in radians (0 = east, +pi/2 = toward the camera). */
  angle: number;
  /** Walk-cycle phase in radians; ignored when `walk` is 0. */
  phase: number;
  /** 0 = standing, 1 = walking. */
  walk: number;
  /** Looping idle time, 0..1. */
  t: number;
}

type Pt = [number, number];
type V3 = [number, number, number];
type Box = { x0: number; y0: number; x1: number; y1: number };
interface Prim {
  d: number;
  draw: () => void;
}

const shade = (c: RGB, k: number): RGB => [c[0] * k, c[1] * k, c[2] * k];
const lit = (c: RGB): RGB => mix(shade(c, 1.12), [230, 200, 150], 0.06);

/**
 * Paints one frame of a humanoid as layered brush shapes. The body is a small 3D rig (r = right, f = forward,
 * z = up, in units where the figure is ~1 tall) projected with the game's 2:1 ground, so all eight facings and the
 * walk cycle come from the same code. `S` = pixels per unit; (ox, oy) = ground point under the feet.
 * Shapes are depth-sorted by ground depth, then painted with outline, light-to-shade gradient and brush dabs.
 */
export function paintHumanoid(ctx: CanvasRenderingContext2D, look: HumanoidLook, pose: HumanoidPose, ox: number, oy: number, S: number): void {
  const u = S / 168; // brush-size scale
  const fx = Math.cos(pose.angle);
  const fy = Math.sin(pose.angle);
  const rx = -fy;
  const ry = fx;
  const m = pose.walk;
  const phi = pose.phase;
  const breath = Math.sin(pose.t * Math.PI * 2);

  /** Ground-plane depth (bigger = nearer the camera) and screen point of a body-space point. */
  const gy = (r: number, f: number): number => r * ry + f * fy;
  const P = (r: number, f: number, z: number): Pt => [ox + (r * rx + f * fx) * S, oy + gy(r, f) * 0.5 * S - z * S];

  // Loose parts (hair tips, hem) drift against the direction of travel and lag the stride; idle gets a light breeze.
  const swayF = -0.035 * m + 0.02 * m * Math.sin(phi * 2 - 0.9) + 0.007 * breath;
  const swayR = 0.014 * m * Math.sin(phi - 0.6) + 0.014 * Math.sin(pose.t * Math.PI * 2 + 0.7);
  const bob = 0.012 * m * Math.cos(phi * 2) + 0.004 * breath * (1 - m);
  const lean = 0.02 * m;

  const prims: Prim[] = [];
  const add = (d: number, draw: () => void): void => void prims.push({ d, draw });

  const brush = (path: Path2D, b: Box, col: RGB, seed: number, outline = 1.1 * u): void => {
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineWidth = outline * 2;
    ctx.strokeStyle = css(shade(col, 0.38), 0.7);
    ctx.stroke(path);
    const g = ctx.createLinearGradient(b.x0, 0, b.x1, 0);
    g.addColorStop(0, css(lit(col)));
    g.addColorStop(1, css(shade(col, 0.72)));
    ctx.fillStyle = g;
    ctx.fill(path);
    ctx.clip(path);
    const rng = makeRng(seed);
    const n = Math.min(90, Math.round(((b.x1 - b.x0) * (b.y1 - b.y0)) / (55 * u * u)));
    for (let i = 0; i < n; i++) {
      const x = b.x0 + (b.x1 - b.x0) * rng();
      const y = b.y0 + (b.y1 - b.y0) * rng();
      const len = (5 + rng() * 9) * u;
      const a = -Math.PI / 2 + (rng() - 0.5) * 0.9;
      ctx.strokeStyle = css(mix(col, rng() < 0.5 ? [235, 205, 160] : [30, 20, 20], 0.35), 0.1 + rng() * 0.14);
      ctx.lineWidth = (1.6 + rng() * 1.8) * u;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
      ctx.stroke();
    }
    // soft occlusion where the form turns away from the light
    const rim = ctx.createLinearGradient(b.x0, 0, b.x1, 0);
    rim.addColorStop(0.6, 'rgba(20,10,14,0)');
    rim.addColorStop(1, 'rgba(20,10,14,0.22)');
    ctx.fillStyle = rim;
    ctx.fillRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0);
    ctx.restore();
  };

  const boxOf = (pts: Pt[], pad = 0): Box => ({
    x0: Math.min(...pts.map((p) => p[0])) - pad,
    y0: Math.min(...pts.map((p) => p[1])) - pad,
    x1: Math.max(...pts.map((p) => p[0])) + pad,
    y1: Math.max(...pts.map((p) => p[1])) + pad,
  });

  const limb = (a: V3, b: V3, wa: number, wb: number, col: RGB, seed: number, bias: number): void => {
    const pa = P(...a);
    const pb = P(...b);
    const ra = wa * S * 0.5;
    const rb = wb * S * 0.5;
    const ang = Math.atan2(pb[1] - pa[1], pb[0] - pa[0]);
    const path = new Path2D();
    path.arc(pa[0], pa[1], ra, ang + Math.PI / 2, ang + (3 * Math.PI) / 2);
    path.arc(pb[0], pb[1], rb, ang - Math.PI / 2, ang + Math.PI / 2);
    path.closePath();
    const bx = boxOf([pa, pb], Math.max(ra, rb));
    add((gy(a[0], a[1]) + gy(b[0], b[1])) / 2 + bias, () => brush(path, bx, col, seed));
  };

  const hull = (pts: Pt[]): Pt[] => {
    const s = [...pts].sort((p, q) => p[0] - q[0] || p[1] - q[1]);
    const cross = (o: Pt, a: Pt, b: Pt): number => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const half = (arr: Pt[]): Pt[] => {
      const h: Pt[] = [];
      for (const p of arr) {
        while (h.length >= 2 && cross(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop();
        h.push(p);
      }
      h.pop();
      return h;
    };
    return [...half(s), ...half([...s].reverse())];
  };

  /** A tapered, elliptical garment from (zTop, rTop) to (zBot, rBot), optionally swaying, with an optional ragged hem. */
  const ring = (zTop: number, rTop: Pt, zBot: number, rBot: Pt, col: RGB, seed: number, depth: number, swing = 0, ragged = 0): void => {
    const pts: Pt[] = [];
    const N = 18;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2;
      pts.push(P(Math.cos(a) * rTop[0], Math.sin(a) * rTop[1] + lean * 0.6, zTop + bob));
      const jag = ragged * Math.sin(a * 4 + seed) + ragged * 0.6 * Math.sin(a * 7 + seed * 2);
      pts.push(P(Math.cos(a) * rBot[0] + swayR * swing, Math.sin(a) * rBot[1] + swayF * swing, zBot + jag + bob));
    }
    const h = hull(pts);
    const path = new Path2D();
    h.forEach((p, i) => (i ? path.lineTo(p[0], p[1]) : path.moveTo(p[0], p[1])));
    path.closePath();
    add(depth, () => brush(path, boxOf(h), col, seed));
  };

  const hairStrand = (p0: V3, p1: V3, p2: V3, w0: number, w1: number, depthBias: number, light: number): void => {
    const N = 14;
    const pts: { p: Pt; w: number }[] = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const k0 = (1 - t) * (1 - t);
      const k1 = 2 * t * (1 - t);
      const k2 = t * t;
      pts.push({
        p: P(k0 * p0[0] + k1 * p1[0] + k2 * p2[0], k0 * p0[1] + k1 * p1[1] + k2 * p2[1], k0 * p0[2] + k1 * p1[2] + k2 * p2[2]),
        w: ((1 - t) * w0 + t * w1) * S * 0.5,
      });
    }
    const midR = p1[0] * 0.5 + p0[0] * 0.25 + p2[0] * 0.25;
    const midF = p1[1] * 0.5 + p0[1] * 0.25 + p2[1] * 0.25;
    add(gy(midR, midF) + depthBias, () => {
      const seg = (i: number, extra: number): void => {
        ctx.lineWidth = (pts[i].w + pts[i + 1].w) + extra;
        ctx.beginPath();
        ctx.moveTo(pts[i].p[0], pts[i].p[1]);
        ctx.lineTo(pts[i + 1].p[0], pts[i + 1].p[1]);
        ctx.stroke();
      };
      ctx.strokeStyle = css(shade(look.hair, 0.45), 0.8);
      for (let i = 0; i < N; i++) seg(i, 2.2 * u);
      for (let i = 0; i < N; i++) {
        ctx.strokeStyle = css(mix(look.hair, look.hairLight, light * 0.5 * (1 - i / N)));
        seg(i, 0);
      }
      // one soft sheen along the lit side of the strand
      ctx.strokeStyle = css(look.hairLight, 0.18 + 0.25 * light);
      ctx.lineWidth = Math.max(1, pts[2].w * 0.5);
      ctx.beginPath();
      pts.slice(1, N - 2).forEach(({ p, w }, i) => (i ? ctx.lineTo(p[0] - w * 0.3, p[1]) : ctx.moveTo(p[0] - w * 0.3, p[1])));
      ctx.stroke();
    });
  };

  // ---------- legs & feet (always behind the skirt, ahead of nothing) ----------
  const skin = look.skin;
  for (const s of [-1, 1]) {
    const cyc = phi + (s > 0 ? 0 : Math.PI);
    const lift = Math.max(0, Math.cos(cyc)) * 0.055 * m;
    const hip: V3 = [s * 0.055, 0, 0.5 + bob];
    const ankle: V3 = [s * 0.055, Math.sin(cyc) * 0.2 * m, 0.045 + lift];
    const knee: V3 = [s * 0.055, (hip[1] + ankle[1]) / 2 + 0.035 * m + lift * 0.8, (hip[2] + ankle[2]) / 2 + 0.01];
    const toe: V3 = [s * 0.055, ankle[1] + 0.085, 0.012 + lift * 0.6];
    limb(hip, knee, 0.09, 0.068, skin, 11 + s, -0.1);
    limb(knee, ankle, 0.068, 0.046, skin, 13 + s, -0.1);
    limb(ankle, toe, 0.05, 0.04, shade(skin, 0.95), 17 + s, -0.1);
  }

  // ---------- torso & garments ----------
  ring(0.8, [0.118, 0.07], 0.55, [0.088, 0.062], skin, 21, 0);
  ring(0.8, [0.126, 0.076], 0.66, [0.1, 0.068], look.bodice, 23, 0.002);
  ring(0.585, [0.1, 0.068], 0.55, [0.106, 0.072], look.trim, 25, 0.003);
  ring(0.57, [0.106, 0.072], 0.3, [0.16, 0.125], look.skirt, 27, 0.05, 1, 0.022);
  add(0.051, () => {
    const rng = makeRng(31);
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2;
      const r = Math.cos(a) * 0.16;
      const f = Math.sin(a) * 0.125;
      if (gy(r, f) < -0.01) continue; // only the near half of the hem
      const jag = 0.022 * Math.sin(a * 4 + 27) + 0.013 * Math.sin(a * 7 + 54);
      const a0 = P(r + swayR, f + swayF, 0.3 + jag + bob);
      const a1 = P(r + swayR * 1.4, f + swayF * 1.4, 0.3 + jag - 0.03 - rng() * 0.025 + bob);
      ctx.strokeStyle = css(shade(look.trim, 0.55 + rng() * 0.2), 0.9);
      ctx.lineWidth = 2.2 * u;
      ctx.beginPath();
      ctx.moveTo(a0[0], a0[1]);
      ctx.lineTo(a1[0], a1[1]);
      ctx.stroke();
    }
  });

  // ---------- arms ----------
  for (const s of [-1, 1]) {
    const sw = -Math.sin(phi + (s > 0 ? 0 : Math.PI)) * m;
    const shoulder: V3 = [s * 0.135, lean, 0.775 + bob];
    const hand: V3 = [s * (0.165 - 0.01 * m), 0.015 + sw * 0.13 + 0.01 * breath * (1 - m) * s, 0.5 + 0.03 * Math.abs(sw) + bob];
    const elbow: V3 = [s * 0.16, (shoulder[1] + hand[1]) / 2 + 0.025 * m, 0.64 + bob];
    limb(shoulder, elbow, 0.062, 0.05, skin, 41 + s, 0.06);
    limb(elbow, hand, 0.05, 0.04, skin, 43 + s, 0.06);
  }

  // ---------- neck, head, face ----------
  limb([0, lean * 0.5, 0.79 + bob], [0, lean, 0.87 + bob], 0.048, 0.042, shade(skin, 0.92), 51, 0.001);
  const hcp = P(0, lean, 0.925 + bob);
  const capR: Pt = [0.064 * S, 0.072 * S];
  add(0.004, () => {
    const path = new Path2D();
    path.ellipse(hcp[0], hcp[1], capR[0], capR[1], 0, 0, Math.PI * 2);
    brush(path, { x0: hcp[0] - capR[0], y0: hcp[1] - capR[1], x1: hcp[0] + capR[0], y1: hcp[1] + capR[1] }, look.hair, 53, 1.4 * u);
  });
  const fc = P(0, lean + 0.03, 0.918 + bob);
  const faceR: Pt = [0.05 * S, 0.058 * S];
  add(0.029 + fy * 0.03, () => {
    const path = new Path2D();
    path.ellipse(fc[0], fc[1], faceR[0], faceR[1], 0, 0, Math.PI * 2);
    brush(path, { x0: fc[0] - faceR[0], y0: fc[1] - faceR[1], x1: fc[0] + faceR[0], y1: fc[1] + faceR[1] }, shade(skin, 1.02), 55, 1.2 * u);
    for (const s of [-1, 1]) {
      if (gy(s * 0.022, 0.05) <= 0) continue; // eye is on the far side of the head
      const e = P(s * 0.024, lean + 0.05, 0.93 + bob);
      ctx.fillStyle = css([34, 22, 22], 0.92);
      ctx.beginPath();
      ctx.ellipse(e[0], e[1], 0.0105 * S, 0.0062 * S, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = css(look.hair, 0.8);
      ctx.lineWidth = 1.5 * u;
      ctx.beginPath();
      ctx.moveTo(e[0] - 0.012 * S, e[1] - 0.012 * S);
      ctx.lineTo(e[0] + 0.012 * S, e[1] - 0.015 * S);
      ctx.stroke();
    }
    if (fy > -0.2) {
      const nose = P(0, lean + 0.058, 0.905 + bob);
      const mouth = P(0, lean + 0.05, 0.882 + bob);
      ctx.strokeStyle = css(shade(skin, 0.7), 0.5);
      ctx.lineWidth = 1.4 * u;
      ctx.beginPath();
      ctx.moveTo(nose[0], nose[1] - 0.012 * S);
      ctx.lineTo(nose[0] + 0.004 * S, nose[1] + 0.004 * S);
      ctx.stroke();
      ctx.strokeStyle = css([140, 70, 66], 0.75);
      ctx.lineWidth = 1.8 * u;
      ctx.beginPath();
      ctx.moveTo(mouth[0] - 0.011 * S, mouth[1]);
      ctx.lineTo(mouth[0] + 0.011 * S, mouth[1]);
      ctx.stroke();
    }
  });

  // ---------- hair: strands fall down the back; two locks frame the face ----------
  const len = look.hairLength ?? 1;
  const N = 13;
  for (let i = 0; i < N; i++) {
    const k = (i - (N - 1) / 2) / ((N - 1) / 2);
    const tipZ = 0.52 - 0.14 * len + 0.07 * Math.abs(k) + 0.02 * Math.sin(i * 2.3);
    hairStrand(
      [0.052 * k, lean - 0.03, 0.97 + bob],
      [0.12 * k + swayR * 0.3, lean - 0.095 + swayF * 0.35, 0.76 + bob],
      [0.1 * k + 0.02 * Math.sin(i * 1.9) + swayR * (0.9 + 0.3 * Math.sin(i)), -0.07 - 0.02 * Math.abs(k) + swayF * (1 + 0.15 * Math.cos(i * 1.7)), tipZ + 0.03 * m + bob],
      0.06,
      0.022,
      -0.005 * k * k,
      0.5 - 0.5 * k,
    );
  }
  for (const s of [-1, 1]) {
    hairStrand([s * 0.058, lean, 0.95 + bob], [s * 0.085, lean + 0.02 + swayF * 0.2, 0.8 + bob], [s * 0.09 + swayR * 0.4, lean + 0.03 + swayF * 0.4, 0.64 + bob], 0.026, 0.014, 0.02, 0.6);
  }

  prims.sort((a, b) => a.d - b.d);
  for (const p of prims) p.draw();
}
