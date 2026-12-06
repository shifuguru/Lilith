import { css } from './noise';
import { PAL } from './palette';
import { iso, lineAlong, makeTexture, poly, shade, weather, type Pt } from './paint';
import { tint, type Gen } from './propTypes';

export const rib = (dir: 1 | -1): Gen => (scene, key, v, seed) => {
  const w = 190;
  const h = 190;
  const ax = dir === 1 ? 30 : w - 30;
  const ay = h - 20;
  makeTexture(scene, key, w, h, ax, ay, (ctx, rng) => {
    const P = iso(ax, ay);
    const H = [110, 90, 62][v];
    const D = [1.7, 1.5, 1.0][v];
    const pts: Pt[] = [];
    const end = v === 2 ? 0.75 : 1;
    for (let k = 0; k <= 36; k++) {
      const th = (k / 36) * (Math.PI / 2) * 1.02 * end;
      pts.push(P(dir * D * (1 - Math.cos(th)), 0, H * Math.sin(th)));
    }
    lineAlong(ctx, pts, (t) => 6.5 - t * 3.8, tint(PAL.bone, rng, 0.08));
    ctx.fillStyle = css(shade(PAL.bone, 0.85));
    ctx.beginPath();
    ctx.ellipse(ax, ay - 2, 9, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(40,28,24,0.45)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 4; i++) {
      const p = pts[6 + Math.floor(rng() * 24)];
      ctx.beginPath();
      ctx.moveTo(p[0] - 2, p[1] - 2);
      ctx.lineTo(p[0] + 3, p[1] + 4);
      ctx.stroke();
    }
    weather(ctx, rng, w, h, { dark: PAL.boneDark, light: PAL.bone, ao: 0.4, baseY: ay + 6, aoHeight: 26, amount: 0.5 });
  }, seed);
};

export const vertebra: Gen = (scene, key, v, seed) => {
  const w = 80;
  const h = 80;
  const ax = w / 2;
  const ay = h - 14;
  makeTexture(scene, key, w, h, ax, ay, (ctx, rng) => {
    const r = 17 + v * 2;
    const bone = tint(PAL.bone, rng, 0.1);
    lineAlong(ctx, [[ax + 2, ay - 8], [ax + 4, ay - 22], [ax + 2, ay - 36 - v * 4]], (t) => 5 - t * 3, bone);
    ctx.fillStyle = css(shade(bone, 0.85));
    ctx.fillRect(ax - r, ay - 9, r * 2, 9);
    ctx.beginPath();
    ctx.ellipse(ax, ay, r, r * 0.5, 0, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = css(shade(bone, 1.08));
    ctx.beginPath();
    ctx.ellipse(ax, ay - 9, r, r * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = css(shade(PAL.boneDark, 0.5));
    ctx.beginPath();
    ctx.ellipse(ax, ay - 9, r * 0.38, r * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
    weather(ctx, rng, w, h, { dark: PAL.boneDark, light: PAL.bone, ao: 0.35, baseY: ay + r * 0.5, aoHeight: 20, amount: 0.5 });
  }, seed);
};

export const bone: Gen = (scene, key, v, seed) => {
  const w = 130;
  const h = 40;
  const ax = w / 2;
  const ay = h / 2 + 4;
  makeTexture(scene, key, w, h, ax, ay, (ctx, rng) => {
    const len = 30 + v * 8;
    const slope = v === 1 ? -0.5 : 0.5;
    const pts: Pt[] = [];
    for (let i = 0; i <= 12; i++) {
      const t = (i / 12) * 2 - 1;
      pts.push([ax + t * len, ay + t * len * slope * 0.5]);
    }
    lineAlong(ctx, pts, (t) => 3 + (t < 0.1 || t > 0.9 ? 2.6 : 0), tint(PAL.bone, rng, 0.1));
    weather(ctx, rng, w, h, { dark: PAL.boneDark, light: PAL.bone, ao: 0, amount: 0.3 });
  }, seed);
};

export const skull: Gen = (scene, key, _v, seed) => {
  const w = 300;
  const h = 250;
  const ax = 150;
  const ay = 200;
  makeTexture(scene, key, w, h, ax, ay, (ctx, rng) => {
    const bone = shade(PAL.bone, 0.82);
    const dark = 'rgba(18,10,12,0.92)';
    for (const s of [-1, 1]) {
      const pts: Pt[] = [];
      for (let t = 0; t <= 1.001; t += 0.05) pts.push([ax + s * (46 + Math.sin(t * 2.2) * 62 * t + 18 * t), ay - 58 - t * 96 + t * t * 20]);
      lineAlong(ctx, pts, (t) => 14 * (1 - t) + 1.5, shade(bone, 0.85));
    }
    poly(ctx, [[ax - 64, ay - 22], [ax - 6, ay - 4], [ax + 24, ay - 14], [ax + 6, ay - 52], [ax - 52, ay - 62]], css(shade(bone, 0.75)), 'rgba(18,10,12,0.7)', 2);
    const g = ctx.createRadialGradient(ax - 22, ay - 100, 8, ax, ay - 80, 84);
    g.addColorStop(0, css(shade(bone, 1.15)));
    g.addColorStop(1, css(shade(bone, 0.5)));
    ctx.fillStyle = g;
    ctx.strokeStyle = 'rgba(18,10,12,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(ax, ay - 84, 74, 56, -0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = css(shade(bone, 0.65));
    ctx.beginPath();
    ctx.ellipse(ax - 6, ay - 78, 66, 14, 0.12, 0, Math.PI * 2);
    ctx.fill();
    for (const [ex, ey, er] of [[-30, -74, 17], [24, -70, 15]] as const) {
      ctx.fillStyle = dark;
      ctx.beginPath();
      ctx.ellipse(ax + ex, ay + ey, er, er * 1.15, 0.15, 0, Math.PI * 2);
      ctx.fill();
      const glow = ctx.createRadialGradient(ax + ex, ay + ey + 2, 0, ax + ex, ay + ey + 2, er * 0.8);
      glow.addColorStop(0, 'rgba(120,34,40,0.22)');
      glow.addColorStop(1, 'rgba(160,38,48,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(ax + ex - er, ay + ey - er, er * 2, er * 2);
    }
    poly(ctx, [[ax - 56, ay - 42], [ax - 46, ay - 50], [ax - 40, ay - 38]], dark);
    for (let i = 0; i < 9; i++) {
      const tx = ax - 62 + i * 8.5;
      const ty = ay - 22 + i * 2.1;
      poly(ctx, [[tx, ty], [tx + 6, ty + 1], [tx + 3, ty + 12 + (i % 3) * 3]], css(shade(bone, 1.0)), 'rgba(18,10,12,0.6)', 1);
    }
    weather(ctx, rng, w, h, { dark: PAL.boneDark, light: PAL.bone, ao: 0.45, baseY: ay + 8, aoHeight: 50, amount: 2.2 });
  }, seed);
};
