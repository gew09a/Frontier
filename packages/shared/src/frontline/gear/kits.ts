import type { Known } from '../../data/training.ts';
import type { ClassId } from '../../data/types.ts';
import type { ItemInstance } from '../../items/types.ts';
import { SKILL_RANK, START, allOf } from './learning.ts';

/**
 * The weapon in somebody's hands decides two of his abilities. The first of a class is how it has always fought; the other
 * one takes two buttons away and gives two others, in the same places on the bar.
 */
export type KitId = 'shield' | 'greataxe' | 'ember' | 'orb' | 'longbow' | 'crossbow' | ArmsId;
/** Weapons that belong to nobody: taken up from the battlefield, used up, gone (arms.ts). */
export type ArmsId = 'brutes_maul';
type Pair = readonly [string, string];
export interface KitDef {
  id: KitId; name: string; /** One line for whoever is choosing. */ blurb: string;
  /** Null: whoever has it in his hands. */ classId: ClassId | null;
  /** What is held for it, by the ids of items/bases.ts. The first one of a class is for everything else. */ weapons: readonly string[];
  /** The two abilities it brings. They lie in the places of whatever two were there before. */ pair: Pair;
}
export const KITS: Readonly<Record<KitId, KitDef>> = {
  shield: { id: 'shield', classId: 'warrior', name: 'Sword and Shield', blurb: 'Good defense. Can interrupt casts and stun enemies.', weapons: ['shield'], pair: ['shield_bash', 'shield_slam'] },
  greataxe: { id: 'greataxe', classId: 'warrior', name: 'Great Axe', blurb: 'High damage. Can pull enemies out of a group and knock them down.', weapons: ['greataxe', 'maul', 'greatsword'], pair: ['hook_and_haul', 'fell'] },
  ember: { id: 'ember', classId: 'mage', name: 'Ember Staff', blurb: 'High fire damage, but you have to stand still to cast.', weapons: ['staff'], pair: ['firebolt', 'meteor'] },
  orb: { id: 'orb', classId: 'mage', name: 'Frost Orb', blurb: 'Frost damage and slows. Can be used while moving.', weapons: ['orb'], pair: ['cold_needles', 'slow_moon'] },
  longbow: { id: 'longbow', classId: 'ranger', name: 'Longbow', blurb: 'High damage from a long distance.', weapons: ['bow'], pair: ['quick_shot', 'aimed_shot'] },
  crossbow: { id: 'crossbow', classId: 'ranger', name: 'Heavy Crossbow', blurb: 'Heavy shots that push enemies back.', weapons: ['crossbow'], pair: ['crank_bolt', 'through_the_lot'] },
  brutes_maul: { id: 'brutes_maul', classId: null, name: 'Brute\'s Maul', blurb: 'A huge weapon dropped by a Vhar brute. Breaks after a few hits.', weapons: [], pair: ['maul_crush', 'maul_hurl'] },
};
const PLAIN: Readonly<Record<ClassId, KitId>> = { warrior: 'shield', mage: 'ember', ranger: 'longbow' };
const OTHER: Readonly<Record<ClassId, KitId>> = { warrior: 'greataxe', mage: 'orb', ranger: 'crossbow' };

/** By what is in the hands: the other way of the class as soon as something of its kind is held. */
export function kitFor(c: ClassId, hands: { mainhand: Pick<ItemInstance, 'base'> | null; offhand: Pick<ItemInstance, 'base'> | null }): KitId {
  const held = [hands.mainhand?.base, hands.offhand?.base];
  return KITS[OTHER[c]].weapons.some((w) => held.includes(w)) ? OTHER[c] : PLAIN[c];
}

/** What somebody can do who has learned this, with this in his hands. A weapon off the battlefield asks nobody what he has learned: it brings both of its own. */
export function knownBy(c: ClassId, learned: readonly string[], kit: KitId = PLAIN[c]): Known {
  const mine = KITS[PLAIN[c]].pair, now = KITS[kit].pair, any = KITS[kit].classId === null, all: readonly string[] = [...START[c], ...learned.filter((id) => allOf(c).includes(id))];
  return Object.fromEntries([...all.filter((id) => !(any && mine.includes(id))).map((id) => { const i = mine.indexOf(id); return i < 0 ? id : now[i]!; }), ...(any ? now : [])].map((id) => [id, SKILL_RANK]));
}
/** The same ability as the plain weapon of its class has it: that is the name a lesson goes by. */
export const plainOf = (c: ClassId, abil: string): string => { const k = Object.values(KITS).find((o) => o.classId === c && o.pair.includes(abil)); return k ? KITS[PLAIN[c]].pair[k.pair.indexOf(abil)]! : abil; };
/** What takes the place of what on the bar, when hands change. */
export function swapsBetween(from: KitId, to: KitId): Readonly<Record<string, string>> {
  const a = KITS[from].pair, b = KITS[to].pair;
  return Object.fromEntries(a.map((id, i) => [id, b[i]!] as const).filter(([x, y]) => x !== y));
}
/** Which kit somebody has, by what he knows. */
export const kitKnown = (c: ClassId, known: Known): KitId => (Object.values(KITS).find((k) => (k.classId === c || k.classId === null) && (known[k.pair[0]] !== undefined || known[k.pair[1]] !== undefined) && k.id !== PLAIN[c])?.id ?? PLAIN[c]);
/** For tooltips: whose this ability is, if it comes from what one holds. */
export const KIT_OF_ABILITY: Readonly<Record<string, KitId>> = Object.fromEntries(Object.values(KITS).reverse().flatMap((k) => k.pair.map((id) => [id, k.id])));
