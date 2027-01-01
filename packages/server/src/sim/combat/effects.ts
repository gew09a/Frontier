import { resolveAbility, xFor, DIVING, arrivalMs, chargeAt, insideShape, startDash, type Ability, type AbilityDef, type Effect } from '@frontier/shared';
import { round2, round3, type Entity, type PlayerEntity } from '../entities.ts';
import { takeOut } from '../faults.ts';
import { emitAt, type Zone } from '../zone.ts';
import { applyAura, reap, toggleAura } from './auras.ts';
import { callHound, callPack, sendHound } from './companions.ts';
import { damage, giveHealth, heal, isImmune } from './damage.ts';
import { placeField } from './fields.ts';
import type { Attacker, Impact, Payload } from './model.ts';
import { trigger } from './procs.ts';
import { gainResource } from './resources.ts';
import { behindDoor, gathers, heightOf, against, distance, inCircle, isAlive, isHostile, snapshotAttacker } from './rules.ts';
import { stopCasting } from './stopCasting.ts';
import { summon } from './summon.ts';
import { addThreatTo, calmDown, tauntEnemy } from './threat.ts';

/**
 * The effect runner. It interprets AbilityDef for players and enemies alike and knows nothing
 * about individual abilities: new spells are data.
 */

const payloads = new WeakMap<AbilityDef, Payload>();
export function payloadOf(def: AbilityDef): Payload {
  let p = payloads.get(def);
  if (!p) payloads.set(def, p = { abil: def.id, school: def.school, effects: def.effects, kind: 'direct' });
  return p;
}

/** Travel or wind-up time from firing to landing. */
export function impactDelay(src: Entity, target: Entity | null, def: { projectileSpeed: number; impactDelayMs: number; effects?: readonly Effect[] }): number {
  if (target && def.effects) { const run = arrivalMs(def.effects, src.move, target.move, src.radius + target.radius); if (run !== null) return run; }
  if (def.projectileSpeed <= 0 || !target) return def.impactDelayMs;
  return (Math.max(0, distance(src, target) - target.radius) / def.projectileSpeed) * 1000;
}

/** Cone, line and self areas are decided when the button goes off: what was in front of you gets hit. */
function areaTargets(zone: Zone, src: Entity, def: AbilityDef, target: Entity | null): Entity[] {
  const { x, z, yaw } = src.move, y = heightOf(zone, src);
  const foe = gathers(zone, src, def.allies === true, (src.kind === 'player') === (def.allies === true) ? 'player' : 'enemy');
  switch (def.area.k) {
    case 'line': {
      const { r, width, maxTargets } = def.area, toward = target ? Math.atan2(xFor(x, target.move.x) - x, target.move.z - z) : yaw;
      return inCircle(zone, foe, x, z, r, Infinity, y).filter((e) => insideShape({ k: 'line', len: r, width }, x, z, toward, e.move.x, e.move.z, e.radius)).slice(0, maxTargets);
    }
    case 'aroundSelf': return inCircle(zone, foe, x, z, def.area.r, def.area.maxTargets, y);
    case 'frontCone': {
      const { r, angle, maxTargets } = def.area;
      return inCircle(zone, foe, x, z, r, Infinity, y).filter((e) => insideShape({ k: 'cone', r, angle }, x, z, yaw, e.move.x, e.move.z, e.radius)).slice(0, maxTargets);
    }
    default: return [];
  }
}

/** Announce that an ability or auto-attack (abil null) went off. */
export function emitFire(zone: Zone, src: Entity, abil: string | null, target: number | null, hitAt: number, x = src.move.x, z = src.move.z): void {
  emitAt(zone, {
    e: 'fire', src: src.id, abil, target, x: round3(x), z: round3(z), yaw: round3(src.move.yaw), at: round2(zone.now), hitAt: round2(hitAt),
  }, src.move.x, src.move.z);
}

