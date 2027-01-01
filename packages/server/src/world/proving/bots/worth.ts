import { empowering, resolveAbility, resolveAura, resolveField, type Ability, type AuraDef, type Effect } from '@frontier/shared';
import { PVP } from '@frontier/shared/proving';
import { against, isIn } from '../../../sim/combat/rules.ts';
import type { Entity, PlayerEntity } from '../../../sim/entities.ts';

/** What an ability does, counted from its own words, in points of health. It knows no ability by name: whatever is changed in a table, bots play by it at once. */
const RESOURCE = { warrior: 0.02, mage: 0.006, ranger: 0.014 } as const;
/** What is on the ground does not catch anybody who walks: people do not stand in it to the end. */
const STAYS = 0.4;

export const inHand = (p: PlayerEntity, id: string): Ability | null => (p.build.known[id] ? resolveAbility(id, p.build, empowering(id, p.activeAuras.map((a) => a.def.id))) : null);
const crit = (p: PlayerEntity, def: Ability): number => 1 + Math.min(1, p.stats.crit + def.crit) * (0.5 + def.critDamage);

function overTime(p: PlayerEntity, foe: Entity, def: AuraDef, skill: number, now: number): number {
  if (!def.tick || def.tick.kind !== 'damage') return 0;
  const there = foe.activeAuras.find((x) => x.def.id === def.id && x.by.id === p.id), left = there ? Math.max(0, there.end - now) : 0;
  return ((def.tick.base + def.tick.coeff * p.stats.power) * skill * Math.max(0, def.durationMs - left)) / def.tick.everyMs;
}
/** Damage to this one, and to so many others who stand by him, less what it costs. */
export function harm(p: PlayerEntity, foe: Entity, def: Ability, near: number, now: number, share: number = PVP.damage): number {
  const { power } = p.stats, many = def.area.k === 'single' ? 1 : Math.min(near, def.area.maxTargets), k = crit(p, def);
  let sum = 0;
  const blow = (f: Effect): number => (f.t === 'damage' ? (f.base + f.coeff * power) * def.skill * against(foe, f.vs) * (isIn(foe, 'stunned') ? f.vsStunned ?? 1 : 1) * k : 0);
  for (const f of def.effects) {
    if (f.t === 'damage') sum += blow(f) * many;
    else if (f.t === 'aura' && f.on === 'target') {
      const a = resolveAura(f.aura, p.build);
      sum += overTime(p, foe, a, def.skill, now) * many;
      // Something that makes him take more, as long as it is not all there yet.
      if (a.physicalTakenMult && (foe.activeAuras.find((x) => x.def.id === a.id)?.stacks ?? 0) < a.maxStacks) sum += power * 0.2;
    } else if (f.t === 'resource') sum += Math.min(f.amount, p.self.mres - p.self.res) * RESOURCE[p.classId] * power;
    else if (f.t === 'reap') for (const x of foe.activeAuras) { if (x.by.id === p.id && x.def.tick && f.auras.includes(x.def.id)) sum += ((x.def.tick.base + x.def.tick.coeff * power) * x.by.skill * (f.mult - 0.6) * Math.max(0, x.end - now)) / x.def.tick.everyMs; }
    else if (f.t === 'pet' && f.order === 'strike') sum += (f.base + f.coeff * power) * k;
    else if (f.t === 'field') {
      const d = resolveField(f.field, p.build, def.id), times = d.trap ? 1 : (d.ms / d.everyMs) * STAYS;
      for (const g of d.effects) sum += blow(g) * times * Math.min(near, d.max);
      for (const g of d.finale ?? []) sum += blow(g) * STAYS * Math.min(near, d.max);
    }
  }
  // Who has plenty need not save: a full purse earns nothing.
  const plenty = p.self.res > p.self.mres * 0.85 ? 0.15 : 1;
  return (sum * (def.repeat?.times ?? 1) - def.cost * RESOURCE[p.classId] * power * plenty) * share;
}
/** Healing and wards for somebody who lacks so much. What he does not lack is worth nothing; a ward is, as long as somebody is after him. */
export function help(p: PlayerEntity, friend: PlayerEntity, def: Ability, hunted: boolean, share: number = PVP.healing): number {
  const { power } = p.stats, lacks = friend.stats.maxHp - friend.hp;
  let now = 0, later = 0, ward = 0;
  for (const f of def.effects) {
    if (f.t === 'heal') now += (f.base + f.coeff * power) * def.skill * crit(p, def);
    else if (f.t === 'aura') {
      const a = resolveAura(f.aura, p.build);
      if (friend.activeAuras.some((x) => x.def.id === a.id)) continue;
      if (a.tick?.kind === 'heal') later += ((a.tick.base + a.tick.coeff * power) * def.skill * a.durationMs) / a.tick.everyMs;
      if (a.absorb) ward += a.absorb.base + a.absorb.coeff * power + (a.absorb.hp ?? 0) * friend.stats.maxHp;
    }
  }
  return (Math.min(now, lacks) + Math.min(later * 0.7, lacks)) * share + (hunted ? ward : 0);
}
/** Holds him, makes him slow, breaks off what he does. */
export interface Hold { stun: number; slow: number; fragile: boolean; breaks: boolean }
export function holds(p: PlayerEntity, def: Ability): Hold {
  const h: Hold = { stun: 0, slow: 1, fragile: false, breaks: false };
  for (const f of def.effects) {
    if (f.t === 'interrupt') h.breaks = true;
    if (f.t !== 'aura' || f.on !== 'target') continue;
    const a = resolveAura(f.aura, p.build);
    if (!a.harmful) continue;
    if (a.stun) { h.stun = Math.max(h.stun, a.durationMs); h.fragile ||= a.fragile === true; }
    if (a.speedMult !== undefined) h.slow = Math.min(h.slow, a.speedMult);
  }
  return h;
}
/** Gives him back what his abilities cost, by and by. */
export const refills = (p: PlayerEntity, def: Ability): boolean => def.target === 'self' && def.effects.some((f) => f.t === 'aura' && f.on === 'self' && (resolveAura(f.aura, p.build).regen ?? 0) > 0);
