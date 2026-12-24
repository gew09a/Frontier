import { Grid, offPiece, seenFrom, toRim, type Pt } from './shape.ts';
import { halfAt } from './streets.ts';
import type { Market, Patch, Path, Street, Town, TownStage } from './types.ts';

/**
 * What one walks on. In a village that is earth, worn in where the wheels go. In a town stones lie on it, from house wall to
 * house wall, and fall towards one gutter in the middle; at the edges they get fewer. Only the great streets of a city have a
 * kerb and a footway. Where two ways meet, their edges go round the corner in one bow. All of it is one question, asked by
 * feet and by the picture alike: how far is it from here to the edge?
 */
/** What a street of a kind is made of at a stage: 0 trodden earth, 1 gravel, 2 stones with kerb and footway, 3 stones without. */
export const madeOf = (kind: Street['kind'], stage: TownStage): 0 | 1 | 2 | 3 => (stage >= 6 ? (kind === 'main' ? 2 : 3) : stage === 5 ? (kind === 'lane' ? 0 : 3) : 0);
/** Metres above the land: the middle of the street, its gutter, and the pavement. */
export const CROWN = 0.11, GUTTER = 0.035, KERB = 0.2, KERB_W = 0.3;
/** And so far behind the footway of a city stones go on. */
const COURT = 2.7;
/** Two kerbs that would meet in a corner go round it instead. */
const BOW = 4.6;
/** Laid stones and trodden ground lie so much over the grass, and cobbles so much. */
export const PATH_UP = 0.05, STONES_UP = 0.075;

interface Piece { a: Pt; b: Pt; s: Street; half: number; pave: number; /** Beyond this line there is nothing: the gate. */ stop?: { x: number; z: number; ux: number; uz: number } }
export interface Surface {
  /** Metres to the kerb, negative on the carriageway, with the corners rounded. Nine is far away. */
  kerb(x: number, z: number): number;
  /** Metres to the outer edge of what is paved beside it, the market place counted in; negative on it. */
  edge(x: number, z: number): number;
  /** The same without the market place. */
  beside(x: number, z: number): number;
  /** Metres one stands above the land. */
  lift(x: number, z: number): number;
  /** Metres to the edge of what is trodden by everybody, stones or not, negative on it; and to the edge of the stones without a kerb. */
  worn(x: number, z: number): number; stones(x: number, z: number): number;
  /** Metres to the middle of the nearest street. */
  middle(x: number, z: number): number;
  /** Metres to the edge of the nearest strip in the fields. Nine is far away. */
  field(x: number, z: number): number;
  readonly market: Market | null; readonly reach: number; readonly x: number; readonly z: number;
}
/** Half the carriageway and the width of the pavement so far along a street. Through a gate goes one cart at a time: before it the pavement ends and the carriageway draws in. */
export function widthsAt(s: Street, at: number, gated: boolean): { half: number; pave: number } {
  const half = halfAt(s, at), as = { half, pave: s.pave }; if (!gated) return as; const d = Math.min(s.out[0] ? at : 99, s.out[1] ? s.line.length - at : 99); if (d > 11) return as;
  const k = Math.max(0, Math.min(1, (d - 1.5) / 8)), q = k * k * (3 - 2 * k); return { half: Math.min(half, 2.2 + (half - 2.2) * q), pave: s.pave * Math.max(0, Math.min(1, (d - 2.5) / 5)) };
}
const endOf = (s: Street, end: 0 | 1): NonNullable<Piece['stop']> => { const p = s.line.on(end ? s.line.length : 0), d = s.line.dir(end ? s.line.length : 0, 4), k = end ? 1 : -1; return { x: p.x, z: p.z, ux: d.ux * k, uz: d.uz * k }; };
const smin = (a: number, b: number): number => { const h = Math.max(BOW - Math.abs(a - b), 0) / BOW; return Math.min(a, b) - h * h * BOW * 0.25; };