/** An ability goes off right now: announce it, run what happens to the caster, send off the rest. */
export function fireAbility(zone: Zone, src: Entity, def: AbilityDef, targetId: number | null): void {
  const by = snapshotAttacker(src);
  if (src.kind === 'player') {
    const a = def as Ability;
    by.skill = a.skill; by.crit += a.crit; by.critMult += a.critDamage; by.threat *= a.threatShare;
  }
  const target = targetId === null ? null : zone.entities.get(targetId) ?? null;
  const hitAt = zone.now + impactDelay(src, target, def);
  const ground = def.area.k === 'aroundTarget' && target ? { x: target.move.x, z: target.move.z, ...(heightOf(zone, target) === undefined ? {} : { y: target.move.y }), r: def.area.r, max: def.area.maxTargets, ...(def.allies ? { allies: true } : {}) } : null;
  emitFire(zone, src, def.id, targetId, hitAt, ground?.x, ground?.z);
  runSelfEffects(zone, src, by, def, target);
  const targets = def.area.k === 'single' ? (target ? [target.id] : []) : areaTargets(zone, src, def, target).filter((e) => !behindDoor(zone, src.move.x, src.move.z, e)).map((e) => e.id);
  if (ground || targets.length > 0) {
    const { times, everyMs } = def.repeat ?? { times: 1, everyMs: 0 };
    for (let i = 0; i < times; i++) launch(zone, { at: hitAt + i * everyMs, by, payload: payloadOf(def), targets, zone: ground });
  }
  if (src.kind === 'player') trigger(zone, src, 'cast', { abil: def.id, school: def.school, target });
}

/** Things that need no travel land at once, in the same snapshot as their `fire`. */
export function launch(zone: Zone, impact: Impact): void {
  if (impact.at <= zone.now) land(zone, impact); else zone.impacts.push(impact);
}

/** The part of an ability that happens to its caster. */
export function runSelfEffects(zone: Zone, src: Entity, by: Attacker, def: { id: string; effects: readonly Effect[] }, target: Entity | null, leapt = false): void {
  for (const f of def.effects) {
    switch (f.t) {
      case 'resource': if (src.kind === 'player') gainResource(src, f.amount); break;
      case 'aura': if (f.on === 'self') applyAura(zone, src, f.aura, by, zone.now); break;
      case 'toggleAura': toggleAura(zone, src, f.aura, by, zone.now); break;
      case 'dash': if (!leapt) dash(zone, src, f, target); break;
      case 'summon': if (src.kind === 'enemy') summon(zone, src, f.enemy, f.count); break;
      default: if (src.kind === 'player') ownBusiness(zone, src, by, def.id, f, target); break;
    }
  }
}

/** What only players and their talents do, as far as it happens to themselves. */
function ownBusiness(zone: Zone, p: PlayerEntity, by: Attacker, abil: string, f: Effect, target: Entity | null): void {
  switch (f.t) {
    case 'field': placeField(zone, by, f.field, abil, (target ?? p).move.x, (target ?? p).move.z, heightOf(zone, target ?? p)); break;
    case 'recover': giveHealth(zone, by, p, f.share * p.stats.maxHp, abil, 'hot'); break;
    case 'cooldown': sooner(p, f.of, f.ms ?? Infinity, zone.now); break;
    case 'calm': calmDown(zone, p.id, f.share); break;
    case 'pet':
      if (f.order === 'call') callHound(zone, p);
      else if (f.order === 'pack') callPack(zone, p, f.count, f.ms);
      else if (target) sendHound(zone, p, by, abil, f, target);
      break;
    default: break;
  }
}

/** Takes time off cooldowns. `cds` is replaced, never mutated (see entities.ts). */
function sooner(p: PlayerEntity, of: readonly string[], ms: number, now: number): void {
  let cds: Record<string, number> | null = null;
  for (const id of of) {
    const end = p.self.cds[id];
    if (end === undefined) continue;
    cds ??= { ...p.self.cds };
    if (end - ms <= now) delete cds[id]; else cds[id] = Math.round((end - ms) * 10) / 10;
  }
  if (cds) p.self.cds = cds;
}

function dash(zone: Zone, src: Entity, f: { dir: 'back' | 'forward' | 'heading' | 'target'; distance: number; seconds: number; hop: number }, target: Entity | null): void {
  if (f.dir === 'target') {
    if (!target) return;
    const c = chargeAt(src.move, target.move, src.radius + target.radius, f);
    startDash(src.move, c.dx, c.dz, c.distance, c.seconds, f.hop, c.rise);
    emitAt(zone, { e: 'dash', id: src.id }, src.move.x, src.move.z);
    return;
  }
  const yaw = f.dir === 'heading' && src.kind === 'player' ? src.control.heading : src.move.yaw + (f.dir === 'back' ? Math.PI : 0);
  // A leap at someone lands in front of them, not behind.
  const reach = f.dir === 'forward' && target ? Math.max(0.5, distance(src, target) - src.radius - target.radius - 0.3) : Infinity;
  const far = Math.min(f.distance, reach), deep = f.dir === 'forward' && target !== null && (src.move.mode === DIVING || target.move.mode === DIVING);
  // In the water a leap goes where the other one is, up or down.
  const rise = deep ? ((target.move.y - src.move.y) * far) / Math.max(1, distance(src, target)) : 0;
  startDash(src.move, Math.sin(yaw), Math.cos(yaw), deep ? Math.sqrt(Math.max(0, far * far - rise * rise)) : far, f.seconds, f.hop, rise);
  emitAt(zone, { e: 'dash', id: src.id }, src.move.x, src.move.z);
}

