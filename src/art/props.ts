import Phaser from 'phaser';
import { PROPS, propTextureKey, type PropKind } from '../world/props';
import type { Gen } from './propTypes';
import { bulb, frond, reed, thorn, treeDead, treeStone, treeWeeping, tuft } from './propsFlora';
import { bone, rib, skull, vertebra } from './propsBones';
import { column, crack, obelisk, pebble, pylon, rock, ripple, rubble, spire, wall } from './propsStone';

const GENERATORS: Record<PropKind, Gen> = {
  rock, spire, wall_x: wall(true), wall_y: wall(false), column, pylon, obelisk,
  tree_dead: treeDead, tree_stone: treeStone, tree_weeping: treeWeeping,
  frond, bulb, thorn, tuft, reed,
  rib_a: rib(1), rib_b: rib(-1), skull, vertebra, bone, rubble, pebble, ripple, crack,
};

/** Paints every prop variant into the texture manager (once, at boot). */
export function generatePropTextures(scene: Phaser.Scene): void {
  let seed = 100;
  for (const kind of Object.keys(PROPS) as PropKind[]) {
    for (let v = 0; v < PROPS[kind].variants; v++) {
      seed += 17;
      GENERATORS[kind](scene, propTextureKey(kind, v), v, seed);
    }
  }
}