export function surfaceOf(t: Pick<Town, 'streets' | 'market' | 'paths' | 'strips' | 'x' | 'z' | 'r'> & { input: { stage: TownStage; wall: unknown } }): Surface {
  const { stage } = t.input, grid = new Grid<Piece>(8), market = stage >= 6 ? t.market : null, plaza = stage === 5 && t.market && !t.market.green ? t.market : null, all = new Grid<Piece>(8), strips = new Grid<{ a: Pt; b: Pt; half: number }>(12), paths = new Grid<{ a: Pt; b: Pt; p: Path }>(8);
  for (const s of t.streets) for (let i = 1; i < s.line.points.length; i++) { const a = s.line.points[i - 1]!, b = s.line.points[i]!, r = s.half + s.more + s.pave + 5.5, w = widthsAt(s, (s.line.at[i - 1]! + s.line.at[i]!) / 2, t.input.wall !== null); const stop = s.out[0] && s.line.at[i]! < 16 ? endOf(s, 0) : s.out[1] && s.line.length - s.line.at[i - 1]! < 16 ? endOf(s, 1) : undefined; for (const to of madeOf(s.kind, stage) === 2 ? [grid] : [all]) to.add({ a, b, s, half: w.half, pave: w.pave, ...(stop ? { stop } : {}) }, Math.min(a.x, b.x) - r, Math.min(a.z, b.z) - r, Math.max(a.x, b.x) + r, Math.max(a.z, b.z) + r); }
  for (const s of t.strips) for (let i = 1; i < s.points.length; i++) { const a = s.points[i - 1]!, b = s.points[i]!, r = s.half + 2; strips.add({ a, b, half: s.half }, Math.min(a.x, b.x) - r, Math.min(a.z, b.z) - r, Math.max(a.x, b.x) + r, Math.max(a.z, b.z) + r); }
  for (const p of t.paths) if (p.laid) for (let i = 1; i < p.points.length; i++) { const a = p.points[i - 1]!, b = p.points[i]!; paths.add({ a, b, p }, Math.min(a.x, b.x) - 1, Math.min(a.z, b.z) - 1, Math.max(a.x, b.x) + 1, Math.max(a.z, b.z) + 1); }
  const past = (q: Piece, x: number, z: number): boolean => { const o = q.stop; return o !== undefined && (x - o.x) * o.ux + (z - o.z) * o.uz > 0; };
  /** Two ways that meet: the nearer one and the next, bowed together. */
  const joined = (g: Grid<Piece>, x: number, z: number, only = false): number => {
    let e = 9, of: Street | null = null, f = 9; const l = g.at(x, z);
    for (let i = 0; i < l.length; i++) { const q = l[i]!; if (past(q, x, z) || (only && madeOf(q.s.kind, stage) !== 3)) continue; const d = offPiece(x, z, q.a, q.b) - q.half; if (q.s === of) e = Math.min(e, d); else if (d < e) { if (of) f = Math.min(f, e); e = d; of = q.s; } else f = Math.min(f, d); }
    return f < 9 ? smin(e, f) : e;
  };
  const kerb = (x: number, z: number): number => joined(grid, x, z), place = (x: number, z: number, e: number): number => (plaza && Math.abs(x - plaza.x) < 60 && Math.abs(z - plaza.z) < 60 ? smin(e, Math.min(9, toRim(plaza.rim, { x, z }))) : e);
  const beside = (x: number, z: number): number => { let e = 9; const l = grid.at(x, z); for (let i = 0; i < l.length; i++) { const q = l[i]!; if (past(q, x, z)) continue; const d = offPiece(x, z, q.a, q.b) - q.half - q.pave; if (d < e) e = d; } return e; };
  const edge = (x: number, z: number): number => { const e = beside(x, z), p = { x, z }; return market ? Math.min(e, toRim(market.rim, p)) : e; };
  /** Along the great streets of a city no grass is left between the footway and the walls: people wait there, and carts turn. */
  const court = (x: number, z: number): number => { if (stage < 6) return 9; const e = edge(x, z); return e > COURT + 1.5 ? 9 : Math.max(e - COURT, -0.35 - e, 1.3 - kerb(x, z)); };
  /** A side street ends at the kerb of the great one, not on it. */
  const short = (x: number, z: number, e: number): number => (stage < 6 || e > 1.3 ? e : Math.max(e, 1.3 - kerb(x, z)));
  const worn = (x: number, z: number): number => Math.min(court(x, z), short(x, z, place(x, z, joined(all, x, z)))), stones = (x: number, z: number): number => (stage < 5 ? 9 : Math.min(court(x, z), short(x, z, place(x, z, joined(all, x, z, true)))));
  const reach = t.r + 12;
  return {
    kerb, edge, beside, worn, stones, market, reach,
    middle(x, z) { let d = 9; for (const g of [all, grid]) { const l = g.at(x, z); for (let i = 0; i < l.length; i++) { const q = l[i]!; if (!past(q, x, z)) d = Math.min(d, offPiece(x, z, q.a, q.b)); } } return d; },
    field(x, z) { let d = 9; const l = strips.at(x, z); for (let i = 0; i < l.length; i++) d = Math.min(d, offPiece(x, z, l[i]!.a, l[i]!.b) - l[i]!.half); return d; },
    x: t.x, z: t.z,
    lift(x, z) {
      if ((x - t.x) ** 2 + (z - t.z) ** 2 > reach * reach) return 0;
      const e = kerb(x, z);
      if (e < -0.16) return roadAt(e);
      const o = edge(x, z);
      // Up the kerb within a hand's breadth or two, so that nobody stumbles, and down again on the far side.
      if (o < 0 || e < KERB_W) return e < 0.14 ? GUTTER + (KERB - GUTTER) * Math.max(0, (e + 0.16) / 0.3) : KERB;
      if (o < 0.3) return KERB * (1 - o / 0.3);
      const c = stones(x, z); if (c < 0) return STONES_UP * Math.min(1, -c / 0.5);
      for (const q of paths.at(x, z)) if (offPiece(x, z, q.a, q.b) < q.p.half) return PATH_UP;
      return 0;
    },
  };
}
/** Height of the carriageway so far from its kerb: a gutter, then a slow rise to the middle. */
export function roadAt(e: number): number { const k = Math.min(1, Math.max(0, (-e - 0.45) / 2.4)); return GUTTER + (CROWN - GUTTER) * k * (2 - k); }
/** Metres to the edge of a patch, negative inside. */
export function toPatch(p: Patch, x: number, z: number): number { const [u, v] = seenFrom(p, { x, z }), a = Math.abs(u) - p.hx, b = Math.abs(v) - p.hz; return a > 0 && b > 0 ? Math.hypot(a, b) : Math.max(a, b); }
