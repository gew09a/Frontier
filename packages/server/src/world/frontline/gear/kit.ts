import { randomUUID } from 'node:crypto';
import type { ItemInstance } from '@frontier/shared';
import { asMadeToday } from '@frontier/shared/crafts';
import { asHandedOut, crudeKit } from '@frontier/shared/frontline';
import { sendInventory } from '../../../sim/combat/loot.ts';
import { recalcStats } from '../../../sim/combat/progression.ts';
import type { PlayerEntity } from '../../../sim/entities.ts';

/** What the camp has for everybody: something for every place, and the other weapon of his class in the bag. */
export function dressForTheWar(p: PlayerEntity): void {
  const { gear, bag } = crudeKit(p.classId, randomUUID);
  p.inv = { ...p.inv, gear, bag: [...p.inv.bag, ...bag] };
  recalcStats(p);
}
/** Whoever comes in with things from before a rule about their numbers changed has them as they are made and handed out today. What was found stays as it was. */
export function gearOfToday(p: PlayerEntity): void {
  const now = (i: ItemInstance): ItemInstance => asMadeToday(asHandedOut(i)), gear = { ...p.inv.gear }, bag = p.inv.bag.map(now);
  let new_ = bag.some((i, n) => i !== p.inv.bag[n]);
  for (const [at, i] of Object.entries(gear)) if (i) { const x = now(i); if (x !== i) { gear[at as keyof typeof gear] = x; new_ = true; } }
  if (!new_) return;
  p.inv = { ...p.inv, gear, bag }; recalcStats(p); sendInventory(p);
}
