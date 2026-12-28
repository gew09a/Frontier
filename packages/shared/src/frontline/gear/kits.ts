import type { Known } from '../../data/training.ts';
import type { ClassId } from '../../data/types.ts';
import type { ItemInstance, WeaponType } from '../../items/types.ts';
import { LEARNED_AT, SKILL_RANK } from './ranks.ts';

/**
 * The weapon in somebody's hands decides two of his abilities. The first of a class is how it has always fought; the other
 * one takes two buttons away and gives two others, in the same places on the bar.
 */
export type KitId = 'shield' | 'greataxe' | 'ember' | 'orb' | 'longbow' | 'knives';
export interface KitDef { id: KitId; classId: ClassId; name: string; /** One line for whoever is choosing. */ blurb: string; /** What is held for it. The first class kit is for everything else. */ weapons: readonly WeaponType[]; /** This one instead of that one. */ swaps: Readonly<Record<string, string>> }
export const KITS: Readonly<Record<KitId, KitDef>> = {
  shield: { id: 'shield', classId: 'warrior', name: 'Sword and Shield', blurb: 'Hold the line. Bash whoever is casting, slam whoever is not looking.', weapons: ['shield'], swaps: {} },
  greataxe: { id: 'greataxe', classId: 'warrior', name: 'Great Axe', blurb: 'Haul them out of their ranks and fell them where they stand.', weapons: ['greataxe', 'maul', 'greatsword'], swaps: { shield_bash: 'hook_and_haul', shield_slam: 'fell' } },
  ember: { id: 'ember', classId: 'mage', name: 'Ember Staff', blurb: 'Stand still and burn it all down.', weapons: ['staff'], swaps: {} },
  orb: { id: 'orb', classId: 'mage', name: 'Frost Orb', blurb: 'Never stand still, and let them wade.', weapons: ['orb'], swaps: {} },
  longbow: { id: 'longbow', classId: 'ranger', name: 'Longbow', blurb: 'From far away, and only once if you can help it.', weapons: ['bow'], swaps: {} },
  knives: { id: 'knives', classId: 'ranger', name: 'Two Knives', blurb: 'Close enough to hear them breathe.', weapons: ['offblade'], swaps: {} },
};
const PLAIN: Readonly<Record<ClassId, KitId>> = { warrior: 'shield', mage: 'ember', ranger: 'longbow' };
const OTHER: Readonly<Record<ClassId, KitId>> = { warrior: 'greataxe', mage: 'orb', ranger: 'knives' };

/** By what is in the hands: the other way of the class as soon as something of its kind is held. */
export function kitFor(c: ClassId, hands: { mainhand: Pick<ItemInstance, 'base'> | null; offhand: Pick<ItemInstance, 'base'> | null }): KitId {
  const other = KITS[OTHER[c]], held = [hands.mainhand?.base, hands.offhand?.base];
  return other.weapons.some((w) => held.includes(w)) && Object.keys(other.swaps).length > 0 ? other.id : PLAIN[c];
}

/** What somebody of this rank can do with this weapon. */
export function knownAt(c: ClassId, rank: number, kit: KitId = PLAIN[c]): Known {
  const { swaps } = KITS[kit];
  return Object.fromEntries(Object.entries(LEARNED_AT[c]).filter(([, r]) => r <= rank).map(([id]) => [swaps[id] ?? id, SKILL_RANK]));
}
/** What takes the place of what, when hands change: for the bar. */
export function swapsBetween(from: KitId, to: KitId): Readonly<Record<string, string>> {
  const back = Object.fromEntries(Object.entries(KITS[from].swaps).map(([a, b]) => [b, a])), out: Record<string, string> = {};
  for (const id of new Set([...Object.keys(back), ...Object.keys(KITS[to].swaps)])) { const plain = back[id] ?? id, next = KITS[to].swaps[plain] ?? plain; if (next !== id) out[id] = next; }
  return out;
}
export const KIT_OF_ABILITY: Readonly<Record<string, KitId>> = Object.fromEntries(Object.values(KITS).flatMap((k) => Object.values(k.swaps).map((id) => [id, k.id])));
/** Every ability that gives way to another one when hands change. */
export const KIT_SWAPS: Readonly<Record<string, string>> = Object.assign({}, ...Object.values(KITS).map((k) => k.swaps));
