import Phaser from 'phaser';
import { FX } from '../art/fxTextures';
import { TouchStick } from '../core/touchStick';
import { InteractionUI } from '../ui/interactionUI';

/** Screen-space overlay: touch stick + minimal debug readout. Not affected by game camera zoom. */
export class UIScene extends Phaser.Scene {
  private stick!: TouchStick;
  private info!: Phaser.GameObjects.Text;
  private fog!: Phaser.GameObjects.Image;
  private title!: Phaser.GameObjects.Text;

  constructor() {
    super('UI');
  }

  create(): void {
    // screen-space haze + vignette sits under the HUD, over the world
    this.fog = this.add.image(0, 0, FX.fog).setOrigin(0, 0);
    this.scale.on('resize', this.layoutOverlay, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.layoutOverlay, this));
    this.title = this.add
      .text(0, 0, '', { fontFamily: 'Georgia, serif', fontSize: '26px', color: '#d9c9a3', fontStyle: 'italic' })
      .setOrigin(0.5)
      .setAlpha(0)
      .setShadow(0, 2, '#000', 6, false, true);
    this.layoutOverlay();
    this.registry.events.on('changedata-zone', this.showZone, this);
    this.events.once('shutdown', () => this.registry.events.off('changedata-zone', this.showZone, this));
    this.stick = new TouchStick(this);
    new InteractionUI(this, this.sys.game.device.input.touch, (open) => (this.stick.enabled = !open));
    this.info = this.add
      .text(12, 10, '', { fontFamily: 'monospace', fontSize: '13px', color: '#c9b27a' })
      .setAlpha(0.8);
  }

  update(): void {
    this.registry.set('moveVec', this.stick.vector);
    this.stick.draw();
    const touch = this.sys.game.device.input.touch;
    this.info.setText(
      `LILITH  ·  ${touch ? 'drag left side to move' : 'WASD / arrows to move  ·  E to interact'}\n` +
        `facing ${this.registry.get('facing') ?? '-'}  grid ${this.registry.get('gridPos') ?? '-'}`,
    );
  }

  private layoutOverlay(): void {
    const { width, height } = this.scale;
    this.fog.setDisplaySize(width, height);
    this.title?.setPosition(width / 2, height * 0.18);
  }

  private showZone(_parent: unknown, name: string): void {
    this.title.setText(name);
    this.tweens.killTweensOf(this.title);
    this.title.setAlpha(0);
    this.tweens.add({ targets: this.title, alpha: { from: 0, to: 0.9 }, duration: 900, yoyo: true, hold: 1800, ease: 'Sine.easeInOut' });
  }
}
