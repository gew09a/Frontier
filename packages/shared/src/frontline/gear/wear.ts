import { itemWorth } from '../../items/budget.ts';
import { emptyGear, GEAR_SLOTS, type GearSlot, type ItemInstance, type WornGear } from '../../items/types.ts';
import { isCrude } from './crude.ts';
import { PACE, stepOfStrength } from './pace.ts';

/**
 * Gear wears out, and is made again: that is why iron is worth a road. Only fighting wears it, eight hours of it for the plainest and more the
 * better it is (pace.ts): whoever loads wagons, walks and talks is not fighting (measured: ten to twenty minutes of an hour, tests/bots/frontUpkeep.ts). The camp's
 * crude kit never. It never comes apart in a fight, says so long before, and gives a third of its stuff back.
 */
/** Of the plainest made thing, and of this one. */
export const LASTS_MS = PACE.lastsH[0] * 3_600_000;
export const lastsMs = (i: Pick<ItemInstance, 'ilvl'>): number => PACE.lastsH[stepOfStrength(i.ilvl)] * 3_600_000;
/** What is left of it, 1 to 0. `worn`: milliseconds of fighting it has seen. */
export const leftOf = (i: Pick<ItemInstance, 'worn' | 'rarity' | 'ilvl' | 'made'>): number => (isCrude(i) ? 1 : Math.max(0, 1 - (i.worn ?? 0) / lastsMs(i)));
/** Below these somebody is told. */
export const WARN_AT = [0.25, 0.1] as const;

export interface Worn { gear: WornGear; /** Fallen below a line somebody ought to know about. */ warn: readonly { item: ItemInstance; at: number }[]; /** Come apart. */ gone: readonly { place: GearSlot; item: ItemInstance }[] }
/** So much more fighting. `whole`: no fight is on, and what has nothing left in it may come apart now. */
export function wearDown(gear: WornGear, ms: number, whole: boolean): Worn {
  const next = { ...emptyGear(), ...gear }, warn: { item: ItemInstance; at: number }[] = [], gone: { place: GearSlot; item: ItemInstance }[] = [];
  for (const place of GEAR_SLOTS) {
    const i = next[place];
    if (!i || isCrude(i)) continue;
    const item = ms > 0 ? { ...i, worn: Math.min(lastsMs(i), Math.round((i.worn ?? 0) + ms)) } : i, was = leftOf(i), is = leftOf(item);
    next[place] = item;
    if (is <= 0 && whole) { next[place] = null; gone.push({ place, item }); continue; }
    const at = [...WARN_AT].reverse().find((w) => is <= w && was > w);
    if (at !== undefined) warn.push({ item, at });
  }
  return { gear: next, warn, gone };
}
/**
 * What a smith asks to make all of it as good as new: what a vendor would pay for such a thing, for the part that is gone. Reckoned over hours of
 * fighting that is about a quarter of what those hours bring in, at every step: the same share as making it anew takes of what one gathers.
 */
export const repairCost = (gear: WornGear): number => GEAR_SLOTS.reduce((sum, s) => { const i = gear[s], gone = i ? 1 - leftOf(i) : 0; return i && gone > 0 ? sum + Math.max(1, Math.round(itemWorth({ ilvl: i.ilvl, rarity: i.rarity, slot: i.slot }) * gone)) : sum; }, 0);
export function repaired(gear: WornGear): Record<GearSlot, ItemInstance | null> {
  return { ...emptyGear(), ...Object.fromEntries(GEAR_SLOTS.map((s) => { const i = gear[s]; if (!i?.worn) return [s, i]; const { worn: _, ...whole } = i; return [s, whole]; })) };
}
/** "Holds for another 7 hours of fighting". */
export function holdsFor(i: ItemInstance): string {
  if (isCrude(i)) return 'Never wears out';
  const h = (leftOf(i) * lastsMs(i)) / 3_600_000;
  return h <= 0 ? 'Breaks at the end of the fight' : h < 1 ? `Lasts for another ${Math.max(1, Math.round(h * 60))} minutes of combat` : `Lasts for another ${h < 2 ? 'hour' : `${Math.floor(h)} hours`} of combat`;
}
