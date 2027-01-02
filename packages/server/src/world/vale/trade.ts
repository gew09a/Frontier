import { repairCost, repaired } from '@frontier/shared/frontline';
import { BUYBACK_SIZE, GOODS, VENDORS, GOOD_STACK, INVENTORY_SIZE, askedAt, coinText, freeOf, keptWords, itemPrice, itemWorth, vendorGear, vendorGood, type ItemInstance, type VendorId } from '@frontier/shared';
import { randomUUID } from 'node:crypto';
import { sendInventory } from '../../sim/combat/loot.ts';
import type { PlayerEntity } from '../../sim/entities.ts';
import { emitAt, type Zone } from '../../sim/zone.ts';
import { changePurse, goodsOf } from '../purse.ts';
import { taxSale } from '../settlements/counter.ts';
import { rateAt } from '../war/war.ts';
import { personInReach } from './reach.ts';

/** Buying and selling. An item is always in exactly one place, and coins change hands in the same tick. */

export interface OpenShop { npc: number; vendor: VendorId; /** What they ask, against the usual, as it was when the shop opened: nobody changes a price under one's hand. */ rate: number; /** Sold here a moment ago, newest first. Gone when the shop closes. */ buyback: readonly ItemInstance[] }

const refuse = (p: PlayerEntity, text: string): void => { p.outbox.push({ t: 'notice', text, kind: 'error' }); };
const send = (p: PlayerEntity, shop: OpenShop): void => { p.outbox.push({ t: 'shop', npc: shop.npc, vendor: shop.vendor, buyback: [...shop.buyback], ...(shop.rate === 1 ? {} : { rate: shop.rate }) }); };

export function openShop(zone: Zone, p: PlayerEntity, npc: number, vendor: VendorId): void {
  p.shop = { npc, vendor, rate: rateAt(zone, p.move.x, p.move.z), buyback: p.shop?.vendor === vendor ? p.shop.buyback : [] };
  send(p, p.shop);
}
export function closeShop(p: PlayerEntity): void {
  if (!p.shop) return;
  p.outbox.push({ t: 'shop', npc: p.shop.npc, vendor: null, buyback: [] });
  p.shop = null;
}

export function trade(zone: Zone, p: PlayerEntity, action: 'buy' | 'sell' | 'buyback' | 'repair', id: string, n: number): void {
  const { shop } = p;
  if (!shop || p.state === 'dead' || !personInReach(zone, p, shop.npc)) return refuse(p, 'Speak with a merchant first.');
  if (action === 'buy') return Object.hasOwn(GOODS, id) ? buyGoods(zone, p, shop, id, n) : buyGear(zone, p, shop, id);
  if (action === 'buyback') return buyBack(p, shop, id);
  if (action === 'repair') return repair(p, shop);
  if (Object.hasOwn(GOODS, id)) return sellGoods(p, id, n);
  const item = p.inv.bag.find((i) => i.uid === id);
  // Clicked twice: it is gone already.
  if (!item) return;
  p.inv = changePurse({ ...p.inv, bag: p.inv.bag.filter((i) => i !== item) }, itemWorth(item));
  p.shop = { ...shop, buyback: [item, ...shop.buyback].slice(0, BUYBACK_SIZE) };
  sendInventory(p);
  send(p, p.shop);
}

const short = (p: PlayerEntity, cost: number): boolean => { if (p.inv.coins >= cost) return false; refuse(p, `That costs ${coinText(cost)}. You have ${coinText(p.inv.coins)}.`); return true; };

