import Phaser from 'phaser';
import { generateShadowTexture } from '../core/textures';
import { buildCharacterSheet } from '../art/characters/sheet';
import { LILITH_SPEC } from '../art/characters/lilith';
import { generateFxTextures } from '../art/fxTextures';
import { generatePropTextures } from '../art/props';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create(): void {
    generateShadowTexture(this);
    buildCharacterSheet(this, LILITH_SPEC);
    generateFxTextures(this);
    generatePropTextures(this);
    this.scene.start('Game');
    this.scene.launch('UI');
  }
}
