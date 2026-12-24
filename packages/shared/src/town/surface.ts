import { Grid, offPiece, seenFrom, toRim, type Pt } from './shape.ts';
import type { Market, Patch, Path, Street, Town, TownStage } from './types.ts';

/**
 * What one walks on. A street is a carriageway, a little higher in its middle, a gutter, a kerb and a raised pavement; where
 * two meet, their kerbs go round the corner in one bow. All of it is one question, asked by feet and by the picture alike:
 * how far is it from here to the kerb?
 */
/** What a street of a kind is made of at a stage: 0 trodden earth, 1 gravel, 2 stones with kerb and pavement, 3 stones without. */
export const madeOf = (kind: Street['kind'], stage: TownStage): 0 | 1 | 2 | 3 => (stage >= 5 ? (kind === 'lane' ? (stage >= 6 ? 3 : 1) : 2) : stage === 4 && kind === 'main' ? 1 : 0);
/** Metres above the land: the middle of the street, its gutter, and the pavement. */
export const CROWN = 0.11, GUTTER = 0.035, KERB = 0.2, KERB_W = 0.3;
/** Two kerbs that would meet in a corner go round it instead. */
const BOW = 4.6;
/** Laid stones and trodden ground lie so much over the grass. */
export const PATH_UP = 0.05;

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
  readonly market: Market | null; readonly reach: number; readonly x: number; readonly z: number;
}
/** Half the carriageway and the width of the pavement so far along a street. Through a gate goes one cart at a time: before it the pavement ends and the carriageway draws in. */
export function widthsAt(s: Street, at: number, gated: boolean): { half: number; pave: number } {
  if (!gated) return s; const d = Math.min(s.out[0] ? at : 99, s.out[1] ? s.line.length - at : 99); if (d > 11) return s;
  const k = Math.max(0, Math.min(1, (d - 1.5) / 8)), q = k * k * (3 - 2 * k); return { half: 2.35 + (s.half - 2.35) * q, pave: s.pave * Math.max(0, Math.min(1, (d - 2.5) / 5)) };
}
const endOf = (s: Street, end: 0 | 1): NonNullable<Piece['stop']> => { const p = s.line.on(end ? s.line.length : 0), d = s.line.dir(end ? s.line.length : 0, 4), k = end ? 1 : -1; return { x: p.x, z: p.z, ux: d.ux * k, uz: d.uz * k }; };
const smin = (a: number, b: number): number => { const h = Math.max(BOW - Math.abs(a - b), 0) / BOW; return Math.min(a, b) - h * h * BOW * 0.25; };

export function surfaceOf(t: Pick<Town, 'streets' | 'market' | 'paths' | 'x' | 'z' | 'r'> & { input: { stage: TownStage; wall: unknown } }): Surface {
  const { stage } = t.input, grid = new Grid<Piece>(8), paved = t.streets.filter((s) => madeOf(s.kind, stage) === 2), market = stage >= 5 ? t.market : null, paths = new Grid<{ a: Pt; b: Pt; p: Path }>(8);
  for (const s of paved) for (let i = 1; i < s.line.points.length; i++) { const a = s.line.points[i - 1]!, b = s.line.points[i]!, r = s.half + s.pave + 5.5, w = widthsAt(s, (s.line.at[i - 1]! + s.line.at[i]!) / 2, t.input.wall !== null); const stop = s.out[0] && s.line.at[i]! < 16 ? endOf(s, 0) : s.out[1] && s.line.length - s.line.at[i - 1]! < 16 ? endOf(s, 1) : undefined; grid.add({ a, b, s, half: w.half, pave: w.pave, ...(stop ? { stop } : {}) }, Math.min(a.x, b.x) - r, Math.min(a.z, b.z) - r, Math.max(a.x, b.x) + r, Math.max(a.z, b.z) + r); }
  for (const p of t.paths) if (p.laid) for (let i = 1; i < p.points.length; i++) { const a = p.points[i - 1]!, b = p.points[i]!; paths.add({ a, b, p }, Math.min(a.x, b.x) - 1, Math.min(a.z, b.z) - 1, Math.max(a.x, b.x) + 1, Math.max(a.z, b.z) + 1); }
  const past = (q: Piece, x: number, z: number): boolean => { const o = q.stop; return o !== undefined && (x - o.x) * o.ux + (z - o.z) * o.uz > 0; };
  const kerb = (x: number, z: number): number => {
    let e = 9, of: Street | null = null, f = 9; const l = grid.at(x, z);
    for (let i = 0; i < l.length; i++) { const q = l[i]!; if (past(q, x, z)) continue; const d = offPiece(x, z, q.a, q.b) - q.half; if (q.s === of) e = Math.min(e, d); else if (d < e) { if (of) f = Math.min(f, e); e = d; of = q.s; } else f = Math.min(f, d); }
    return f < 9 ? smin(e, f) : e;
  };
  const beside = (x: number, z: number): number => { let e = 9; const l = grid.at(x, z); for (let i = 0; i < l.length; i++) { const q = l[i]!; if (past(q, x, z)) continue; const d = offPiece(x, z, q.a, q.b) - q.half - q.pave; if (d < e) e = d; } return e; };
  const edge = (x: number, z: number): number => { const e = beside(x, z), p = { x, z }; return market ? Math.min(e, toRim(market.rim, p)) : e; };
  const reach = t.r + 12;
  return {
    kerb, edge, beside, market, reach, x: t.x, z: t.z,
    lift(x, z) {
      if ((x - t.x) ** 2 + (z - t.z) ** 2 > reach * reach) return 0;
      const e = kerb(x, z);
      if (e < -0.16) return roadAt(e);
      const o = edge(x, z);
      // Up the kerb within a hand's breadth or two, so that nobody stumbles, and down again on the far side.
      if (o < 0 || e < KERB_W) return e < 0.14 ? GUTTER + (KERB - GUTTER) * Math.max(0, (e + 0.16) / 0.3) : KERB;
      if (o < 0.3) return KERB * (1 - o / 0.3);
      for (const q of paths.at(x, z)) if (offPiece(x, z, q.a, q.b) < q.p.half) return PATH_UP;
      return 0;
    },
  };
}
/** Height of the carriageway so far from its kerb: a gutter, then a slow rise to the middle. */
export function roadAt(e: number): number { const k = Math.min(1, Math.max(0, (-e - 0.45) / 2.4)); return GUTTER + (CROWN - GUTTER) * k * (2 - k); }
/** Metres to the edge of a patch, negative inside. */
export function toPatch(p: Patch, x: number, z: number): number { const [u, v] = seenFrom(p, { x, z }), a = Math.abs(u) - p.hx, b = Math.abs(v) - p.hz; return a > 0 && b > 0 ? Math.hypot(a, b) : Math.max(a, b); }