function buyGoods(zone: Zone, p: PlayerEntity, shop: OpenShop, id: string, n: number): void {
  const def = GOODS[id]!;
  if (!vendorGood(shop.vendor, id)) return refuse(p, 'That is not for sale here.');
  if (def.kind === 'horse' && p.level < def.minLevel) return refuse(p, `Come back at level ${def.minLevel}. A horse has to look up to somebody.`);
  if (def.kind === 'horse' && goodsOf(p.inv, id) > 0) return refuse(p, 'You have that one already.');
  const count = Math.min(n, (def.kind === 'horse' ? 1 : GOOD_STACK) - goodsOf(p.inv, id));
  if (count < 1) return refuse(p, `You cannot carry more than ${GOOD_STACK} of those.`);
  const cost = askedAt(def.price, shop.rate) * count;
  if (short(p, cost)) return;
  p.inv = changePurse(p.inv, -cost, { [id]: count });
  taxSale(zone, shop.npc, p, cost);
  emitAt(zone, { e: 'loot', items: [], goods: { [id]: count }, from: 'shop' }, p.move.x, p.move.z, p.id);
  sendInventory(p);
}

function buyGear(zone: Zone, p: PlayerEntity, shop: OpenShop, uid: string): void {
  const piece = vendorGear(shop.vendor, p.classId).find((i) => i.uid === uid);
  if (!piece) return refuse(p, 'That is not for sale here.');
  if (p.inv.bag.length >= INVENTORY_SIZE) return refuse(p, 'Your bag is full.');
  const cost = askedAt(itemPrice(piece), shop.rate);
  if (short(p, cost)) return;
  const item = { ...piece, uid: randomUUID() };
  p.inv = changePurse({ ...p.inv, bag: [...p.inv.bag, item] }, -cost);
  taxSale(zone, shop.npc, p, cost);
  emitAt(zone, { e: 'loot', items: [item], from: 'shop' }, p.move.x, p.move.z, p.id);
  sendInventory(p);
}

/** Everything he wears, at once. What he has fought since it was last written down (frontline/gear/wear.ts) comes off the new again: a few minutes at most. */
function repair(p: PlayerEntity, shop: OpenShop): void {
  const cost = repairCost(p.inv.gear);
  if (!VENDORS[shop.vendor].repairs || cost === 0) return;
  if (short(p, cost)) return;
  p.inv = changePurse({ ...p.inv, gear: repaired(p.inv.gear) }, -cost);
  p.outbox.push({ t: 'notice', text: `Your gear has been repaired for ${coinText(cost)}.`, kind: 'info' });
  sendInventory(p);
}

function buyBack(p: PlayerEntity, shop: OpenShop, uid: string): void {
  const item = shop.buyback.find((i) => i.uid === uid);
  if (!item) return;
  if (p.inv.bag.length >= INVENTORY_SIZE) return refuse(p, 'Your bag is full.');
  if (short(p, itemWorth(item))) return;
  p.inv = changePurse({ ...p.inv, bag: [...p.inv.bag, item] }, -itemWorth(item));
  p.shop = { ...shop, buyback: shop.buyback.filter((i) => i !== item) };
  sendInventory(p);
  send(p, p.shop);
}

function sellGoods(p: PlayerEntity, id: string, n: number): void {
  if (GOODS[id]!.kind === 'horse') return refuse(p, 'Nobody here buys a friend.');
  if (GOODS[id]!.kind === 'recipe') return refuse(p, 'Nobody here could read it.');
  const count = Math.min(n, freeOf(p.inv, id));
  if (count < 1) return goodsOf(p.inv, id) > 0 ? refuse(p, keptWords(p.inv, id)) : undefined;
  p.inv = changePurse(p.inv, GOODS[id]!.worth * count, { [id]: -count });
  sendInventory(p);
}

export function sellJunk(zone: Zone, p: PlayerEntity): void {
  if (!p.shop || p.state === 'dead' || !personInReach(zone, p, p.shop.npc)) return refuse(p, 'Speak with a merchant first.');
  const junk = Object.entries(p.inv.goods).filter(([id]) => GOODS[id]?.kind === 'junk');
  if (junk.length === 0) return;
  p.inv = changePurse(p.inv, junk.reduce((sum, [id, n]) => sum + GOODS[id]!.worth * n, 0), Object.fromEntries(junk.map(([id, n]) => [id, -n])));
  sendInventory(p);
}
