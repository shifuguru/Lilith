import Phaser from 'phaser';
import { BG_COLOR, MAX_ZOOM, MIN_ZOOM, TARGET_VIEW_HEIGHT } from '../core/config';
import { audioBus } from '../core/audio';
import { Atmosphere } from '../fx/atmosphere';
import { zoneAt, type AreaDef, type Zone } from '../world/areas/areaTypes';
import { createLevel, createPrimordialBasin } from '../world/areas/primordialBasin';
import { Environment } from '../world/environment';
import type { Level } from '../world/level';
import { Player } from '../entities/player';

export class GameScene extends Phaser.Scene {
  private area!: AreaDef;
  private level!: Level;
  private env!: Environment;
  private atmosphere!: Atmosphere;
  private zone: Zone | null = null;
  private player!: Player;
  private keys!: Record<'up' | 'down' | 'left' | 'right' | 'w' | 'a' | 's' | 'd', Phaser.Input.Keyboard.Key>;

  constructor() {
    super('Game');
  }

  create(): void {
    this.area = createPrimordialBasin();
    this.level = createLevel(this.area);
    this.zone = null;
    this.cameras.main.setBackgroundColor(BG_COLOR).setRoundPixels(true);
    this.env = new Environment(this, this.area, this.level);
    this.atmosphere = new Atmosphere(this, this.area, this.level);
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
    this.env.update(this.time.now);
    this.atmosphere.update(this.time.now, dt);
    this.updateZone();
    this.registry.set('gridPos', `${this.player.gx.toFixed(2)}, ${this.player.gy.toFixed(2)}`);
  }

  private updateZone(): void {
    const z = zoneAt(this.area, this.player.gx, this.player.gy);
    if (z === this.zone) return;
    const prev = this.zone;
    this.zone = z;
    this.registry.set('zone', z.name);
    audioBus.zoneChange(z, prev);
  }
}
