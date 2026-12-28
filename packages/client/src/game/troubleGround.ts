import type { WireTrouble } from '@frontier/shared/frontline';

/** What the server has last said of trouble behind the lines, for whoever draws it: he may come later than the news. One for the whole session, like frontGround. */
let now: readonly WireTrouble[] = [];
const watching = new Set<(list: readonly WireTrouble[]) => void>();
export const troubleGround = {
  set(list: readonly WireTrouble[]): void { now = list; for (const w of watching) w(now); },
  watch(fn: (list: readonly WireTrouble[]) => void): () => void { watching.add(fn); fn(now); return () => { watching.delete(fn); }; },
};