/** The leap at the end of a wind-up: to the middle of its warning, or as far as it goes along it. */
export function leapAt(zone: Zone, src: Entity, abil: string, f: { distance: number; seconds: number; hop: number }, to: { x: number; z: number } | null): void {
  const m = src.move, tx = to ? xFor(m.x, to.x) : 0, yaw = to ? Math.atan2(tx - m.x, to.z - m.z) : m.yaw;
  // Whoever still stands there is hit, not stood upon.
  const far = to ? Math.max(0.5, Math.hypot(tx - m.x, to.z - m.z) - src.radius - 0.5) : f.distance;
  startDash(m, Math.sin(yaw), Math.cos(yaw), far, f.seconds, f.hop);
  emitAt(zone, { e: 'dash', id: src.id, leap: { abil, x: round3(m.x), z: round3(m.z), yaw: round3(yaw) } }, m.x, m.z);
}

/** Land everything that is due, in the order it was meant to land. */
export function runImpacts(zone: Zone): void {
  if (!zone.impacts.some((i) => i.at <= zone.now)) return;
  const due = zone.impacts.filter((i) => i.at <= zone.now).sort((a, b) => a.at - b.at);
  zone.impacts = zone.impacts.filter((i) => i.at > zone.now);
  for (const i of due) land(zone, i);
}

function land(zone: Zone, i: Impact): void {
  if (i.zone) {
    const foe = gathers(zone, i.by, i.zone.allies === true, (i.by.kind === 'player') === (i.zone.allies === true) ? 'player' : 'enemy');
    for (const e of inCircle(zone, foe, i.zone.x, i.zone.z, i.zone.r, i.zone.max, i.zone.y)) applyEffects(zone, i.by, i.payload, e);
    return;
  }
  for (const id of i.targets) {
    const e = zone.entities.get(id);
    if (!isAlive(e)) continue;
    try { applyEffects(zone, i.by, i.payload, e); } catch (err) { takeOut(zone, e, `${i.payload.abil ?? 'a blow'} landing`, err); }
  }
}

/** Everything the payload does to one target, in data order. `amount`: what a talent was set off by, for effects that are a share of it. */
export function applyEffects(zone: Zone, by: Attacker, payload: Payload, dst: Entity, amount = 0): void {
  const wasHelpless = dst.mods.stunned;
  let interrupted = false, dealt = amount;
  for (const f of payload.effects) {
    if (dst.state === 'dead' && !(f.t === 'leech' || f.t === 'kindle' || f.t === 'splash')) continue;
    const hostile = isHostile(zone, by, dst);
    switch (f.t) {
      case 'damage': {
        const mult = (wasHelpless || interrupted ? f.vsStunned ?? 1 : 1) * against(dst, f.vs) * by.skill;
        const foe = f.life !== undefined ? zone.enemies.get(by.id) : undefined, cost = f.life !== undefined && dst.kind === 'player' ? zone.dungeon?.cost(dst, f.life, foe?.measuredFor, foe?.without) : undefined;
        dealt += damage(zone, by, dst, { ...(cost === undefined ? { base: f.base * mult, coeff: f.coeff * mult } : { base: cost * mult, coeff: 0, sure: true }), school: payload.school, abil: payload.abil, kind: payload.kind, threat: f.threat });
        break;
      }
      case 'reap': {
        const left = reap(zone, dst, by, f.auras);
        // Bleeding all at once is still bleeding: strength and rank are those the wounds were made with.
        if (left.base > 0) dealt += damage(zone, by, dst, { base: left.base * f.mult, coeff: left.coeff * f.mult, school: payload.school, abil: payload.abil, kind: 'direct' });
        break;
      }
      case 'heal': { const mult = by.skill * against(dst, f.vs); dealt += heal(zone, by, dst, { base: f.base * mult, coeff: f.coeff * mult, abil: payload.abil ?? '', kind: 'direct' }); break; }
      case 'aura':
        if (f.on !== 'target' || (hostile && isImmune(dst))) break;
        applyAura(zone, dst, f.aura, by, zone.now);
        // Nobody lets that be done to them without looking for who did it.
        if (hostile && dst.kind === 'enemy') addThreatTo(zone, dst, by.owner, 1);
        break;
      case 'ward': if (!hostile && dealt * f.share >= 1) applyAura(zone, dst, f.aura, by, zone.now, dealt * f.share); break;
      case 'haul': if (hostile) haul(zone, by, dst, f); break;
      case 'taunt': if (dst.kind === 'enemy' && by.kind === 'player') tauntEnemy(zone, dst, by.id, f.ms); break;
      case 'splash': splash(zone, by, payload, dst, dealt * f.share, f.r, f.max); break;
      case 'leech': { const p = zone.players.get(by.id); if (p) giveHealth(zone, by, p, dealt * f.share, payload.abil ?? '', 'hot'); break; }
      case 'kindle': { const p = mostHurt(zone, by.id, f.r); if (p) giveHealth(zone, by, p, dealt * f.share * (p.id === by.id ? f.own ?? 1 : 1), payload.abil ?? '', 'hot'); break; }
      case 'interrupt':
        if (hostile && dst.state !== 'evade' && dst.cast?.interruptible) {
          interrupted = stopCasting(zone, dst, 'interrupted', by.id);
          if (interrupted && dst.kind === 'enemy') dst.lockedUntil = zone.now + f.lockoutMs;
          if (interrupted && dst.kind === 'player') lockOut(dst, zone.now + f.lockoutMs);
          const p = interrupted && !by.echo ? zone.players.get(by.id) : undefined;
          if (p) trigger(zone, p, 'interrupt', { abil: payload.abil, school: payload.school, target: dst });
        }
        break;
      default: break; // caster-side effects already ran in runSelfEffects
    }
  }
}

