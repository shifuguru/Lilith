import Phaser from 'phaser';
import { generatePlaceholderTextures } from '../core/textures';
import { generateFxTextures } from '../art/fxTextures';
import { generatePropTextures } from '../art/props';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create(): void {
    generatePlaceholderTextures(this);
    generateFxTextures(this);
    generatePropTextures(this);
    this.scene.start('Game');
    this.scene.launch('UI');
  }
}
