import { NO_CRAFTS, type CraftState } from '@frontier/shared/crafts';

/** What I know of making things, for those who draw veins and those who draw windows. `taken` in performance.now(). */
let crafts: CraftState = NO_CRAFTS, version = 0, next = Infinity;
export const craftStore = {
  get state(): CraftState { return crafts; },
  /** Goes up whenever anything changes. */
  get version(): number { return version; },
  set(s: Omit<CraftState, 'taken'>, left: Readonly<Record<string, number>>, now = performance.now()): void {
    crafts = { trades: s.trades, now: s.now, made: s.made, taken: Object.fromEntries(Object.entries(left).map(([id, ms]) => [id, now + ms])) };
    next = Math.min(Infinity, ...Object.values(crafts.taken)); version++;
  },
  grown: (id: string, now = performance.now()): boolean => (crafts.taken[id] ?? 0) <= now,
  /** Something has grown again since anybody last looked. */
  due(now: number): boolean { if (now < next) return false; next = Math.min(Infinity, ...Object.values(crafts.taken).filter((t) => t > now)); version++; return true; },
};
