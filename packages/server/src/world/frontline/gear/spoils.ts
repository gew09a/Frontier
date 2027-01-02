import { randomUUID } from 'node:crypto';
import { basesFor, regionAt, rollItem, type ItemInstance, type Rng } from '@frontier/shared';
import { hideOf, type Family } from '@frontier/shared/crafts';
import { FAMILY_OF, FRONT_PLAN, PACE, TOP_STRENGTH, frontMaterial, isWild, madeOf, nodeOf, purseOf, rarityAt, stepFor } from '@frontier/shared/frontline';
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
const AT_WORK: Readonly<Partial<Record<string, Family>>> = { 'front:feller': 'timber', 'front:elf_feller': 'timber', 'front:hauler': 'timber', 'front:dwarf_hauler': 'timber', 'front:barker': 'timber', 'front:kerf': 'timber', 'front:digger': 'metal', 'front:dwarf_digger': 'metal', 'front:sifter': 'metal', 'front:old_seam': 'metal', 'front:gleaner': 'fibre', 'front:elf_gleaner': 'fibre', 'front:row_caller': 'fibre', 'front:mother_tow': 'fibre', 'front:drover': 'hide' };
const FINDS: Readonly<Record<Rank, { /** How much better than its owner a finished thing is. */ plus: number; /** Pieces of stuff of his own strength, least and most. */ stuff: readonly [number, number]; how: keyof typeof PACE.spoils; /** Of the fourth step. */ best: number }>> = {
  normal: { plus: 0, stuff: [1, 2], how: 'normal', best: 0 }, elite: { plus: 1, stuff: [2, 3], how: 'elite', best: 0 },
  champion: { plus: 2, stuff: [4, 6], how: 'lord', best: 3 }, boss: { plus: 2, stuff: [8, 12], how: 'lord', best: 10 },
};
/** So often what somebody has on him is what the place lives on that he holds: iron at a mine, cloth at a mill. */
const OF_THE_PLACE = 0.35;
/** Soldiers carry iron and wood more than anything; everybody gets rather what his own class is dressed in. */
const HAVE: readonly Family[] = ['metal', 'timber', 'fibre', 'metal', 'timber'];
const WEARS: Readonly<Record<PlayerEntity['classId'], Family>> = { warrior: 'metal', mage: 'fibre', ranger: 'hide' };

/** Everybody who had a part in it looks for himself, and all of them together find what one alone would have found. How often anybody finds something is said in gear/pace.ts. */
const forOne = (e: EnemyEntity): number => (e.def.rank === 'normal' || e.def.rank === 'elite' ? 1 / Math.max(1, e.credit.size) : 1);

/** Beasts have a hide on them already, and no pockets. */
const isBeast = (e: EnemyEntity): boolean => isWild(e.def.id) || hideOf(e.def, e.level) !== null || e.def.still === true;
/** Coins: everybody who had a part in it finds his own, as in the first world. Whoever is no person has none. */
export const frontPurse = (e: EnemyEntity, rng: Rng): number => (isBeast(e) || madeOf(e.def.body ?? '') !== null ? 0 : purseOf(e.def.rank, e.level, rng));

export function frontSpoils(e: EnemyEntity, p: PlayerEntity, rng: Rng): { items: ItemInstance[]; goods: Record<string, number> } {
  const own = greatSpoils(e, p, rng) ?? delveSpoils(e, p, rng); if (own) return own;
  const f = FINDS[e.def.rank], items: ItemInstance[] = [], goods: Record<string, number> = {}, give = (id: string, n: number): void => { if (n > 0) goods[id] = (goods[id] ?? 0) + n; };
  const between = ([a, b]: readonly [number, number]): number => a + Math.floor(rng() * (b - a + 1)), country = regionAt(e.move.x, e.move.z), spawn = frontSpawn(e.slot?.spawn), here = spawn ? FAMILY_OF[nodeOf(FRONT_PLAN, spawn.front).good] : null;
  /** Whoever works somewhere has on him what he works with. */
  const family = (): Family => AT_WORK[e.def.id] ?? (here && rng() < OF_THE_PLACE ? here : rng() < 0.45 ? WEARS[p.classId] : HAVE[Math.floor(rng() * HAVE.length)]!);
  for (const [id, n] of Object.entries(rareSpoils(e, rng))) give(id, n);
  for (const [id, n] of Object.entries(wildSpoils(e, rng))) give(id, n);
  const beast = isWild(e.def.id) || hideOf(e.def, e.level) !== null;
  const k = forOne(e), often = PACE.spoils[f.how];
  if (!beast && rng() < often.stuff * k) give(frontMaterial(family(), stepFor(e.level), country).id, between(f.stuff));
  if (f.best > 0) { give(frontMaterial(WEARS[p.classId], 3, country).id, f.best); if (rng() < 0.5) give(frontMaterial(HAVE[Math.floor(rng() * 3)]!, 3, country).id, Math.ceil(f.best / 2)); }
  if (!beast && rng() < often.gear * k) {
    const ilvl = Math.min(TOP_STRENGTH, e.level + Math.round(f.plus * rng())), all = basesFor(p.classId);
    items.push(rollItem(all[Math.min(all.length - 1, Math.floor(rng() * all.length))]!.id, ilvl, rarityAt(ilvl), rng, randomUUID(), { classId: p.classId }));
  }
  return { items, goods };
}
