import { STANDS, type StructureKind } from '@frontier/shared';
import type { Poly } from '../../materials/geo/index.ts';
import { FOOTED } from './city/bits.ts';
import { part, type Prop } from './prop.ts';

/**
 * What stands level stands level on a hillside, too, and then one looks under it. So whatever of a model touches the ground goes on
 * downwards, in what it is made of: the plinth of a well as masonry, the legs of a stall as posts. On flat ground nobody ever sees it.
 */
export const DEEP_M = 1;
/** So far over the ground a thing may begin and still be meant to stand on it; and so much of it counts as its foot. */
const NEAR = 0.14, FOOT = 0.22, /** More corners than this a base has not, and a thing no more feet. */ CORNERS = 14, FEET = 16;
export interface Foot { /** Round it, counterclockwise seen from above: x and z in turn. */ ring: [number, number][]; y: number; of: number }

const cross = (o: readonly [number, number], a: readonly [number, number], b: readonly [number, number]): number => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
function hull(pts: [number, number][], most: number): [number, number][] {
  const s = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (l: [number, number][]): [number, number][] => { const o: [number, number][] = []; for (const p of l) { while (o.length > 1 && cross(o[o.length - 2]!, o[o.length - 1]!, p) <= 1e-6) o.pop(); o.push(p); } o.pop(); return o; };
  let out = s.length < 3 ? s : [...half(s), ...half([...s].reverse())];
  // The corner that says least goes first.
  while (out.length > most) { let least = Infinity, at = 0; out.forEach((p, i) => { const a = Math.abs(cross(out[(i + out.length - 1) % out.length]!, p, out[(i + 1) % out.length]!)); if (a < least) { least = a; at = i; } }); out = out.filter((_, i) => i !== at); }
  return out;
}
const area = (r: readonly [number, number][]): number => { let a = 0; for (let i = 0; i < r.length; i++) { const p = r[i]!, q = r[(i + 1) % r.length]!; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; };
const inside = (r: readonly [number, number][], p: readonly [number, number]): boolean => r.every((a, i) => cross(a, r[(i + 1) % r.length]!, p) >= -1e-3);

/** Everything of a model that touches the ground, piece by piece. */
export function feetOf(prop: Prop, /** From far off: the larger half of it, and roughly. */ plain = false): Foot[] {
  const corners = plain ? 7 : CORNERS, feet = plain ? 6 : FEET;
  const out: Foot[] = [];
  prop.forEach(({ poly: { p, f } }, of) => {
    const n = p.length / 3, up = Array.from({ length: n }, (_, i) => i), find = (i: number): number => { while (up[i] !== i) i = up[i] = up[up[i]!]!; return i; }, at = new Map<string, number>();
    for (let i = 0; i < n; i++) { const k = `${Math.round(p[i * 3]! * 50)} ${Math.round(p[i * 3 + 1]! * 50)} ${Math.round(p[i * 3 + 2]! * 50)}`, was = at.get(k); if (was === undefined) at.set(k, i); else up[find(i)] = find(was); }
    for (let t = 0; t < f.length; t += 3) { const a = find(f[t]!); up[find(f[t + 1]!)] = a; up[find(f[t + 2]!)] = a; }
    const low = new Map<number, number>(); for (const i of f) { const r = find(i), y = p[i * 3 + 1]!; if (y < (low.get(r) ?? Infinity)) low.set(r, y); }
    const pts = new Map<number, [number, number][]>(); for (const i of new Set(f)) { const r = find(i), y = low.get(r)!; if (y > NEAR || y < -DEEP_M * 0.8 || p[i * 3 + 1]! > y + FOOT) continue; const l = pts.get(r); if (l) l.push([p[i * 3]!, p[i * 3 + 2]!]); else pts.set(r, [[p[i * 3]!, p[i * 3 + 2]!]]); }
    for (const [r, l] of pts) { const ring = hull(l, corners); if (ring.length > 2 && area(ring) > 0.0012) out.push({ ring, y: low.get(r)!, of }); }
  });
  out.sort((a, b) => area(b.ring) - area(a.ring));
  const kept: Foot[] = []; for (const q of out) if (kept.length < feet && !kept.some((k) => q.ring.every((c) => inside(k.ring, c)))) kept.push(q);
  return kept;
}
const kindOf = (id: string): string => id.slice(id.indexOf('.') + 1).replace(/_open$/, '');
const FOOTINGS: ReadonlySet<string> = new Set(FOOTED);
/** Has it a base of this kind? Houses have a footing of their own (city/bits.ts), and in the water nobody looks. */
export const hasBase = (id: string): boolean => { const k = kindOf(id); return (STANDS[k as StructureKind] === 'level' || /* what stands for a statue in the middle of a town */ k.startsWith('mark_')) && !FOOTINGS.has(k) && !AFLOAT.test(k); };
const AFLOAT = /dock|jetty|pier$|quay|boardwalk|bridge$|boat|barge|raft|candle_boats|stopped_whirl|stilt|spring_head|pond|oak_stair|cliff/;
export function based(id: string, p: Prop, plain = false): Prop {
  if (!hasBase(id)) return p;
  return [...p, ...feetOf(p, plain).map(({ ring, y, of }) => {
    const n = ring.length, top = Math.max(y, -DEEP_M * 0.5) + 0.01, poly: Poly = { p: [], f: [], g: [] }, mx = ring.reduce((s, q) => s + q[0], 0) / n, mz = ring.reduce((s, q) => s + q[1], 0) / n;
    // A finger wider at the bottom, as whoever builds on a slope would have it.
    for (let i = 0; i < n; i++) { const a = ring[i]!, b = ring[(i + 1) % n]!, o = poly.p.length / 3, w = (q: readonly [number, number]): [number, number] => { const l = Math.hypot(q[0] - mx, q[1] - mz) || 1, k = 1 + 0.03 / l; return [mx + (q[0] - mx) * k, mz + (q[1] - mz) * k]; }, c = w(a), d = w(b); (poly.p as number[]).push(a[0], top, a[1], b[0], top, b[1], d[0], -DEEP_M, d[1], c[0], -DEEP_M, c[1]); (poly.f as number[]).push(o, o + 1, o + 2, o, o + 2, o + 3); (poly.g as number[]).push(i, i); }
    const { paint } = p[of]!; return part(poly, { ...paint, foot: 0, sway: undefined, glow: undefined } as typeof paint);
  })];
}
