import { BANK_SIZE, INVENTORY_SIZE, isRefuge } from '@frontier/shared';
import { sendInventory } from '../sim/combat/loot.ts';
import type { NpcEntity, PlayerEntity } from '../sim/entities.ts';
import type { Zone } from '../sim/zone.ts';
import { inReach } from './questGiver.ts';

/**
 * The storehouse of a settlement keeps things for people. Everybody has one bank, whatever door
 * they open it from, and nothing that happens to a town ever reaches into it. An item is always in
 * exactly one place: both lists are replaced in the same tick and stored in the same transaction.
 */

/** Goods are stored in every village and up, and in the second world with whoever keeps them (frontline/trade.ts). A ruin has a chest, but nobody to watch over it. */
export const isBank = (zone: Zone, e: NpcEntity): boolean => e.person?.bank === true || e.role === 'storehouse_chest' && (zone.vale !== null || zone.realm !== null || e.town !== null || (e.node !== null && zone.living !== null && isRefuge(zone.living.states[e.node])));

const refuse = (p: PlayerEntity, text: string): void => { p.outbox.push({ t: 'notice', text, kind: 'error' }); };
const send = (p: PlayerEntity): void => { p.outbox.push({ t: 'bank', items: [...p.bank], size: BANK_SIZE }); };

export function openBank(p: PlayerEntity, chest: NpcEntity): void {
  p.bankOpen = chest.id;
  send(p);
}

function standsAtBank(zone: Zone, p: PlayerEntity): boolean {
  const chest = p.bankOpen === null ? undefined : zone.npcs.get(p.bankOpen);
  return chest !== undefined && p.state !== 'dead' && isBank(zone, chest) && inReach(p, chest);
}

/** Every tick: whoever walks away, dies or travels has closed it. */
export function closeBanks(zone: Zone): void {
  for (const p of zone.players.values()) {
    if (p.bankOpen === null || standsAtBank(zone, p)) continue;
    p.bankOpen = null;
    p.outbox.push({ t: 'bank', items: null, size: BANK_SIZE });
  }
}

/** Only from the bag and only into the bag: worn gear has to be taken off first. */
export function moveItem(zone: Zone, p: PlayerEntity, action: 'deposit' | 'withdraw', uid: string): void {
  if (!standsAtBank(zone, p)) return refuse(p, 'Open a storehouse first.');
  const { inv, bank } = p, from = action === 'deposit' ? inv.bag : bank, item = from.find((i) => i.uid === uid);
  // Clicked twice: it has already moved.
  if (!item) return;
  if (action === 'deposit') {
    if (bank.length >= BANK_SIZE) return refuse(p, 'Your storehouse is full.');
    p.inv = { ...inv, bag: inv.bag.filter((i) => i !== item) };
    p.bank = [...bank, item];
  } else {
    if (inv.bag.length >= INVENTORY_SIZE) return refuse(p, 'Your bag is full.');
    p.bank = bank.filter((i) => i !== item);
    p.inv = { ...inv, bag: [...inv.bag, item] };
  }
  sendInventory(p);
  send(p);
}
