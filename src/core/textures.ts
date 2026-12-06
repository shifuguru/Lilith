import Phaser from 'phaser';

export const TEX = {
  lilith: 'lilith',
  shadow: 'shadow',
} as const;

export const LILITH_W = 24;
export const LILITH_H = 44;

/** Generates the placeholder character art at runtime (environment art lives in src/art). Replace with painted assets later. */
export function generatePlaceholderTextures(scene: Phaser.Scene): void {
  lilith(scene);
  shadow(scene);
}

/** Compact placeholder figure. Origin (0.5, 1) = feet. */
function lilith(scene: Phaser.Scene): void {
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  g.fillStyle(0x6b1020, 1).fillTriangle(12, 14, 2, 42, 22, 42); // robe
  g.fillStyle(0xc9a58a, 1).fillCircle(12, 9, 6); // head
  g.fillStyle(0x0d0709, 1).fillRect(5, 2, 14, 6).fillRect(4, 6, 3, 14); // hair
  g.lineStyle(1, 0x000000, 0.6).strokeTriangle(12, 14, 2, 42, 22, 42);
  g.generateTexture(TEX.lilith, LILITH_W, LILITH_H);
  g.destroy();
}

function shadow(scene: Phaser.Scene): void {
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  g.fillStyle(0x000000, 0.45).fillEllipse(14, 7, 28, 14);
  g.generateTexture(TEX.shadow, 28, 14);
  g.destroy();
}
