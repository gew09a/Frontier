import { auraMods, resolveAura, type AuraDef, type WireAura } from '@frontier/shared';
import type { Entity, PlayerEntity } from '../entities.ts';
import { forEach } from '../faults.ts';
import { emitAt, rouse, type Zone } from '../zone.ts';
import { damage, heal } from './damage.ts';
import { NEUTRAL_MODS, type ActiveAura, type Attacker } from './model.ts';
import { gathers, heightOf, inCircle, isHostile } from './rules.ts';
import { stopCasting } from './stopCasting.ts';

/** Republish after any change: modifiers for the simulation, a fresh array for snapshots. */
export function refreshAuras(e: Entity): void {
  e.mods = e.activeAuras.length > 0 ? auraMods(e.activeAuras) : NEUTRAL_MODS;
  e.auras = e.activeAuras.map((a): WireAura => ({
    id: a.def.id, src: a.by.id, end: a.end === Infinity ? 0 : Math.round(a.end * 10) / 10, dur: a.def.durationMs, n: a.stacks, ...(a.def.absorb ? { left: Math.ceil(a.left) } : {}),
  }));
}

/** Every caster owns their own DoT, HoT and ward; stuns, slows and buffs are shared per target. */
const isSame = (a: ActiveAura, def: AuraDef, by: number): boolean => a.def.id === def.id && ((!def.tick && !def.absorb) || a.by.id === by);

/** What a ward is worth on this bearer. */
const wardOf = (def: AuraDef, by: Attacker, e: Entity): number => (def.absorb ? (def.absorb.base + def.absorb.coeff * by.power) * by.skill + (def.absorb.hp ?? 0) * e.stats.maxHp : 0);

/** `ward`: how much it swallows, for wards made of something else (see the effect of that name). Those add up, up to a third of the bearer's health. */
export function applyAura(zone: Zone, e: Entity, id: string, by: Attacker, at: number, ward?: number): void {
  let def = resolveAura(id, by.build);
  // Neither stunned nor nailed down: a boss that stands still is no boss.
  if ((def.stun || def.speedMult === 0) && e.kind === 'enemy' && e.def.stunImmune) return;
  if (zone.duel && e.kind === 'player' && by.kind !== 'enemy' && def.harmful && isHostile(zone, by, e)) {
    const ms = zone.duel.lasts(e, def, zone.now);
    if (ms <= 0) return;
    if (ms !== def.durationMs) def = { ...def, durationMs: ms };
  }
  rouse(zone, e);
  const old = e.activeAuras.find((a) => isSame(a, def, by.id));
  const every = def.tick?.everyMs ?? def.pulse?.everyMs ?? Infinity;
  let end = def.durationMs > 0 ? at + def.durationMs : Infinity;
  const left = ward === undefined ? wardOf(def, by, e) : Math.min(ward + (old?.left ?? 0), Math.max(old?.left ?? 0, e.stats.maxHp / 3));
  if (old) {
    // The running tick keeps its schedule and the end moves out to a whole tick: refreshing
    // early never costs a tick, whenever it happens.
    if (def.tick) end = old.nextTick + Math.max(0, Math.ceil((end - old.nextTick) / every - 1e-9)) * every;
    old.def = def;
    old.end = end;
    old.by = by;
    old.left = Math.max(old.left, left);
    old.stacks = def.empowers?.spent ? def.maxStacks : Math.min(def.maxStacks, old.stacks + 1);
  } else {
    // What is used up piece by piece begins whole.
    e.activeAuras.push({ def, by, stacks: def.empowers?.spent || def.whole ? def.maxStacks : 1, end, nextTick: at + every, left });
    emitAura(zone, e, id, by.id, true);
  }
  refreshAuras(e);
  if (def.stun) stopCasting(zone, e, 'stunned', by.id);
}

function emitAura(zone: Zone, e: Entity, aura: string, src: number, on: boolean): void {
  emitAt(zone, { e: 'aura', dst: e.id, src, aura, on }, e.move.x, e.move.z);
}

export function removeAuras(zone: Zone, e: Entity, which: (a: ActiveAura) => boolean): boolean {
  const gone = e.activeAuras.filter(which);
  if (gone.length === 0) return false;
  e.activeAuras = e.activeAuras.filter((a) => !gone.includes(a));
  refreshAuras(e);
  for (const a of gone) emitAura(zone, e, a.def.id, a.by.id, false);
  return true;
}

