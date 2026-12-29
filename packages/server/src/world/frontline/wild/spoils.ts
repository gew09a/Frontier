import { ENEMIES, kindOfBody, regionAt, type EnemyId, type Rng } from '@frontier/shared';
import { LEAVES, ON_IT, WILD_KINDS, frontMaterial, madeOf, stepFor, type WildKind } from '@frontier/shared/frontline';
import type { EnemyEntity } from '../../../sim/entities.ts';

/** What the country's own have on them (shared/src/frontline/wild/takings.ts), for one of those who had a part in it. The hide is taken by hand (crafts/gather.ts). */
const KIND = new Map<string, WildKind>(WILD_KINDS.map((k) => [k.enemy, k]));
/** With several of them each finds a little less, and all together more. */
const share = (e: EnemyEntity): number => 1 / Math.sqrt(Math.max(1, e.credit.size));
export function wildSpoils(e: EnemyEntity, rng: Rng): Record<string, number> {
  const k = KIND.get(e.def.id), out: Record<string, number> = {}; if (!k) return out;
  const give = (id: string, n: number): void => { if (n > 0) out[id] = (out[id] ?? 0) + n; }, some = share(e), big = e.def.radius >= 0.9 ? 1 : 0;
  const [meat, bone] = ON_IT[kindOfBody(ENEMIES[e.def.id as EnemyId]) ?? ''] ?? [0, 0], less = e.def.small ? 0.4 : 1;
  if (rng() < meat * some * less) give('game_meat', 1 + big + (rng() < 0.4 ? 1 : 0));
  if (rng() < bone * some * less) give('beast_bone', 1 + big);
  const back = k.way === 'back', of = madeOf(e.def.body ?? ''), often = back ? LEAVES.back : k.way === 'giant' ? LEAVES.giant : e.def.small ? LEAVES.small : LEAVES.one, country = regionAt(e.move.x, e.move.z);
  if (of && rng() < often * (back || k.way === 'giant' ? 1 : some)) give(frontMaterial(of, stepFor(e.level), country).id, back ? 3 + Math.floor(rng() * 3) : k.way === 'giant' ? 2 + Math.floor(rng() * 2) : 1);
  // What had gone for good has something on it nobody has seen for a while.
  if (back && rng() < 0.15 * some) give(frontMaterial(of ?? 'hide', 3, country).id, 1);
  return out;
}
