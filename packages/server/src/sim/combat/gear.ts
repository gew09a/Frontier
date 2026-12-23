import { GCD_MS, INVENTORY_SIZE, equip, moveInBag, sortBag, swapPlaces, unequip, type EquipFail, type GearClientMsg, type GearSlot, type InventoryState } from '@frontier/shared';
import type { PlayerEntity } from '../entities.ts';
import type { Zone } from '../zone.ts';
import { sendInventory } from './loot.ts';
import { recalcStats } from './progression.ts';

/**
 * Wearing, taking off, putting in order. The rules themselves are shared (items/equip.ts); here is when they apply, and that
 * an item is always in exactly one place: bag and gear are replaced together.
 */
const refuse = (p: PlayerEntity, text: string): void => { p.outbox.push({ t: 'notice', text, kind: 'error' }); };
const isHand = (s: GearSlot): boolean => s === 'mainhand' || s === 'offhand';

/**
 * In a fight one can snatch up another weapon, which costs a moment. Nobody changes trousers in front of a wolf.
 * A fight is somebody being after one (`engaged`), not the seconds after the last blow: what has just been looted can be put on.
 */
function mayChange(p: PlayerEntity, hands: boolean): boolean {
  if (p.casting) { refuse(p, 'You have your hands full.'); return false; }
  if (!p.engaged || hands) return true;
  refuse(p, 'Only weapons can be changed in a fight.');
  return false;
}
function change(zone: Zone, p: PlayerEntity, next: Pick<InventoryState, 'bag' | 'gear'>): void {
  p.inv = { ...p.inv, bag: next.bag, gear: next.gear };
  recalcStats(p);
  if (p.engaged) p.self.gcdEnd = Math.max(p.self.gcdEnd, Math.round((zone.now + GCD_MS) * 10) / 10);
  sendInventory(p);
}

function say(p: PlayerEntity, fail: EquipFail, uid = ''): void {
  // `gone`: clicked twice, or a stale click. Not worth a message.
  if (fail === 'class') refuse(p, 'Your class cannot use that.');
  else if (fail === 'level') refuse(p, `You need to be level ${p.inv.bag.find((i) => i.uid === uid)?.req ?? 0} for that.`);
  else if (fail === 'full') refuse(p, 'Your bag is full.');
}

export function gearAction(zone: Zone, p: PlayerEntity, msg: GearClientMsg): void {
  if (msg.t === 'destroyItem') return destroyItem(p, msg.uid);
  if (msg.t === 'moveItem') return order(p, moveInBag(p.inv.bag, msg.uid, msg.to));
  if (msg.t === 'sortBag') return order(p, sortBag(p.inv.bag, p.classId));
  if (p.state === 'dead') return;
  if (msg.t === 'swapWorn') {
    const gear = swapPlaces(p.inv.gear, msg.a, msg.b);
    if (gear && mayChange(p, false)) change(zone, p, { bag: p.inv.bag, gear });
    return;
  }
  const r = msg.t === 'equip' ? equip(p.inv, msg.uid, p, INVENTORY_SIZE, msg.place) : unequip(p.inv, msg.slot, INVENTORY_SIZE, msg.at);
  if (!r.ok) return say(p, r.why, msg.t === 'equip' ? msg.uid : '');
  if (mayChange(p, msg.t === 'unequip' ? isHand(msg.slot) : r.item.slot === 'mainhand' || r.item.slot === 'offhand' || r.item.slot === 'twohand')) change(zone, p, r);
}

function order(p: PlayerEntity, bag: InventoryState['bag']): void {
  if (bag !== p.inv.bag) p.inv = { ...p.inv, bag };
  // Also when nothing moved: the client may be waiting to put the thing down again.
  sendInventory(p);
}

/** Only from the bag: worn gear has to be taken off first, which makes accidents harder. */
function destroyItem(p: PlayerEntity, uid: string): void {
  const bag = p.inv.bag.filter((i) => i.uid !== uid);
  if (bag.length === p.inv.bag.length) return;
  p.inv = { ...p.inv, bag };
  sendInventory(p);
}
