import { PLAYER_RADIUS, hazardPose, hazardTouches, insideShape, type CollisionWorld, type GameEvent, type HazardDef, type HazardPath, type HazardPose } from '@frontier/shared';
import { isClear } from '../../packages/server/src/sim/ai/steering.ts';

/**
 * Where somebody goes who sees everything at once that is drawn on the ground, rolls across it or rises from below, and has good legs:
 * a spot he can reach on his own feet, out of each of them by the moment it strikes. One look, and then he keeps to it.
 */
export interface Spot { x: number; z: number }
export type Warning = Pick<Extract<GameEvent, { e: 'tele' }>, 'shape' | 'x' | 'z' | 'yaw' | 'end'>;
export interface Danger {
  now: number; speed: number; collision: CollisionWorld;
  inside(x: number, z: number): boolean;
  warnings: readonly Warning[];
  hazards: readonly (HazardPath & { id: number; def: HazardDef })[];
  floods: readonly { strikes: number; dry(x: number, z: number): boolean }[];
}
const FAR = [0.7, 1.4, 2.1, 2.9, 3.8, 4.8, 6, 7.5, 9.5, 12, 15, 18, 21], WAYS = 24, STEP_MS = 100, LONGEST_MS = 7000, STEP_UP = 0.36;
/** So much room he leaves to the edge of a warning, and to something that rolls. */
const EDGE = 0.45, BESIDE = 0.25;
const pose: HazardPose = { x: 0, z: 0, yaw: 0, r: 0 };

const lastOf = (v: Danger): number => Math.min(LONGEST_MS, Math.max(0, ...v.warnings.map((w) => w.end - v.now), ...v.hazards.map((h) => h.end - v.now), ...v.floods.map((f) => f.strikes - v.now)) + STEP_MS);
/** Whoever is at this spot from then on (ms from now) has peace there. */
export const quietFrom = (v: Danger, at: Spot, arrives: number): boolean => caught(v, at.x, at.z, at, Math.ceil(arrives / STEP_MS) * STEP_MS) === Infinity;
/** Milliseconds until something catches whoever runs there and stays; Infinity: nothing does. */
function caught(v: Danger, x: number, z: number, to: Spot, from = 0): number {
  const l = Math.hypot(to.x - x, to.z - z), ux = l ? (to.x - x) / l : 0, uz = l ? (to.z - z) / l : 0, last = lastOf(v);
  for (let t = from; t <= last; t += STEP_MS) {
    const w = Math.min(l, (v.speed * t) / 1000), px = x + ux * w, pz = z + uz * w, at = v.now + t;
    for (const q of v.warnings) if (q.end >= at - STEP_MS / 2 && q.end < at + STEP_MS / 2 && insideShape(q.shape, q.x, q.z, q.yaw, px, pz, EDGE)) return t;
    for (const h of v.hazards) if (!h.def.jump && at >= h.start && at <= h.end && hazardTouches(h.def, hazardPose(h.def, h, at, pose), px, pz, -BESIDE)) return t;
    for (const f of v.floods) if (f.strikes >= at - STEP_MS / 2 && f.strikes < at + STEP_MS / 2 && !f.dry(px, pz)) return t;
  }
  return Infinity;
}
/** Whoever stands well here and would be caught a step further on stays. */
export const holds = (v: Danger, x: number, z: number, dx: number, dz: number): boolean => caught(v, x, z, { x: x + dx, z: z + dz }) !== Infinity && caught(v, x, z, { x, z }) === Infinity;
/** So far one gets that way before a wall, a ledge or a chair. */
function reach(v: Pick<Danger, 'collision' | 'inside'>, x: number, z: number, ux: number, uz: number): number {
  // Whoever leans on a barrel gets off it first.
  const leans = isClear(v.collision, x, z, PLAYER_RADIUS) ? 0 : 0.7;
  for (let d = 0.3, h = v.collision.height(x, z); d <= FAR.at(-1)! + 0.01; d += 0.3) { const px = x + ux * d, pz = z + uz * d, y = v.collision.height(px, pz); if (!v.inside(px, pz) || y - h > STEP_UP || (d > leans && !isClear(v.collision, px, pz, PLAYER_RADIUS))) return d - 0.3; h = y; }
  return FAR.at(-1)!;
}
/** The share of all directions in which one can run at least so far. */
export function ways(v: Pick<Danger, 'collision' | 'inside'>, x: number, z: number, far: number): number { let n = 0; for (let i = 0; i < WAYS; i++) { const a = (i / WAYS) * Math.PI * 2; if (reach(v, x, z, Math.sin(a), Math.cos(a)) >= far) n++; } return n / WAYS; }
/** `kept`: where he is on his way to. Null: he may stay and go on with what he is doing. `sure`: nothing catches him there. */
export function safest(v: Danger, x: number, z: number, kept: Spot | null): { to: Spot | null; sure: boolean } | null {
  if (v.warnings.length + v.hazards.length + v.floods.length === 0) return null;
  const here = caught(v, x, z, { x, z });
  if (here === Infinity) return null;
  if (kept && Math.hypot(kept.x - x, kept.z - z) > 0.25 && caught(v, x, z, kept) === Infinity) return { to: kept, sure: true };
  let best: Spot | null = null, most = here;
  const rays = Array.from({ length: WAYS }, (_, i) => { const a = (i / WAYS) * Math.PI * 2, ux = Math.sin(a), uz = Math.cos(a); return { ux, uz, far: reach(v, x, z, ux, uz) }; });
  for (const d of FAR) { for (const r of rays) { if (r.far < d) continue; const to = { x: x + r.ux * d, z: z + r.uz * d }, t = caught(v, x, z, to); if (t > most) { most = t; best = to; } } if (most === Infinity) break; }
  return { to: best, sure: most === Infinity };
}
