import { AOI_ENTER, AOI_LEAVE, type EntityDelta, type EntityFull, type GameEvent, type SelfMove, type SelfState, type SnapMsg } from '@frontier/shared';
import { canLoot } from '../sim/combat/loot.ts';
import { round2, type Entity, type NpcEntity, type PlayerEntity } from '../sim/entities.ts';
import type { Zone } from '../sim/zone.ts';
import { interactMeta } from '../world/interact.ts';

/**
 * Per-client snapshots. Each client has a ClientView: a copy of every entity exactly as it was
 * last sent. A tick's snapshot is the difference between that and the present, so the client
 * can rebuild full state from ordered deltas and an unchanged world costs almost nothing.
 */
interface Known {
  sent: EntityFull;
  /** Tick it was last in range; anything older has left. */
  seen: number;
  /** Loot rights are personal, so this one field is tracked per viewer. */
  loot: boolean;
  /** So is what an object or a person can do for you. */
  meta: EntityFull['meta'];
}

export interface ClientView {
  known: Map<number, Known>;
  self: SelfState | null;
  /** Events collected but not sent yet (carried over when a snapshot is skipped). */
  events: GameEvent[];
}

/** Nothing in a snapshot may alias live state, except values that are replaced and never mutated. */
const copyWire = (w: EntityFull): EntityFull => ({ ...w });

export function createView(): ClientView {
  return { known: new Map(), self: null, events: [] };
}

/** Prime the view with what `welcome` already told the client. */
export function primeView(view: ClientView, me: PlayerEntity): void {
  view.known.set(me.id, { sent: copyWire(me.wire), seen: -1, loot: false, meta: undefined });
  view.self = { ...me.self };
}

/** The client dropped its world and its cast timers: send everything again, `self` included. */
export function resetView(view: ClientView): void {
  view.known.clear();
  view.self = null;
}

/** 1e-5: rounding must stay far below the 1 cm at which the client counts a correction. */
const round5 = (v: number): number => Math.round(v * 1e5) / 1e5;

export function selfMove(p: PlayerEntity): SelfMove {
  const m = p.move;
  return {
    ack: p.control.ackSeq, x: round5(m.x), y: round5(m.y), z: round5(m.z), vx: round5(m.vx), vy: round5(m.vy), vz: round5(m.vz),
    g: m.grounded, dT: round5(m.dashT), dx: round5(m.dashVx), dz: round5(m.dashVz), spd: p.control.pace.spd,
    ...(p.control.pace.next ? { nx: p.control.pace.next } : {}),
  };
}

const inRange: Entity[] = [];
/** What an elder has for someone takes a look through all quests, and nobody sees a mark appear within a quarter of a second. */
const ELDER_EVERY_TICKS = 5;
const isNpc = (e: Entity): e is NpcEntity => e.kind === 'npc' || e.kind === 'object';

/** Call every tick for every client, even when its snapshot is going to be skipped. */
export function collectEvents(view: ClientView, zone: Zone, me: PlayerEntity): void {
  for (const e of zone.events) {
    if (e.to !== null ? e.to !== me.id : Math.hypot(e.x - me.move.x, e.z - me.move.z) > AOI_LEAVE) continue;
    view.events.push(e.ev);
  }
}

