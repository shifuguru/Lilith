import Phaser from 'phaser';

export const TEX = {
  shadow: 'shadow',
} as const;

/** Soft painted ground shadow shared by characters (character art lives in src/art/characters). */
export function generateShadowTexture(scene: Phaser.Scene): void {
  const W = 56;
  const H = 24;
  const tex = scene.textures.createCanvas(TEX.shadow, W, H)!;
  const ctx = tex.getContext();
  ctx.translate(W / 2, H / 2);
  ctx.scale(1, H / W);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, W / 2);
  g.addColorStop(0, 'rgba(10,6,8,0.5)');
  g.addColorStop(0.55, 'rgba(10,6,8,0.3)');
  g.addColorStop(1, 'rgba(10,6,8,0)');
  ctx.fillStyle = g;
  ctx.fillRect(-W / 2, -W / 2, W, W);
  tex.refresh();
}
