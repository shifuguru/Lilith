import Phaser from 'phaser';
import type { Direction } from '../core/direction';
import { TEX } from '../core/textures';
import { animKey, type CharacterSpec } from '../art/characters/sheet';

/** Renders any sheet-based character: animated sprite + ground shadow, positioned by its feet. */
export class CharacterSprite {
  readonly sprite: Phaser.GameObjects.Sprite;
  private readonly shadow: Phaser.GameObjects.Image;
  private current = '';

  constructor(scene: Phaser.Scene, private readonly spec: CharacterSpec, dir: Direction = 'S') {
    this.shadow = scene.add.image(0, 0, TEX.shadow).setOrigin(0.5, 0.5).setScale(spec.height / 140);
    this.sprite = scene.add
      .sprite(0, 0, spec.key)
      .setOrigin(spec.anchor.x / spec.frameW, spec.anchor.y / spec.frameH)
      .setScale(1 / spec.supersample);
    this.play(dir, false);
  }

  get height(): number {
    return this.spec.height;
  }

  play(dir: Direction, moving: boolean): void {
    const anim = moving ? 'walk' : 'idle';
    const key = animKey(this.spec, anim, dir);
    if (key === this.current) return;
    // Keep the stride in step when only the facing changes.
    const sameAnim = this.current.split(':')[1] === anim;
    const frame = sameAnim ? this.sprite.anims.currentFrame?.index ?? 1 : 1;
    this.sprite.play({ key, startFrame: frame - 1 });
    this.current = key;
  }

  /** Feet position in world pixels; `depth` is the shared iso depth key. */
  place(x: number, y: number, depth: number): void {
    this.sprite.setPosition(x, y).setDepth(depth);
    this.shadow.setPosition(x + 3, y).setDepth(depth - 0.001);
  }
}
