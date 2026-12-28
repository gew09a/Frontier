import type { WonderKind } from '@frontier/shared';
import type { Paint, Poly, V3 } from '../../../materials/geo/index.ts';
import type { Prop } from '../prop.ts';
import type { KitEntry } from '../structures.ts';
import type { Lit } from './lit.ts';

/** What paint asks about a spot is meant in metres of the model as it was built, whatever it has grown to since. */
function painted(paint: Paint, k: number): Paint {
  const { c, glow, fade, round, sway, foot } = paint, seen = { g: 0, x: 0, y: 0, z: 0, nx: 0, ny: 0, nz: 0 }, small = <T>(f: (q: typeof seen) => T) => (q: Readonly<typeof seen>): T => { Object.assign(seen, q); seen.x /= k; seen.y /= k; seen.z /= k; return f(seen); };
  return {
    ...paint, ...(typeof c === 'function' ? { c: small(c) } : {}), ...(typeof glow === 'function' ? { glow: small(glow) } : {}), ...(fade ? { fade: [fade[0] * k, fade[1] * k, fade[2]] as const } : {}), ...(Array.isArray(round) ? { round: [round[0]! * k, round[1]! * k, round[2]! * k] as V3 } : {}),
    // What turns says by a number below zero how high its hub is (SPIN_FN in toon.ts), and that has gone up as well.
    ...(sway ? { sway: (x: number, y: number, z: number): number => { const a = sway(x / k, y / k, z / k); return a < -0.5 && a > -100 ? a * k : a; } } : {}), ...(typeof foot === 'function' ? { foot: (x: number, y: number, z: number): number => foot(x / k, y / k, z / k) } : {}),
  };
}
const larger = (prop: Prop, k: number): Prop => prop.map((q) => ({ poly: { ...q.poly, p: q.poly.p.map((v) => v * k), ...(q.poly.made ? { made: q.poly.made.map((m) => ({ ...m, at: (x: number, y: number, z: number): V3 => { const v = m.at(x, y, z); return [v[0] * k, v[1] * k, v[2] * k]; } })) } : {}) }, paint: painted(q.paint, k) }));

/**
 * One facet has one normal, the mean of its triangles. Cloth that is drawn from both sides, or a hull whose two flanks go by one number, has none
 * left over and comes out black: such a facet falls apart by the way its triangles look.
 */
export function bothSides(poly: Poly): Poly {
  const { p, f } = poly, ids = poly.h ?? poly.g, n = f.length / 3, nor = new Float64Array(n * 3), sum = new Map<number, [number, number, number, number]>();
  for (let t = 0; t < n; t++) {
    const a = f[t * 3]! * 3, b = f[t * 3 + 1]! * 3, c = f[t * 3 + 2]! * 3, ux = p[b]! - p[a]!, uy = p[b + 1]! - p[a + 1]!, uz = p[b + 2]! - p[a + 2]!, vx = p[c]! - p[a]!, vy = p[c + 1]! - p[a + 1]!, vz = p[c + 2]! - p[a + 2]!, x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z), s = sum.get(ids[t]!) ?? [0, 0, 0, 0];
    s[0] += x; s[1] += y; s[2] += z; s[3] += l; sum.set(ids[t]!, s); if (l > 0) { nor[t * 3] = x / l; nor[t * 3 + 1] = y / l; nor[t * 3 + 2] = z / l; }
  }
  const torn = new Map<number, { x: number; y: number; z: number; id: number }[]>(); let next = 0; for (const [id, [x, y, z, l]] of sum) { next = Math.max(next, id + 1); if (Math.hypot(x, y, z) < 0.45 * l) torn.set(id, []); }
  if (torn.size === 0) return poly;
  const h = ids.map((id, t) => { const l = torn.get(id); if (!l) return id; const x = nor[t * 3]!, y = nor[t * 3 + 1]!, z = nor[t * 3 + 2]!, q = l.find((o) => o.x * x + o.y * y + o.z * z > 0.4); if (q) return q.id; const made = l.length === 0 ? id : next++; l.push({ x, y, z, id: made }); return made; });
  return { ...poly, h };
}

/** A large thing as it stands in its place: as large as its row says (`grow`), and so much of it clear of the haze as a landmark needs. */
export function grown(e: KitEntry, { grow: k = 1 }: WonderKind, clear = 0): KitEntry {
  const { plume } = e, thin = (p: Prop): Prop => p.map((q) => ({ poly: bothSides(q.poly), paint: clear ? { ...q.paint, clear } : q.paint }));
  return { ...e, build: (v, d) => thin(k === 1 ? e.build(v, d) : larger(e.build(v, d), k)), ...(plume && k !== 1 ? { plume: (v: number) => { const s = plume(v); return s && { ...s, at: [s.at[0] * k, s.at[1] * k, s.at[2] * k] as V3, size: s.size * k }; } } : {}) };
}
export const grownLit = (l: readonly Lit[], { grow: k = 1 }: WonderKind): readonly Lit[] => (k === 1 ? l : l.map((q) => ({ ...q, at: [q.at[0] * k, q.at[1] * k, q.at[2] * k] as const, size: q.size * k })));
