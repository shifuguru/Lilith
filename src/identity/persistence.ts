import { Identity } from './identity';

export const SAVE_KEY = 'lilith.identity.v1';

/** Minimal storage surface so tests (and private-mode browsers) can substitute their own. */
export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function browserStore(): KeyValueStore | null {
  try {
    const s = globalThis.localStorage;
    s.getItem(SAVE_KEY); // throws when storage is blocked (e.g. some private modes)
    return s;
  } catch {
    return null;
  }
}

export function loadIdentity(identity: Identity, store: KeyValueStore | null): void {
  if (!store) return;
  try {
    const raw = store.getItem(SAVE_KEY);
    if (raw) identity.restore(JSON.parse(raw));
  } catch {
    identity.reset();
  }
}

/** Saves after every change. Returns an unsubscribe function. */
export function autosave(identity: Identity, store: KeyValueStore | null): () => void {
  if (!store) return () => undefined;
  return identity.subscribe((i) => {
    try {
      store.setItem(SAVE_KEY, JSON.stringify(i.snapshot()));
    } catch {
      /* storage full or blocked: progression continues in memory */
    }
  });
}

export function clearSave(store: KeyValueStore | null): void {
  try {
    store?.removeItem(SAVE_KEY);
  } catch {
    /* ignore */
  }
}
