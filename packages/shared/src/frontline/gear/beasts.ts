import type { EnemyDef } from '../../data/enemies.ts';
import { enemyFrom } from '../../realm/archetypes.ts';
import type { FrontFoeId } from '../foes.ts';
import { WILD_FOES } from '../wild/beasts.ts';
import { GREAT_FOES } from '../wild/great.ts';
import { CAVE_FOES } from '../wild/caveFoes.ts';
import { LAND_GOODS, homeNow } from './goods/index.ts';

/**
 * Whatever has a name of its own out there, one of each: in every country one or more that nobody has come home from, each day somewhere else
 * (goods/). Everything else that lives in the country is in wild/; both are in the book of all enemies from here.
 */
const EVERY_OLD = LAND_GOODS.flatMap((g) => g.old).map((r) => ({ ...r, enemy: `front:old_${r.id}` as const }));
/** Those that are about: whoever's country is on no map, and stands in for none, rests (goods/index.ts). */
export const OLD_ONES = EVERY_OLD.flatMap((r) => { const at = homeNow(r.in); return at === null ? [] : [{ ...r, in: at }]; });
/** An old one is a match for a careful player with good gear, or for two. */
const OLD = { tough: 1.25, fierce: 0.9 };
export const FRONT_BEASTS = Object.fromEntries([
  ...Object.entries(WILD_FOES), ...Object.entries(GREAT_FOES), ...Object.entries(CAVE_FOES),
  ...EVERY_OLD.map((b) => [b.enemy, enemyFrom('cinderlands', b.enemy, { ...b.draft, level: 12, carries: 'none', tough: (b.draft.tough ?? 1) * OLD.tough, fierce: (b.draft.fierce ?? 1) * OLD.fierce })] as const),
]) as Readonly<Record<FrontFoeId, EnemyDef>>;
/** So long an old one keeps to one place; then it is somewhere else in its country, killed or not. */
export const LAIR_MS = 50 * 60_000;
export const spanOf = (now: number): number => Math.floor(now / LAIR_MS);
