import Phaser from 'phaser';
import { generatePlaceholderTextures } from '../core/textures';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create(): void {
    generatePlaceholderTextures(this);
    this.scene.start('Game');
    this.scene.launch('UI');
  }
}
