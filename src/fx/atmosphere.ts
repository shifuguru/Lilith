import Phaser from 'phaser';
import { FX } from '../art/fxTextures';
import type { AreaDef } from '../world/areas/areaTypes';
import type { Level } from '../world/level';
import { gridToScreen } from '../iso/projection';

interface Drifter {
  s: Phaser.GameObjects.Image;
  vx: number;
  vy: number;
  phase: number;
}

const DUST_COUNT = 56; // few, tiny sprites: cheap enough for phones
const WIND = { x: 22, y: 5 }; // px/s, blowing toward the lower right

/** Drifting dust, ground mist, moving cloud shadows, pulsing landmark light and water glints. */
export class Atmosphere {
  private dust: Drifter[] = [];
  private mist: Drifter[] = [];
  private clouds: Drifter[] = [];
  private glints: { s: Phaser.GameObjects.Image; phase: number; base: number }[] = [];
  private lights: { s: Phaser.GameObjects.Image; base: number; pulse: number; phase: number }[] = [];
  private readonly bounds: Phaser.Geom.Rectangle;
  private primed = false;

  constructor(private readonly scene: Phaser.Scene, area: AreaDef, level: Level) {
    const rnd = Phaser.Math.RND;
    rnd.sow([String(area.seed)]);
    const tl = gridToScreen(0, level.height);
    const tr = gridToScreen(level.width, 0);
    const bottom = gridToScreen(level.width, level.height);
    this.bounds = new Phaser.Geom.Rectangle(tl.x, 0, tr.x - tl.x, bottom.y);

    for (let i = 0; i < DUST_COUNT; i++) {
      const s = scene.add.image(0, 0, FX.dust).setDepth(900).setAlpha(0.15 + rnd.frac() * 0.3).setScale(0.5 + rnd.frac() * 0.9);
      this.dust.push({ s, vx: WIND.x * (0.6 + rnd.frac()), vy: WIND.y * (0.5 + rnd.frac()), phase: rnd.frac() * 6.28 });
    }
    for (let i = 0; i < 14; i++) {
      const s = scene.add
        .image(this.bounds.x + rnd.frac() * this.bounds.width, rnd.frac() * this.bounds.height, FX.mist)
        .setDepth(850)
        .setAlpha(0.1 + rnd.frac() * 0.1)
        .setScale(2 + rnd.frac() * 2.5);
      this.mist.push({ s, vx: 5 + rnd.frac() * 6, vy: 1, phase: 0 });
    }
    for (let i = 0; i < 5; i++) {
      const s = scene.add
        .image(this.bounds.x + rnd.frac() * this.bounds.width, this.bounds.height * (0.25 + rnd.frac() * 0.5), FX.cloud)
        .setDepth(-8000)
        .setAlpha(0.08)
        .setScale(2 + rnd.frac() * 1.5, 1.4 + rnd.frac() * 0.6);
      this.clouds.push({ s, vx: 9 + rnd.frac() * 6, vy: 2, phase: 0 });
    }

    for (const l of area.lights) {
      const p = gridToScreen(l.x, l.y);
      const s = scene.add
        .image(p.x, p.y - l.z, FX.glow)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(901)
        .setScale((l.r * 2) / 128)
        .setTint(Phaser.Display.Color.GetColor(l.color[0], l.color[1], l.color[2]))
        .setAlpha(0.28);
      this.lights.push({ s, base: 0.28, pulse: l.pulse ?? 0.2, phase: rnd.frac() * 6 });
    }

    // water glints scattered over pool tiles
    for (let ty = 0; ty < level.height; ty++) {
      for (let tx = 0; tx < level.width; tx++) {
        if (level.terrain[ty][tx] !== 'w' || rnd.frac() > 0.55) continue;
        const p = gridToScreen(tx + 0.2 + rnd.frac() * 0.6, ty + 0.2 + rnd.frac() * 0.6);
        const s = scene.add.image(p.x, p.y, FX.glint).setBlendMode(Phaser.BlendModes.ADD).setDepth(-9500).setScale(0.8 + rnd.frac());
        this.glints.push({ s, phase: rnd.frac() * 6, base: 0.5 + rnd.frac() * 0.4 });
      }
    }
  }

  /** Scale a landmark light's brightness (1 = authored). Used by world responses to identity. */
  setLightBoost(index: number, mult: number): void {
    const l = this.lights[index];
    if (l) l.base = 0.28 * mult;
  }

  update(timeMs: number, dtMs: number): void {
    const t = timeMs / 1000;
    const dt = dtMs / 1000;
    const view = this.scene.cameras.main.worldView;
    const padX = 60;
    const padY = 40;
    if (!this.primed) {
      this.primed = true;
      for (const d of this.dust) d.s.setPosition(view.x + Math.random() * view.width, view.y + Math.random() * view.height);
    }

    for (const d of this.dust) {
      d.s.x += d.vx * dt;
      d.s.y += d.vy * dt + Math.sin(t * 0.8 + d.phase) * 4 * dt;
      // recycle within the visible window so particle count stays constant
      if (d.s.x > view.right + padX) d.s.x = view.x - padX;
      else if (d.s.x < view.x - padX) d.s.x = view.right + padX;
      if (d.s.y > view.bottom + padY) d.s.y = view.y - padY;
      else if (d.s.y < view.y - padY) d.s.y = view.bottom + padY;
    }
    this.wrap(this.mist, dt, 400, 200);
    this.wrap(this.clouds, dt, 900, 500);

    for (const l of this.lights) l.s.setAlpha(l.base + Math.sin(t * 1.3 + l.phase) * l.pulse * l.base + Math.sin(t * 3.7 + l.phase) * l.pulse * 0.05);
    for (const g of this.glints) g.s.setAlpha(Math.max(0, Math.sin(t * 1.6 + g.phase)) * g.base * 0.5);
  }

  private wrap(list: Drifter[], dt: number, padX: number, padY: number): void {
    const b = this.bounds;
    for (const d of list) {
      d.s.x += d.vx * dt;
      d.s.y += d.vy * dt;
      if (d.s.x > b.right + padX) d.s.x = b.x - padX;
      if (d.s.y > b.bottom + padY) d.s.y = b.y - padY;
    }
  }
}
