import { randomUUID } from 'node:crypto';
import { basesFor, rollItem, type ItemInstance, type Rng } from '@frontier/shared';
import type { Family } from '@frontier/shared/crafts';
import { TOP_STRENGTH, frontMaterial, rarityAt, stepFor } from '@frontier/shared/frontline';
import type { EnemyEntity, PlayerEntity } from '../../../sim/entities.ts';

/**
 * What the dead of this war have on them. Everyday gear is made; now and then one of them wears something worth taking.
 * What he always has is stuff: the straps, the iron, the shaft of his spear. The best stuff only their best people have.
 */
type Rank = EnemyEntity['def']['rank'];
const FINDS: Readonly<Record<Rank, { /** Of a finished thing, and how much better than its owner. */ gear: number; plus: number; /** Pieces of stuff of his own strength, least and most, and how often. */ stuff: readonly [number, number]; often: number; /** Of the fourth step. */ best: number }>> = {
  normal: { gear: 0.05, plus: 0, stuff: [1, 2], often: 0.5, best: 0 }, elite: { gear: 0.22, plus: 1, stuff: [2, 4], often: 1, best: 0 },
  champion: { gear: 1, plus: 2, stuff: [4, 6], often: 1, best: 3 }, boss: { gear: 1, plus: 2, stuff: [8, 12], often: 1, best: 10 },
};
/** Soldiers carry iron and wood more than anything; everybody gets rather what his own class is dressed in. */
const HAVE: readonly Family[] = ['metal', 'timber', 'fibre', 'metal', 'timber'];
const WEARS: Readonly<Record<PlayerEntity['classId'], Family>> = { warrior: 'metal', mage: 'fibre', ranger: 'hide' };

export function frontSpoils(e: EnemyEntity, p: PlayerEntity, rng: Rng): { items: ItemInstance[]; goods: Record<string, number> } {
  const f = FINDS[e.def.rank], items: ItemInstance[] = [], goods: Record<string, number> = {}, give = (id: string, n: number): void => { if (n > 0) goods[id] = (goods[id] ?? 0) + n; };
  const between = ([a, b]: readonly [number, number]): number => a + Math.floor(rng() * (b - a + 1)), family = (): Family => (rng() < 0.45 ? WEARS[p.classId] : HAVE[Math.floor(rng() * HAVE.length)]!);
  // Beasts have a hide on them already, and no pockets.
  const beast = e.def.body !== undefined && /wolf|hound|boar|bear|horse|deer|cat|drake/.test(e.def.body);
  if (!beast && rng() < f.often) give(frontMaterial(family(), stepFor(e.level)).id, between(f.stuff));
  if (f.best > 0) { give(frontMaterial(WEARS[p.classId], 3).id, f.best); if (rng() < 0.5) give(frontMaterial(HAVE[Math.floor(rng() * 3)]!, 3).id, Math.ceil(f.best / 2)); }
  if (!beast && rng() < f.gear) {
    const ilvl = Math.min(TOP_STRENGTH, e.level + Math.round(f.plus * rng())), all = basesFor(p.classId);
    items.push(rollItem(all[Math.min(all.length - 1, Math.floor(rng() * all.length))]!.id, ilvl, rarityAt(ilvl), rng, randomUUID(), { classId: p.classId }));
  }
  return { items, goods };
}
