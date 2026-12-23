import { findCell, waterAt, type FindState, type Structure } from '@frontier/shared';
import { structureFeed, type Built } from '../feed.ts';

/** What stands at the finds, for the picture. Where it stands and what makes way for it is shared data; colliders and clearings come with the land. */
const none: readonly Built[] = [];
/** A raft lies on the water, not on what is under it. */
const floated = (s: Structure): Built => (s.kind === 'f_raft' ? { ...s, y: (waterAt(s.x, s.z)?.level ?? 0) + 0.02 } : s);

/** Shows them until the returned function is called. */
export function showFinds(): () => void {
  structureFeed.add({ id: 'finds', structures: (cx, cz) => { const { structures } = findCell(cx, cz); return structures.length ? structures.map(floated) : none; } });
  return () => { structureFeed.remove('finds'); };
}

/** What I know of them, kept here for the signs: what is done with calls nobody any more. */
let known: ReadonlyMap<string, FindState> = new Map(), version = 0;
const quietUntil = new Map<string, number>();
export const findBook = {
  /** The game says so whenever it has heard something new. */
  set(m: ReadonlyMap<string, FindState>): void { known = m; version++; },
  /** Something that grows again: gone for so long, as far as I know. */
  hush(id: string, ms: number): void { quietUntil.set(id, performance.now() + ms); version++; },
  get version(): number { return version; },
  state: (id: string): FindState | undefined => known.get(id),
  quiet: (id: string): boolean => (quietUntil.get(id) ?? 0) > performance.now(),
};
