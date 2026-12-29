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
 * Everything out here is made for a number of people, as the war is: single beasts, what is small and what lies in wait for one, a pack for two, a
 * giant for two or three, all of it in gear as good as they are (measured with tests/bots/frontWild.ts, on top of worth.ts). (Great ones for 5 to 10 and caves for one to three: great.ts, caves.) Of a group all come together, so one of them is so
 * much less than one alone would be.
 */
export const MADE_FOR: Readonly<Record<WildRow['way'], number>> = { herd: 1, flock: 1, swarm: 1, lone: 1, ambush: 1, water: 1, stones: 1.4, back: 1.4, pack: 2, giant: 2.5 };
const ONE = { tough: 1.02, fierce: 0.92 }, MANY = { tough: 0.62, fierce: 0.72 }, /** Two people do twice as much, but only one of them is bitten at a time. */ PEOPLE = { tough: 0.9, fierce: 0.6 };
const shareOf = (r: WildRow): { tough: number; fierce: number } => {
  if (r.way === 'herd' || r.way === 'flock') return { tough: r.way === 'flock' ? 0.5 : 0.78, fierce: 0.62 };
  const n = (r.n[0] + r.n[1]) / 2, people = MADE_FOR[r.way] * (r.way === 'pack' && n < 2 ? 0.75 : 1), more = { tough: people ** PEOPLE.tough, fierce: people ** PEOPLE.fierce };
  // Its rank has made a giant large already (archetypes.ts), and what is small is made small by its kind.
  if (r.way === 'giant') return { tough: more.tough * 0.55, fierce: more.fierce * 0.56 };
  if (r.draft.kind === 'swarm') return { tough: 0.85, fierce: Math.min(1, 2.6 / n) };
  // Several that are for one all the same bite one and the same.
  const alone = people === 1 && n > 1 ? 0.62 : 1;
  return { tough: (more.tough * ONE.tough) / n ** MANY.tough, fierce: (more.fierce * ONE.fierce * alone) / n ** MANY.fierce };
};
export const WILD_KINDS: readonly WildKind[] = WILD_ROWS.map((r) => {
  const life = kindOfBody({ id: 'boar', body: r.draft.body });
  return { ...r, enemy: `front:wild_${r.id}` as const, mild: r.way === 'herd' || r.way === 'flock', more: r.way === 'giant' || r.way === 'back' ? 8 : r.when === 'night' ? 8 : 0, buried: r.way === 'ambush' && (life === 'worm' || life === 'dead') };
});
export const WILD_FOES = Object.fromEntries(WILD_KINDS.map((k) => {
  const s = shareOf(k);
  return [k.enemy, enemyFrom('cinderlands', k.enemy, { ...k.draft, level: 12, carries: 'none', loot: 'none', tough: (k.draft.tough ?? 1) * s.tough, fierce: (k.draft.fierce ?? 1) * s.fierce })];
})) as Readonly<Record<FrontFoeId, EnemyDef>>;
