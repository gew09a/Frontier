import { CELL_M, FOOTPRINTS, contSlope, planOf, realmCell, roundOf, waterAt, type RegionId, type ScatterProp, type Structure } from '@frontier/shared';
import type { P } from './road.ts';

/** Where an event has its things: the middle of them, and which way it looks. */
export interface Ground { readonly mid: P; readonly dx: number; readonly dz: number }
/** `d` metres on from the middle of it, and `aside` to its right. */
export const onGround = (g: Ground, d: number, aside = 0): P => ({ x: g.mid.x + g.dx * d - g.dz * aside, z: g.mid.z + g.dz * d + g.dx * aside });
/** Every four metres (a stretch of fence is five long) over a round of so many metres. */
export const roundAbout = (r: number) => (g: Ground): P[] => { const out: P[] = []; for (let a = -r; a <= r; a += 4) for (let b = -r; b <= r; b += 4) if (a * a + b * b <= r * r) out.push(onGround(g, a, b)); return out; };

/** Worked out when it is first asked for. */
export const once = <T>(make: () => T): (() => T) => { let v: T | undefined; return () => (v ??= make()); };

const PATCH_M = 8, patch = (x: number, z: number): string => `${Math.floor(x / PATCH_M)},${Math.floor(z / PATCH_M)}`;
/** Everything that has grown about here and that one cannot see through, by patches of eight metres. */
function treesWithin(at: P, r: number): ReadonlyMap<string, readonly ScatterProp[]> {
  const out = new Map<string, ScatterProp[]>();
  for (let i = Math.floor((at.x - r) / CELL_M); i <= Math.floor((at.x + r) / CELL_M); i++) for (let k = Math.floor((at.z - r) / CELL_M); k <= Math.floor((at.z + r) / CELL_M); k++) for (const t of realmCell(i, k).scatter) if (t.h > 2) { const q = patch(t.x, t.z), l = out.get(q); if (l) l.push(t); else out.set(q, [t]); }
  return out;
}

/** So much air beside whatever has been built; nothing that bites within this of the middle; steeper than this nobody lays anything down. */
const AIR_M = 1.6, BITES_M = 34, STEEP = 0.4, STEP_M = 8, TURNS = [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1, Math.PI / 2] as const;
/**
 * Whoever runs from one thing to the next runs straight, and has a minute for it. A fence across it, and he stands before it until it is over;
 * and countries are built on, and move. So an event that has things lying about says where it would like to be, which way it looks and what
 * ground it needs (`needs`), and gets the nearest to that on which nobody has built, dry and level, and out of the way of what bites.
 * `meadow`: and no tree stands within so many metres of any of it, where that can be had.
 */
export function openGround(region: RegionId, want: P, towards: P, needs: (g: Ground) => readonly P[], most = 120, meadow = 0): Ground {
  const plan = planOf(region)!, l = Math.hypot(towards.x - want.x, towards.z - want.z) || 1, yaw = Math.atan2((towards.x - want.x) / l, (towards.z - want.z) / l), reach = most + 60, close = (s: P, r: number): boolean => Math.hypot(s.x - want.x, s.z - want.z) < r;
  const built: readonly { at: Structure; r: number }[] = plan.structures.filter((s) => FOOTPRINTS[s.kind].k !== 'none' && close(s, reach + 20)).map((s) => ({ at: s, r: roundOf(s) + AIR_M })), bites = plan.spawns.filter((s) => !s.mild).flatMap((s): readonly P[] => [s, ...(s.haunts ?? [])]).filter((s) => close(s, reach + BITES_M));
  const woods = meadow ? treesWithin(want, reach) : null, wooded = (p: P): boolean => !!woods && [-1, 0, 1].some((i) => [-1, 0, 1].some((k) => woods.get(patch(p.x + i * PATCH_M, p.z + k * PATCH_M))?.some((t) => Math.hypot(t.x - p.x, t.z - p.z) < meadow + t.r)));
  let best: Ground = { mid: want, dx: Math.sin(yaw), dz: Math.cos(yaw) }, least = Infinity;
  for (let d = 0; d <= most; d += STEP_M) {
    if (d >= least) break;
    for (let i = 0, n = Math.max(1, Math.round((d * Math.PI * 2) / STEP_M)); i < n; i++) for (const [k, turn] of TURNS.entries()) {
      const a = yaw + (i / n) * Math.PI * 2, mid = { x: want.x + Math.sin(a) * d, z: want.z + Math.cos(a) * d }, off = d + k * 3; if (off >= least) break;
      const g: Ground = { mid, dx: Math.sin(yaw + turn), dz: Math.cos(yaw + turn) }; let bad = off + bites.reduce((m, s) => Math.max(m, BITES_M - Math.hypot(s.x - mid.x, s.z - mid.z)), 0) * 6;
      for (const p of needs(g)) { if (bad >= least) break; if (built.some((s) => Math.abs(s.at.x - p.x) < s.r && Math.abs(s.at.z - p.z) < s.r && Math.hypot(s.at.x - p.x, s.at.z - p.z) < s.r)) bad += 40; if (waterAt(p.x, p.z)) bad += 60; else if (contSlope(p.x, p.z) > STEEP) bad += 30; if (wooded(p)) bad += 12; }
      if (bad < least) { least = bad; best = g; }
    }
  }
  return best;
}
