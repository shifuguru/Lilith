import Phaser from 'phaser';
import { ANCHORS } from '../art/paint';
import { GROUND_KEY, paintGround, type GroundInfo } from '../art/ground';
import { FX } from '../art/fxTextures';
import { gridToScreen, depthOf } from '../iso/projection';
import type { AreaDef } from './areas/areaTypes';
import type { Level } from './level';
import { PROPS, propTextureKey, type PropDef } from './props';

const SHADOW_ANGLE = 0.32; // sun sits low on the upper left, so shadows fall to the lower right
const DECAL_DEPTH = -9000;
const SHADOW_DEPTH = -5000;
/** Props whose art is authored for a specific grid orientation and must not be mirrored. */
const DIRECTIONAL = new Set<string>(['wall_x', 'wall_y', 'pylon', 'obelisk', 'column', 'rib_a', 'rib_b', 'skull', 'vertebra']);

export interface SwaySprite {
  sprite: Phaser.GameObjects.Image;
  amp: number;
  phase: number;
  speed: number;
}

/** Instantiates an area's ground, props, shadows and returns objects the atmosphere layer animates. */
export class Environment {
  readonly ground: GroundInfo;
  readonly sway: SwaySprite[] = [];

  constructor(scene: Phaser.Scene, area: AreaDef, level: Level) {
    this.ground = paintGround(scene, level, area.seed);
    scene.add.image(this.ground.originX, 0, GROUND_KEY).setOrigin(0, 0).setScale(1 / 0.5).setDepth(-10000);

    for (const p of area.props) {
      const def: PropDef = PROPS[p.kind];
      const variant = (p.variant ?? 0) % def.variants;
      const key = propTextureKey(p.kind, variant);
      const a = ANCHORS.get(key)!;
      const s = gridToScreen(p.x, p.y);
      const img = scene.add.image(s.x, s.y, key).setOrigin(a.x, a.y).setFlipX(!!p.flip && !DIRECTIONAL.has(p.kind));
      if (def.decal) {
        img.setDepth(DECAL_DEPTH);
        continue;
      }
      const d = depthOf(p.x, p.y);
      img.setDepth(d);
      // atmospheric perspective: props further up the screen sit deeper in haze
      const far = 1 - Math.min(1, d / (level.width + level.height));
      img.setTint(Phaser.Display.Color.GetColor(255 - far * 70, 255 - far * 62, 255 - far * 34));

      if (def.shadow) {
        scene.add
          .image(s.x, s.y, FX.shadow)
          .setOrigin(0.12, 0.5)
          .setRotation(SHADOW_ANGLE)
          .setScale(def.shadow.len / 128, def.shadow.wid / 64)
          .setAlpha(0.62)
          .setDepth(SHADOW_DEPTH);
      }
      if (def.sway) this.sway.push({ sprite: img, amp: def.sway, phase: (p.x * 7 + p.y * 3) % 6.28, speed: 0.9 + ((p.x * 13) % 1) * 0.6 });
    }
  }

  /** Gentle wind in vegetation. */
  update(timeMs: number): void {
    const t = timeMs / 1000;
    for (const s of this.sway) s.sprite.setRotation(Math.sin(t * s.speed + s.phase) * s.amp);
  }
}
