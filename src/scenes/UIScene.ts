import Phaser from 'phaser';
import { TouchStick } from '../core/touchStick';

/** Screen-space overlay: touch stick + minimal debug readout. Not affected by game camera zoom. */
export class UIScene extends Phaser.Scene {
  private stick!: TouchStick;
  private info!: Phaser.GameObjects.Text;

  constructor() {
    super('UI');
  }

  create(): void {
    this.stick = new TouchStick(this);
    this.info = this.add
      .text(12, 10, '', { fontFamily: 'monospace', fontSize: '13px', color: '#c9b27a' })
      .setAlpha(0.8);
  }

  update(): void {
    this.registry.set('moveVec', this.stick.vector);
    this.stick.draw();
    const touch = this.sys.game.device.input.touch;
    this.info.setText(
      `LILITH  ·  ${touch ? 'drag left side to move' : 'WASD / arrows to move'}\n` +
        `facing ${this.registry.get('facing') ?? '-'}  grid ${this.registry.get('gridPos') ?? '-'}`,
    );
  }
}
