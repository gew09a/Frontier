import { loft, join, mulberry32, tube, type Poly, type V3 } from './kit.ts';
import type { Palette } from './palettes.ts';
import type { Family } from './catalogue.ts';
import type { Piece, Region, Slot, Tailor } from './types.ts';

/** Making a special set out of the family it grew from: the cut stays, what one remembers is sewn on. */

/** `base` with something more on it. */
export const plus = (base: Piece, add: (b: Tailor) => void, o: Partial<Pick<Piece, 'hides' | 'asks' | 'tells'>> = {}): Piece => ({ ...base, hides: join2(base.hides, o.hides), asks: join2(base.asks, o.asks), tells: join2(base.tells, o.tells), build(b) { base.build(b); add(b); } });
const join2 = <T>(a: readonly T[] | undefined, c: readonly T[] | undefined): readonly T[] | undefined => (a || c ? [...new Set([...(a ?? []), ...(c ?? [])])] : undefined);
/** The same cut from other stuff: `turn` changes the colours before anything is drawn. */
export const dyed = (base: Piece, turn: (p: Palette) => Partial<Palette>): Piece => ({ ...base, build(b) { base.build(Object.create(b, { pal: { value: { ...b.pal, ...turn(b.pal) } } }) as Tailor); } });
export const dyedAll = (f: Family, turn: (p: Palette) => Partial<Palette>): Family => Object.fromEntries(Object.entries(f).map(([slot, p]) => [slot, dyed(p, turn)])) as Family;
/** All of a family but these. */
export const but = (f: Family, over: Partial<Record<Slot, Piece>>): Family => ({ ...f, ...over });
export const hiding = (...r: Region[]): { hides: readonly Region[] } => ({ hides: r });

// ── What clings to things that have lain in water, earth or ash ─────────────────

/** Barnacles: `n` of them round a point, standing off a surface that faces +z. */
export function barnacles(n: number, spread: number, r: number, seed: number): Poly {
  const rng = mulberry32(seed);
  return join(...Array.from({ length: n }, (_, i) => { const a = i * 2.4, d = spread * Math.sqrt(i / n), k = r * (0.65 + rng() * 0.7), x = Math.sin(a) * d, y = Math.cos(a) * d * 1.2; const p = loft([{ y: 0, r: k }, { y: k * 0.9, r: k * 0.55 }, { y: k * 0.7, r: k * 0.3 }], { n: 6 }); const q: number[] = []; for (let j = 0; j < p.p.length; j += 3) q.push(p.p[j]! + x, -p.p[j + 2]! + y, p.p[j + 1]! - d * d * 1.5); return { ...p, p: q }; }));
}
/** A strand of something wet, hanging from a point. */
export const strand = (at: V3, len: number, r: number, seed: number): Poly => { const rng = mulberry32(seed), n = 4; return tube(Array.from({ length: n + 1 }, (_, i): V3 => { const t = i / n; return [at[0] + (rng() - 0.5) * 0.04 * t, at[1] - len * t, at[2] + (rng() - 0.5) * 0.03 * t]; }), Array.from({ length: n + 1 }, (_, i) => r * (i === n ? 0.1 : 1 - 0.25 * (i % 2))), 4, 0.45); };
export const strands = (pts: readonly V3[], len: number, r: number, seed: number): Poly => { const rng = mulberry32(seed); return join(...pts.map((p, i) => strand(p, len * (0.55 + rng() * 0.75), r, seed * 31 + i))); };
