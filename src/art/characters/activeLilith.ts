import { LILITH_SPEC } from './lilith';
import { LILITH_BITMAP_SPEC } from './lilithBitmap';
import type { CharacterSpec } from './sheet';

export const wantsBitmapLilith = (): boolean =>
  typeof location !== 'undefined' && new URLSearchParams(location.search).get('char') === 'bitmap';

/** The existing procedural Lilith is the default; `?char=bitmap` selects the painted bitmap preview for review. */
export function activeLilithSpec(): CharacterSpec {
  return wantsBitmapLilith() ? LILITH_BITMAP_SPEC : LILITH_SPEC;
}
