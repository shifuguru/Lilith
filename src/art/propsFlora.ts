import { css, mix, type Rng, type RGB } from './noise';
import { PAL } from './palette';
import { lineAlong, makeTexture, shade, weather, type Ctx, type Pt } from './paint';
import { tint, type Gen } from './propTypes';

function branch(ctx: Ctx, rng: Rng, x: number, y: number, ang: number, len: number, wd: number, depth: number, col: RGB, curl: number): void {
  const pts: Pt[] = [];
  let a = ang;
  let px = x;
  let py = y;
  const steps = Math.max(4, Math.round(len / 5));
  for (let i = 0; i <= steps; i++) {
    pts.push([px, py]);
    a += curl + (rng() - 0.5) * 0.25;
    px += Math.cos(a) * (len / steps);
    py += Math.sin(a) * (len / steps);
  }
  lineAlong(ctx, pts, (t) => Math.max(0.7, wd * (1 - t * 0.7)), col);
  if (depth <= 0) return;
  const kids = depth > 2 ? 2 : 1 + (rng() < 0.7 ? 1 : 0);
  for (let k = 0; k < kids; k++) {
    const at = pts[Math.floor(pts.length * (0.45 + rng() * 0.5))] ?? pts[pts.length - 1];
    const side = k % 2 ? 1 : -1;
    branch(ctx, rng, at[0], at[1], a + side * (0.5 + rng() * 0.6), len * (0.55 + rng() * 0.2), wd * 0.6, depth - 1, col, -side * 0.05);
  }
}

export const treeDead: Gen = (scene, key, v, seed) => {
  const w = 170;
  const h = 200;
  const ax = w / 2;
  const ay = h - 14;
  makeTexture(scene, key, w, h, ax, ay, (ctx, rng) => {
    const col = tint(mix(PAL.barkLight, PAL.stoneLight, 0.3), rng, 0.1);
    for (let i = -1; i <= 1; i++) branch(ctx, rng, ax, ay - 4, -Math.PI / 2 + i * 1.1, 16, 5, 0, col, i * 0.1);
    branch(ctx, rng, ax, ay - 6, -Math.PI / 2 + (v - 1) * 0.12, 56 + v * 8, 7 - v * 0.5, 3, col, (v - 1) * 0.05);
    weather(ctx, rng, w, h, { dark: PAL.barkDark, light: PAL.bone, ao: 0.35, baseY: ay + 4, aoHeight: 40, amount: 0.6 });
  }, seed);
};

export const treeStone: Gen = (scene, key, v, seed) => {
  const w = 150;
  const h = 180;
  const ax = w / 2;
  const ay = h - 16;
  makeTexture(scene, key, w, h, ax, ay, (ctx, rng) => {
    const col = mix(PAL.stoneMid, PAL.sandMid, 0.35);
    const hh = 90 + v * 24;
    const trunk: Pt[] = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      trunk.push([ax + (rng() - 0.5) * 3 + Math.sin(t * 3 + v) * 5, ay - t * hh]);
    }
    lineAlong(ctx, trunk, (t) => 16 * (1 - t * 0.55) + 6 * Math.pow(1 - t, 6), col);
    for (let i = 0; i < 4; i++) {
      const p = trunk[4 + i * 2];
      const s = i % 2 ? 1 : -1;
      branch(ctx, rng, p[0], p[1], -Math.PI / 2 + s * (0.9 + rng() * 0.4), 24 + rng() * 14, 5, 1, col, s * 0.05);
    }
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    ctx.strokeStyle = 'rgba(30,20,20,0.3)';
    for (let i = 0; i < 14; i++) {
      const y = ay - 8 - i * 6.5;
      ctx.beginPath();
      ctx.moveTo(ax - 20, y);
      ctx.quadraticCurveTo(ax, y + 5, ax + 20, y - 1);
      ctx.stroke();
    }
    ctx.restore();
    weather(ctx, rng, w, h, { dark: PAL.stoneDark, light: PAL.sandLight, ao: 0.5, baseY: ay + 4, aoHeight: 50 });
  }, seed);
};

export const treeWeeping: Gen = (scene, key, v, seed) => {
  const w = 190;
  const h = 200;
  const ax = w / 2;
  const ay = h - 12;
  makeTexture(scene, key, w, h, ax, ay, (ctx, rng) => {
    const bark = mix(PAL.barkDark, PAL.stoneDark, 0.3);
    const trunk: Pt[] = [];
    for (let i = 0; i <= 10; i++) trunk.push([ax + Math.sin(i * 0.5 + v * 2) * 9 + i * (v ? 1.2 : -1.2), ay - i * 9]);
    lineAlong(ctx, trunk, (t) => 7 - t * 3, bark);
    const crown = trunk[10];
    for (let layer = 0; layer < 2; layer++) {
      const n = 22;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const rr = 26 + rng() * 34;
        const sx = crown[0] + Math.cos(a) * 8;
        const sy = crown[1] + Math.sin(a) * 4 - 4;
        const ex = crown[0] + Math.cos(a) * rr;
        const ey = crown[1] + 28 + rng() * 70 + Math.sin(a) * 8;
        const c = mix(PAL.mossDark, [150, 148, 120], rng() * 0.6 + layer * 0.25);
        ctx.strokeStyle = css(shade(c, 0.7 + layer * 0.3), 0.85);
        ctx.lineWidth = 1.4 + rng() * 1.6;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.bezierCurveTo(sx + Math.cos(a) * rr * 0.9, sy - 18, ex, ey - 30, ex, ey);
        ctx.stroke();
      }
    }
  }, seed);
};

