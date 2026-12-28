import { sin, cos } from '../../exact.ts';
import type { EnemyDef } from '../../data/enemies.ts';
import { enemyFrom } from '../../realm/archetypes.ts';
import type { FrontFoeId } from '../foes.ts';
import { hashString, mulberry32 } from '../../rng.ts';
import { LAND_GOODS } from './goods/index.ts';

/**
 * What lives in a land without belonging to anybody: a list for each land (goods/). Herds that mind their own business, a few that do not,
 * and in every country one old one that nobody has come home from, each day somewhere else. A spawn says its own level.
 */
const ids = <T extends { id: string }>(rows: readonly T[], pre: string): (T & { enemy: FrontFoeId })[] => rows.map((r) => ({ ...r, enemy: `front:${pre}${r.id}` as const }));
export const FRONT_HERDS = LAND_GOODS.flatMap((g) => ids(g.beasts, 'wild_'));
export const OLD_ONES = LAND_GOODS.flatMap((g) => ids(g.old, 'old_'));
/** An old one is a match for a careful player with good gear, or for two. */
const OLD = { tough: 1.25, fierce: 0.9 };
export const FRONT_BEASTS = Object.fromEntries([
  ...FRONT_HERDS.map((b) => [b.enemy, enemyFrom('cinderlands', b.enemy, { ...b.draft, level: 12, carries: 'none', tough: (b.draft.tough ?? 1) * 0.8, fierce: (b.draft.fierce ?? 1) * 0.75 })] as const),
  ...OLD_ONES.map((b) => [b.enemy, enemyFrom('cinderlands', b.enemy, { ...b.draft, level: 12, carries: 'none', tough: (b.draft.tough ?? 1) * OLD.tough, fierce: (b.draft.fierce ?? 1) * OLD.fierce })] as const),
]) as Readonly<Record<FrontFoeId, EnemyDef>>;
/** Herds in a cell of 64 m, on average, where the ground is right for any. */
const HERDS = 0.3;
export interface Herd { enemy: FrontFoeId; mild: boolean; at: readonly { x: number; z: number }[] }
/** What there is in a cell, before anybody has asked whether one can stand there. The same every time. */
export function herdAt(cx: number, cz: number, cell: number, countryAt: (x: number, z: number) => string | null): Herd | null {
  const rng = mulberry32(hashString(`herd ${cx} ${cz}`));
  if (rng() >= HERDS) return null;
  const x = (cx + 0.2 + rng() * 0.6) * cell, z = (cz + 0.2 + rng() * 0.6) * cell, country = countryAt(x, z), kinds = FRONT_HERDS.filter((b) => country !== null && b.in.includes(country)), b = kinds[Math.floor(rng() * kinds.length)];
  if (!b) return null;
  const n = b.herd[0] + Math.floor(rng() * (b.herd[1] - b.herd[0] + 1)), turn = rng() * 6.28;
  return { enemy: b.enemy, mild: b.mild === true, at: Array.from({ length: n }, (_, i) => { const a = turn + i * 2.4, d = n > 1 ? 2 + i * 1.1 : 0; return { x: x + sin(a) * d, z: z + cos(a) * d }; }) };
}
/** So long an old one keeps to one place; then it is somewhere else in its country, killed or not. */
export const LAIR_MS = 50 * 60_000;
export const spanOf = (now: number): number => Math.floor(now / LAIR_MS);
