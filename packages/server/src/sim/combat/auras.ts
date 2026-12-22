import { AURAS, auraMods, type WireAura } from '@frontier/shared';
import type { Entity } from '../entities.ts';
import { forEach } from '../faults.ts';
import { emitAt, rouse, type Zone } from '../zone.ts';
import { damage, heal } from './damage.ts';
import { NEUTRAL_MODS, type ActiveAura, type Attacker } from './model.ts';
import { stopCasting } from './stopCasting.ts';

/** Republish after any change: modifiers for the simulation, a fresh array for snapshots. */
export function refreshAuras(e: Entity): void {
  e.mods = e.activeAuras.length > 0 ? auraMods(e.activeAuras) : NEUTRAL_MODS;
  e.auras = e.activeAuras.map((a): WireAura => ({
    id: a.def.id, src: a.by.id, end: a.end === Infinity ? 0 : Math.round(a.end * 10) / 10, dur: a.def.durationMs, n: a.stacks,
  }));
}

/** Every caster owns their own DoT or HoT; stuns, slows and buffs are shared per target. */
const isSame = (a: ActiveAura, id: string, by: number): boolean => a.def.id === id && (!a.def.tick || a.by.id === by);

export function applyAura(zone: Zone, e: Entity, id: string, by: Attacker, at: number): void {
  const def = AURAS[id];
  if (!def) throw new Error(`unknown aura ${id}`);
  if (def.stun && e.kind === 'enemy' && e.def.stunImmune) return;
  rouse(zone, e);
  const old = e.activeAuras.find((a) => isSame(a, id, by.id));
  const every = def.tick?.everyMs ?? Infinity;
  let end = def.durationMs > 0 ? at + def.durationMs : Infinity;
  if (old) {
    // The running tick keeps its schedule and the end moves out to a whole tick: refreshing
    // early never costs a tick, whenever it happens.
    if (def.tick) end = old.nextTick + Math.max(0, Math.ceil((end - old.nextTick) / every - 1e-9)) * every;
    old.end = end;
    old.by = by;
    old.stacks = Math.min(def.maxStacks, old.stacks + 1);
  } else {
    e.activeAuras.push({ def, by, stacks: 1, end, nextTick: at + every });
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
    const t = a.def.tick;
    while (t && a.nextTick <= zone.now && a.nextTick <= a.end && e.state !== 'dead') {
      a.nextTick += t.everyMs;
      const k = a.stacks * a.by.skill, hit = { base: t.base * k, coeff: t.coeff * k, abil: a.def.id };
      if (t.kind === 'damage') damage(zone, a.by, e, { ...hit, school: a.def.school, kind: 'dot' });
      else heal(zone, a.by, e, { ...hit, kind: 'hot' });
    }
  }
  if (e.activeAuras.some((a) => a.end <= zone.now)) removeAuras(zone, e, (a) => a.end <= zone.now);
}
