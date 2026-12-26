import { FIND_KINDS, FIND_LIST, clearingOf, findCell, seatOf, type FindKindId, type FindState, type Structure } from '@frontier/shared';
import type { Yard } from '../ways.ts';
import { structureFeed, type Built } from '../feed.ts';

/** What stands at the finds, for the picture. Where it stands and what makes way for it is shared data; colliders and clearings come with the land. */
const none: readonly Built[] = [];
const seated = (s: Structure): Built => { const at = seatOf(s); return at ? { ...s, ...at } : s; };

/** From here on a hut that belongs to a find is smaller than a letter on this screen. Working out what stands there takes longer than everything else about an empty piece of land. */
const FAR_M = 1500;
/** Where nobody treads: what grows, what has fallen from the sky, what lies in the water. */
const UNTROD: ReadonlySet<FindKindId> = new Set(['herb', 'ore', 'fruit', 'bees', 'raft', 'fishing', 'snare', 'bones', 'hollow', 'cache', 'mound', 'eyrie', 'page', 'chart', 'heart']);
/** Shows them until the returned function is called. */
export function showFinds(): () => void {
  const yards = FIND_LIST.filter((f) => !UNTROD.has(f.kind)).map((f): Yard => ({ x: f.x, z: f.z, r: Math.min(FIND_KINDS[f.kind].calm ? 4.2 : 3, clearingOf(f) * 0.7), grade: 0.3 }));
  structureFeed.add({ id: 'finds', reach: FAR_M, yards: () => yards, structures: (cx, cz) => { const { structures } = findCell(cx, cz); return structures.length ? structures.map(seated) : none; } });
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
