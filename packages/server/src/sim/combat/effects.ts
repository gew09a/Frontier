import { insideShape, rankMult, startDash, type AbilityDef } from '@frontier/shared';
import { round2, round3, type Entity } from '../entities.ts';
import { takeOut } from '../faults.ts';
import { emitAt, type Zone } from '../zone.ts';
import { applyAura, toggleAura } from './auras.ts';
import { damage, heal, isImmune } from './damage.ts';
import type { Attacker, Impact, Payload } from './model.ts';
import { gainResource } from './resources.ts';
import { distance, inCircle, isAlive, isHostile, snapshotAttacker } from './rules.ts';
import { stopCasting } from './stopCasting.ts';
import { summon } from './summon.ts';
import { tauntEnemy } from './threat.ts';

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
export function impactDelay(src: Entity, target: Entity | null, def: { projectileSpeed: number; impactDelayMs: number }): number {
  if (def.projectileSpeed <= 0 || !target) return def.impactDelayMs;
  return (Math.max(0, distance(src, target) - target.radius) / def.projectileSpeed) * 1000;
}

/** Cone and self areas are decided when the button goes off: what was in front of you gets hit. */
function areaTargets(zone: Zone, src: Entity, def: AbilityDef): Entity[] {
  const { x, z, yaw } = src.move;
  const foe = src.kind === 'player' ? 'enemy' : 'player';
  switch (def.area.k) {
    case 'aroundSelf': return inCircle(zone, foe, x, z, def.area.r, def.area.maxTargets);
    case 'frontCone': {
      const { r, angle, maxTargets } = def.area;
      return inCircle(zone, foe, x, z, r, Infinity).filter((e) => insideShape({ k: 'cone', r, angle }, x, z, yaw, e.move.x, e.move.z, e.radius)).slice(0, maxTargets);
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
  if (src.kind === 'player') by.skill = rankMult(src.skills?.[def.id] ?? 1);
  const target = targetId === null ? null : zone.entities.get(targetId) ?? null;
  const hitAt = zone.now + impactDelay(src, target, def);
  const ground = def.area.k === 'aroundTarget' && target ? { x: target.move.x, z: target.move.z, r: def.area.r, max: def.area.maxTargets } : null;
  emitFire(zone, src, def.id, targetId, hitAt, ground?.x, ground?.z);
  runSelfEffects(zone, src, by, def, target);
  const targets = def.area.k === 'single' ? (target ? [target.id] : []) : areaTargets(zone, src, def).map((e) => e.id);
  if (ground || targets.length > 0) launch(zone, { at: hitAt, by, payload: payloadOf(def), targets, zone: ground });
}

/** Things that need no travel land at once, in the same snapshot as their `fire`. */
export function launch(zone: Zone, impact: Impact): void {
  if (impact.at <= zone.now) land(zone, impact); else zone.impacts.push(impact);
}

/** The part of an ability that happens to its caster. */
export function runSelfEffects(zone: Zone, src: Entity, by: Attacker, def: AbilityDef, target: Entity | null, leapt = false): void {
  for (const f of def.effects) {
    switch (f.t) {
      case 'resource': if (src.kind === 'player') gainResource(src, f.amount); break;
      case 'aura': if (f.on === 'self') applyAura(zone, src, f.aura, by, zone.now); break;
      case 'toggleAura': toggleAura(zone, src, f.aura, by, zone.now); break;
      case 'dash': if (!leapt) dash(zone, src, f, target); break;
      case 'summon': if (src.kind === 'enemy') summon(zone, src, f.enemy, f.count); break;
      default: break;
    }
  }
}

function dash(zone: Zone, src: Entity, f: { dir: 'back' | 'forward' | 'heading'; distance: number; seconds: number; hop: number }, target: Entity | null): void {
  const yaw = f.dir === 'heading' && src.kind === 'player' ? src.control.heading : src.move.yaw + (f.dir === 'back' ? Math.PI : 0);
  // A leap at someone lands in front of them, not behind.
  const reach = f.dir === 'forward' && target ? Math.max(0.5, distance(src, target) - src.radius - target.radius - 0.3) : Infinity;
  startDash(src.move, Math.sin(yaw), Math.cos(yaw), Math.min(f.distance, reach), f.seconds, f.hop);
  emitAt(zone, { e: 'dash', id: src.id }, src.move.x, src.move.z);
}

/** The leap at the end of a wind-up: to the middle of its warning, or as far as it goes along it. */
export function leapAt(zone: Zone, src: Entity, abil: string, f: { distance: number; seconds: number; hop: number }, to: { x: number; z: number } | null): void {
  const m = src.move, yaw = to ? Math.atan2(to.x - m.x, to.z - m.z) : m.yaw;
  // Whoever still stands there is hit, not stood upon.
  const far = to ? Math.max(0.5, Math.hypot(to.x - m.x, to.z - m.z) - src.radius - 0.5) : f.distance;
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
    const foe = i.by.kind === 'player' ? 'enemy' : 'player';
    for (const e of inCircle(zone, foe, i.zone.x, i.zone.z, i.zone.r, i.zone.max)) applyEffects(zone, i.by, i.payload, e);
    return;
  }
  for (const id of i.targets) {
    const e = zone.entities.get(id);
    if (!isAlive(e)) continue;
    try { applyEffects(zone, i.by, i.payload, e); } catch (err) { takeOut(zone, e, `${i.payload.abil ?? 'a blow'} landing`, err); }
  }
}

/** Everything the payload does to one target, in data order. */
export function applyEffects(zone: Zone, by: Attacker, payload: Payload, dst: Entity): void {
  const wasHelpless = dst.mods.stunned;
  let interrupted = false;
  for (const f of payload.effects) {
    if (dst.state === 'dead') return;
    const hostile = isHostile(by, dst);
    switch (f.t) {
      case 'damage': {
        const mult = (wasHelpless || interrupted ? f.vsStunned ?? 1 : 1) * by.skill;
        damage(zone, by, dst, { base: f.base * mult, coeff: f.coeff * mult, school: payload.school, abil: payload.abil, kind: payload.kind, threat: f.threat });
        break;
      }
      case 'heal': heal(zone, by, dst, { base: f.base * by.skill, coeff: f.coeff * by.skill, abil: payload.abil ?? '', kind: 'direct' }); break;
      case 'aura': if (f.on === 'target' && !(hostile && isImmune(dst))) applyAura(zone, dst, f.aura, by, zone.now); break;
      case 'taunt': if (dst.kind === 'enemy' && by.kind === 'player') tauntEnemy(zone, dst, by.id, f.ms); break;
      case 'interrupt':
        if (hostile && dst.state !== 'evade' && dst.cast?.interruptible) {
          interrupted = stopCasting(zone, dst, 'interrupted', by.id);
          if (interrupted && dst.kind === 'enemy') dst.lockedUntil = zone.now + f.lockoutMs;
        }
        break;
      default: break; // caster-side effects already ran in runSelfEffects
    }
  }
}
