import { AT_HOME, CLOSE_M, AURAS, GCD_MS, INPUT_RATE, SLIDE_CAST_MS, SPELL_QUEUE_MS, empowering, hasted, needsAgreement, resolveAbility, type Ability, type AbilityDef, type CastFailReason } from '@frontier/shared';
import { strikeWithArms } from '../../world/frontline/gear/arms.ts';
import { finishWork } from '../../world/interact.ts';
import { getOff } from '../../world/riding.ts';
import type { CastIntent } from '../control.ts';
import type { PlayerEntity } from '../entities.ts';
import { forEach } from '../faults.ts';
import { emitAt, type Zone } from '../zone.ts';
import { dropPeacefulAuras, spendAuras } from './auras.ts';
import { houndOf } from './companions.ts';
import { fireAbility } from './effects.ts';
import { gainResource } from './resources.ts';
import { onLevel, hadInSight, inPlayerRange, livingFoe, livingFriend } from './rules.ts';
import { settleSwing, stopCasting } from './stopCasting.ts';

/**
 * Player casting. The other half is the client's CastPredictor, which runs the same rules at the
 * key press. All timers are exact milliseconds, taken from when the request ARRIVED or from when
 * the ability became ready, never from the tick that happened to process them: chained casts
 * lose nothing to the 50 ms grid.
 */

/** The client's idea of "400 ms left" may be off by jitter; do not punish it for that. */
const QUEUE_SLACK_MS = 120;
/** Off-GCD instants this close to ready run at once, so dashes start on the client's own step. */
const EARLY_SLACK_MS = 100;
/** How far client and server may disagree about when the slide window opens. */
const SLIDE_SLACK_MS = 40;
/** Longest a queued cast waits for the movement command that belongs to its start. */
const STEP_WAIT_MS = 120;
const MS_PER_COMMAND = 1000 / INPUT_RATE;

export function handleCast(zone: Zone, p: PlayerEntity, msg: CastIntent, at: number): void {
  if (!resolveAbility(msg.abil, p.build)) return reply(p, msg.req, 'unknown');
  if (p.mount !== null && !getOff(zone, p)) return reply(p, msg.req, 'mounted');
  advanceCasting(zone, p, at);
  const def = inHand(p, msg.abil, msg.using ?? []);
  if (!def) return reply(p, msg.req, 'changed');
  const target = resolveTarget(zone, p, def, msg.target);
  const fail = check(zone, p, def, target);
  if (fail) return reply(p, msg.req, fail);

  const ready = readyAt(p, def);
  const wait = ready.at - at;
  if (wait > (def.gcd ? 0 : EARLY_SLACK_MS)) {
    if (wait > SPELL_QUEUE_MS + QUEUE_SLACK_MS) return reply(p, msg.req, ready.reason);
    clearQueue(p, 'gcd');
    p.queued = { def, target, req: msg.req, at, seq: msg.seq };
    p.self.queued = def.id;
    p.outbox.push({ t: 'castResult', req: msg.req, ok: true, queued: true });
    return;
  }
  if (def.castMs > 0 && p.control.moving) return reply(p, msg.req, 'moving');
  // Only a rival for the GCD replaces what is waiting. An off-GCD button leaves the queue alone,
  // and an off-GCD ability waiting out its own cooldown survives a GCD ability going off.
  if (def.gcd && p.queued?.def.gcd) clearQueue(p, 'gcd');
  p.outbox.push({ t: 'castResult', req: msg.req, ok: true });
  begin(zone, p, def, target, Math.max(ready.at, at), msg.seq);
}

const wears = (p: PlayerEntity, aura: string): boolean => p.activeAuras.some((a) => a.def.id === aura);
/**
 * The ability as this player uses it right now. Auras that change its bar, price or cooldown count
 * only if the client knew of them, or a cast would take longer or shorter here than on screen. Null:
 * the client counted on one that is gone.
 */
function inHand(p: PlayerEntity, abil: string, agreed: readonly string[]): Ability | null {
  if (agreed.some((id) => !wears(p, id))) return null;
  const using = p.activeAuras.length === 0 ? [] : empowering(abil, p.activeAuras.map((a) => a.def.id)).filter((id) => agreed.includes(id) || !needsAgreement(AURAS[id]!.empowers!));
  return resolveAbility(abil, p.build, using);
}

/** Stop pressed: drops the cast and whatever is queued. */
export function handleStopCast(zone: Zone, p: PlayerEntity, at: number): void {
  advanceCasting(zone, p, at);
  clearQueue(p, 'casting');
  stopCasting(zone, p, 'cancelled');
}

function reply(p: PlayerEntity, req: number, reason: CastFailReason): void {
  p.outbox.push({ t: 'castResult', req, ok: false, reason });
}

