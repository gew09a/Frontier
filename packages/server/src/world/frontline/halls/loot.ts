import { randomUUID } from 'node:crypto';
import { basesFor, clampPlayers, regionAt, rollItem, type DungeonLoot, type ItemInstance, type Rng } from '@frontier/shared';
import type { Family } from '@frontier/shared/crafts';
import { FAMILY_OF, FRONT_PLAN, PACE, TOP_STRENGTH, frontMaterial, hallRares, nodeOf, purseOf, rarityAt, stepFor, type HallDef } from '@frontier/shared/frontline';
import type { Drops, PlayerEntity } from '../../../sim/entities.ts';

/**
 * What lies in a hall: stuff to make things of, more of the best the more have earned it, and now and then a finished thing. Everyday gear is made
 * (docs/FRONTLINE.md), so nobody has to go in there to be dressed. For one, two, three, four and five; each line at least as good as the one before.
 */
type BySize = readonly [number, number, number, number, number];
interface Row { /** Pieces of ordinary stuff, least and most, and how often. */ stuff: readonly [number, number]; often: number; /** Of the land's rarest, for one's own class, and of another kind. */ best: BySize; other: BySize; /** Of a finished thing, and how much stronger than the hall. */ gear: BySize; plus: BySize }
const NONE: BySize = [0, 0, 0, 0, 0];
export const HALL_LOOT: Readonly<Record<DungeonLoot['kind'], Row>> = {
  pack: { stuff: [1, 2], often: 0.45, best: NONE, other: NONE, gear: [0.02, 0.022, 0.025, 0.028, 0.03], plus: NONE },
  boss: { stuff: [3, 5], often: 1, best: [2, 3, 3, 4, 5], other: [0, 0, 1, 2, 2], gear: [0.2, 0.28, 0.36, 0.45, 0.55], plus: [0, 1, 1, 1, 2] },
  last: { stuff: [5, 8], often: 1, best: [3, 4, 5, 6, 8], other: [0, 1, 2, 3, 4], gear: [0.4, 0.5, 0.6, 0.75, 0.9], plus: [1, 1, 2, 2, 3] },
  chest: { stuff: [4, 6], often: 1, best: [0, 0, 1, 1, 2], other: NONE, gear: [0.1, 0.13, 0.16, 0.2, 0.25], plus: [0, 0, 1, 1, 1] },
  hoard: { stuff: [4, 7], often: 1, best: [2, 3, 4, 5, 6], other: [1, 1, 2, 2, 3], gear: [0.15, 0.2, 0.26, 0.33, 0.4], plus: [1, 1, 2, 2, 3] },
};
/** And coins, like somebody of this rank has on him (shared/src/frontline/trade.ts). */
const PURSE: Readonly<Record<DungeonLoot['kind'], Parameters<typeof purseOf>[0]>> = { pack: 'normal', boss: 'champion', last: 'boss', chest: 'elite', hoard: 'champion' };
/** The rare thing a mark is made of (gear/marks): how much of its chance there is for so many. */
export const RARE_FOR: BySize = [0.5, 0.62, 0.75, 0.88, 1];
const WEARS: Readonly<Record<PlayerEntity['classId'], Family>> = { warrior: 'metal', mage: 'fibre', ranger: 'hide' }, FAMILIES: readonly Family[] = ['metal', 'timber', 'fibre', 'hide'];

export function hallDrops(h: HallDef, l: Pick<DungeonLoot, 'kind'>, size: number, p: PlayerEntity, level: number, rng: Rng): Drops {
  const r = HALL_LOOT[l.kind], n = clampPlayers(size) - 1, country = regionAt(h.at.x, h.at.z), own = WEARS[p.classId], items: ItemInstance[] = [], goods: Record<string, number> = {};
  const give = (f: Family, step: number, much: number): void => { if (much > 0) { const { id } = frontMaterial(f, step, country); goods[id] = (goods[id] ?? 0) + much; } }, any = (): Family => FAMILIES[Math.floor(rng() * FAMILIES.length)]!;
  // Half of it is what one is dressed in, the rest what the place beside it lives on, or anything.
  if (rng() < r.often) give(rng() < 0.5 ? own : rng() < 0.5 ? FAMILY_OF[nodeOf(FRONT_PLAN, h.near).good] : any(), stepFor(level), r.stuff[0] + Math.floor(rng() * (r.stuff[1] - r.stuff[0] + 1)));
  give(own, 3, r.best[n]!); if (r.other[n]) give(FAMILIES.filter((f) => f !== own)[Math.floor(rng() * 3)]!, 3, r.other[n]!);
  if (l.kind !== 'pack' && rng() < 0.6) goods.potion = 1;
  if (l.kind === 'last') for (const o of hallRares(h.id)) if (rng() < o.chance * RARE_FOR[n]!) goods[o.id] = 1;
  if (rng() < r.gear[n]! * PACE.hallGear) { const ilvl = Math.min(TOP_STRENGTH, level + r.plus[n]!), all = basesFor(p.classId); items.push(rollItem(all[Math.min(all.length - 1, Math.floor(rng() * all.length))]!.id, ilvl, rarityAt(ilvl), rng, randomUUID(), { classId: p.classId })); }
  return { items, coins: purseOf(PURSE[l.kind], level, rng), goods };
}
