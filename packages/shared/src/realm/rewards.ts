import type { ClassId } from '../data/types.ts';
import { itemChoices, itemFor, type ItemInstance, type RewardSlot, type RewardSpec } from '../items/index.ts';

/**
 * The one door between regions and gear: what a quest pays and what hangs on a merchant's wall. Authors
 * only say which part of the body, how good and how rare; what that is for a mage or a warrior is decided
 * in items/rewards.ts. The same words always make the same thing, so it can be shown before anybody says yes.
 */
export type { RewardSlot };
export type GearPay = Readonly<RewardSpec>;

/** One thing for this class. Null when it has nothing for that place. */
export const gearFor = (pay: GearPay, c: ClassId, seed: string): ItemInstance | null => itemFor(pay.slot, pay.ilvl, pay.rarity, c, seed);
/** One place on the body: up to three things for it to choose from. Several places: one thing for each. */
export const giftsFor = (pay: GearPay | readonly GearPay[], c: ClassId, seed: string): readonly ItemInstance[] =>
  ('slot' in pay ? itemChoices(pay.slot, pay.ilvl, pay.rarity, c, seed) : pay.flatMap((p, i) => gearFor(p, c, `${seed}:${i}`) ?? []));