/** Stances: on if it was off, off if it was on. */
export function toggleAura(zone: Zone, e: Entity, id: string, by: Attacker, at: number): void {
  if (!removeAuras(zone, e, (a) => a.def.id === id)) applyAura(zone, e, id, by, at);
}

/** An ability got something out of these: one stack less of each that is used up that way. */
export function spendAuras(zone: Zone, p: PlayerEntity, used: readonly string[]): void {
  let changed = false;
  for (const id of used) {
    const a = p.activeAuras.find((x) => x.def.id === id);
    if (!a?.def.empowers?.spent) continue;
    if (a.stacks > 1) { a.stacks--; changed = true; } else removeAuras(zone, p, (x) => x === a);
  }
  if (changed) refreshAuras(p);
}

/** Wards take what they can, oldest first. Returns what is left of the blow. */
export function absorb(zone: Zone, e: Entity, amount: number): number {
  let left = amount, touched = false;
  for (const a of e.activeAuras) {
    if (a.left <= 0 || left <= 0) continue;
    const part = Math.min(a.left, left);
    a.left -= part;
    left -= part;
    touched = true;
  }
  if (!touched) return left;
  if (!removeAuras(zone, e, (a) => a.def.absorb !== undefined && a.left < 1)) refreshAuras(e);
  return Math.round(left);
}

/** Hostile acts end respawn protection. */
export function dropPeacefulAuras(zone: Zone, e: Entity): void {
  if (e.activeAuras.length > 0) removeAuras(zone, e, (a) => a.def.dropsOnAttack === true);
}

/** Periodic effects and expiry. */
export const runAuras = (zone: Zone): void => forEach(zone, zone.lively, 'effects', tickAuras);

function tickAuras(zone: Zone, e: Entity): void {
  if (e.activeAuras.length === 0) return;
  // A tick can kill, and death strips the list, so walk a copy of it.
  for (const a of [...e.activeAuras]) {
    const { tick: t, pulse } = a.def;
    while (t && a.nextTick <= zone.now && a.nextTick <= a.end && e.state !== 'dead') {
      a.nextTick += t.everyMs;
      const k = a.stacks * a.by.skill, hit = { base: t.base * k, coeff: t.coeff * k, abil: a.def.id };
      if (t.kind === 'damage') damage(zone, a.by, e, { ...hit, school: a.def.school, kind: 'dot' });
      else heal(zone, a.by, e, { ...hit, kind: 'hot' });
    }
    while (pulse && a.nextTick <= zone.now && a.nextTick <= a.end && e.state !== 'dead') {
      a.nextTick += pulse.everyMs;
      const hit = { base: pulse.base * a.by.skill, coeff: pulse.coeff * a.by.skill, abil: a.def.id, school: a.def.school, kind: 'direct' } as const;
      for (const foe of inCircle(zone, gathers(zone, a.by, false, e.kind === 'enemy' ? 'player' : 'enemy'), e.move.x, e.move.z, pulse.r, pulse.max, heightOf(zone, e))) damage(zone, a.by, foe, hit);
    }
  }
  if (e.activeAuras.some((a) => a.end <= zone.now)) removeAuras(zone, e, (a) => a.end <= zone.now);
}

/** What the caster's own auras of these kinds would still do to the bearer, in base and share of power. They are gone afterwards. */
export function reap(zone: Zone, e: Entity, by: Attacker, ids: readonly string[]): { base: number; coeff: number } {
  const mine = e.activeAuras.filter((a) => a.by.id === by.id && a.def.tick?.kind === 'damage' && ids.includes(a.def.id));
  let base = 0, coeff = 0;
  for (const a of mine) {
    const t = a.def.tick!, ticks = Math.max(0, Math.floor((a.end - a.nextTick) / t.everyMs + 1e-6) + 1), k = ticks * a.stacks * a.by.skill;
    base += t.base * k;
    coeff += t.coeff * k;
  }
  if (mine.length > 0) removeAuras(zone, e, (a) => mine.includes(a));
  return { base, coeff };
}
