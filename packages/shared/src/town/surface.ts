import { Grid, seenFrom, toPiece, toRim, type Pt } from './shape.ts';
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

interface Piece { a: Pt; b: Pt; s: Street; /** Beyond this end there is nothing: the gate. */ stop?: 'a' | 'b' }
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
const smin = (a: number, b: number): number => { const h = Math.max(BOW - Math.abs(a - b), 0) / BOW; return Math.min(a, b) - h * h * BOW * 0.25; };

export function surfaceOf(t: Pick<Town, 'streets' | 'market' | 'paths' | 'x' | 'z' | 'r'> & { input: { stage: TownStage } }): Surface {
  const { stage } = t.input, grid = new Grid<Piece>(8), paved = t.streets.filter((s) => madeOf(s.kind, stage) === 2), market = stage >= 5 ? t.market : null, paths = new Grid<{ a: Pt; b: Pt; p: Path }>(8);
  for (const s of paved) for (let i = 1; i < s.line.points.length; i++) { const a = s.line.points[i - 1]!, b = s.line.points[i]!, r = s.half + s.pave + 5.5; const stop = i === 1 && s.out[0] ? 'a' as const : i === s.line.points.length - 1 && s.out[1] ? 'b' as const : undefined; grid.add({ a, b, s, ...(stop ? { stop } : {}) }, Math.min(a.x, b.x) - r, Math.min(a.z, b.z) - r, Math.max(a.x, b.x) + r, Math.max(a.z, b.z) + r); }
  for (const p of t.paths) if (p.laid) for (let i = 1; i < p.points.length; i++) { const a = p.points[i - 1]!, b = p.points[i]!; paths.add({ a, b, p }, Math.min(a.x, b.x) - 1, Math.min(a.z, b.z) - 1, Math.max(a.x, b.x) + 1, Math.max(a.z, b.z) + 1); }
  const past = (q: Piece, p: Pt): boolean => { if (!q.stop) return false; const [o, i] = q.stop === 'a' ? [q.a, q.b] : [q.b, q.a]; return (p.x - o.x) * (o.x - i.x) + (p.z - o.z) * (o.z - i.z) > 0; };
  const kerb = (x: number, z: number): number => {
    let e = 9, of: Street | null = null, f = 9; const p = { x, z };
    for (const q of grid.at(x, z)) { if (past(q, p)) continue; const d = toPiece(p, q.a, q.b).d - q.s.half; if (q.s === of) e = Math.min(e, d); else if (d < e) { if (of) f = Math.min(f, e); e = d; of = q.s; } else f = Math.min(f, d); }
    return f < 9 ? smin(e, f) : e;
  };
  const beside = (x: number, z: number): number => { let e = 9; const p = { x, z }; for (const q of grid.at(x, z)) if (!past(q, p)) e = Math.min(e, toPiece(p, q.a, q.b).d - q.s.half - q.s.pave); return e; };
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
      for (const q of paths.at(x, z)) if (toPiece({ x, z }, q.a, q.b).d < q.p.half) return PATH_UP;
      return 0;
    },
  };
}
/** Height of the carriageway so far from its kerb: a gutter, then a slow rise to the middle. */
export function roadAt(e: number): number { const k = Math.min(1, Math.max(0, (-e - 0.45) / 2.4)); return GUTTER + (CROWN - GUTTER) * k * (2 - k); }
/** Metres to the edge of a patch, negative inside. */
export function toPatch(p: Patch, x: number, z: number): number { const [u, v] = seenFrom(p, { x, z }), a = Math.abs(u) - p.hx, b = Math.abs(v) - p.hz; return a > 0 && b > 0 ? Math.hypot(a, b) : Math.max(a, b); }
