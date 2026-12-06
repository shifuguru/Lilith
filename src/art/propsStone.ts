import { css, mix } from './noise';
import { PAL } from './palette';
import { SHADE_LEFT, SHADE_RIGHT, faceted, iso, makeTexture, poly, prism, shade, weather, type Pt } from './paint';
import { tint, type Gen } from './propTypes';

export const rock: Gen = (scene, key, v, seed) => {
  const rx = [20, 30, 38, 58][v];
  const h = [18, 30, 40, 64][v];
  const w = rx * 3 + 16;
  const ht = h + rx + 20;
  const ax = w / 2;
  const ay = ht - rx * 0.5 - 6;
  makeTexture(scene, key, w, ht, ax, ay, (ctx, rng) => {
    faceted(ctx, rng, ax, ay, rx, h, {
      base: tint(mix(PAL.stoneMid, PAL.sandDark, 0.25 + rng() * 0.3), rng),
      topScale: 0.3 + rng() * 0.3,
      facets: 8 + (v > 1 ? 3 : 0),
      lean: (rng() - 0.5) * 8,
    });
    weather(ctx, rng, w, ht, { ao: 0.5, baseY: ay + rx * 0.5, aoHeight: h * 0.5 });
  }, seed);
};

export const spire: Gen = (scene, key, v, seed) => {
  const rx = [44, 52, 40][v];
  const h = [190, 150, 230][v];
  const w = rx * 3 + 20;
  const ht = h + rx + 24;
  const ax = w / 2;
  const ay = ht - rx * 0.5 - 8;
  makeTexture(scene, key, w, ht, ax, ay, (ctx, rng) => {
    faceted(ctx, rng, ax, ay, rx, h, {
      base: mix(PAL.stoneMid, PAL.ashLight, 0.35),
      topScale: 0.38 + v * 0.05,
      facets: 11,
      strata: true,
      lean: (rng() - 0.5) * 14,
    });
    weather(ctx, rng, w, ht, { ao: 0.55, baseY: ay + rx * 0.5, aoHeight: h * 0.35, amount: 1.2 });
    // wind-blown sand piled against the base
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    const g = ctx.createLinearGradient(0, ay - 26, 0, ay + 6);
    g.addColorStop(0, 'rgba(150,126,98,0)');
    g.addColorStop(1, 'rgba(150,126,98,0.35)');
    ctx.fillStyle = g;
    ctx.fillRect(0, ay - 26, w, 36);
    ctx.restore();
  }, seed);
};

export const wall = (axisX: boolean): Gen => (scene, key, v, seed) => {
  const w = 120;
  const h = 130;
  const ax = w / 2;
  const ay = h - 38;
  const H = [58, 66, 46][v];
  makeTexture(scene, key, w, h, ax, ay, (ctx, rng) => {
    const a = axisX ? { x0: -0.5, x1: 0.5, y0: -0.17, y1: 0.17 } : { x0: -0.17, x1: 0.17, y0: -0.5, y1: 0.5 };
    prism(ctx, rng, ax, ay, { ...a, h: H, base: mix(PAL.stoneMid, PAL.sandDark, 0.2), jag: [0, 0.45, 0.8][v], courses: 4 });
    weather(ctx, rng, w, h, { ao: 0.5, baseY: ay + 8, aoHeight: 26 });
  }, seed);
};

