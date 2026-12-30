import type { ItemInstance } from '@frontier/shared';
import { hoursIn, isCrude } from '@frontier/shared/frontline';
import { sendInventory } from '../../../sim/combat/loot.ts';
import type { PlayerEntity } from '../../../sim/entities.ts';

/** Why a piece is of no use to the soldiers, as he is told, or null: not in his bag (what he wears is not, and is never taken), the camp's own, or worn through. */
export const whyNotSpare = (i: ItemInstance | undefined): string | null => (!i ? 'That item is not in your bag.' : isCrude(i) ? 'The soldiers already have this basic gear.' : hoursIn(i) < 0.01 ? 'This item is broken.' : null);
/**
 * Takes a piece out of his bag, for good. `item`: it is gone from there and has to go through `lay` (shared/src/frontline/gear/armoury.ts) now.
 * `why`: nothing has been taken, and this is what to tell him (`whyNotSpare`, or that he is dead). Whoever calls it says it.
 */
export function takeSpare(p: PlayerEntity, uid: string): { item: ItemInstance; why?: undefined } | { item?: undefined; why: string } {
  const item = p.inv.bag.find((i) => i.uid === uid), why = p.state === 'dead' ? 'You can\'t do that while dead.' : whyNotSpare(item);
  if (why !== null) return { why };
  p.inv = { ...p.inv, bag: p.inv.bag.filter((i) => i.uid !== uid) };
  sendInventory(p);
  return { item: item! };
}
