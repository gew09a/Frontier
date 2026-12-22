import { rollItem, type GearSlot, type ItemInstance, type Rarity } from '../data/items.ts';
import type { ClassId } from '../data/types.ts';
import { hashString, mulberry32 } from '../rng.ts';

/**
 * The one door between regions and gear: what a quest pays and what hangs on a merchant's wall. Authors
 * only say which part of the body, how good and how rare; what that is for a mage or a warrior is decided here.
 */
export type RewardSlot = /** Whatever the class fights with. */ 'weapon' | 'offhand' | 'head' | 'neck' | 'shoulders' | 'back' | 'chest' | 'wrists' | 'hands' | 'waist' | 'legs' | 'feet' | 'finger' | 'trinket';
export const REWARD_SLOTS: readonly RewardSlot[] = ['weapon', 'offhand', 'head', 'neck', 'shoulders', 'back', 'chest', 'wrists', 'hands', 'waist', 'legs', 'feet', 'finger', 'trinket'];
export interface GearPay { readonly slot: RewardSlot | GearSlot; readonly ilvl: number; readonly rarity: Rarity }

const BASES: Readonly<Record<GearSlot, Readonly<Record<ClassId, string>>>> = {
  weapon: { warrior: 'sword', mage: 'staff', ranger: 'bow' }, armor: { warrior: 'plate', mage: 'robe', ranger: 'leather' }, trinket: { warrior: 'charm', mage: 'ember', ranger: 'ember' },
};
/** As long as there are three places on a body: what is worn on it is armour, what hangs on it a trinket. */
const PLACE: Readonly<Record<string, GearSlot>> = { weapon: 'weapon', trinket: 'trinket', finger: 'trinket', neck: 'trinket', back: 'trinket', offhand: 'trinket' };

/** Always the same piece for the same words, so it can be shown before anybody says yes. */
export function gearFor(pay: GearPay, c: ClassId, seed: string, uid = `${seed}:${c}`): ItemInstance {
  return rollItem(BASES[PLACE[pay.slot] ?? 'armor'][c], pay.ilvl, pay.rarity, mulberry32(hashString(`${seed}:${c}`)), uid);
}
