import { lengthOf, planOf, wayBetween, type RegionId } from '@frontier/shared';

export type P = { x: number; z: number };
/** So far from a square an event may still need the road. */
const MOST = 900, TOWN = 150;
const roads = new Map<string, readonly P[]>();
/** Where no road of the land goes from one to the other there may be a cart track, from gate to gate. */
function trackBetween(lanes: readonly (readonly P[])[], from: P, to: P): readonly P[] | null {
  const ends = (l: readonly P[]): boolean => Math.hypot(l[0]!.x - from.x, l[0]!.z - from.z) < TOWN && Math.hypot(l.at(-1)!.x - to.x, l.at(-1)!.z - to.z) < TOWN;
  for (const l of lanes) { if (ends(l)) return [from, ...l, to]; const back = [...l].reverse(); if (ends(back)) return [from, ...back, to]; }
  return null;
}
/** A point of the way from one spot to another: so many metres along it. `region`: whose cart tracks count beside the roads. */
export function wayFrom(region: RegionId, from: P, to: P, metres: number): P {
  const key = `${region}|${from.x},${from.z}|${to.x},${to.z}`; let line = roads.get(key);
  if (!line) {
    const way = trackBetween(planOf(region)!.lanes, from, to) ?? wayBetween(from, to), out: P[] = [];
    for (let s = 0; s <= Math.min(MOST, lengthOf(way)); s++) { let left = s; for (let i = 1; i < way.length; i++) { const u = way[i - 1]!, v = way[i]!, l = Math.hypot(v.x - u.x, v.z - u.z); if (left <= l) { out.push({ x: u.x + ((v.x - u.x) * left) / (l || 1), z: u.z + ((v.z - u.z) * left) / (l || 1) }); break; } left -= l; } }
    roads.set(key, line = out);
  }
  return line[Math.max(0, Math.min(line.length - 1, Math.round(metres)))]!;
}
export const squareOf = (region: RegionId, hub: string): P => planOf(region)!.places.get(`${region}:${hub}`)!.hub!.square;
/** The same between two places of Hollowdown: from the square of the first, towards the second. */
export const roadFrom = (a: string, b: string, metres: number): P => wayFrom('hollowdown', squareOf('hollowdown', a), squareOf('hollowdown', b), metres);
/** Metres from the square of the first to its gate on that road; towns grow, and what happens before the gate has to move with it. */
export function gateFrom(a: string, b: string): number {
  const { gates } = planOf('hollowdown')!.places.get(`hollowdown:${a}`)!.hub!; let best = 44, near = 9;
  for (let s = 10; s < 200; s++) { const p = roadFrom(a, b, s); for (const g of gates) { const d = Math.hypot(g.x - p.x, g.z - p.z); if (d < near) { near = d; best = s; } } }
  return best;
}
