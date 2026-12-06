import Phaser from 'phaser';
import { mix, type Rng, type RGB } from './noise';
import { shade } from './paint';

export type Gen = (scene: Phaser.Scene, key: string, variant: number, seed: number) => void;

export const tint = (c: RGB, rng: Rng, amt = 0.12): RGB => shade(c, 1 - amt / 2 + rng() * amt);

export { mix };
