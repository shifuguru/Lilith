import Phaser from 'phaser';
import { generateShadowTexture } from '../core/textures';
import { buildCharacterSheet } from '../art/characters/sheet';
import { activeLilithSpec, wantsBitmapLilith } from '../art/characters/activeLilith';
import { LILITH_BITMAP_URL, setLilithBitmapSource } from '../art/characters/lilithBitmap';
import { generateFxTextures } from '../art/fxTextures';
import { generatePropTextures } from '../art/props';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload(): void {
    if (wantsBitmapLilith()) this.load.image('lilith-bitmap-src', LILITH_BITMAP_URL);
  }

  create(): void {
    if (wantsBitmapLilith()) setLilithBitmapSource(this.textures.get('lilith-bitmap-src').getSourceImage() as HTMLImageElement);
    generateShadowTexture(this);
    buildCharacterSheet(this, activeLilithSpec());
    generateFxTextures(this);
    generatePropTextures(this);
    this.scene.start('Game');
    this.scene.launch('UI');
  }
}
