import { hashString } from '../../rng.ts';
import type { WildDef } from '../types.ts';

/** What people of ours call the places of the wild, once something has begun there: on the boards, and in what one is asked to do. By the id, so that a place keeps its name. */
const CALLED: Readonly<Partial<Record<WildDef['kind'], readonly string[]>>> = {
  rift: ['the Drum Yard', 'the Smoking Door', 'the Short Way', 'Somebody Else\'s Gate', 'the Hide Gate', 'the Back Stairs', 'the Loud Corner', 'Where the Goats Listen'],
  den: ['the Bone Room', 'the Warm Hole', 'Where the Goats Went', 'the Cellar with Teeth'],
  ruin: ['the Knocking House', 'Nine Cellars', 'the Toll of the Dead', 'the Cold Pews'],
};
export function calledHere(w: Pick<WildDef, 'id' | 'kind'>, all: readonly Pick<WildDef, 'id' | 'kind'>[]): string {
  const names = CALLED[w.kind] ?? ['the old place'], same = all.filter((o) => o.kind === w.kind).map((o) => o.id).sort(), n = same.indexOf(w.id);
  // One after the other, and only when there are more places than names does the same one come again.
  return names[(n < 0 ? hashString(w.id) : n) % names.length]!;
}
