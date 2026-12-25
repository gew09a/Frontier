import { lengthOf, planOf, wayBetween } from '@frontier/shared';

export type P = { x: number; z: number };
/** So far from a square an event may still need the road. */
const MOST = 900;
const roads = new Map<string, readonly P[]>();
/** A point of the road between two places of Hollowdown: so many metres from the square of the first, towards the second. */
export function roadFrom(a: string, b: string, metres: number): P {
  let line = roads.get(`${a}|${b}`);
  if (!line) {
    const p = planOf('hollowdown')!, way = wayBetween(p.places.get(`hollowdown:${a}`)!.hub!.square, p.places.get(`hollowdown:${b}`)!.hub!.square), out: P[] = [];
    for (let s = 0; s <= Math.min(MOST, lengthOf(way)); s++) { let left = s; for (let i = 1; i < way.length; i++) { const u = way[i - 1]!, v = way[i]!, l = Math.hypot(v.x - u.x, v.z - u.z); if (left <= l) { out.push({ x: u.x + ((v.x - u.x) * left) / (l || 1), z: u.z + ((v.z - u.z) * left) / (l || 1) }); break; } left -= l; } }
    roads.set(`${a}|${b}`, line = out);
  }
  return line[Math.max(0, Math.min(line.length - 1, Math.round(metres)))]!;
}
/** Metres from the square of the first to its gate on that road; towns grow, and what happens before the gate has to move with it. */
export function gateFrom(a: string, b: string): number {
  const { gates } = planOf('hollowdown')!.places.get(`hollowdown:${a}`)!.hub!; let best = 44, near = 9;
  for (let s = 10; s < 200; s++) { const p = roadFrom(a, b, s); for (const g of gates) { const d = Math.hypot(g.x - p.x, g.z - p.z); if (d < near) { near = d; best = s; } } }
  return best;
}
