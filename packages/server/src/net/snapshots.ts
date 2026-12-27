import { AOI_ENTER, AOI_LEAVE, FLYING, ON_FOOT, joined, packFeet, trueDx, type EntityFull, type SelfMove, type SelfState } from '@frontier/shared';
import { canSkin } from '../world/crafts/gather.ts';
import { canLoot } from '../sim/combat/loot.ts';
import { acrossFrom } from '../sim/combat/rules.ts';
import { isVeiled, round2, type Entity, type NpcEntity, type PlayerEntity } from '../sim/entities.ts';
import type { Zone } from '../sim/zone.ts';
import { inSightAfar, newsFromAfar, type AfarView } from './afar.ts';
import { interactMeta } from '../world/interact.ts';
import { isThereFor } from '../world/vale/tales.ts';

/**
 * Per-client snapshots, already encoded. A client that has seen the tick before needs exactly what
 * changed in this one, and that is the same for everybody: each entity's change is worked out once
 * (refreshWire) and turned into text once, however many people are watching. Only what is personal
 * is made for each client: their own movement and numbers, loot rights, what an object can do for
 * them. A client that missed something gets its entities whole again, so nothing has to remember
 * what was sent to whom.
 */
interface Known {
  /** Tick it was last in range and sent; anything older has left. */
  seen: number;
  /** Loot rights are personal, so this one field is tracked per viewer. */
  loot: boolean;
  hide?: boolean;
  /** So is what an object or a person can do for you. */
  meta: EntityFull['meta'];
}

export interface ClientView {
  known: Map<number, Known>;
  self: SelfState | null;
  /** Events collected but not sent yet, as JSON (carried over when a snapshot is skipped). */
  events: string[];
  /** Those too far away for all that, but still in sight. */
  afar: AfarView;
}

export function createView(): ClientView {
  return { known: new Map(), self: null, events: [], afar: new Map() };
}

/** Prime the view with what `welcome` already told the client. */
export function primeView(view: ClientView, me: PlayerEntity): void {
  view.known.set(me.id, { seen: -1, loot: false, meta: undefined });
  view.self = { ...me.self };
}

/** The client dropped its world and its cast timers: send everything again, `self` included. */
export function resetView(view: ClientView): void {
  view.known.clear();
  view.afar.clear();
  view.self = null;
}

/** 1e-5: rounding must stay far below the 1 cm at which the client counts a correction. */
const round5 = (v: number): number => Math.round(v * 1e5) / 1e5;

export function selfMove(p: PlayerEntity, eye: PlayerEntity = p): SelfMove {
  const m = eye.move, feet = packFeet(m);
  return {
    ack: p.control.ackSeq, x: round5(m.x), y: round5(m.y), z: round5(m.z), vx: round5(m.vx), vy: round5(m.vy), vz: round5(m.vz),
    g: m.grounded, dT: round5(m.dashT), dx: round5(m.dashVx), dz: round5(m.dashVz), spd: p.control.pace.spd,
    ...(p.control.pace.next ? { nx: p.control.pace.next } : {}), ...(m.mode === ON_FOOT ? {} : { m: m.mode }), ...(feet === 0 ? {} : { f: feet }),
  };
}

const LEAVE_2 = AOI_LEAVE ** 2, ENTER_2 = AOI_ENTER ** 2;
/** In a land that lives by cells the ones nearby are looked up, once there are more than this, instead of going through everybody. */
const CROWD = 160;
const around: Entity[] = [], beyond: Entity[] = [];
/** Everybody around, those on the other side of the mouth of a cave included. */
function nearby(zone: Zone, x: number, z: number, r: number): Entity[] {
  zone.grid.query(x, z, r, around);
  const off = zone.underland ? acrossFrom(x, z) : 0;
  if (off !== 0) for (const e of zone.grid.query(x + off, z, r, beyond)) around.push(e);
  return around;
}
/** From high up one sees further: this much of the height is added to both radii, up to that much. */
const FAR_SHARE = 0.9, FAR_MAX = 120;
const farther = (me: PlayerEntity): number => (me.move.mode === FLYING ? Math.min(FAR_MAX, me.wire.h * FAR_SHARE) : 0);
/** Worth sending from beyond the usual radius: what one would notice from up there. */
const isBig = (e: Entity): boolean => e.kind === 'player' || (e.kind === 'enemy' ? e.def.rank !== 'normal' : e.role === 'waystone');
/** What an elder has for someone takes a look through all quests, and nobody sees a mark appear within a quarter of a second. */
const ELDER_EVERY_TICKS = 5;
const isNpc = (e: Entity): e is NpcEntity => e.kind === 'npc' || e.kind === 'object';

/** Call every tick for every client, even when its snapshot is going to be skipped. */
/** `eye`: through whose eyes `me` looks, if not through his own (dev/desk.ts). `zone` is the one that is in. */
export function collectEvents(view: ClientView, zone: Zone, me: PlayerEntity, eye: PlayerEntity = me): void {
  for (const e of zone.events) {
    if (e.to !== null ? e.to !== me.id : !joined(eye.move.x, eye.move.z, e.x, e.z) || Math.hypot(trueDx(eye.move.x, e.x), e.z - eye.move.z) > AOI_LEAVE) continue;
    if (e.not?.has(me.id)) continue;
    // Said once, heard by many.
    view.events.push(e.text ??= JSON.stringify(e.ev));
  }
}

