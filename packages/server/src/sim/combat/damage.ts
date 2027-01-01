import { coverOf } from '../ai/place.ts';
import { AT_HOME, CLASSES, THREAT_PER_HEAL, WEAK_BELOW, rollDamage, rollHeal, talentMods, type School } from '@frontier/shared';
import { DEEP_ABILITIES, blowWorth, gapMult } from '@frontier/shared/frontline';
import { strikeMult } from '../../world/modifiers.ts';
import { shaken } from '../../world/riding.ts';
import { traitsOf, type Entity, type PlayerEntity } from '../entities.ts';
import { emitAt, type Zone } from '../zone.ts';
import { absorb, applyAura, removeAuras } from './auras.ts';
import { die } from './death.ts';
import type { Attacker } from './model.ts';
import { trigger } from './procs.ts';
import { gainResource } from './resources.ts';
import { crowdFactor, isHostile, isIn, snapshotAttacker } from './rules.ts';
import { stopCasting } from './stopCasting.ts';
import { addThreatTo } from './threat.ts';

export interface DamageSpec {
  base: number;
  coeff: number;
  school: School;
  abil: string | null;
  kind: 'direct' | 'dot' | 'auto';
  /** Threat per point of damage, before class and aura multipliers. */
  threat?: number;
  /** Costs what it says: no armour, no difference of levels and no luck comes into it. */
  sure?: boolean;
}

/** Nothing gets through: evading enemies, respawn protection, god mode. */
export function isImmune(dst: Entity): boolean {
  return dst.state === 'evade' || dst.mods.taken <= 0 || (dst.kind === 'player' && (dst.god || dst.aboard));
}

/** Share of a blow that a shield takes off it. */
const BLOCKED = 0.4;

/** What the attacker's talents add against this one, with everything they do. */
function sharpened(by: Attacker, dst: Entity): number {
  let share = 0;
  if (by.build) for (const [state, more] of talentMods(by.build.talents).vs) if (isIn(dst, state)) share += more;
  return 1 + share;
}

/** What the victim's talents make of it: a factor on what arrives. */
function hardened(p: PlayerEntity, school: School): number {
  const t = talentMods(traitsOf(p)).self;
  return Math.max(0.2, 1 + t.taken + (school === 'physical' ? t.takenPhysical : t.takenMagic) + (school === 'fire' ? t.takenFire : school === 'shadow' ? t.takenShadow : 0) + (p.hp < p.stats.maxHp * WEAK_BELOW ? t.takenWeak : 0));
}

/** Whose side of a fight somebody is on whom gear makes what he is: a player, or a beast of his. */
const ofPlayers = (zone: Zone, owner: number, kind: Entity['kind'] | Attacker['kind']): boolean => kind !== 'enemy' && zone.players.has(owner);
const ownerOf = (e: Entity): number => (e.kind === 'npc' && e.pack ? e.pack.owner : e.id);
/** The second world: what lies between the power of the two (frontline/gear/power.ts). Between people and whoever fights them, and between nobody else: soldiers have their own rules. */
function apart(zone: Zone, by: Attacker, dst: Entity, spec: DamageSpec): number {
  if (AT_HOME || spec.sure || by.id === 0) return 1;
  const mine = ofPlayers(zone, by.owner, by.kind), his = ofPlayers(zone, ownerOf(dst), dst.kind);
  if (!(mine && dst.kind === 'enemy') && !(his && by.kind === 'enemy')) return 1;
  return gapMult(by.level, dst.level) * (his && spec.abil !== null && Object.hasOwn(DEEP_ABILITIES, spec.abil) ? blowWorth(by.level - dst.level) : 1);
}

