import Phaser from 'phaser';
import { LILITH_H, TEX } from '../core/textures';
import { type Direction, directionOf } from '../core/direction';
import { depthOf, gridToScreen, screenToGrid } from '../iso/projection';
import type { Level } from '../world/level';
import { moveWithCollision } from '../world/collision';
import { audioBus } from '../core/audio';

const SPEED_PX = 150; // screen pixels per second
const RADIUS = 0.25; // collision half-extent, in tiles

export class Player {
  readonly sprite: Phaser.GameObjects.Image;
  private readonly shadow: Phaser.GameObjects.Image;
  gx: number;
  gy: number;
  facing: Direction = 'S';
  private stride = 0;

  constructor(scene: Phaser.Scene, private readonly level: Level) {
    this.gx = level.spawn.x;
    this.gy = level.spawn.y;
    this.shadow = scene.add.image(0, 0, TEX.shadow).setOrigin(0.5, 0.5);
    this.sprite = scene.add.image(0, 0, TEX.lilith).setOrigin(0.5, 1);
    this.syncSprite();
  }

  /** `dir` is a screen-space input vector (length 0..1). */
  update(dtMs: number, dir: { x: number; y: number }): void {
    const len = Math.hypot(dir.x, dir.y);
    if (len < 0.01) return;
    const sx = dir.x / Math.max(len, 1);
    const sy = dir.y / Math.max(len, 1);
    this.facing = directionOf(dir.x, dir.y);

    // Convert desired screen motion to grid motion so on-screen speed is uniform in all 8 directions.
    const step = (SPEED_PX * dtMs) / 1000;
    const g = screenToGrid(sx * step, sy * step);
    const p = moveWithCollision(this.level, this.gx, this.gy, g.x, g.y, RADIUS);
    this.stride += Math.hypot(p.x - this.gx, p.y - this.gy);
    this.gx = p.x;
    this.gy = p.y;
    if (this.stride > 0.9) {
      this.stride = 0;
      audioBus.footstep(this.level.terrainAt(Math.floor(this.gx), Math.floor(this.gy)));
    }
    this.syncSprite();
  }

  private syncSprite(): void {
    const s = gridToScreen(this.gx, this.gy);
    this.sprite.setPosition(s.x, s.y);
    this.shadow.setPosition(s.x, s.y);
    this.sprite.setFlipX(this.facing === 'W' || this.facing === 'SW' || this.facing === 'NW');
    const d = depthOf(this.gx, this.gy);
    this.sprite.setDepth(d);
    this.shadow.setDepth(d - 0.001);
  }

  get height(): number {
    return LILITH_H;
  }
}