/** A player who was interrupted can walk, strike and do what goes off at once; whatever needs casting has to wait. He sees it as the cooldown it is. */
function lockOut(p: PlayerEntity, until: number): void {
  const cds = { ...p.self.cds };
  for (const id in p.build.known) if ((resolveAbility(id, p.build)?.castMs ?? 0) > 0) cds[id] = Math.max(cds[id] ?? 0, Math.round(until * 10) / 10);
  p.self.cds = cds;
}

/** Nobody drags a champion about, nor what has no feet: those only feel the pull. */
function haul(zone: Zone, by: Attacker, dst: Entity, f: { distance: number; seconds: number; hop: number }): void {
  const src = zone.entities.get(by.id);
  if (!src || isImmune(dst) || (dst.kind === 'enemy' && (dst.def.speed === 0 || dst.def.rank === 'champion' || dst.def.rank === 'boss'))) return;
  if (f.distance < 0) {
    // Thrown back, straight away from whoever did it. Walls stop it as they stop any leap.
    const x = dst.move.x - xFor(dst.move.x, src.move.x), z = dst.move.z - src.move.z, far = Math.hypot(x, z) || 1;
    startDash(dst.move, x / far, z / far, -f.distance, f.seconds, f.hop, 0);
    emitAt(zone, { e: 'dash', id: dst.id }, dst.move.x, dst.move.z);
    return;
  }
  const c = chargeAt(dst.move, src.move, src.radius + dst.radius, f);
  if (c.distance < 0.5) return;
  startDash(dst.move, c.dx, c.dz, c.distance, c.seconds, f.hop, c.rise);
  emitAt(zone, { e: 'dash', id: dst.id }, dst.move.x, dst.move.z);
}

function splash(zone: Zone, by: Attacker, payload: Payload, dst: Entity, amount: number, r: number, max: number): void {
  if (amount < 1) return;
  // Already rolled, and already what this attacker does: only what the others are made of still counts.
  const plain: Attacker = { ...by, power: 0, crit: 0, done: 1, skill: 1, echo: true };
  for (const e of inCircle(zone, gathers(zone, by, false, dst.kind), dst.move.x, dst.move.z, r, max + 1, heightOf(zone, dst))) if (e !== dst) damage(zone, plain, e, { base: amount, coeff: 0, school: payload.school, abil: payload.abil, kind: 'direct' });
}

/** Whoever has lost the largest share of their health near this player, themselves included. */
function mostHurt(zone: Zone, id: number, r: number): PlayerEntity | null {
  const me = zone.players.get(id);
  if (!me) return null;
  let best: PlayerEntity | null = null, least = 1;
  for (const p of zone.players.values()) {
    const share = p.hp / p.stats.maxHp;
    if (p.state !== 'dead' && share < least && !isHostile(zone, me, p) && distance(me, p) <= r) { best = p; least = share; }
  }
  return best;
}
