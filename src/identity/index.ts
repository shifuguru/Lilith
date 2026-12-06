import { Identity } from './identity';
import { autosave, browserStore, loadIdentity } from './persistence';

export * from './identity';
export * from './conditions';

/** The single live identity for this session. Future systems import this and query it. */
export const lilith = new Identity();
const store = browserStore();
loadIdentity(lilith, store);
autosave(lilith, store);