export const frond: Gen = (scene, key, v, seed) => {
  const w = 130;
  const h = 110;
  const ax = w / 2;
  const ay = h - 44;
  makeTexture(scene, key, w, h, ax, ay, (ctx, rng) => {
    const n = 8 + v * 2;
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (i / (n - 1) - 0.5) * 2.6;
      const len = 40 + rng() * 22;
      const pts: Pt[] = [];
      for (let t = 0; t <= 1.001; t += 0.1) {
        pts.push([ax + Math.cos(a) * len * t, ay - 4 + Math.sin(a) * len * t * 0.9 + t * t * len * 0.55]);
      }
      const c = mix(mix(PAL.mossDark, PAL.mossLight, rng()), [112, 90, 112], v * 0.2);
      lineAlong(ctx, pts, (t) => 3.2 * (1 - t) + 0.6, c);
      const tip = pts[pts.length - 1];
      ctx.fillStyle = css([150, 96, 120], 0.8);
      ctx.beginPath();
      ctx.arc(tip[0], tip[1], 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }, seed);
};

export const bulb: Gen = (scene, key, v, seed) => {
  const w = 70;
  const h = 70;
  const ax = w / 2;
  const ay = h - 10;
  makeTexture(scene, key, w, h, ax, ay, (ctx, rng) => {
    const r = 15 + v * 3;
    const g = ctx.createRadialGradient(ax - 5, ay - r - 4, 2, ax, ay - r * 0.8, r * 1.3);
    g.addColorStop(0, css(mix(PAL.mossLight, [170, 170, 130], 0.4)));
    g.addColorStop(1, css(PAL.mossDark));
    ctx.fillStyle = g;
    ctx.strokeStyle = 'rgba(14,9,10,0.7)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(ax, ay - r * 0.8, r, r * 0.9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(20,28,20,0.5)';
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(ax, ay - r * 1.7);
      ctx.quadraticCurveTo(ax + i * r * 0.8, ay - r * 0.8, ax + i * r * 0.35, ay);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(230,220,190,0.8)';
    for (let i = 0; i < 18; i++) ctx.fillRect(ax + (rng() - 0.5) * r * 1.6, ay - r * 0.8 + (rng() - 0.5) * r * 1.6, 1, 2);
    const glow = ctx.createRadialGradient(ax, ay - r * 1.6, 0, ax, ay - r * 1.6, 6);
    glow.addColorStop(0, 'rgba(210,90,110,0.9)');
    glow.addColorStop(1, 'rgba(210,90,110,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(ax - 8, ay - r * 1.6 - 8, 16, 16);
  }, seed);
};

export const thorn: Gen = (scene, key, v, seed) => {
  const w = 70;
  const h = 56;
  const ax = w / 2;
  const ay = h - 8;
  makeTexture(scene, key, w, h, ax, ay, (ctx, rng) => {
    const col = mix(PAL.barkDark, PAL.sandDark, 0.4 + v * 0.1);
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI / 2 + (rng() - 0.5) * 2.2;
      const len = 14 + rng() * 22;
      ctx.strokeStyle = css(shade(col, 0.8 + rng() * 0.5));
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(ax + (rng() - 0.5) * 6, ay);
      ctx.quadraticCurveTo(ax + Math.cos(a) * len * 0.6, ay + Math.sin(a) * len * 0.6, ax + Math.cos(a) * len, ay + Math.sin(a) * len);
      ctx.stroke();
    }
  }, seed);
};

export const tuft: Gen = (scene, key, v, seed) => {
  const w = 44;
  const h = 40;
  const ax = w / 2;
  const ay = h - 5;
  makeTexture(scene, key, w, h, ax, ay, (ctx, rng) => {
    for (let i = 0; i < 12; i++) {
      const x = ax + (rng() - 0.5) * 14;
      const len = 12 + rng() * 14;
      const lean = (rng() - 0.5) * 18;
      ctx.strokeStyle = css(mix([120, 100, 66], [176, 156, 104], rng()), 0.9 - v * 0.1);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x, ay);
      ctx.quadraticCurveTo(x + lean * 0.3, ay - len * 0.6, x + lean, ay - len);
      ctx.stroke();
    }
  }, seed);
};

export const reed: Gen = (scene, key, v, seed) => {
  const w = 46;
  const h = 76;
  const ax = w / 2;
  const ay = h - 6;
  makeTexture(scene, key, w, h, ax, ay, (ctx, rng) => {
    for (let i = 0; i < 9; i++) {
      const x = ax + (rng() - 0.5) * 12;
      const len = 30 + rng() * 34 + v * 4;
      const lean = (rng() - 0.5) * 14;
      ctx.strokeStyle = css(mix(PAL.mossDark, [140, 140, 96], rng() * 0.8));
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(x, ay);
      ctx.quadraticCurveTo(x + lean * 0.2, ay - len * 0.6, x + lean, ay - len);
      ctx.stroke();
      if (i % 4 === 0) {
        ctx.fillStyle = css(PAL.barkDark);
        ctx.fillRect(x + lean - 1.5, ay - len - 7, 3, 8);
      }
    }
  }, seed);
};
