import { hypot } from '../exact.ts';
import type { Neighbour } from './growth.ts';
import { STAGE_DEFS, TOP_STAGE, stageDef, type Stage } from './stages.ts';
import { COUNTRY_GRID as G, DISTANCE_GRID } from './travel.ts';

/** Whose country one stands in. Every spot belongs to the place it is nearest to on foot, measured against how big that place is. */
export interface Seat { id: string; x: number; z: number; stage: Stage; /** A great spire carries further. */ far?: boolean }
export const reachOf = (s: Pick<Seat, 'stage' | 'far'>): number => stageDef(s.stage).reach * (s.far ? 1.2 : 1);

export interface Country {
  /** Index into `seats` plus one, per travel cell; 0: nobody's. */
  owner: Uint16Array;
  seats: readonly Seat[];
  /** 0 at the square, 1 at the border. */
  depth: Float32Array;
}

/** Walks are kept: a place that grows is walked again, its neighbours are not. */
interface Walk { reach: number; x: number; z: number; cells: Uint32Array; away: Float32Array }
const walks = new Map<string, Walk>();
function walkOf(s: Seat): Walk {
  const reach = reachOf(s), old = walks.get(s.id);
  if (old && old.reach >= reach && old.x === s.x && old.z === s.z) return old;
  const cells: number[] = [], away: number[] = [];
  G.walk(s.x, s.z, reach, (i, d) => { cells.push(i); away.push(d); });
  const w: Walk = { reach, x: s.x, z: s.z, cells: Uint32Array.from(cells), away: Float32Array.from(away) };
  walks.set(s.id, w);
  return w;
}

export function surveyCountry(seats: readonly Seat[]): Country {
  const owner = new Uint16Array(G.cols * G.rows), depth = new Float32Array(G.cols * G.rows).fill(1);
  seats.forEach((s, k) => {
    const reach = reachOf(s), { cells, away } = walkOf(s);
    for (let n = 0; n < cells.length; n++) {
      const share = away[n]! / reach, i = cells[n]!;
      if (share < depth[i]!) { depth[i] = share; owner[i] = k + 1; }
    }
  });
  return { owner, seats, depth };
}
export const seatAt = (c: Country, x: number, z: number): Seat | null => c.seats[c.owner[G.at(x, z)]! - 1] ?? null;

/** Corner points of the border of one place, for the map: closed loops in metres, the bigger ones first. */
export function borderOf(c: Country, id: string): { x: number; z: number }[][] {
  const k = c.seats.findIndex((s) => s.id === id) + 1;
  if (k === 0) return [];
  // Every side between a cell of ours and one that is not, walked with ours at the right hand.
  const next = new Map<number, number[]>(), W = G.cols + 1, ours = (col: number, row: number) => col >= 0 && row >= 0 && col < G.cols && row < G.rows && c.owner[row * G.cols + col] === k;
  const side = (a: number, b: number) => { const l = next.get(a); if (l) l.push(b); else next.set(a, [b]); };
  for (let i = 0; i < c.owner.length; i++) {
    if (c.owner[i] !== k) continue;
    const col = i % G.cols, row = (i - col) / G.cols, at = row * W + col;
    if (!ours(col, row - 1)) side(at, at + 1);
    if (!ours(col + 1, row)) side(at + 1, at + 1 + W);
    if (!ours(col, row + 1)) side(at + 1 + W, at + W);
    if (!ours(col - 1, row)) side(at + W, at);
  }
  const o = G.centre(0), size = G.cell, left = o.x - size / 2, top = o.z - size / 2, loops: { x: number; z: number }[][] = [];
  while (next.size > 0) {
    const loop: { x: number; z: number }[] = [];
    let at = next.keys().next().value as number;
    for (let outs = next.get(at); outs; outs = next.get(at)) {
      const to = outs.pop()!;
      if (outs.length === 0) next.delete(at);
      loop.push({ x: left + (at % W) * size, z: top + Math.floor(at / W) * size });
      at = to;
    }
    if (loop.length > 5) loops.push(loop);
  }
  return loops.map((l) => rounded(l, 2)).sort((a, b) => b.length - a.length);
}
/** Cuts the corners off, twice: a border that follows the ground, not the grid it was measured on. */
function rounded(loop: { x: number; z: number }[], times: number): { x: number; z: number }[] {
  let pts = loop;
  for (let t = 0; t < times; t++) pts = pts.map((p, i) => { const a = pts[(i + pts.length - 1) % pts.length]!, b = pts[(i + 1) % pts.length]!; return { x: (a.x + 2 * p.x + b.x) / 4, z: (a.z + 2 * p.z + b.z) / 4 }; });
  return pts;
}

/** Nothing further away than this ever matters to growth. */
const FARTHEST = STAGE_DEFS[TOP_STAGE]!.apart;
const fields = new Map<string, Float32Array>();
/** For a process that swaps the land. */
export function forgetCountry(): void { walks.clear(); fields.clear(); G.forget(); DISTANCE_GRID.forget(); }
/** Metres of easy going between two places. Beyond what matters: Infinity. */
export function awayFrom(a: Pick<Seat, 'id' | 'x' | 'z'>, b: Pick<Seat, 'id' | 'x' | 'z'>): number {
  // No path is shorter than the straight line on a road all the way.
  if (hypot(a.x - b.x, a.z - b.z) * 0.65 > FARTHEST) return Infinity;
  // Always from the same end, or the two sides would disagree by a cell.
  const [from, to] = a.id < b.id ? [a, b] : [b, a], key = `${from.x}|${from.z}`;
  let field = fields.get(key);
  if (!field) {
    const f = field = new Float32Array(DISTANCE_GRID.cols * DISTANCE_GRID.rows).fill(Infinity);
    DISTANCE_GRID.walk(from.x, from.z, FARTHEST, (i, d) => { f[i] = d; });
    fields.set(key, f);
  }
  return Math.max(field[DISTANCE_GRID.at(to.x, to.z)]!, hypot(a.x - b.x, a.z - b.z) * 0.65);
}
export const neighboursOf = (s: Seat, all: Iterable<Seat>): Neighbour[] => {
  const out: Neighbour[] = [];
  for (const o of all) if (o.id !== s.id && o.stage >= 3) { const away = awayFrom(s, o); if (away < FARTHEST) out.push({ id: o.id, stage: o.stage, away }); }
  return out;
};
