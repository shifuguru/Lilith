import Phaser from 'phaser';
import { activeLilithSpec } from '../art/characters/activeLilith';
import { CharacterSprite } from './characterSprite';
import { type Direction, directionOf } from '../core/direction';
import { depthOf, gridToScreen, screenToGrid } from '../iso/projection';
import type { Level } from '../world/level';
import { moveWithCollision } from '../world/collision';
import { audioBus } from '../core/audio';

const SPEED_PX = 150; // screen pixels per second
const RADIUS = 0.25; // collision half-extent, in tiles

export class Player {
  readonly sprite: Phaser.GameObjects.Sprite;
  private readonly body: CharacterSprite;
  gx: number;
  gy: number;
  facing: Direction = 'S';
  private stride = 0;

  constructor(scene: Phaser.Scene, private readonly level: Level) {
    this.gx = level.spawn.x;
    this.gy = level.spawn.y;
    this.body = new CharacterSprite(scene, activeLilithSpec());
    this.sprite = this.body.sprite;
    this.syncSprite();
  }

  /** `dir` is a screen-space input vector (length 0..1). */
  update(dtMs: number, dir: { x: number; y: number }): void {
    const len = Math.hypot(dir.x, dir.y);
    if (len < 0.01) {
      this.body.play(this.facing, false);
      return;
    }
    const sx = dir.x / Math.max(len, 1);
    const sy = dir.y / Math.max(len, 1);
    this.facing = directionOf(dir.x, dir.y);

    // Convert desired screen motion to grid motion so on-screen speed is uniform in all 8 directions.
    const step = (SPEED_PX * dtMs) / 1000;
    const g = screenToGrid(sx * step, sy * step);
    const p = moveWithCollision(this.level, this.gx, this.gy, g.x, g.y, RADIUS);
    const moved = Math.hypot(p.x - this.gx, p.y - this.gy);
    this.stride += moved;
    this.gx = p.x;
    this.gy = p.y;
    if (this.stride > 0.9) {
      this.stride = 0;
      audioBus.footstep(this.level.terrainAt(Math.floor(this.gx), Math.floor(this.gy)));
    }
    this.body.play(this.facing, moved > 1e-4); // pressing into a wall idles instead of treading on the spot
    this.syncSprite();
  }

  private syncSprite(): void {
    const s = gridToScreen(this.gx, this.gy);
    this.body.place(s.x, s.y, depthOf(this.gx, this.gy));
  }

  get height(): number {
    return this.body.height;
  }
}