/** The only place hit points go down. Returns what the blow did, what a ward swallowed included. */
export function damage(zone: Zone, by: Attacker, dst: Entity, spec: DamageSpec): number {
  if (dst.state === 'dead' || !isHostile(zone, by, dst)) return 0;
  const { x, z } = dst.move;
  const event = { e: 'dmg', src: by.id, dst: dst.id, abil: spec.abil, school: spec.school, kind: spec.kind } as const;
  if (isImmune(dst)) {
    emitAt(zone, { ...event, amt: 0, crit: false, immune: true }, x, z);
    return 0;
  }
  const guard = dst.kind === 'player' && spec.kind !== 'dot' ? talentMods(traitsOf(dst)).self : null;
  if (guard && spec.kind === 'auto' && guard.dodge > 0 && zone.rng() < guard.dodge) {
    dst.lastCombatAt = zone.now;
    emitAt(zone, { ...event, amt: 0, crit: false, how: 'dodge' }, x, z);
    trigger(zone, dst as PlayerEntity, 'dodge', { abil: null, target: zone.entities.get(by.id) ?? null });
    return 0;
  }
  const blocked = !!guard && spec.school === 'physical' && guard.block > 0 && zone.rng() < guard.block;
  const rolled = rollDamage({
    base: spec.base, coeff: spec.coeff, school: spec.school,
    attacker: { power: by.power, crit: by.crit, level: spec.sure ? dst.level : by.level, doneMult: by.done * strikeMult(zone, by, dst) * sharpened(by, dst) * apart(zone, by, dst, spec) * (zone.duel && dst.kind === 'player' && by.kind !== 'enemy' ? zone.duel.worth(by.owner, dst.id) : 1), critMult: by.critMult },
    defender: {
      armor: spec.sure ? 0 : dst.stats.armor, level: dst.level,
      takenMult: ((dst.mods.taken * (1 - dst.stats.guard)) / crowdFactor(dst, 1)) * (spec.school === 'physical' ? dst.mods.takenPhysical : 1) * (dst.kind === 'player' ? hardened(dst, spec.school) : 1) * (blocked ? 1 - BLOCKED : 1) * (dst.kind === 'enemy' && dst.stand && spec.kind !== 'dot' ? coverOf(zone, by.id, dst) : 1),
    },
    // Periodic damage never crits: a DoT is a promise, not a gamble.
  }, zone.rng, spec.kind !== 'dot' && !spec.sure);
  // For the one who runs the game, if he likes: whatever it is, it is down.
  const felled = dst.kind === 'enemy' && zone.players.get(by.owner)?.own?.oneBlow === true;
  if (felled) rolled.amount = Math.max(rolled.amount, Math.ceil(dst.hp));
  const { crit } = rolled, amount = felled ? rolled.amount : absorb(zone, dst, rolled.amount), absorbed = rolled.amount - amount;
  const wasWeak = dst.hp < dst.stats.maxHp * WEAK_BELOW;
  dst.hp -= amount;
  emitAt(zone, { ...event, amt: amount, crit, ...(absorbed > 0 ? { absorbed } : {}), ...(blocked ? { how: 'block' as const } : {}) }, x, z);

  dst.lastCombatAt = zone.now;
  const attacker = zone.entities.get(by.id), owner = by.owner === by.id ? attacker : zone.entities.get(by.owner);
  if (attacker) attacker.lastCombatAt = zone.now;
  if (owner) owner.lastCombatAt = zone.now;
  if (dst.activeAuras.length > 0) removeAuras(zone, dst, (a) => a.def.fragile === true);
  if (dst.kind === 'enemy') {
    if (attacker?.kind === 'npc' && by.owner === by.id) dst.guardDamage += amount;
    addThreatTo(zone, dst, by.owner, rolled.amount * (spec.threat ?? 1) * by.threat);
    // Not what is dealt beyond the last hit point.
    zone.dungeon?.worked(dst, by.owner, amount + Math.min(0, dst.hp));
  } else if (dst.kind === 'player') {
    if (dst.casting?.def.breaksOnDamage) stopCasting(zone, dst, 'interrupted', by.id);
    if (dst.mount !== null && amount > 0) shaken(zone, dst, spec.kind !== 'dot');
    const own = CLASSES[dst.classId].resource.fromDamageTaken;
    if (own) gainResource(dst, ((own + talentMods(traitsOf(dst)).self.gainWhenHurt) * Math.min(rolled.amount, dst.stats.maxHp)) / dst.stats.maxHp);
  }
  // Some in a dungeon go down on their knees first.
  if (dst.hp <= 0 && !(dst.kind === 'enemy' && zone.dungeon?.holdsOn(dst))) die(zone, dst, by.id); else feelHurt(zone, dst);
  if (owner?.kind === 'player' && !by.echo) answerAttacker(zone, owner, by, dst, spec, crit);
  if (dst.kind === 'player' && dst.hp > 0) {
    const ctx = { abil: spec.abil, school: spec.school, target: attacker ?? null };
    if (blocked) trigger(zone, dst, 'block', ctx);
    trigger(zone, dst, 'hurt', ctx);
    if (!wasWeak && dst.hp < dst.stats.maxHp * WEAK_BELOW) trigger(zone, dst, 'low', ctx);
  }
  return rolled.amount;
}

