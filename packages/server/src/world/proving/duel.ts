import type { TreeId } from '@frontier/shared';
import { PVP, edgeOver, lastsOn, type Memory } from '@frontier/shared/proving';
import type { PlayerEntity } from '../../sim/entities.ts';
import type { Duel } from '../../sim/zone.ts';

/** Players on two sides who may hurt each other while `live` says so. The simulation asks; whoever runs the match says who is on which. */
export function createDuel(sideOf: (id: number) => number | null, live: () => boolean, treeOf: (id: number) => TreeId | null = () => null): Duel & { /** A new round: whatever was done to anybody is forgotten. */ forget(): void } {
  let memory = new WeakMap<PlayerEntity, Memory>();
  return {
    healing: PVP.healing,
    worth: (by, foe) => PVP.damage * edgeOver(treeOf(by), treeOf(foe)),
    rivals: (a, b) => { if (!live() || a === b) return false; const x = sideOf(a), y = sideOf(b); return x !== null && y !== null && x !== y; },
    watches: (id) => live() && sideOf(id) === null,
    lasts(p, def, now) { let m = memory.get(p); if (!m) memory.set(p, m = {}); return lastsOn(m, def, now); },
    forget() { memory = new WeakMap(); },
  };
}