/** Forget the queued cast and tell the client which request died. */
export function clearQueue(p: PlayerEntity, reason: CastFailReason): void {
  if (!p.queued) return;
  reply(p, p.queued.req, reason);
  p.queued = null;
  p.self.queued = null;
}

/** Back to a clean slate, silently: death, respawn, teleport. The client resets itself too. */
export function resetCasting(p: PlayerEntity): void {
  p.casting = null;
  p.cast = null;
  p.queued = null;
  p.self.queued = null;
  p.self.gcdEnd = 0;
  p.self.cds = {};
}

/** Friendly spells fall back to the caster, so a healer never has to deselect the enemy. */
function resolveTarget(zone: Zone, p: PlayerEntity, def: Ability, id: number | null): number | null {
  if (def.target === 'enemy') return id;
  if (def.target === 'ally') return livingFriend(zone, p, id)?.id ?? p.id;
  return null;
}

/** Everything but timing, in the order the client checks it. */
function check(zone: Zone, p: PlayerEntity, def: Ability, target: number | null): CastFailReason | null {
  if (p.state === 'dead') return 'dead';
  if (p.mods.stunned) return 'stunned';
  if (AT_HOME && !def.talent && p.level < def.levelReq) return 'level';
  // Those who never met a trainer know everything of their level, and nothing that takes a talent.
  if (!p.build.known[def.id] && (!AT_HOME || p.skills !== null || def.talent)) return 'untrained';
  if (def.needsPet && !houndOf(zone, p)) return 'noPet';
  return checkTarget(zone, p, def, target) ?? (p.self.res < def.cost ? 'resource' : null);
}

function checkTarget(zone: Zone, p: PlayerEntity, def: Ability, id: number | null): CastFailReason | null {
  if (def.target === 'self' || def.target === 'none') return null;
  if (id === null || !zone.entities.has(id)) return 'noTarget';
  const t = def.target === 'enemy' ? livingFoe(zone, p, id) : livingFriend(zone, p, id);
  if (!t) return 'badTarget';
  if (t === p) return null;
  if (!inPlayerRange(p, t, def.range) || (def.range <= CLOSE_M && !onLevel(zone, p, t))) return 'range';
  return hadInSight(zone, p, t) ? null : 'los';
}

function readyAt(p: PlayerEntity, def: Ability): { at: number; reason: CastFailReason } {
  let at = p.busyUntil;
  let reason: CastFailReason = 'casting';
  if (def.gcd && p.self.gcdEnd > at) { at = p.self.gcdEnd; reason = 'gcd'; }
  const cd = p.self.cds[def.id];
  if (cd !== undefined && cd > at) { at = cd; reason = 'cooldown'; }
  if (p.casting && p.casting.end > at) {
    at = p.casting.end; reason = 'casting';
    // The cast in hand will start this very cooldown. Lined up behind itself it would go off on its own, many seconds later.
    if (p.casting.def.id === def.id && def.cooldownMs > 0) { at += def.cooldownMs; reason = 'cooldown'; }
  }
  return { at, reason };
}

/** All checks passed: start the cast bar, or go off at once. `start` may lie before this tick. */
function begin(zone: Zone, p: PlayerEntity, def: Ability, target: number | null, start: number, startSeq: number): void {
  if (def.gcd) p.self.gcdEnd = round1(start + hasted(GCD_MS, p.stats.haste));
  // At the start, not at the end: switching auto-attack off during a cast must stick.
  startAutoAttack(zone, p, def, target);
  if (def.castMs === 0) return release(zone, p, def, target, start);
  const end = start + hasted(def.castMs, p.stats.haste);
  p.casting = { def, target, using: null, start, end, startSeq };
  p.cast = { abil: def.id, start: round1(start), end: round1(end), target, interruptible: true };
  emitAt(zone, { e: 'castStart', src: p.id, abil: def.id, target, start: p.cast.start, end: p.cast.end }, p.move.x, p.move.z);
}

const round1 = (v: number): number => Math.round(v * 10) / 10;

/** The moment of effect: pay, start the cooldown, fire. */
function release(zone: Zone, p: PlayerEntity, def: Ability, target: number | null, at: number): void {
  gainResource(p, -def.cost);
  if (def.using.length > 0) spendAuras(zone, p, def.using);
  if (def.cooldownMs > 0) p.self.cds = { ...p.self.cds, [def.id]: round1(at + def.cooldownMs) };
  if (def.effects.some((e) => e.t === 'damage' || e.t === 'taunt' || e.t === 'interrupt' || e.t === 'field' || (e.t === 'aura' && def.target === 'enemy') || (e.t === 'pet' && e.order === 'strike'))) dropPeacefulAuras(zone, p);
  fireAbility(zone, p, def, target);
  if (def.anyone) strikeWithArms(zone, p, def);
}

