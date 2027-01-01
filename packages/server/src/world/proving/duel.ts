import { PVP, edgeOver, lastsOn, type Kit, type Memory } from '@frontier/shared/proving';
import type { PlayerEntity } from '../../sim/entities.ts';
import type { Duel } from '../../sim/zone.ts';

/** Players on two sides who may hurt each other while `live` says so. The simulation asks; whoever runs the match says who is on which. */
export function createDuel(sideOf: (id: number) => number | null, live: () => boolean, kitOf: (id: number) => Kit | null = () => null, healing: number = PVP.healing): Duel & { /** A new round: whatever was done to anybody is forgotten. */ forget(): void } {
  let memory = new WeakMap<PlayerEntity, Memory>();
  return {
    healing,
    worth: (by, foe) => PVP.damage * edgeOver(kitOf(by), kitOf(foe)),
    rivals: (a, b) => { if (!live() || a === b) return false; const x = sideOf(a), y = sideOf(b); return x !== null && y !== null && x !== y; },
    watches: (id) => live() && sideOf(id) === null,
    lasts(p, def, now) { let m = memory.get(p); if (!m) memory.set(p, m = {}); return lastsOn(m, def, now); },
    forget() { memory = new WeakMap(); },
  };
}
