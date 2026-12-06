import Phaser from 'phaser';
import { Noise, smoothstep } from './noise';
import { PAL } from './palette';

export const FX = {
  shadow: 'fx-shadow',
  glow: 'fx-glow',
  dust: 'fx-dust',
  mist: 'fx-mist',
  cloud: 'fx-cloud',
  glint: 'fx-glint',
  fog: 'fx-fog',
} as const;

function canvas(scene: Phaser.Scene, key: string, w: number, h: number) {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const tex = scene.textures.createCanvas(key, w, h)!;
  return { tex, ctx: tex.getContext() };
}

function radial(ctx: CanvasRenderingContext2D, w: number, h: number, rgb: string, a: number, hardness = 0.35): void {
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.scale(1, h / w);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, w / 2);
  g.addColorStop(0, `rgba(${rgb},${a})`);
  g.addColorStop(hardness, `rgba(${rgb},${a * 0.6})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(-w / 2, -w / 2, w, w);
  ctx.restore();
}

/** Soft sprites reused by shadows, lights, dust, mist and the screen-space haze. */
export function generateFxTextures(scene: Phaser.Scene): void {
  let c = canvas(scene, FX.shadow, 128, 64);
  radial(c.ctx, 128, 64, '8,5,8', 0.7, 0.4);
  c.tex.refresh();

  c = canvas(scene, FX.glow, 128, 128);
  radial(c.ctx, 128, 128, '255,255,255', 1, 0.2);
  c.tex.refresh();

  c = canvas(scene, FX.dust, 8, 8);
  radial(c.ctx, 8, 8, '230,205,165', 1, 0.3);
  c.tex.refresh();

  c = canvas(scene, FX.glint, 28, 8);
  radial(c.ctx, 28, 8, '210,235,230', 1, 0.15);
  c.tex.refresh();

  const n = new Noise(4242);
  for (const [key, w, h, rgb, amp] of [[FX.mist, 256, 128, [150, 128, 112], 0.5], [FX.cloud, 512, 256, [8, 6, 10], 0.9]] as const) {
    c = canvas(scene, key, w, h);
    const img = c.ctx.createImageData(w, h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const dx = (x / w - 0.5) * 2;
        const dy = (y / h - 0.5) * 2;
        const edge = 1 - smoothstep(0.35, 1, Math.hypot(dx, dy));
        const a = edge * smoothstep(0.3, 0.8, n.fbm(x * 0.02 + (key === FX.cloud ? 30 : 0), y * 0.03, 4)) * amp;
        const o = (y * w + x) * 4;
        img.data[o] = rgb[0]; img.data[o + 1] = rgb[1]; img.data[o + 2] = rgb[2]; img.data[o + 3] = a * 255;
      }
    }
    c.ctx.putImageData(img, 0, 0);
    c.tex.refresh();
  }

  // Screen overlay: horizon haze fading from the top, plus a soft vignette. Stretched to the viewport.
  const fw = 128;
  const fh = 128;
  c = canvas(scene, FX.fog, fw, fh);
  const img = c.ctx.createImageData(fw, fh);
  const haze = [66, 48, 46];
  for (let y = 0; y < fh; y++) {
    for (let x = 0; x < fw; x++) {
      const u = x / (fw - 1);
      const v = y / (fh - 1);
      const top = Math.pow(1 - smoothstep(0, 0.55, v), 1.6) * 0.42;
      const vig = smoothstep(0.35, 1.0, Math.hypot((u - 0.5) * 1.5, (v - 0.55) * 1.6)) * 0.55;
      const a = Math.min(0.7, top + vig);
      const o = (y * fw + x) * 4;
      const k = Math.min(1, vig / Math.max(a, 0.001));
      img.data[o] = haze[0] * (1 - k) + PAL.bg[0] * k;
      img.data[o + 1] = haze[1] * (1 - k) + PAL.bg[1] * k;
      img.data[o + 2] = haze[2] * (1 - k) + PAL.bg[2] * k;
      img.data[o + 3] = a * 255;
    }
  }
  c.ctx.putImageData(img, 0, 0);
  c.tex.refresh();
}
