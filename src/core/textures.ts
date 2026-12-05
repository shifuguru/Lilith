import Phaser from 'phaser';
import { TILE_H, TILE_W } from '../iso/projection';

export const TEX = {
  floor: 'tile-floor',
  floorAlt: 'tile-floor-alt',
  pillar: 'obj-pillar',
  lilith: 'lilith',
  shadow: 'shadow',
} as const;

export const PILLAR_H = 72;
export const LILITH_W = 24;
export const LILITH_H = 44;

/** Generates all placeholder art at runtime. Replace with painted assets later. */
export function generatePlaceholderTextures(scene: Phaser.Scene): void {
  floorTile(scene, TEX.floor, 0x2a1f24, 0x3a2b31);
  floorTile(scene, TEX.floorAlt, 0x241a20, 0x33262c);
  pillar(scene);
  lilith(scene);
  shadow(scene);
}

function floorTile(scene: Phaser.Scene, key: string, fill: number, edge: number): void {
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  const pts = [
    new Phaser.Math.Vector2(TILE_W / 2, 0),
    new Phaser.Math.Vector2(TILE_W, TILE_H / 2),
    new Phaser.Math.Vector2(TILE_W / 2, TILE_H),
    new Phaser.Math.Vector2(0, TILE_H / 2),
  ];
  g.fillStyle(fill, 1).fillPoints(pts, true);
  g.lineStyle(1, edge, 1).strokePoints(pts, true);
  g.generateTexture(key, TILE_W, TILE_H);
  g.destroy();
}

/** A 1x1 tile footprint block: top diamond + two side faces. Origin is the base diamond centre. */
function pillar(scene: Phaser.Scene): void {
  const w = TILE_W;
  const h = TILE_H;
  const H = PILLAR_H;
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  const top = [
    new Phaser.Math.Vector2(w / 2, 0),
    new Phaser.Math.Vector2(w, h / 2),
    new Phaser.Math.Vector2(w / 2, h),
    new Phaser.Math.Vector2(0, h / 2),
  ];
  const left = [
    new Phaser.Math.Vector2(0, h / 2),
    new Phaser.Math.Vector2(w / 2, h),
    new Phaser.Math.Vector2(w / 2, h + H),
    new Phaser.Math.Vector2(0, h / 2 + H),
  ];
  const right = [
    new Phaser.Math.Vector2(w, h / 2),
    new Phaser.Math.Vector2(w / 2, h),
    new Phaser.Math.Vector2(w / 2, h + H),
    new Phaser.Math.Vector2(w, h / 2 + H),
  ];
  g.fillStyle(0x4a3c3f, 1).fillPoints(left, true);
  g.fillStyle(0x30262a, 1).fillPoints(right, true);
  g.fillStyle(0x5e4e4f, 1).fillPoints(top, true);
  g.lineStyle(1, 0x15100f, 1);
  g.strokePoints(left, true).strokePoints(right, true).strokePoints(top, true);
  // crude carved-glyph hint on the left face
  g.lineStyle(2, 0x8a1c2b, 0.7);
  g.lineBetween(10, h + 30, 22, h + 40).lineBetween(22, h + 40, 10, h + 52);
  g.generateTexture(TEX.pillar, w, h + H);
  g.destroy();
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
