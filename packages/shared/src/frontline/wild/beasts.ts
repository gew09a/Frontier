import type { EnemyDef } from '../../data/enemies.ts';
import { kindOfBody } from '../../data/pastimes.ts';
import { enemyFrom } from '../../realm/archetypes.ts';
import type { FrontFoeId } from '../foes.ts';
import { WILD_ROWS } from './kinds.ts';
import type { WildRow } from './types.ts';

/** A row, and what follows from it. */
export interface WildKind extends WildRow {
  readonly enemy: FrontFoeId;
  /** Minds its own business until somebody else does not, and then it is alone. */ readonly mild: boolean;
  /** So much stronger than the country it stands in, in power. */ readonly more: number;
  /** Lies in the ground, and is not seen before it gets up. */ readonly buried: boolean;
}
/**
 * How much one of a group is of what one alone would be: all of them come together, so three of them are one and a half, and five not quite two.
 * Somebody whose gear is as good as they are beats one, sweats against a pack, and is glad of company for more.
 */
const ONE = { tough: 1.02, fierce: 0.92 }, MANY = { tough: 0.62, fierce: 0.72 };
const shareOf = (r: WildRow): { tough: number; fierce: number } => {
  if (r.way === 'herd' || r.way === 'flock') return { tough: r.way === 'flock' ? 0.5 : 0.78, fierce: 0.62 };
  if (r.way === 'giant') return { tough: 1.25, fierce: 0.95 };
  const n = (r.n[0] + r.n[1]) / 2;
  // What is small is made small by its kind already (archetypes.ts).
  if (r.draft.kind === 'swarm') return { tough: 0.85, fierce: Math.min(1, 3 / n) };
  return { tough: ONE.tough / n ** MANY.tough, fierce: ONE.fierce / n ** MANY.fierce };
};
export const WILD_KINDS: readonly WildKind[] = WILD_ROWS.map((r) => {
  const life = kindOfBody({ id: 'boar', body: r.draft.body });
  return { ...r, enemy: `front:wild_${r.id}` as const, mild: r.way === 'herd' || r.way === 'flock', more: r.way === 'giant' ? 8 : r.when === 'night' ? 8 : 0, buried: r.way === 'ambush' && (life === 'worm' || life === 'dead') };
});
export const WILD_FOES = Object.fromEntries(WILD_KINDS.map((k) => {
  const s = shareOf(k);
  return [k.enemy, enemyFrom('cinderlands', k.enemy, { ...k.draft, level: 12, carries: 'none', loot: 'none', tough: (k.draft.tough ?? 1) * s.tough, fierce: (k.draft.fierce ?? 1) * s.fierce })];
})) as Readonly<Record<FrontFoeId, EnemyDef>>;