export const column: Gen = (scene, key, v, seed) => {
  const w = 64;
  const h = 150;
  const ax = w / 2;
  const ay = h - 20;
  const H = [96, 70, 26][v];
  makeTexture(scene, key, w, h, ax, ay, (ctx, rng) => {
    const rx = 12;
    const ry = 6;
    const base = mix(PAL.stoneLight, PAL.sandMid, 0.25);
    prism(ctx, rng, ax, ay, { x0: -0.3, x1: 0.3, y0: -0.3, y1: 0.3, h: 7, base: shade(base, 0.9), courses: 1 });
    const g = ctx.createLinearGradient(ax - rx, 0, ax + rx, 0);
    g.addColorStop(0, css(shade(base, 1.05)));
    g.addColorStop(0.45, css(shade(base, 0.85)));
    g.addColorStop(1, css(shade(base, 0.45)));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(ax - rx, ay - 6);
    ctx.lineTo(ax - rx, ay - H);
    ctx.lineTo(ax + rx, ay - H);
    ctx.lineTo(ax + rx, ay - 6);
    ctx.ellipse(ax, ay - 6, rx, ry, 0, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(14,9,10,0.35)';
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(ax + i * 3.4, ay - 6 + ry * Math.sqrt(Math.max(0, 1 - ((i * 3.4) / rx) ** 2)));
      ctx.lineTo(ax + i * 3.4, ay - H);
      ctx.stroke();
    }
    if (v === 0) {
      ctx.fillStyle = css(shade(base, 1.1));
      ctx.beginPath();
      ctx.ellipse(ax, ay - H, rx + 3, ry + 1.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = css(shade(base, 0.5));
      ctx.beginPath();
      ctx.ellipse(ax, ay - H + 1, rx - 3, ry - 2, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const edge: Pt[] = [];
      for (let x = -rx; x <= rx; x += 3) edge.push([ax + x, ay - H - 2 - rng() * 10 * (v === 1 ? 1 : 0.4)]);
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      ctx.moveTo(ax - rx - 4, ay - H - 40);
      edge.forEach((p) => ctx.lineTo(p[0], p[1]));
      ctx.lineTo(ax + rx + 4, ay - H - 40);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = css(shade(base, 1.15), 0.7);
      ctx.beginPath();
      ctx.ellipse(ax, ay - H + 2, rx - 1, ry - 1, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    weather(ctx, rng, w, h, { ao: 0.5, baseY: ay + 8, aoHeight: 24 });
  }, seed);
};

export const pylon: Gen = (scene, key, v, seed) => {
  const w = 150;
  const h = 260;
  const ax = w / 2;
  const ay = h - 44;
  makeTexture(scene, key, w, h, ax, ay, (ctx, rng) => {
    const base = mix(PAL.stoneMid, PAL.ashLight, 0.3);
    prism(ctx, rng, ax, ay, { x0: -0.55, x1: 0.55, y0: -0.55, y1: 0.55, h: 22, base: shade(base, 0.95), courses: 2 });
    prism(ctx, rng, ax, ay - 22, { x0: -0.45, x1: 0.45, y0: -0.45, y1: 0.45, h: 150 - v * 30, base, taper: 0.88, courses: 9, jag: v ? 0.55 : 0.25 });
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    ctx.strokeStyle = css(PAL.rust, 0.55);
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const y = ay - 64 - i * 9;
      ctx.beginPath();
      ctx.moveTo(ax - 28, y + 14 + (i % 2) * 2);
      ctx.lineTo(ax - 20, y + 9);
      ctx.lineTo(ax - 12, y + 17);
      ctx.stroke();
    }
    ctx.restore();
    weather(ctx, rng, w, h, { ao: 0.5, baseY: ay + 14, aoHeight: 50, amount: 1.2 });
  }, seed);
};

export const obelisk: Gen = (scene, key, _v, seed) => {
  const w = 110;
  const h = 220;
  const ax = w / 2;
  const ay = h - 36;
  makeTexture(scene, key, w, h, ax, ay, (ctx, rng) => {
    const base = mix(PAL.ashDark, PAL.stoneDark, 0.5);
    prism(ctx, rng, ax, ay, { x0: -0.45, x1: 0.45, y0: -0.45, y1: 0.45, h: 16, base: PAL.stoneMid, courses: 1 });
    prism(ctx, rng, ax, ay - 16, { x0: -0.3, x1: 0.3, y0: -0.3, y1: 0.3, h: 104, base, taper: 0.8, courses: 6 });
    const P = iso(ax, ay - 120);
    const s = 0.24;
    const apex = P(0, 0, 30);
    poly(ctx, [P(-s, s, 0), P(s, s, 0), apex], css(shade(base, SHADE_LEFT)));
    poly(ctx, [P(s, s, 0), P(s, -s, 0), apex], css(shade(base, SHADE_RIGHT)));
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    ctx.lineWidth = 2;
    for (let i = 0; i < 7; i++) {
      const y = ay - 36 - i * 13;
      ctx.strokeStyle = css([200, 60, 66], 0.8);
      ctx.beginPath();
      ctx.moveTo(ax - 17, y + 10);
      ctx.lineTo(ax - 10, y + 5 + (i % 3) * 2);
      ctx.lineTo(ax - 4, y + 12);
      ctx.moveTo(ax - 10, y + 5);
      ctx.lineTo(ax - 10, y + 15);
      ctx.stroke();
    }
    ctx.restore();
    weather(ctx, rng, w, h, { ao: 0.5, baseY: ay + 8, aoHeight: 30, amount: 0.7 });
  }, seed);
};

export const rubble: Gen = (scene, key, v, seed) => {
  const w = 70;
  const h = 44;
  const ax = w / 2;
  const ay = h - 12;
  makeTexture(scene, key, w, h, ax, ay, (ctx, rng) => {
    const n = 4 + v * 2;
    for (let i = 0; i < n; i++) {
      const rx = 6 + rng() * 9;
      faceted(ctx, rng, ax + (rng() - 0.5) * 34, ay + (rng() - 0.5) * 10, rx, 5 + rng() * 9, {
        base: tint(mix(PAL.stoneMid, PAL.sandDark, rng() * 0.5), rng),
        facets: 6,
        topScale: 0.7,
      });
    }
    weather(ctx, rng, w, h, { ao: 0.25, amount: 0.5 });
  }, seed);
};

export const pebble: Gen = (scene, key, v, seed) => {
  makeTexture(scene, key, 40, 20, 20, 10, (ctx, rng) => {
    for (let i = 0; i < 2 + v; i++) {
      const x = 8 + rng() * 24;
      const y = 6 + rng() * 8;
      const r = 1.6 + rng() * 2.6;
      ctx.fillStyle = 'rgba(20,14,14,0.35)';
      ctx.beginPath();
      ctx.ellipse(x + 1.5, y + 1, r + 0.8, r * 0.55 + 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = css(tint(mix(PAL.stoneMid, PAL.sandDark, rng() * 0.6), rng, 0.3));
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(230,214,180,0.25)';
      ctx.fillRect(x - r * 0.5, y - r * 0.4, r * 0.8, 1);
    }
  }, seed);
};

export const ripple: Gen = (scene, key, v, seed) => {
  const w = 110;
  const h = 34;
  makeTexture(scene, key, w, h, w / 2, h / 2, (ctx, rng) => {
    for (let i = 0; i < 2 + v; i++) {
      const y0 = 8 + i * 7 + rng() * 3;
      const len = 40 + rng() * 50;
      const x0 = (w - len) / 2;
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(36,26,24,0.16)';
      ctx.beginPath();
      for (let x = 0; x <= len; x += 4) ctx.lineTo(x0 + x, y0 + Math.sin(x * 0.12 + i) * 1.5);
      ctx.stroke();
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(214,190,150,0.16)';
      ctx.beginPath();
      for (let x = 0; x <= len; x += 4) ctx.lineTo(x0 + x, y0 - 2 + Math.sin(x * 0.12 + i) * 1.5);
      ctx.stroke();
    }
  }, seed);
};

export const crack: Gen = (scene, key, _v, seed) => {
  const w = 90;
  const h = 40;
  makeTexture(scene, key, w, h, w / 2, h / 2, (ctx, rng) => {
    ctx.strokeStyle = 'rgba(24,16,16,0.55)';
    for (let b = 0; b < 3; b++) {
      let x = 10 + rng() * 20;
      let y = 12 + rng() * 14;
      ctx.lineWidth = 1.5 - b * 0.3;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let i = 0; i < 8; i++) {
        x += 6 + rng() * 6;
        y += (rng() - 0.5) * 8;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }, seed);
};
