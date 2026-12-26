import { sq } from '../exact.ts';
import { hypot, Grid, offPiece, seenFrom, toRim, type Pt } from './shape.ts';
import { halfAt } from './streets.ts';
import type { Patch, Path, Street, Town, TownStage } from './types.ts';

/**
 * What one walks on. In a village that is earth, worn in where the wheels go. In a town stones lie on it, from house wall to
 * house wall, and fall towards one gutter in the middle; at the edges they get fewer. Nobody has a kerb or a footway, not in the
 * city either: whoever does not want to be run over stands in a doorway. Where two ways meet, their edges go round the corner in one
 * bow. All of it is one question, asked by feet and by the picture alike: how far is it from here to the edge?
 */
/** What a street of a kind is made of at a stage: trodden earth, or stones. */
export const madeOf = (kind: Street['kind'], stage: TownStage): 'earth' | 'stones' => (stage >= 6 || (stage === 5 && kind !== 'lane') ? 'stones' : 'earth');
/** So far the stones go on beyond the edge of a street in a city, under the eaves and round the corners: no grass is left there. */
const EAVES = 1.3;
/** Two edges that would meet in a corner go round it instead. */
const BOW = 4.6;
/** Laid stones and trodden ground lie so much over the grass, and cobbles so much. */
export const PATH_UP = 0.05, STONES_UP = 0.075;

interface Piece { a: Pt; b: Pt; s: Street; half: number; /** Beyond this line there is nothing: the gate. */ stop?: { x: number; z: number; ux: number; uz: number } }
export interface Surface {
  /** Metres one stands above the land. */
  lift(x: number, z: number): number;
  /** Metres to the edge of what is trodden by everybody, stones or not, negative on it; and to the edge of the stones. Nine is far away. */
  worn(x: number, z: number): number; stones(x: number, z: number): number;
  /** Metres to the middle of the nearest street. */
  middle(x: number, z: number): number;
  /** Metres to the edge of the nearest strip in the fields. */
  field(x: number, z: number): number;
  readonly reach: number; readonly x: number; readonly z: number;
}
/** Half the width so far along a street. Through a gate goes one cart at a time: before it the street draws in. */
export function widthAt(s: Street, at: number, gated: boolean): number {
  const half = halfAt(s, at); if (!gated) return half; const d = Math.min(s.out[0] ? at : 99, s.out[1] ? s.line.length - at : 99); if (d > 11) return half;
  const k = Math.max(0, Math.min(1, (d - 1.5) / 8)), q = k * k * (3 - 2 * k); return Math.min(half, 2.2 + (half - 2.2) * q);
}
const endOf = (s: Street, end: 0 | 1): NonNullable<Piece['stop']> => { const p = s.line.on(end ? s.line.length : 0), d = s.line.dir(end ? s.line.length : 0, 4), k = end ? 1 : -1; return { x: p.x, z: p.z, ux: d.ux * k, uz: d.uz * k }; };
const smin = (a: number, b: number): number => { const h = Math.max(BOW - Math.abs(a - b), 0) / BOW; return Math.min(a, b) - h * h * BOW * 0.25; };

