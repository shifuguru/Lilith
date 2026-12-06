import Phaser from 'phaser';
import { DIRECTIONS, type Direction } from '../../core/direction';

export interface CharacterAnim {
  frames: number;
  fps: number;
}

/**
 * Everything the renderer needs to know about a character. A new person or creature only supplies a `paint`
 * function (see humanoid.ts / lilith.ts); sheet building, animations and in-game sprite handling are shared.
 */
export interface CharacterSpec {
  key: string;
  /** Frame size and feet anchor, in sheet pixels (already supersampled). */
  frameW: number;
  frameH: number;
  anchor: { x: number; y: number };
  /** Sheet pixels per game pixel; sprites are drawn at 1/supersample so they stay crisp under camera zoom. */
  supersample: number;
  /** Visible height in game pixels (used for camera framing and shadow size). */
  height: number;
  anims: Record<string, CharacterAnim>;
  /** Paint one frame at the canvas origin. `i` of `n` loops seamlessly. */
  paint: (ctx: CanvasRenderingContext2D, dir: Direction, anim: string, i: number, n: number) => void;
}

export const animKey = (spec: Pick<CharacterSpec, 'key'>, anim: string, dir: Direction): string => `${spec.key}:${anim}:${dir}`;

/** Paints every direction x animation frame into one canvas texture and registers a Phaser animation for each. */
export function buildCharacterSheet(scene: Phaser.Scene, spec: CharacterSpec): void {
  const animNames = Object.keys(spec.anims);
  const cols = Math.max(...animNames.map((a) => spec.anims[a].frames));
  const rows = animNames.length * DIRECTIONS.length;
  if (scene.textures.exists(spec.key)) scene.textures.remove(spec.key);
  const tex = scene.textures.createCanvas(spec.key, cols * spec.frameW, rows * spec.frameH)!;
  const ctx = tex.getContext();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  animNames.forEach((anim, ai) => {
    const { frames, fps } = spec.anims[anim];
    DIRECTIONS.forEach((dir, di) => {
      const row = ai * DIRECTIONS.length + di;
      const names: Phaser.Types.Animations.AnimationFrame[] = [];
      for (let i = 0; i < frames; i++) {
        const name = `${anim}/${dir}/${i}`;
        const x = i * spec.frameW;
        const y = row * spec.frameH;
        ctx.save();
        ctx.beginPath();
        ctx.rect(x, y, spec.frameW, spec.frameH);
        ctx.clip();
        ctx.translate(x, y);
        spec.paint(ctx, dir, anim, i, frames);
        ctx.restore();
        grain(ctx, x, y, spec.frameW, spec.frameH);
        tex.add(name, 0, x, y, spec.frameW, spec.frameH);
        names.push({ key: spec.key, frame: name });
      }
      const key = animKey(spec, anim, dir);
      if (scene.anims.exists(key)) scene.anims.remove(key);
      scene.anims.create({ key, frames: names, frameRate: fps, repeat: -1 });
    });
  });
  tex.refresh();
}

/** Fixed (screen-space) paper grain over painted pixels: reads as canvas tooth without shimmering during animation. */
function grain(ctx: CanvasRenderingContext2D, x0: number, y0: number, w: number, h: number): void {
  const img = ctx.getImageData(x0, y0, w, h);
  const d = img.data;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (d[i + 3] === 0) continue;
      let n = Math.imul(x * 374761393 + y * 668265263, 1274126177);
      n = (n ^ (n >>> 13)) >>> 0;
      const k = 1 + ((n & 255) / 255 - 0.5) * 0.09;
      d[i] = Math.min(255, d[i] * k);
      d[i + 1] = Math.min(255, d[i + 1] * k);
      d[i + 2] = Math.min(255, d[i + 2] * k);
    }
  }
  ctx.putImageData(img, x0, y0);
}
