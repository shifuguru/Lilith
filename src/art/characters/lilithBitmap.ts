import { LILITH_KEY } from './lilith';
import type { CharacterSpec } from './sheet';

const SS = 2;
const FW = 88 * SS;
const FH = 100 * SS;

export const LILITH_BITMAP_URL = `${import.meta.env.BASE_URL}lilith/walk_south.png`;

let source: CanvasImageSource | null = null;
export const setLilithBitmapSource = (img: CanvasImageSource): void => {
  source = img;
};

/**
 * PREVIEW ONLY: the painted art currently exists for one direction (south, 8 walk frames), so every direction
 * shows the south frames and idle holds frame 0. Real per-direction sheets replace this when they exist.
 */
export const LILITH_BITMAP_SPEC: CharacterSpec = {
  key: LILITH_KEY,
  supersample: SS,
  frameW: FW,
  frameH: FH,
  anchor: { x: 44 * SS, y: 92 * SS },
  height: 84,
  anims: {
    idle: { frames: 1, fps: 1 },
    walk: { frames: 8, fps: 12 },
  },
  paint(ctx, _dir, anim, i) {
    if (!source) return;
    const f = anim === 'walk' ? i : 0;
    ctx.drawImage(source, f * FW, 0, FW, FH, 0, 0, FW, FH);
  },
};
