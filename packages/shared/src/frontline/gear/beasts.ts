import type { EnemyDef } from '../../data/enemies.ts';
import { enemyFrom } from '../../realm/archetypes.ts';
import type { FrontFoeId } from '../foes.ts';
import { WILD_FOES } from '../wild/beasts.ts';
import { GREAT_FOES } from '../wild/great.ts';
import { CAVE_FOES } from '../wild/caveFoes.ts';
import { LAND_GOODS } from './goods/index.ts';

/**
 * Whatever has a name of its own out there, one of each: in every country an old one that nobody has come home from, each day somewhere else
 * (goods/). Everything else that lives in the country is in wild/; both are in the book of all enemies from here.
 */
export const OLD_ONES = LAND_GOODS.flatMap((g) => g.old).map((r) => ({ ...r, enemy: `front:old_${r.id}` as const }));
/** An old one is a match for a careful player with good gear, or for two. */
const OLD = { tough: 1.25, fierce: 0.9 };
export const FRONT_BEASTS = Object.fromEntries([
  ...Object.entries(WILD_FOES), ...Object.entries(GREAT_FOES), ...Object.entries(CAVE_FOES),
  ...OLD_ONES.map((b) => [b.enemy, enemyFrom('cinderlands', b.enemy, { ...b.draft, level: 12, carries: 'none', tough: (b.draft.tough ?? 1) * OLD.tough, fierce: (b.draft.fierce ?? 1) * OLD.fierce })] as const),
]) as Readonly<Record<FrontFoeId, EnemyDef>>;
/** So long an old one keeps to one place; then it is somewhere else in its country, killed or not. */
export const LAIR_MS = 50 * 60_000;
export const spanOf = (now: number): number => Math.floor(now / LAIR_MS);
