import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { AT_HOME, chainUp, holdDef, type HoldId } from '@frontier/shared';
import { frontHoldWays } from '@frontier/shared/frontline';
import type { Way } from './types.ts';

/** The ways the Host marches, baked by scripts/war/ways.ts: from every hold to those it feeds, door to door. */
const FILE = new URL('../../../../shared/assets/war/ways.json', import.meta.url);
let baked: Readonly<Record<string, readonly number[]>> | null = null;
const measured = new Map<string, Way>();
export function measure(pts: readonly { x: number; z: number }[]): Way {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1]! + Math.hypot(pts[i]!.x - pts[i - 1]!.x, pts[i]!.z - pts[i - 1]!.z));
  return { pts, cum, length: cum.at(-1)! };
}
/** From the hold that feeds this one to it. Null: nobody can walk there, and whoever goes is let down on ropes. */
export function supplyWay(id: HoldId): Way | null {
  const known = measured.get(id);
  if (known) return known;
  baked ??= !AT_HOME ? frontHoldWays() : JSON.parse(readFileSync(fileURLToPath(FILE), 'utf8')) as Record<string, number[]>;
  const flat = baked[id];
  if (!flat) return null;
  const way = measure(Array.from({ length: flat.length / 2 }, (_, i) => ({ x: flat[i * 2]!, z: flat[i * 2 + 1]! })));
  measured.set(id, way);
  return way;
}
/** Beside the roads, for patrols: so far off that one sees them from the road and is not seen. */
export function besideWays(): Way[] {
  supplyWay('' as HoldId);
  return Object.entries(baked!).filter(([k]) => k.startsWith('beside:')).map(([, flat]) => measure(Array.from({ length: flat.length / 2 }, (_, i) => ({ x: flat[i * 2]!, z: flat[i * 2 + 1]! }))));
}
/** From a hold up the chain down to this one, through all that lie between. */
export function marchWay(from: HoldId, to: HoldId): Way | null {
  const key = `${from}>${to}`, known = measured.get(key);
  if (known) return known;
  const chain = chainUp(to, from).slice(0, -1).reverse(), legs = chain.map(supplyWay);
  if (chain.length === 0 || legs.some((l) => l === null)) return null;
  const way = measure(legs.flatMap((l, i) => (i ? l!.pts.slice(1) : l!.pts)));
  measured.set(key, way);
  return way;
}
/** For places without a way: how long somebody would need who could walk through walls, and then some. */
export function crowWay(from: HoldId, to: HoldId): Way {
  const a = holdDef(from)!, b = holdDef(to)!;
  return { pts: [{ x: a.x, z: a.z }, { x: b.x, z: b.z }], cum: [0, Math.hypot(a.x - b.x, a.z - b.z) * 1.7], length: Math.hypot(a.x - b.x, a.z - b.z) * 1.7 };
}
/** The point so many metres along, and the one before it in the list. `hint`: where it was a moment ago. */
export function pointAt(w: Way, s: number, hint = 0, out = { x: 0, z: 0, i: 0 }): { x: number; z: number; i: number } {
  const last = w.pts.length - 2;
  let i = Math.max(0, Math.min(last, hint));
  while (i > 0 && w.cum[i]! > s) i--;
  while (i < last && w.cum[i + 1]! < s) i++;
  const a = w.pts[i]!, b = w.pts[i + 1]!, l = w.cum[i + 1]! - w.cum[i]! || 1, k = Math.max(0, Math.min(1, (s - w.cum[i]!) / l));
  out.x = a.x + (b.x - a.x) * k; out.z = a.z + (b.z - a.z) * k; out.i = i;
  return out;
}
/** How far along somebody is who stands beside the way, looked for near where he should be. */
export function alongAt(w: Way, x: number, z: number, near: number): number {
  let best = near, d = Infinity;
  for (let i = 0; i < w.pts.length - 1; i++) {
    if (w.cum[i + 1]! < near - 160 || w.cum[i]! > near + 160) continue;
    const a = w.pts[i]!, b = w.pts[i + 1]!, dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / l2)), e = Math.hypot(a.x + dx * t - x, a.z + dz * t - z);
    if (e < d) { d = e; best = w.cum[i]! + t * (w.cum[i + 1]! - w.cum[i]!); }
  }
  return best;
}
