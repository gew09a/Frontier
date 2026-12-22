import { randomUUID } from 'node:crypto';
import { INVENTORY_SIZE, RANGE_TOLERANCE, canEquip, rollLoot, rollSpoils, type GearSlot, type ItemInstance } from '@frontier/shared';
import { spoilsBonus } from '../../world/modifiers.ts';
import { changePurse } from '../../world/purse.ts';
import type { EnemyEntity, PlayerEntity } from '../entities.ts';
import { emitAt, type Zone } from '../zone.ts';
import { recalcStats } from './progression.ts';
import { edgeDistance } from './rules.ts';

const LOOT_RANGE = 4.5;
/** An emptied body lingers this long, so it does not blink away under the looter's cursor. */
const EMPTY_CORPSE_MS = 4000;

/** Personal loot: everyone who fought gets their own roll, usable by their class. */
export function rollDrops(zone: Zone, e: EnemyEntity, earners: readonly PlayerEntity[]): void {
  const bonus = spoilsBonus(zone, e);
  for (const p of earners) {
    const items = rollLoot(e.def.loot, e.level, p.classId, zone.rng, randomUUID, bonus);
    const { coins, goods } = rollSpoils(e.def.spoils, e.level, zone.rng), more = zone.dungeon?.spoils(e, p);
    if (more) { items.push(...more.items); for (const g in more.goods) goods[g] = (goods[g] ?? 0) + more.goods[g]!; }
    if (items.length > 0 || coins > 0 || more || Object.keys(goods).length > 0) (e.loot ??= new Map()).set(p.id, { items, coins: coins + (more?.coins ?? 0), goods });
  }
}

export const canLoot = (e: EnemyEntity, playerId: number): boolean => e.loot !== null && e.loot.has(playerId);

const complain = (p: PlayerEntity, text: string): void => { p.outbox.push({ t: 'notice', text, kind: 'error' }); };
export const sendInventory = (p: PlayerEntity): void => { p.outbox.push({ t: 'inv', inv: p.inv }); };

export function lootCorpse(zone: Zone, p: PlayerEntity, id: number): void {
  const e = zone.enemies.get(id);
  // Nothing there for this player: a stale click, not worth a message.
  if (p.state === 'dead' || !e || !e.loot) return;
  const drops = e.loot.get(p.id);
  if (!drops) return;
  const { items, coins, goods } = drops;
  if (edgeDistance(p, e) > LOOT_RANGE + RANGE_TOLERANCE) return complain(p, 'Too far away to loot.');

  const taken = items.slice(0, Math.max(0, INVENTORY_SIZE - p.inv.bag.length));
  const left = items.slice(taken.length);
  // Coins and goods always fit; gear waits on the corpse for a free place.
  if (left.length > 0) { e.loot.set(p.id, { items: left, coins: 0, goods: {} }); complain(p, 'Your bag is full.'); }
  else e.loot.delete(p.id);
  if (e.loot.size === 0) {
    e.loot = null;
    e.corpseUntil = Math.min(e.corpseUntil, zone.now + EMPTY_CORPSE_MS);
  }
  const plenty = Object.keys(goods).length > 0;
  if (taken.length === 0 && coins === 0 && !plenty) return;
  p.inv = changePurse({ ...p.inv, bag: [...p.inv.bag, ...taken] }, coins, goods);
  emitAt(zone, { e: 'loot', items: taken, ...(coins > 0 ? { coins } : {}), ...(plenty ? { goods } : {}), from: 'corpse' }, p.move.x, p.move.z, p.id);
  sendInventory(p);
}

export function equipItem(p: PlayerEntity, uid: string): void {
  const item = p.inv.bag.find((i) => i.uid === uid);
  if (!item || p.state === 'dead') return;
  if (!canEquip(item, p.classId)) return complain(p, 'Your class cannot use that.');
  const old = p.inv.gear[item.slot];
  // The swapped-out piece takes the free place, so a full bag never blocks an upgrade.
  const bag = p.inv.bag.flatMap((i): ItemInstance[] => (i !== item ? [i] : old ? [old] : []));
  p.inv = { ...p.inv, bag, gear: { ...p.inv.gear, [item.slot]: item } };
  recalcStats(p);
  sendInventory(p);
}

export function unequipItem(p: PlayerEntity, slot: GearSlot): void {
  const item = p.inv.gear[slot];
  if (!item || p.state === 'dead') return;
  if (p.inv.bag.length >= INVENTORY_SIZE) return complain(p, 'Your bag is full.');
  p.inv = { ...p.inv, bag: [...p.inv.bag, item], gear: { ...p.inv.gear, [slot]: null } };
  recalcStats(p);
  sendInventory(p);
}

/** Only from the bag: worn gear has to be taken off first, which makes accidents harder. */
export function destroyItem(p: PlayerEntity, uid: string): void {
  const bag = p.inv.bag.filter((i) => i.uid !== uid);
  if (bag.length === p.inv.bag.length) return;
  p.inv = { ...p.inv, bag };
  sendInventory(p);
}
