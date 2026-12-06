import { describe, expect, it } from 'vitest';
import { AFFINITY_MAX, Identity } from './identity';
import { matches } from './conditions';
import { SAVE_KEY, autosave, loadIdentity, type KeyValueStore } from './persistence';

const memoryStore = (): KeyValueStore & { data: Map<string, string> } => {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
  };
};

describe('identity affinities', () => {
  it('starts empty and tracks four independent axes', () => {
    const id = new Identity();
    id.apply({ exile: 12 });
    expect(id.get('exile')).toBe(12);
    expect(id.get('firstWoman')).toBe(0);
    expect(id.get('survivor')).toBe(0);
    expect(id.get('unfallen')).toBe(0);
  });

  it('allows several strong affinities at once and never forces one', () => {
    const id = new Identity();
    id.apply({ firstWoman: 35, unfallen: 40, exile: 5 });
    expect(id.strong()).toEqual(['unfallen', 'firstWoman']);
    expect(id.resonates('exile', 'faint')).toBe(false);
    id.apply({ survivor: 31 });
    expect(id.strong().length).toBe(3);
  });

  it('clamps to the valid range and reports ties as no leader', () => {
    const id = new Identity();
    id.apply({ exile: 500, survivor: -20 });
    expect(id.get('exile')).toBe(AFFINITY_MAX);
    expect(id.get('survivor')).toBe(0);
    expect(id.leading()).toBe('exile');
    id.apply({ unfallen: AFFINITY_MAX });
    expect(id.leading()).toBeNull();
  });

  it('notifies subscribers only when something changed', () => {
    const id = new Identity();
    let calls = 0;
    id.subscribe(() => calls++);
    id.apply({});
    id.apply({ exile: 0 });
    expect(calls).toBe(0);
    id.apply({ exile: 5 });
    id.setFlag('x');
    id.setFlag('x');
    expect(calls).toBe(2);
  });
});

describe('conditions', () => {
  it('evaluates bands, absences and flags without numbers', () => {
    const id = new Identity();
    id.apply({ survivor: 35 });
    id.setFlag('met');
    expect(matches(id, { all: { survivor: 'strong' } })).toBe(true);
    expect(matches(id, { all: { survivor: 'deep' } })).toBe(false);
    expect(matches(id, { any: { exile: 'faint', survivor: 'faint' } })).toBe(true);
    expect(matches(id, { below: { survivor: 'strong' } })).toBe(false);
    expect(matches(id, { flags: ['met'], notFlags: ['gone'] })).toBe(true);
    expect(matches(id, undefined)).toBe(true);
  });
});

describe('persistence', () => {
  it('saves automatically and restores affinities and flags', () => {
    const store = memoryStore();
    const a = new Identity();
    autosave(a, store);
    a.apply({ firstWoman: 22, unfallen: 14 });
    a.setFlag('examined:pool');
    expect(store.data.has(SAVE_KEY)).toBe(true);

    const b = new Identity();
    loadIdentity(b, store);
    expect(b.snapshot()).toEqual(a.snapshot());
    expect(b.hasFlag('examined:pool')).toBe(true);
  });

  it('survives corrupt or hostile save data', () => {
    const store = memoryStore();
    store.setItem(SAVE_KEY, '{not json');
    const a = new Identity();
    a.apply({ exile: 9 });
    loadIdentity(a, store);
    expect(a.get('exile')).toBe(0);

    a.restore({ version: 1, affinities: { exile: 9999, survivor: 'x', unfallen: -4 }, flags: [1, 'ok'] });
    expect(a.get('exile')).toBe(AFFINITY_MAX);
    expect(a.get('survivor')).toBe(0);
    expect(a.get('unfallen')).toBe(0);
    expect(a.snapshot().flags).toEqual(['ok']);
  });

  it('works without any storage', () => {
    const a = new Identity();
    expect(() => {
      autosave(a, null);
      loadIdentity(a, null);
      a.apply({ exile: 1 });
    }).not.toThrow();
  });
});