export function buildSnapshot(view: ClientView, zone: Zone, me: PlayerEntity): SnapMsg {
  const snap: SnapMsg = { t: 'snap', tick: zone.tick, time: round2(zone.now), move: selfMove(me) };

  let met = 0;
  let enter: EntityFull[] | undefined, upd: EntityDelta[] | undefined, leave: number[] | undefined;
  for (const e of zone.grid.query(me.move.x, me.move.z, AOI_LEAVE, inRange)) {
    const known = view.known.get(e.id);
    if (known) {
      met++;
      // Most of what is in view stands still. Nothing to compare since we last looked, nothing to say.
      let delta = e.changedAt > known.seen ? diffEntity(known.sent, e.wire, e === me) : null;
      known.seen = zone.tick;
      const loot = e.kind === 'enemy' && canLoot(e, me.id);
      if (loot !== known.loot) (delta ??= { id: e.id }).loot = known.loot = loot;
      const meta = !isNpc(e) ? undefined : e.role === 'elder' && (zone.tick + me.id) % ELDER_EVERY_TICKS !== 0 ? known.meta : interactMeta(zone, me, e);
      if (meta !== known.meta) (delta ??= { id: e.id }).meta = known.meta = meta;
      if (delta) (upd ??= []).push(delta);
      continue;
    }
    // Between the two radii only already-known entities stay visible, so edges do not flicker.
    if (e !== me && Math.hypot(e.move.x - me.move.x, e.move.z - me.move.z) > AOI_ENTER) continue;
    const loot = e.kind === 'enemy' && canLoot(e, me.id);
    const meta = isNpc(e) ? interactMeta(zone, me, e) : undefined;
    met++;
    view.known.set(e.id, { sent: copyWire(e.wire), seen: zone.tick, loot, meta });
    (enter ??= []).push(loot ? { ...e.wire, loot } : meta ? { ...e.wire, meta } : e.wire);
  }
  // Usually everyone is still there, and then there is no need to look for who is missing.
  if (met < view.known.size) for (const [id, known] of view.known) {
    if (known.seen === zone.tick) continue;
    view.known.delete(id);
    (leave ??= []).push(id);
  }
  if (enter) snap.enter = enter;
  if (upd) snap.upd = upd;
  if (leave) snap.leave = leave;

  const self = diffSelf(view, me.self);
  if (self) snap.self = self;
  if (view.events.length > 0) {
    snap.ev = view.events;
    view.events = [];
  }
  return snap;
}

/**
 * Changed fields only; updates `last` as it goes. Spelled out instead of looping over keys: this
 * is the hottest loop on the server, and it keeps every field type-checked.
 * The viewer's own motion is left out because `move` already carries it, more precisely.
 */
function diffEntity(last: EntityFull, cur: EntityFull, own: boolean): EntityDelta | null {
  let d: EntityDelta | null = null;
  if (!own) {
    if (cur.x !== last.x) (d ??= { id: cur.id }).x = last.x = cur.x;
    if (cur.z !== last.z) (d ??= { id: cur.id }).z = last.z = cur.z;
    if (cur.h !== last.h) (d ??= { id: cur.id }).h = last.h = cur.h;
    if (cur.yaw !== last.yaw) (d ??= { id: cur.id }).yaw = last.yaw = cur.yaw;
    if (cur.spd !== last.spd) (d ??= { id: cur.id }).spd = last.spd = cur.spd;
  }
  if (cur.hp !== last.hp) (d ??= { id: cur.id }).hp = last.hp = cur.hp;
  if (cur.mhp !== last.mhp) (d ??= { id: cur.id }).mhp = last.mhp = cur.mhp;
  if (cur.st !== last.st) (d ??= { id: cur.id }).st = last.st = cur.st;
  if (cur.tgt !== last.tgt) (d ??= { id: cur.id }).tgt = last.tgt = cur.tgt;
  if (cur.cast !== last.cast) (d ??= { id: cur.id }).cast = last.cast = cur.cast;
  if (cur.auras !== last.auras) (d ??= { id: cur.id }).auras = last.auras = cur.auras;
  if (cur.lvl !== last.lvl) (d ??= { id: cur.id }).lvl = last.lvl = cur.lvl;
  if (cur.n !== last.n) (d ??= { id: cur.id }).n = last.n = cur.n;
  if (cur.meta && cur.meta !== last.meta) (d ??= { id: cur.id }).meta = last.meta = cur.meta;
  return d;
}

function diffSelf(view: ClientView, cur: SelfState): Partial<SelfState> | null {
  const last = view.self;
  if (!last) {
    view.self = { ...cur };
    return cur;
  }
  let d: Partial<SelfState> | null = null;
  for (const k of Object.keys(cur) as (keyof SelfState)[]) {
    // Resources regenerate in fractions; the bar only needs whole points.
    const value = typeof cur[k] === 'number' && k !== 'gcdEnd' ? Math.floor(cur[k]) : cur[k];
    if (value === last[k]) continue;
    (last as unknown as Record<string, unknown>)[k] = value;
    ((d ??= {}) as Record<string, unknown>)[k] = value;
  }
  return d;
}