/** Attacking someone means you are fighting them: no second button needed for auto-attack. */
function startAutoAttack(zone: Zone, p: PlayerEntity, def: Ability, target: number | null): void {
  if (def.target !== 'enemy' || p.self.auto) return;
  if (!livingFoe(zone, p, p.target)) p.target = target;
  p.self.auto = true;
}

/** Begin working on an object: the same cast bar, interrupted by the same things, plus damage. */
export function startWork(zone: Zone, p: PlayerEntity, def: AbilityDef, objectId: number, at: number): void {
  if (p.mount !== null && !getOff(zone, p)) { emitAt(zone, { e: 'castStop', src: p.id, abil: def.id, reason: 'cancelled' }, p.move.x, p.move.z, p.id); return; }
  const start = Math.max(at, p.busyUntil), end = start + def.castMs;
  p.casting = { def, target: null, using: objectId, start, end, startSeq: p.control.ackSeq };
  p.cast = { abil: def.id, start: round1(start), end: round1(end), target: objectId, interruptible: true };
  emitAt(zone, { e: 'castStart', src: p.id, abil: def.id, target: objectId, start: p.cast.start, end: p.cast.end }, p.move.x, p.move.z);
}

/** Run the cast bar and the queue forward to `now`, possibly through several casts. */
export function advanceCasting(zone: Zone, p: PlayerEntity, now: number): void {
  for (;;) {
    if (p.casting) {
      if (p.casting.end > now) {
        // A dead target ends the cast at once instead of letting it run into nothing.
        const { def, target } = p.casting;
        if (target !== null && (def.target === 'enemy' ? !livingFoe(zone, p, target) : !livingFriend(zone, p, target))) stopCasting(zone, p, 'invalid');
        else return;
        continue;
      }
      complete(zone, p);
      continue;
    }
    if (!p.queued || !startQueued(zone, p, now)) return;
  }
}

function complete(zone: Zone, p: PlayerEntity): void {
  const cast = p.casting!;
  const { start, end } = cast;
  if (cast.using !== null) {
    if (p.state === 'dead' || p.mods.stunned || !finishWork(zone, p, cast.using)) { stopCasting(zone, p, 'invalid'); return; }
    p.casting = null;
    p.cast = null;
    p.busyUntil = end;
    settleSwing(p, start, end);
    return;
  }
  const { def, target } = cast;
  if (check(zone, p, def, target) !== null) { stopCasting(zone, p, 'invalid'); return; }
  p.casting = null;
  p.cast = null;
  p.busyUntil = end;
  settleSwing(p, start, end);
  release(zone, p, def, target, end);
}

/** Returns true if something changed, so the caller looks again. */
function startQueued(zone: Zone, p: PlayerEntity, now: number): boolean {
  const q = p.queued!;
  const ready = readyAt(p, q.def);
  if (ready.at > now) return false;
  const start = Math.max(ready.at, q.at);
  const startSeq = q.seq + (start - q.at) / MS_PER_COMMAND;
  if (q.def.castMs > 0) {
    // Whether the player stands still is decided by the command they were issuing at that moment.
    if (p.control.ackSeq < Math.floor(startSeq) && now - start < STEP_WAIT_MS) return false;
    if (p.control.moving) { clearQueue(p, 'moving'); return true; }
  }
  const fail = q.def.agreed.some((id) => !wears(p, id)) ? 'changed' : check(zone, p, q.def, q.target);
  if (fail) { clearQueue(p, fail); return true; }
  p.queued = null;
  p.self.queued = null;
  p.outbox.push({ t: 'castResult', req: q.req, ok: true });
  begin(zone, p, q.def, q.target, start, startSeq);
  return true;
}

/**
 * The player moved during a cast. Judged by command number: that is how far into the cast the
 * player was on their own screen, no matter how late the packet is. Arrival time caps it, so
 * skipping numbers gains nothing.
 */
export function onMoveWhileCasting(zone: Zone, p: PlayerEntity, seq: number, arrivedAt: number): void {
  const cast = p.casting;
  if (!cast) return;
  const elapsed = Math.min((seq - cast.startSeq) * MS_PER_COMMAND, arrivedAt - cast.start + 100);
  if (elapsed >= cast.end - cast.start - SLIDE_CAST_MS - SLIDE_SLACK_MS) return;
  clearQueue(p, 'moving');
  stopCasting(zone, p, 'moved');
}

export const runPlayerCasts = (zone: Zone): void => forEach(zone, zone.players, 'casting', castOn);
const castOn = (zone: Zone, p: PlayerEntity): void => { if (p.casting || p.queued) advanceCasting(zone, p, zone.now); };