/** The part of an entity that can change, for someone who has missed a change or more. */
function whole(e: Entity): string {
  const { k: _k, d: _d, ...rest } = e.wire;
  return JSON.stringify(rest);
}

/** The viewer's own motion is left out: `move` carries it already, and more precisely. */
function ownNews(d: Partial<EntityFull>, id: number): string | null {
  const { x: _x, z: _z, h: _h, yaw: _yaw, spd: _spd, ...rest } = d;
  for (const _ in rest) return JSON.stringify({ id, ...rest });
  return null;
}

/** The whole `snap` message as text. `eye`: see collectEvents. */
export function buildSnapshot(view: ClientView, zone: Zone, me: PlayerEntity, eye: PlayerEntity = me): string {
  const { tick } = zone;
  let met = 0, enter = '', upd = '', leave = '', keep = '';
  const { x: mx, z: mz } = eye.move, far = farther(eye), leave2 = far > 0 ? (AOI_LEAVE + far) ** 2 : LEAVE_2, enter2 = far > 0 ? (AOI_ENTER + far) ** 2 : ENTER_2;
  // Everyone, not the grid, while there are few: a circle this wide covers more cells than there are entities.
  for (const e of zone.life && zone.entities.size > CROWD ? nearby(zone, mx, mz, AOI_LEAVE + far) : zone.roster ??= [...zone.entities.values()]) {
    // Whoever stands on the other side of a mouth is seen through it, and stands where he truly stands.
    if (zone.underland && !joined(mx, mz, e.move.x, e.move.z)) continue;
    const dx = trueDx(mx, e.move.x), dz = e.move.z - mz, d2 = dx * dx + dz * dz;
    if (d2 > leave2 || (far > 0 && d2 > LEAVE_2 && !isBig(e))) continue;
    // Somebody who is only there for others.
    if (isNpc(e) && e.person?.seen && !isThereFor(me, e.person)) continue;
    if (isVeiled(e, me, zone.players)) continue;
    const known = view.known.get(e.id);
    if (known) {
      met++;
      const upToDate = known.seen === tick - 1, { news } = e;
      known.seen = tick;
      if (!upToDate) upd += `,${e === me ? ownNews(e.wire, e.id) ?? '' : whole(e)}`;
      else if (news.tick === tick && news.delta) {
        const text = e === me ? ownNews(news.delta, e.id) : news.text ??= JSON.stringify({ id: e.id, ...news.delta });
        if (text) upd += `,${text}`;
      }
      const loot = e.kind === 'enemy' && canLoot(e, me.id);
      if (loot !== known.loot) { known.loot = loot; upd += `,{"id":${e.id},"loot":${loot}}`; }
      const hide = e.kind === 'enemy' && canSkin(e, me.id);
      if (hide !== (known.hide ?? false)) { known.hide = hide; upd += `,{"id":${e.id},"hide":${hide}}`; }
      if (!isNpc(e) || ((e.role === 'elder' || e.role === 'person') && (tick + me.id) % ELDER_EVERY_TICKS !== 0)) continue;
      const meta = interactMeta(zone, me, e);
      if (meta !== known.meta) { known.meta = meta; upd += `,{"id":${e.id},"meta":${JSON.stringify(meta)}}`; }
      continue;
    }
    // Between the two radii only already-known entities stay visible, so edges do not flicker.
    if (d2 > enter2 || (far > 0 && d2 > ENTER_2 && !isBig(e))) continue;
    const loot = e.kind === 'enemy' && canLoot(e, me.id), meta = isNpc(e) ? interactMeta(zone, me, e) : undefined;
    met++;
    view.known.set(e.id, { seen: tick, loot, meta });
    view.afar.delete(e.id);
    enter += `,${JSON.stringify(loot ? { ...e.wire, loot } : meta ? { ...e.wire, meta } : e.wire)}`;
  }
  // Usually everyone is still there, and then there is no need to look for who is missing.
  if (met < view.known.size) for (const [id, known] of view.known) {
    if (known.seen === tick) continue;
    view.known.delete(id);
    leave += `,${id}`;
    const e = zone.entities.get(id);
    if (e && inSightAfar(zone, eye, e, false) && !isVeiled(e, me, zone.players)) { view.afar.set(id, { at: known.seen, seen: tick }); keep += `,${id}`; }
  }
  let text = `{"t":"snap","tick":${tick},"time":${round2(zone.now)},"move":${JSON.stringify(selfMove(me, eye))}`;
  // Every list starts with a comma of its own.
  if (enter) text += `,"enter":[${enter.slice(1)}]`;
  if (upd) text += `,"upd":[${upd.slice(1)}]`;
  if (leave) text += `,"leave":[${leave.slice(1)}]`;
  const afar = newsFromAfar(view.afar, view.known, zone, me, keep, eye);
  if (afar) text += `,"afar":${afar}`;
  const self = diffSelf(view, me.self);
  if (self) text += `,"self":${JSON.stringify(self)}`;
  if (view.events.length > 0) {
    text += `,"ev":[${view.events.join()}]`;
    view.events = [];
  }
  return `${text}}`;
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
