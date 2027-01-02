import { randomUUID } from 'node:crypto';
import { INVENTORY_SIZE, RANGE_TOLERANCE, rollSpoils, rollTable } from '@frontier/shared';
import { frontPurse, frontSpoils } from '../../world/frontline/gear/spoils.ts';
import { spoilsBonus } from '../../world/modifiers.ts';
import { recipesOn } from '../../world/crafts/recipes.ts';
import { lingers } from '../../world/crafts/gather.ts';
import { boonsAt } from '../../world/settlements/counter.ts';
import { changePurse } from '../../world/purse.ts';
import type { EnemyEntity, PlayerEntity } from '../entities.ts';
import { emitAt, type Zone } from '../zone.ts';
import { edgeDistance } from './rules.ts';

const LOOT_RANGE = 4.5;
/** An emptied body lingers this long, so it does not blink away under the looter's cursor. */
const EMPTY_CORPSE_MS = 4000;

/** Personal loot: everyone who fought gets their own roll, most of it made for their class. */
export function rollDrops(zone: Zone, e: EnemyEntity, earners: readonly PlayerEntity[]): void {
  if (zone.front) {
    for (const p of earners) { const { items, goods } = frontSpoils(e, p, zone.rng), coins = frontPurse(e, zone.rng); if (items.length > 0 || coins > 0 || Object.keys(goods).length > 0) (e.loot ??= new Map()).set(p.id, { items, coins, goods }); }
    return;
  }
  const bonus = spoilsBonus(zone, e);
  for (const p of earners) {
    const more = zone.dungeon?.spoils(e, p), items = more?.instead ? [] : rollTable(e.def.loot, { level: e.level, classId: p.classId, rng: zone.rng, uid: randomUUID, bonus, gear: p.inv.gear });
    const { coins: found, goods } = rollSpoils(e.def.spoils, e.level, zone.rng), coins = Math.round(found * boonsAt(zone, e.move.x, e.move.z).coins);
    if (more) { items.push(...more.items); for (const g in more.goods) goods[g] = (goods[g] ?? 0) + more.goods[g]!; }
    for (const id of recipesOn(e, p, zone.rng)) goods[id] = 1;
    if (items.length > 0 || coins > 0 || (more?.coins ?? 0) > 0 || Object.keys(goods).length > 0) (e.loot ??= new Map()).set(p.id, { items, coins: coins + (more?.coins ?? 0), goods });
  }
}

export const canLoot = (e: EnemyEntity, playerId: number): boolean => e.loot !== null && e.loot.has(playerId);

const complain = (p: PlayerEntity, text: string): void => { p.outbox.push({ t: 'notice', text, kind: 'error' }); };
export const sendInventory = (p: PlayerEntity): void => { p.outbox.push({ t: 'inv', inv: p.inv }); };

/** `anywhere`: it has been handed over, and nobody has to bend down for it. */
export function lootCorpse(zone: Zone, p: PlayerEntity, id: number, anywhere = false): void {
  const e = zone.enemies.get(id);
  // Nothing there for this player: a stale click, not worth a message.
  if (p.state === 'dead' || !e || !e.loot) return;
  const drops = e.loot.get(p.id);
  if (!drops) return;
  const { items, coins, goods } = drops;
  if (!anywhere && edgeDistance(p, e) > LOOT_RANGE + RANGE_TOLERANCE) return complain(p, 'Too far away to loot.');

  const taken = items.slice(0, Math.max(0, INVENTORY_SIZE - p.inv.bag.length));
  const left = items.slice(taken.length);
  // Coins and goods always fit; gear waits on the corpse for a free place.
  if (left.length > 0) { e.loot.set(p.id, { items: left, coins: 0, goods: {} }); complain(p, 'Your bag is full.'); }
  else e.loot.delete(p.id);
  if (e.loot.size === 0) {
    e.loot = null;
    e.corpseUntil = Math.min(e.corpseUntil, lingers(zone, e, EMPTY_CORPSE_MS));
  }
  const plenty = Object.keys(goods).length > 0;
  if (taken.length === 0 && coins === 0 && !plenty) return;
  p.inv = changePurse({ ...p.inv, bag: [...p.inv.bag, ...taken] }, coins, goods);
  emitAt(zone, { e: 'loot', items: taken, ...(coins > 0 ? { coins } : {}), ...(plenty ? { goods } : {}), from: 'corpse' }, p.move.x, p.move.z, p.id);
  sendInventory(p);
}
