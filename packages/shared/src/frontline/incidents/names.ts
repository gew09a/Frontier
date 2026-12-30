import { hashString } from '../../rng.ts';
import type { WildDef } from '../types.ts';

/** What people of ours call the places of the wild, once something has begun there: on the boards, and in what one is asked to do. By the id, so that a place keeps its name. */
const CALLED: Readonly<Partial<Record<WildDef['kind'], readonly string[]>>> = {
  rift: ['Gallows Hill', 'Fox Hill', 'Crow Hill', 'Long Hollow', 'Thorn Hollow', 'Stone Ridge', 'Birch Hollow', 'Badger Hill'],
  den: ['the Bone Cave', 'Bear Hollow', 'the Old Den', 'the Black Cave'],
  ruin: ['the Ruined Chapel', 'the Old Cellars', 'the Ruined Tollhouse', 'the Ruined Abbey'],
};
export function calledHere(w: Pick<WildDef, 'id' | 'kind'>, all: readonly Pick<WildDef, 'id' | 'kind'>[]): string {
  const names = CALLED[w.kind] ?? ['the old ruins'], same = all.filter((o) => o.kind === w.kind).map((o) => o.id).sort(), n = same.indexOf(w.id);
  // One after the other, and only when there are more places than names does the same one come again.
  return names[(n < 0 ? hashString(w.id) : n) % names.length]!;
}
