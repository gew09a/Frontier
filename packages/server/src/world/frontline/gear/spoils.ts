import { randomUUID } from 'node:crypto';
import { basesFor, regionAt, rollItem, type ItemInstance, type Rng } from '@frontier/shared';
import { hideOf, type Family } from '@frontier/shared/crafts';
import { FAMILY_OF, FRONT_PLAN, TOP_STRENGTH, frontMaterial, isWild, nodeOf, rarityAt, stepFor } from '@frontier/shared/frontline';
import type { EnemyEntity, PlayerEntity } from '../../../sim/entities.ts';
import { frontSpawn } from '../war/people.ts';
import { delveSpoils } from '../wild/delves.ts';
import { greatSpoils } from '../wild/great.ts';
import { wildSpoils } from '../wild/spoils.ts';
import { rareSpoils } from './marks.ts';

/**
 * What the dead of this war have on them. Everyday gear is made; now and then one of them wears something worth taking.
 * What he more often has is stuff: the straps, the iron, the shaft of his spear. The best stuff only their best people have.
 */
type Rank = EnemyEntity['def']['rank'];
const FINDS: Readonly<Record<Rank, { /** Of a finished thing, and how much better than its owner. */ gear: number; plus: number; /** Pieces of stuff of his own strength, least and most, and how often. */ stuff: readonly [number, number]; often: number; /** Of the fourth step. */ best: number }>> = {
  normal: { gear: 0.012, plus: 0, stuff: [1, 2], often: 0.22, best: 0 }, elite: { gear: 0.08, plus: 1, stuff: [2, 3], often: 0.9, best: 0 },
  champion: { gear: 1, plus: 2, stuff: [4, 6], often: 1, best: 3 }, boss: { gear: 1, plus: 2, stuff: [8, 12], often: 1, best: 10 },
};
/** So often what somebody has on him is what the place lives on that he holds: iron at a mine, cloth at a mill. */
const OF_THE_PLACE = 0.35;
/** Soldiers carry iron and wood more than anything; everybody gets rather what his own class is dressed in. */
const HAVE: readonly Family[] = ['metal', 'timber', 'fibre', 'metal', 'timber'];
const WEARS: Readonly<Record<PlayerEntity['classId'], Family>> = { warrior: 'metal', mage: 'fibre', ranger: 'hide' };

/** Everybody who had a part in it looks for himself, so for six there would be six times as much. They find less each, and more all together. A captain has enough for all. */
const forOne = (e: EnemyEntity): number => (e.def.rank === 'normal' || e.def.rank === 'elite' ? 1 / Math.sqrt(Math.max(1, e.credit.size)) : 1);

export function frontSpoils(e: EnemyEntity, p: PlayerEntity, rng: Rng): { items: ItemInstance[]; goods: Record<string, number> } {
  const own = greatSpoils(e, p, rng) ?? delveSpoils(e, p, rng); if (own) return own;
  const f = FINDS[e.def.rank], items: ItemInstance[] = [], goods: Record<string, number> = {}, give = (id: string, n: number): void => { if (n > 0) goods[id] = (goods[id] ?? 0) + n; };
  const between = ([a, b]: readonly [number, number]): number => a + Math.floor(rng() * (b - a + 1)), country = regionAt(e.move.x, e.move.z), spawn = frontSpawn(e.slot?.spawn), here = spawn ? FAMILY_OF[nodeOf(FRONT_PLAN, spawn.front).good] : null;
  const family = (): Family => (here && rng() < OF_THE_PLACE ? here : rng() < 0.45 ? WEARS[p.classId] : HAVE[Math.floor(rng() * HAVE.length)]!);
  for (const [id, n] of Object.entries(rareSpoils(e, rng))) give(id, n);
  for (const [id, n] of Object.entries(wildSpoils(e, rng))) give(id, n);
  // Beasts have a hide on them already, and no pockets.
  const beast = isWild(e.def.id) || hideOf(e.def, e.level) !== null;
  const k = forOne(e);
  if (!beast && rng() < f.often * k) give(frontMaterial(family(), stepFor(e.level), country).id, between(f.stuff));
  if (f.best > 0) { give(frontMaterial(WEARS[p.classId], 3, country).id, f.best); if (rng() < 0.5) give(frontMaterial(HAVE[Math.floor(rng() * 3)]!, 3, country).id, Math.ceil(f.best / 2)); }
  if (!beast && rng() < f.gear * k) {
    const ilvl = Math.min(TOP_STRENGTH, e.level + Math.round(f.plus * rng())), all = basesFor(p.classId);
    items.push(rollItem(all[Math.min(all.length - 1, Math.floor(rng() * all.length))]!.id, ilvl, rarityAt(ilvl), rng, randomUUID(), { classId: p.classId }));
  }
  return { items, goods };
}
