import type { Archetype, Identity, Level } from './identity';

/**
 * Declarative, data-friendly condition used by dialogue and interactions to decide what Lilith
 * sees. All listed parts must hold. Archetype requirements name a band, never a number.
 */
export interface Condition {
  /** Every listed archetype must be at or above its band. */
  all?: Partial<Record<Archetype, Level>>;
  /** At least one listed archetype must be at or above its band. */
  any?: Partial<Record<Archetype, Level>>;
  /** Archetypes that must be BELOW the given band. */
  below?: Partial<Record<Archetype, Level>>;
  /** Flags that must be set. */
  flags?: string[];
  /** Flags that must not be set. */
  notFlags?: string[];
}

export function matches(identity: Identity, c: Condition | undefined): boolean {
  if (!c) return true;
  const entries = (o: Partial<Record<Archetype, Level>> | undefined) => Object.entries(o ?? {}) as [Archetype, Level][];
  if (!entries(c.all).every(([a, l]) => identity.resonates(a, l))) return false;
  const any = entries(c.any);
  if (any.length && !any.some(([a, l]) => identity.resonates(a, l))) return false;
  if (entries(c.below).some(([a, l]) => identity.resonates(a, l))) return false;
  if (c.flags?.some((f) => !identity.hasFlag(f))) return false;
  if (c.notFlags?.some((f) => identity.hasFlag(f))) return false;
  return true;
}

/** Picks the first variant whose condition holds; a variant without `when` is the fallback. */
export function pick<T extends { when?: Condition }>(identity: Identity, variants: T[]): T | undefined {
  return variants.find((v) => matches(identity, v.when));
}