/** Talents of whoever dealt the blow, or of whoever the companion belongs to. */
function answerAttacker(zone: Zone, p: PlayerEntity, by: Attacker, dst: Entity, spec: DamageSpec, crit: boolean): void {
  const ctx = { abil: spec.abil, school: spec.school, target: dst };
  if (by.id !== p.id) {
    if (spec.kind !== 'dot') { trigger(zone, p, 'petHit', ctx); if (crit) trigger(zone, p, 'petCrit', ctx); }
  } else if (spec.kind === 'dot') trigger(zone, p, 'tick', ctx);
  else if (spec.kind === 'auto') trigger(zone, p, 'auto', ctx);
  else { trigger(zone, p, 'hit', ctx); if (crit) trigger(zone, p, 'crit', ctx); }
  if (dst.hp <= 0) trigger(zone, p, 'kill', ctx);
}

/** Some get dangerous when they are losing. */
function feelHurt(zone: Zone, e: Entity): void {
  for (const { def } of e.activeAuras) {
    const w = def.whenHurt;
    if (!w || e.hp >= e.stats.maxHp * w.below || e.activeAuras.some((a) => a.def.id === w.aura)) continue;
    applyAura(zone, e, w.aura, snapshotAttacker(e), zone.now);
    return;
  }
}

export interface HealSpec { base: number; coeff: number; abil: string; kind: 'direct' | 'hot' }

/** The only place combat healing happens. Healing someone who is fighting draws attention. Returns what it was worth, needed or not. */
export function heal(zone: Zone, by: Attacker, dst: Entity, spec: HealSpec): number {
  if (dst.state === 'dead' || isHostile(zone, by, dst)) return 0;
  const share = zone.duel?.healing ?? 1, { amount, crit } = rollHeal(spec.base * by.mending * share, spec.coeff * by.mending * share, by.power, by.crit, zone.rng, spec.kind === 'direct');
  giveHealth(zone, by, dst, amount, spec.abil, spec.kind, crit);
  const healer = by.echo ? undefined : zone.players.get(by.id);
  if (healer && spec.kind === 'direct') {
    const ctx = { abil: spec.abil, target: dst, amount };
    trigger(zone, healer, 'heal', ctx);
    if (crit) trigger(zone, healer, 'healCrit', ctx);
  }
  return amount;
}

/** A plain amount of health, whatever it came from. */
export function giveHealth(zone: Zone, by: Attacker, dst: Entity, amount: number, abil: string, kind: 'direct' | 'hot', crit = false): void {
  if (dst.state === 'dead' || amount < 1) return;
  const whole = Math.round(amount), gained = Math.min(whole, Math.max(0, Math.round(dst.stats.maxHp - dst.hp)));
  dst.hp = Math.min(dst.stats.maxHp, dst.hp + whole);
  emitAt(zone, { e: 'heal', src: by.id, dst: dst.id, abil, amt: gained, over: whole - gained, crit, kind }, dst.move.x, dst.move.z);
  if (gained <= 0) return;

  const engaged = [...zone.awake.values()].filter((e) => e.threat.entries.has(dst.id) || e.threat.entries.has(by.id));
  if (engaged.length === 0) return;
  for (const e of engaged) { addThreatTo(zone, e, by.id, (gained * THREAT_PER_HEAL * by.threat) / engaged.length); if (by.id !== dst.id) zone.dungeon?.worked(e, by.id, gained / engaged.length); }
  const healer = zone.entities.get(by.id);
  if (healer) healer.lastCombatAt = zone.now;
}
