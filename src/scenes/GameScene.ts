import Phaser from 'phaser';
import { BG_COLOR, MAX_ZOOM, MIN_ZOOM, TARGET_VIEW_HEIGHT } from '../core/config';
import { TEX, PILLAR_H } from '../core/textures';
import { TILE_H, depthOf, gridToScreen } from '../iso/projection';
import { Level } from '../world/level';
import { Player } from '../entities/player';

export class GameScene extends Phaser.Scene {
  private level!: Level;
  private player!: Player;
  private keys!: Record<'up' | 'down' | 'left' | 'right' | 'w' | 'a' | 's' | 'd', Phaser.Input.Keyboard.Key>;

  constructor() {
    super('Game');
  }

  create(): void {
    this.level = new Level();
    this.cameras.main.setBackgroundColor(BG_COLOR).setRoundPixels(true);
    this.buildWorld();
    this.player = new Player(this, this.level);

    const kb = this.input.keyboard!;
    const K = Phaser.Input.Keyboard.KeyCodes;
    this.keys = {
      up: kb.addKey(K.UP), down: kb.addKey(K.DOWN), left: kb.addKey(K.LEFT), right: kb.addKey(K.RIGHT),
      w: kb.addKey(K.W), a: kb.addKey(K.A), s: kb.addKey(K.S), d: kb.addKey(K.D),
    };

    this.cameras.main.startFollow(this.player.sprite, true, 0.12, 0.12, 0, this.player.height / 2);
    this.applyZoom();
    this.scale.on('resize', this.applyZoom, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.applyZoom, this));
  }

  private buildWorld(): void {
    const { width, height } = this.level;
    for (let ty = 0; ty < height; ty++) {
      for (let tx = 0; tx < width; tx++) {
        const c = gridToScreen(tx + 0.5, ty + 0.5);
        if (this.level.isSolid(tx, ty)) {
          // origin sits on the centre of the block's base diamond
          const originY = (PILLAR_H + TILE_H / 2) / (PILLAR_H + TILE_H);
          this.add.image(c.x, c.y, TEX.pillar).setOrigin(0.5, originY).setDepth(depthOf(tx + 0.5, ty + 0.5));
        } else {
          const key = (tx + ty) % 2 === 0 ? TEX.floor : TEX.floorAlt;
          this.add.image(c.x, c.y, key).setOrigin(0.5, 0.5).setDepth(-10000);
        }
      }
    }
  }

  private applyZoom(): void {
    const z = Phaser.Math.Clamp(this.scale.height / TARGET_VIEW_HEIGHT, MIN_ZOOM, MAX_ZOOM);
    this.cameras.main.setZoom(z);
  }

  update(_t: number, dt: number): void {
    const k = this.keys;
    let x = (k.right.isDown || k.d.isDown ? 1 : 0) - (k.left.isDown || k.a.isDown ? 1 : 0);
    let y = (k.down.isDown || k.s.isDown ? 1 : 0) - (k.up.isDown || k.w.isDown ? 1 : 0);
    if (x === 0 && y === 0) {
      const v = this.registry.get('moveVec') as { x: number; y: number } | undefined;
      if (v) ({ x, y } = v);
    }
    this.player.update(dt, { x, y });
    this.registry.set('facing', this.player.facing);
    this.registry.set('gridPos', `${this.player.gx.toFixed(2)}, ${this.player.gy.toFixed(2)}`);
  }
}
