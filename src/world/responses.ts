import type { Condition } from '../identity/conditions';
import { matches } from '../identity/conditions';
import type { Identity } from '../identity/identity';

/**
 * The world's observable reactions to who Lilith has become. Data-driven: each rule says
 * "while this identity condition holds, do this to the world". Text responses live with the
 * authored interactions; this file covers ambient, non-verbal ones.
 */
export interface LightResponse {
  /** Index into AreaDef.lights. */
  light: number;
  when: Condition;
  /** Brightness multiplier while the condition holds. */
  boost: number;
}

export const BASIN_LIGHT_RESPONSES: LightResponse[] = [
  // The obelisk glows brighter for one who is still of Eden.
  { light: 0, when: { all: { unfallen: 'strong' } }, boost: 1.7 },
  // The pool is warmer toward one who loves living things.
  { light: 1, when: { all: { firstWoman: 'strong' } }, boost: 1.8 },
];

/** Resolve the multiplier each referenced light should have right now (1 when no rule matches). */
export function lightBoosts(identity: Identity, rules: LightResponse[]): Map<number, number> {
  const out = new Map<number, number>();
  for (const r of rules) {
    if (!out.has(r.light)) out.set(r.light, 1);
    if (matches(identity, r.when)) out.set(r.light, Math.max(out.get(r.light)!, r.boost));
  }
  return out;
}
