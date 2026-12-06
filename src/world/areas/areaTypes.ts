import type { Interactable } from '../../interaction/interactable';
import type { PropPlacement } from '../props';

export interface Zone {
  /** Stable id for audio/ambience hooks. */
  id: string;
  /** Title shown when the player enters. */
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface AreaDef {
  name: string;
  seed: number;
  layout: string[];
  props: PropPlacement[];
  /** Checked in order; first match wins. */
  zones: Zone[];
  defaultZone: Zone;
  spawn: { x: number; y: number };
  interactables: Interactable[];
  /** Glowing landmarks: anchor + height above ground in px + css colour. */
  lights: { x: number; y: number; z: number; r: number; color: [number, number, number]; pulse?: number }[];
}

export function zoneAt(area: Pick<AreaDef, 'zones' | 'defaultZone'>, gx: number, gy: number): Zone {
  for (const z of area.zones) {
    if (gx >= z.x && gx < z.x + z.w && gy >= z.y && gy < z.y + z.h) return z;
  }
  return area.defaultZone;
}
