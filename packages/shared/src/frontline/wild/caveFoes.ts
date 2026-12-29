import type { EnemyDef } from '../../data/enemies.ts';
import { enemyFrom } from '../../realm/archetypes.ts';
import type { FrontFoeId } from '../foes.ts';
import { CAVE_KINDS } from './caves.ts';
import type { Nature } from './types.ts';

/** Who lives in the caves (caves.ts) and nowhere else, for the book of all enemies: a leaf, as every table that goes in there. */
export type CavePeople = 1 | 2 | 3;
export const dwellerId = (n: Nature): FrontFoeId => `front:cave_${n}`, lastId = (n: Nature, people: CavePeople): FrontFoeId => `front:cave_${n}_last${people}`;
/** Whoever sits at the end of one for one, two or three. Two do twice as much, and only one of them is bitten at a time. */
const LAST: Readonly<Record<CavePeople, { tough: number; fierce: number }>> = { 1: { tough: 1.15, fierce: 0.38 }, 2: { tough: 2.4, fierce: 0.48 }, 3: { tough: 4.4, fierce: 0.52 } };
export const CAVE_FOES = Object.fromEntries((Object.keys(CAVE_KINDS) as Nature[]).flatMap((n) => {
  const k = CAVE_KINDS[n], plain = { level: 12, carries: 'none' as const, loot: 'none' as const };
  return [
    [dwellerId(n), enemyFrom('cinderlands', dwellerId(n), { ...k.dweller, ...plain, tough: 0.8, fierce: 0.66 })] as const,
    ...([1, 2, 3] as const).map((p) => [lastId(n, p), enemyFrom('cinderlands', lastId(n, p), { ...k.last, ...plain, rank: 'elite', scale: (k.last.scale ?? 1) * (0.92 + p * 0.06), ...LAST[p] })] as const),
  ];
})) as Readonly<Record<FrontFoeId, EnemyDef>>;
