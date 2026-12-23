import { CLASSES, THREAT_PER_HEAL, rollDamage, rollHeal, type School } from '@frontier/shared';
import { strikeMult } from '../../world/modifiers.ts';
import type { Entity } from '../entities.ts';
import { emitAt, type Zone } from '../zone.ts';
import { die } from './death.ts';
import type { Attacker } from './model.ts';
import { gainResource } from './resources.ts';
import { isHostile, snapshotAttacker, crowdFactor } from './rules.ts';
import { stopCasting } from './stopCasting.ts';
import { applyAura } from './auras.ts';
import { addThreatTo } from './threat.ts';

export interface DamageSpec {
  base: number;
  coeff: number;
  school: School;
  abil: string | null;
  kind: 'direct' | 'dot' | 'auto';
  /** Threat per point of damage, before class and aura multipliers. */
  threat?: number;
}

/** Nothing gets through: evading enemies, respawn protection, god mode. */
export function isImmune(dst: Entity): boolean {
  return dst.state === 'evade' || dst.mods.taken <= 0 || (dst.kind === 'player' && dst.god);
}

/** The only place hit points go down. */
export function damage(zone: Zone, by: Attacker, dst: Entity, spec: DamageSpec): void {
  if (dst.state === 'dead' || !isHostile(by, dst)) return;
  const { x, z } = dst.move;
  const event = { e: 'dmg', src: by.id, dst: dst.id, abil: spec.abil, school: spec.school, kind: spec.kind } as const;
  if (isImmune(dst)) {
    emitAt(zone, { ...event, amt: 0, crit: false, immune: true }, x, z);
    return;
  }
  const { amount, crit } = rollDamage({
    base: spec.base, coeff: spec.coeff, school: spec.school,
    attacker: { power: by.power, crit: by.crit, level: by.level, doneMult: by.done * strikeMult(zone, by, dst) },
    defender: { armor: dst.stats.armor, level: dst.level, takenMult: dst.mods.taken * (1 - dst.stats.guard) / crowdFactor(dst, 1) * (spec.school === 'physical' ? dst.mods.takenPhysical : 1) },
    // Periodic damage never crits: a DoT is a promise, not a gamble.
  }, zone.rng, spec.kind !== 'dot');
  dst.hp -= amount;
  emitAt(zone, { ...event, amt: amount, crit }, x, z);

  dst.lastCombatAt = zone.now;
  const attacker = zone.entities.get(by.id);
  if (attacker) attacker.lastCombatAt = zone.now;
  if (dst.kind === 'enemy') {
    if (attacker?.kind === 'npc') dst.guardDamage += amount;
    addThreatTo(zone, dst, by.id, amount * (spec.threat ?? 1) * by.threat);
  } else if (dst.kind === 'player') {
    if (dst.casting?.def.breaksOnDamage) stopCasting(zone, dst, 'interrupted', by.id);
    const gain = CLASSES[dst.classId].resource.fromDamageTaken;
    if (gain) gainResource(dst, (gain * Math.min(amount, dst.stats.maxHp)) / dst.stats.maxHp);
  }
  if (dst.hp <= 0) die(zone, dst, by.id); else feelHurt(zone, dst);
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

/** The only place combat healing happens. Healing someone who is fighting draws attention. */
export function heal(zone: Zone, by: Attacker, dst: Entity, spec: HealSpec): void {
  if (dst.state === 'dead' || isHostile(by, dst)) return;
  const { amount, crit } = rollHeal(spec.base * by.mending, spec.coeff * by.mending, by.power, by.crit, zone.rng, spec.kind === 'direct');
  const gained = Math.min(amount, Math.max(0, Math.round(dst.stats.maxHp - dst.hp)));
  dst.hp = Math.min(dst.stats.maxHp, dst.hp + amount);
  emitAt(zone, { e: 'heal', src: by.id, dst: dst.id, abil: spec.abil, amt: gained, over: amount - gained, crit, kind: spec.kind }, dst.move.x, dst.move.z);
  if (gained <= 0) return;

  const engaged = [...zone.enemies.values()].filter((e) => e.threat.entries.has(dst.id) || e.threat.entries.has(by.id));
  if (engaged.length === 0) return;
  for (const e of engaged) addThreatTo(zone, e, by.id, (gained * THREAT_PER_HEAL * by.threat) / engaged.length);
  const healer = zone.entities.get(by.id);
  if (healer) healer.lastCombatAt = zone.now;
}
