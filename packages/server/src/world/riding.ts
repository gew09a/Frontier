import { FLYING, FLYING_MOUNT, HORSES, ON_FOOT, RIDE, WORLD_ABILITIES, endFlight, insideHouse, insideValeHouse, isSteed, isUnder, startFlight, type GoodDef } from '@frontier/shared';
import { clearQueue, startWork } from '../sim/combat/playerCasts.ts';
import { stopCasting } from '../sim/combat/stopCasting.ts';
import type { PlayerEntity } from '../sim/entities.ts';
import { forEach } from '../sim/faults.ts';
import { emitAt, type Zone } from '../sim/zone.ts';
import { goodsOf } from './purse.ts';
import { dropCrate } from './questLog.ts';

/**
 * Up on something that carries one, and down from it. Wings are a tool for developers. Horses are for everybody from level
 * ten on (shared/src/riding.ts): one stands still for a moment to get on, and is off again by the same key, by raising a
 * hand against anybody, under blows, in deep water, in a house and below the ground.
 */
export function mountUp(zone: Zone, p: PlayerEntity, body: string = FLYING_MOUNT): void {
  if (p.state === 'dead' || p.mods.stunned || p.move.mode === FLYING) return;
  if (isUnder(p.move.x)) { refuse(p, 'There is no sky down here.'); return; }
  // Both hands are for the reins.
  clearQueue(p, 'mounted');
  stopCasting(zone, p, 'cancelled');
  dropCrate(p);
  p.self.auto = false;
  p.mount = body;
  if (!isSteed(body)) startFlight(p.move);
}

/** Wherever that is: it is a long way down, but nobody gets hurt. */
export function dismount(zone: Zone, p: PlayerEntity): void {
  if (p.mount === null) return;
  p.mount = null; blows.delete(p);
  endFlight(p.move, zone.collision);
}

/** To raise a hand one has to have it free. True: on one's own feet now. Nobody jumps off a wyvern for it. */
export function getOff(zone: Zone, p: PlayerEntity): boolean {
  if (p.mount !== null && !isSteed(p.mount)) return false;
  dismount(zone, p);
  return true;
}

// ── Horses ──────────────────────────────────────────────────────────────────────

/** Which one has been called, while it is being climbed. */
const called = new WeakMap<PlayerEntity, string>();
/** Blows since one got on, or since the last fight was over. */
const blows = new WeakMap<PlayerEntity, number>();
const refuse = (p: PlayerEntity, text: string): void => { p.outbox.push({ t: 'notice', text, kind: 'error' }); };

/** Why not here, or not now. */
function whyNot(zone: Zone, p: PlayerEntity): string | null {
  if (!HORSES) return 'There are no horses here.';
  if (p.self.combat) return 'You can\'t do that in combat.';
  if (p.carrying !== null) return 'Your hands are full.';
  if (zone.dungeon || isUnder(p.move.x)) return 'It takes one look down there, and no.';
  if (p.move.mode !== ON_FOOT) return 'It can swim. It would rather not.';
  return isIndoors(zone, p) ? 'Not in here. Think of the floor.' : null;
}
const isIndoors = (zone: Zone, p: PlayerEntity): boolean => (zone.vale ? insideValeHouse(p.move.x, p.move.z) : zone.realm !== null && insideHouse(p.move.x, p.move.z, 0) !== null);

/** The key, or the horse in the bag or on the bar: on it, or off whichever one it is. */
export function callHorse(zone: Zone, p: PlayerEntity, def: GoodDef, at: number): void {
  if (def.effect?.t !== 'ride' || p.mods.stunned) return;
  if (isSteed(p.mount)) return dismount(zone, p);
  if (p.mount !== null || p.casting) return;
  const no = goodsOf(p.inv, def.id) < 1 ? `You have no ${def.name}.` : p.level < def.minLevel ? `You need to be level ${def.minLevel} for that.` : whyNot(zone, p), { mount_up } = WORLD_ABILITIES;
  // The bar is on the screen already and needs a clear no.
  if (no !== null || p.control.moving) { emitAt(zone, { e: 'castStop', src: p.id, abil: mount_up.id, reason: no === null ? 'moved' : 'cancelled' }, p.move.x, p.move.z, p.id); if (no) refuse(p, no); return; }
  called.set(p, def.effect.body);
  startWork(zone, p, mount_up, p.id, at);
}

/** The bar is full. */
export function climbOn(zone: Zone, p: PlayerEntity): boolean {
  const body = called.get(p), no = whyNot(zone, p); called.delete(p);
  if (!body || no !== null) { if (no) refuse(p, no); return false; }
  clearQueue(p, 'mounted');
  p.self.auto = false; p.mount = body; blows.delete(p);
  return true;
}

/** A blow, or something that goes on hurting: that alone throws nobody until one is weak. */
export function shaken(zone: Zone, p: PlayerEntity, blow: boolean): void {
  if (!isSteed(p.mount)) return;
  const n = (blows.get(p) ?? 0) + (blow ? 1 : 0); blows.set(p, n);
  if (n < RIDE.hits && p.hp >= p.stats.maxHp * RIDE.weak) return;
  dismount(zone, p);
  p.outbox.push({ t: 'notice', text: 'Your horse has had enough of this.', kind: 'info' });
}

const LOOK_EVERY_TICKS = 2;
/** Zone system: where no horse goes one goes on foot. */
export function runRiders(zone: Zone): void { if (zone.tick % LOOK_EVERY_TICKS === 0) forEach(zone, zone.players, 'riding', ride); }
function ride(zone: Zone, p: PlayerEntity): void {
  if (!isSteed(p.mount)) return;
  if (!p.self.combat) blows.delete(p);
  if (p.move.mode !== ON_FOOT || zone.dungeon || isUnder(p.move.x) || isIndoors(zone, p)) dismount(zone, p);
}
