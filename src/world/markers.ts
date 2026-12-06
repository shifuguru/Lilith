import Phaser from 'phaser';
import { FX } from '../art/fxTextures';
import { gridToScreen } from '../iso/projection';
import { lilith } from '../identity';
import { matches } from '../identity/conditions';
import { examinedFlag, type Interactable } from '../interaction/interactable';

/** Soft pulsing lights over points of interest; brighter in range, dim once examined. */
export class InteractionMarkers {
  private items: { i: Interactable; glow: Phaser.GameObjects.Image; mote: Phaser.GameObjects.Image; phase: number }[] = [];

  constructor(scene: Phaser.Scene, list: Interactable[]) {
    list.forEach((i, n) => {
      const p = gridToScreen(i.x, i.y);
      const y = p.y - (i.markerZ ?? 40);
      const glow = scene.add.image(p.x, y, FX.glow).setBlendMode(Phaser.BlendModes.ADD).setDepth(850).setScale(0.55).setTint(0xe8d4a0);
      const mote = scene.add.image(p.x, y, FX.glint).setBlendMode(Phaser.BlendModes.ADD).setDepth(851).setScale(0.7).setTint(0xfff1c8);
      this.items.push({ i, glow, mote, phase: n * 1.7 });
    });
  }

  update(timeMs: number, gx: number, gy: number, active: Interactable | null): void {
    const t = timeMs / 1000;
    for (const m of this.items) {
      const visible = matches(lilith, m.i.when);
      m.glow.setVisible(visible);
      m.mote.setVisible(visible);
      if (!visible) continue;
      const done = lilith.hasFlag(examinedFlag(m.i.id));
      const near = Math.hypot(m.i.x - gx, m.i.y - gy) < m.i.radius + 4;
      const pulse = 0.5 + 0.5 * Math.sin(t * 1.6 + m.phase);
      const base = done ? 0.1 : near ? 0.5 : 0.28;
      const boost = active === m.i ? 0.25 : 0;
      m.glow.setAlpha(base + boost + pulse * base * 0.5);
      m.mote.setAlpha((done ? 0.2 : 0.7) * (0.6 + pulse * 0.4));
      m.mote.setY(m.glow.y + Math.sin(t * 0.9 + m.phase) * 3);
    }
  }
}