export function surfaceOf(t: Pick<Town, 'streets' | 'market' | 'paths' | 'strips' | 'x' | 'z' | 'r'> & { input: { stage: TownStage; wall: unknown } }): Surface {
  const { stage } = t.input, plaza = stage >= 5 && t.market && !t.market.green ? t.market : null, all = new Grid<Piece>(8), strips = new Grid<{ a: Pt; b: Pt; half: number }>(12), paths = new Grid<{ a: Pt; b: Pt; p: Path }>(8);
  for (const s of t.streets) for (let i = 1; i < s.line.points.length; i++) { const a = s.line.points[i - 1]!, b = s.line.points[i]!, r = s.half + s.more + 5.5, half = widthAt(s, (s.line.at[i - 1]! + s.line.at[i]!) / 2, t.input.wall !== null), stop = s.out[0] && s.line.at[i]! < 16 ? endOf(s, 0) : s.out[1] && s.line.length - s.line.at[i - 1]! < 16 ? endOf(s, 1) : undefined; all.add({ a, b, s, half, ...(stop ? { stop } : {}) }, Math.min(a.x, b.x) - r, Math.min(a.z, b.z) - r, Math.max(a.x, b.x) + r, Math.max(a.z, b.z) + r); }
  for (const s of t.strips) for (let i = 1; i < s.points.length; i++) { const a = s.points[i - 1]!, b = s.points[i]!, r = s.half + 2; strips.add({ a, b, half: s.half }, Math.min(a.x, b.x) - r, Math.min(a.z, b.z) - r, Math.max(a.x, b.x) + r, Math.max(a.z, b.z) + r); }
  for (const p of t.paths) if (p.laid) for (let i = 1; i < p.points.length; i++) { const a = p.points[i - 1]!, b = p.points[i]!; paths.add({ a, b, p }, Math.min(a.x, b.x) - 1, Math.min(a.z, b.z) - 1, Math.max(a.x, b.x) + 1, Math.max(a.z, b.z) + 1); }
  const past = (q: Piece, x: number, z: number): boolean => { const o = q.stop; return o !== undefined && (x - o.x) * o.ux + (z - o.z) * o.uz > 0; };
  /** Two ways that meet: the nearer one and the next, bowed together. */
  const joined = (x: number, z: number, only: boolean): number => {
    let e = 9, of: Street | null = null, f = 9; const l = all.at(x, z);
    for (let i = 0; i < l.length; i++) { const q = l[i]!; if (past(q, x, z) || (only && madeOf(q.s.kind, stage) !== 'stones')) continue; const d = offPiece(x, z, q.a, q.b) - q.half; if (q.s === of) e = Math.min(e, d); else if (d < e) { if (of) f = Math.min(f, e); e = d; of = q.s; } else f = Math.min(f, d); }
    return f < 9 ? smin(e, f) : e;
  };
  // Everybody in a market place asks this for himself and for all the others in every picture, and its rim has forty corners. So: within this of the middle one
  // is on stones whatever the rim does, and further out than that the rim is nine metres off, which is all anybody wants to know. The answers are the same.
  let inner = 0, outer = 0;
  if (plaza) { inner = Infinity; plaza.rim.forEach((a, i) => { const b = plaza.rim[(i + 1) % plaza.rim.length]!; inner = Math.min(inner, offPiece(plaza.x, plaza.z, a, b)); outer = Math.max(outer, hypot(a.x - plaza.x, a.z - plaza.z)); }); inner = toRim(plaza.rim, plaza) < 0 ? sq(Math.max(0, inner - 0.51)) : 0; outer = sq(outer + 9.01); }
  const place = (x: number, z: number, e: number): number => (plaza && Math.abs(x - plaza.x) < 60 && Math.abs(z - plaza.z) < 60 ? smin(e, sq(x - plaza.x) + sq(z - plaza.z) > outer ? 9 : Math.min(9, toRim(plaza.rim, { x, z }))) : e), over = stage >= 6 ? EAVES : 0;
  const worn = (x: number, z: number): number => place(x, z, joined(x, z, false)) - over, stones = (x: number, z: number): number => (stage < 5 ? 9 : place(x, z, joined(x, z, true)) - over), reach = t.r + 12;
  return {
    worn, stones, reach,
    middle(x, z) { let d = 9; const l = all.at(x, z); for (let i = 0; i < l.length; i++) { const q = l[i]!; if (!past(q, x, z)) d = Math.min(d, offPiece(x, z, q.a, q.b)); } return d; },
    field(x, z) { let d = 9; const l = strips.at(x, z); for (let i = 0; i < l.length; i++) d = Math.min(d, offPiece(x, z, l[i]!.a, l[i]!.b) - l[i]!.half); return d; },
    x: t.x, z: t.z,
    lift(x, z) {
      if (sq(x - t.x) + sq(z - t.z) > reach * reach) return 0;
      if (plaza && sq(x - plaza.x) + sq(z - plaza.z) < inner) return STONES_UP;
      const c = stones(x, z); if (c < 0) return STONES_UP * Math.min(1, -c / 0.5);
      for (const q of paths.at(x, z)) if (offPiece(x, z, q.a, q.b) < q.p.half) return PATH_UP;
      return 0;
    },
  };
}
/** Metres to the edge of a patch, negative inside. */
export function toPatch(p: Patch, x: number, z: number): number { const [u, v] = seenFrom(p, { x, z }), a = Math.abs(u) - p.hx, b = Math.abs(v) - p.hz; return a > 0 && b > 0 ? hypot(a, b) : Math.max(a, b); }
