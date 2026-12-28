import { resolveCollisions, taleCoins, taleXp, waterAt } from '@frontier/shared';
import type { NpcEntity, PlayerEntity } from '../../../sim/entities.ts';
import { removeEntity, type Zone } from '../../../sim/zone.ts';
import type { Run } from '../../vale/pieces.ts';
import type { P } from './road.ts';

/** What all the events need that one lends a hand with (fenplay.ts, dawnplay.ts). */
export const dist = (a: P, b: P): number => Math.hypot(a.x - b.x, a.z - b.z);
/** For whoever is between these two levels and has his hands free. */
export const meantFor = (from: number, to: number) => (p: PlayerEntity): boolean => p.level >= from && p.level <= to && !p.self.combat;
/** `most`: work of the country's highest level, and no more for whoever is above it. */
export const payTo = (most: number) => (share: number, coins: number, goods: Record<string, number>) => (p: PlayerEntity, how: 'good' | 'bad') => { const level = Math.min(p.level, most); return { xp: taleXp(level, how === 'good' ? share : share * 0.35), coins: how === 'good' ? taleCoins(level, coins) : 0, ...(how === 'good' ? { goods } : {}) }; };
/** Ground one can stand on: nothing in the way, and not in deep water. */
export const isFree = (zone: Zone, p: P, r = 0.6): boolean => { const o = resolveCollisions(zone.collision, p.x, p.z, r); return dist(o, p) < 0.05 && (waterAt(p.x, p.z)?.depth ?? 0) < 0.5; };
/** The nearest such spot to this one, looked for in rings. */
export function freeNear(zone: Zone, at: P, r = 0.6, most = 14): P {
  for (let d = 0; d <= most; d += 1) for (let i = 0; i < Math.max(1, d * 5); i++) { const a = (i / Math.max(1, d * 5)) * Math.PI * 2, p = { x: at.x + Math.sin(a) * d, z: at.z + Math.cos(a) * d }; if (isFree(zone, p, r)) return p; }
  return at;
}
export const nearestOf = (people: readonly PlayerEntity[], at: P): { p: PlayerEntity; d: number } | null => people.reduce<{ p: PlayerEntity; d: number } | null>((b, p) => { const d = dist(p.move, at); return !b || d < b.d ? { p, d } : b; }, null);
export const face = (e: NpcEntity, at: P): void => { e.spd = 0; e.move.yaw = Math.atan2(at.x - e.move.x, at.z - e.move.z); };
export const leave = (zone: Zone, run: Run, e: NpcEntity): void => { run.cast.delete(e.id); run.part.delete(e.id); removeEntity(zone, e.id); };
