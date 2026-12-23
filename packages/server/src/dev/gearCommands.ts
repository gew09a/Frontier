import { randomUUID } from 'node:crypto';
import { INVENTORY_SIZE, ITEM_BASES, SETS, UNIQUES, equip, fullSet, makeUnique, rollItem, type GearDevCommand, type ItemInstance, type Rarity, type Rng } from '@frontier/shared';
import { sendInventory } from '../sim/combat/loot.ts';
import { recalcStats } from '../sim/combat/progression.ts';
import type { PlayerEntity } from '../sim/entities.ts';
import { emitAt, type Zone } from '../sim/zone.ts';

/** Gear out of nowhere, for tests and for looking at it. */

const note = (p: PlayerEntity, text: string, kind: 'info' | 'error' = 'info'): void => { p.outbox.push({ t: 'notice', text, kind }); };

export function giveItem(zone: Zone, p: PlayerEntity, { base, ilvl, rarity }: Extract<GearDevCommand, { k: 'giveItem' }>): void {
  const byHand = Object.hasOwn(UNIQUES, base);
  if (!byHand && !Object.hasOwn(ITEM_BASES, base)) return note(p, `Unknown item "${base}".`, 'error');
  if (p.inv.bag.length >= INVENTORY_SIZE) return note(p, 'Your bag is full.', 'error');
  const any: readonly Rarity[] = ['common', 'uncommon', 'rare', 'epic'];
  const item = byHand ? makeUnique(base, randomUUID()) : rollItem(base, ilvl, rarity ?? any[Math.floor(zone.rng() * any.length)]!, zone.rng, randomUUID());
  p.inv = { ...p.inv, bag: [...p.inv.bag, item] };
  emitAt(zone, { e: 'loot', items: [item] }, p.move.x, p.move.z, p.id);
  sendInventory(p);
}

/** Puts it on whatever the level, so that the best outfit can be looked at on the first day. What was worn goes into the bag while there is room. */
export function giveSet(p: PlayerEntity, rng: Rng, { ilvl, rarity, role, armor, set }: Extract<GearDevCommand, { k: 'giveSet' }>): void {
  if (set !== undefined && !Object.hasOwn(SETS, set)) return note(p, `Unknown set "${set}". There is: ${Object.keys(SETS).join(', ')}.`, 'error');
  const items = set !== undefined ? SETS[set]!.pieces.map((id) => makeUnique(id, randomUUID())) : Object.values(fullSet(p.classId, ilvl, rarity, rng, () => randomUUID(), { ...(role ? { role } : {}), ...(armor ? { armor } : {}) })).filter((i): i is ItemInstance => i !== null);
  let on = 0, lost = 0;
  for (const item of items) {
    const r = equip({ bag: [item, ...p.inv.bag], gear: p.inv.gear }, item.uid, { classId: p.classId, level: Infinity }, Infinity);
    if (!r.ok) continue;
    on++;
    lost += Math.max(0, r.bag.length - INVENTORY_SIZE);
    p.inv = { ...p.inv, bag: r.bag.slice(0, INVENTORY_SIZE), gear: r.gear };
  }
  recalcStats(p);
  sendInventory(p);
  note(p, on === 0 ? 'Your class cannot wear any of that.' : `${on} pieces put on${lost > 0 ? `, ${lost} old ones lost for want of room` : ''}.`, on === 0 ? 'error' : 'info');
}
