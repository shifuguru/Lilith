/**
 * Lilith's emergent identity. Four independent, overlapping affinities - not classes.
 * Pure logic: no Phaser, no rendering. Values are never shown to the player.
 */
export const ARCHETYPES = ['firstWoman', 'exile', 'survivor', 'unfallen'] as const;
export type Archetype = (typeof ARCHETYPES)[number];

export const ARCHETYPE_INFO: Record<Archetype, { title: string; essence: string }> = {
  firstWoman: { title: 'The First Woman', essence: 'humanity, nature, empathy, creation' },
  exile: { title: 'The Exile', essence: 'defiance, freedom, rejection of imposed order' },
  survivor: { title: 'The Survivor', essence: 'adaptation, resourcefulness, pragmatism' },
  unfallen: { title: 'The Unfallen', essence: 'Eden, divine origin, ancient knowledge' },
};

export type Affinities = Record<Archetype, number>;
export type Effects = Partial<Record<Archetype, number>>;

export const AFFINITY_MAX = 100;
/** Named resonance bands, so authored content never depends on raw numbers. */
export const LEVELS = { faint: 8, strong: 18, deep: 40 } as const;
export type Level = keyof typeof LEVELS;

export interface IdentitySnapshot {
  version: 1;
  affinities: Affinities;
  flags: string[];
}

export function emptyAffinities(): Affinities {
  return { firstWoman: 0, exile: 0, survivor: 0, unfallen: 0 };
}

export type IdentityListener = (identity: Identity, change: { effects: Effects }) => void;

export class Identity {
  private values: Affinities = emptyAffinities();
  private flagSet = new Set<string>();
  private listeners = new Set<IdentityListener>();

  /** Add (or subtract) affinity. Each axis is clamped to 0..AFFINITY_MAX; axes never affect each other. */
  apply(effects: Effects): void {
    let changed = false;
    for (const a of ARCHETYPES) {
      const d = effects[a];
      if (!d) continue;
      const next = Math.min(AFFINITY_MAX, Math.max(0, this.values[a] + d));
      if (next !== this.values[a]) changed = true;
      this.values[a] = next;
    }
    if (changed) this.emit({ effects });
  }

  /** Record that something happened (a choice made, a place examined). Used for authored memory. */
  setFlag(flag: string): void {
    if (this.flagSet.has(flag)) return;
    this.flagSet.add(flag);
    this.emit({ effects: {} });
  }

  hasFlag(flag: string): boolean {
    return this.flagSet.has(flag);
  }

  get(a: Archetype): number {
    return this.values[a];
  }

  /** True when the archetype has reached the named band. */
  resonates(a: Archetype, level: Level = 'strong'): boolean {
    return this.values[a] >= LEVELS[level];
  }

  /** Every archetype at or above the band, strongest first. Several may qualify at once. */
  strong(level: Level = 'strong'): Archetype[] {
    return ARCHETYPES.filter((a) => this.resonates(a, level)).sort((x, y) => this.values[y] - this.values[x]);
  }

  /** The single leading archetype, or null while nothing has taken hold or the lead is a tie. */
  leading(level: Level = 'faint'): Archetype | null {
    const ranked = [...ARCHETYPES].sort((x, y) => this.values[y] - this.values[x]);
    const [a, b] = ranked;
    if (this.values[a] < LEVELS[level] || this.values[a] === this.values[b]) return null;
    return a;
  }

  subscribe(l: IdentityListener): () => void {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  }

  snapshot(): IdentitySnapshot {
    return { version: 1, affinities: { ...this.values }, flags: [...this.flagSet] };
  }

  /** Restore from untrusted saved data; anything malformed is ignored or clamped. */
  restore(data: unknown): void {
    const d = data as Partial<IdentitySnapshot> | null;
    this.values = emptyAffinities();
    this.flagSet = new Set();
    if (d && d.version === 1) {
      for (const a of ARCHETYPES) {
        const v = Number(d.affinities?.[a]);
        this.values[a] = Number.isFinite(v) ? Math.min(AFFINITY_MAX, Math.max(0, v)) : 0;
      }
      if (Array.isArray(d.flags)) for (const f of d.flags) if (typeof f === 'string') this.flagSet.add(f);
    }
    this.emit({ effects: {} });
  }

  reset(): void {
    this.restore(null);
  }

  private emit(change: { effects: Effects }): void {
    this.listeners.forEach((l) => l(this, change));
  }
}
