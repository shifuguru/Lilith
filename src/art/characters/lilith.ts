import { DIRECTIONS } from '../../core/direction';
import { paintHumanoid, type HumanoidLook } from './humanoid';
import type { CharacterSpec } from './sheet';

export const LILITH_KEY = 'lilith';

/** Muted earth tones against the dusk-lit sand: umber bark-cloth wrap, dun hide skirt with rope belt, near-black hair. */
export const LILITH_LOOK: HumanoidLook = {
  skin: [178, 132, 98],
  hair: [30, 22, 28],
  hairLight: [82, 66, 72],
  bodice: [112, 80, 58],
  skirt: [98, 84, 58],
  trim: [150, 124, 86],
  hairLength: 1,
};

const SS = 2;
const IDLE = 6;
const WALK = 8;

export const LILITH_SPEC: CharacterSpec = {
  key: LILITH_KEY,
  supersample: SS,
  frameW: 88 * SS,
  frameH: 100 * SS,
  anchor: { x: 44 * SS, y: 92 * SS },
  height: 84,
  anims: {
    idle: { frames: IDLE, fps: 6 },
    walk: { frames: WALK, fps: 16 },
  },
  paint(ctx, dir, anim, i, n) {
    const walking = anim === 'walk';
    paintHumanoid(
      ctx,
      LILITH_LOOK,
      {
        angle: DIRECTIONS.indexOf(dir) * (Math.PI / 4),
        phase: (i / n) * Math.PI * 2,
        walk: walking ? 1 : 0,
        t: i / n,
      },
      LILITH_SPEC.anchor.x,
      LILITH_SPEC.anchor.y,
      84 * SS,
    );
  },
};
