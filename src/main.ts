import Phaser from 'phaser';
import { BG_COLOR } from './core/config';
import { BootScene } from './scenes/BootScene';
import { lilith } from './identity';
import { GameScene } from './scenes/GameScene';
import { UIScene } from './scenes/UIScene';

const game = new Phaser.Game({
  type: Phaser.WEBGL,
  parent: 'game',
  backgroundColor: BG_COLOR,
  scale: {
    mode: Phaser.Scale.RESIZE,
    width: window.innerWidth,
    height: window.innerHeight,
    autoCenter: Phaser.Scale.NO_CENTER,
  },
  render: { antialias: true, roundPixels: true },
  input: { activePointers: 3 },
  scene: [BootScene, GameScene, UIScene],
});

if (import.meta.env.DEV) Object.assign(window, { game, lilith });
