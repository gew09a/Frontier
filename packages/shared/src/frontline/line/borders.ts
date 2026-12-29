import { hypot } from '../../exact.ts';
import { contRoadDistance, theLand, contHeight, waterAt } from '../../continent/index.ts';
import { landOf, type FrontPlan, type NarrowDef, type NodeId } from '../types.ts';
import { CELL_M } from '../../continent/api.ts';
import { LINE } from './tuning.ts';
import type { BorderId, StretchId } from './types.ts';
import { groundsFor, type Ground } from './whose.ts';

/** Where the ground of two places meets: a line on the land for each two, cut into stretches of about a hundred metres. A line of theirs, or of ours, is built along it. */
export interface TracePoint { readonly x: number; readonly z: number; /** Towards the ground of `a`, of length one. */ readonly nx: number; readonly nz: number; /** Cliff, or deep water: nobody has to build anything here. */ readonly shut: boolean; /** On a road, or in its verge. */ readonly road: boolean }
export interface Stretch {
  readonly id: StretchId; readonly n: number; readonly border: BorderId; readonly a: NodeId; readonly b: NodeId;
  /** From one end to the other, `STEP` metres apart. */ readonly points: readonly TracePoint[];
  /** Number of the point where the way through is: in the road, else in the middle of the longest open piece; -1: nobody gets through here anyway. */ readonly gate: number; readonly road: boolean;
  /** Its middle, and how far the furthest of it lies from there. */ readonly x: number; readonly z: number; readonly r: number;
}
export interface Border {
  readonly id: BorderId; readonly a: NodeId; readonly b: NodeId;
  /** Where the two grounds meet, all of it, for the map: over rock and water too. */ readonly runs: readonly (readonly (readonly [x: number, z: number])[])[];
  /** Where one gets from the one to the other, and so where a line is built: the narrows of the land, or all of it where a land names none. */ readonly stretches: readonly Stretch[];
}
/** Metres between two points of a trace. */
export const TRACE_M = 2.6;
type P = readonly [x: number, z: number];

const known = new WeakMap<Ground, readonly Border[]>();
export function bordersOf(plan: FrontPlan): readonly Border[] {
  const g = groundsFor(plan); let l = known.get(g); if (!l) known.set(g, l = work(plan, g)); return l;
}
interface Table { borders: Map<BorderId, Border>; stretches: Map<StretchId, Stretch>; cells: Map<number, Stretch[]> }
const tables = new WeakMap<readonly Border[], Table>();
/** Metres on both sides of the line within which everything of a stretch lies. */
export const LINE_DEEP_M = 40;
const cellKey = (cx: number, cz: number): number => (cx + 4096) * 8192 + cz + 4096;
function tableOf(plan: FrontPlan): Table {
  const l = bordersOf(plan), known = tables.get(l); if (known) return known;
  const all = l.flatMap((b) => b.stretches), t: Table = { borders: new Map(l.map((b) => [b.id, b])), stretches: new Map(all.map((s) => [s.id, s])), cells: new Map() };
  for (const s of all) { const r = s.r + LINE_DEEP_M; for (let i = Math.floor((s.x - r) / CELL_M); i <= Math.floor((s.x + r) / CELL_M); i++) for (let k = Math.floor((s.z - r) / CELL_M); k <= Math.floor((s.z + r) / CELL_M); k++) { const q = t.cells.get(cellKey(i, k)); if (q) q.push(s); else t.cells.set(cellKey(i, k), [s]); } }
  tables.set(l, t); return t;
}
const NONE: readonly Stretch[] = [];
/** Whatever of any line may stand in this cell of 64 m. */
export const stretchesIn = (plan: FrontPlan, cx: number, cz: number): readonly Stretch[] => tableOf(plan).cells.get(cellKey(cx, cz)) ?? NONE;
export const borderOf = (plan: FrontPlan, id: BorderId): Border | undefined => tableOf(plan).borders.get(id);
export const stretchOf = (plan: FrontPlan, id: StretchId): Stretch | undefined => tableOf(plan).stretches.get(id);

function work(plan: FrontPlan, g: Ground): Border[] {
  // Edges between two squares of different owners, corner to corner, for each two of them by themselves; they chain up.
  const M = g.n + 1, pairs = new Map<number, Map<number, number[]>>(), tie = (k: number, a: number, b: number): void => { let m = pairs.get(k); if (!m) pairs.set(k, m = new Map()); for (const [p, q] of [[a, b], [b, a]] as const) { const l = m.get(p); if (l) l.push(q); else m.set(p, [q]); } };
  for (let r = 0; r < g.n; r++) for (let c = 0; c < g.n; c++) {
    const i = r * g.n + c, o = g.owner[i]!; if (o < 0) continue;
    for (const [dc, dr] of [[1, 0], [0, 1]] as const) { if (c + dc >= g.n || r + dr >= g.n) continue; const q = g.owner[i + dr * g.n + dc]!; if (q < 0 || q === o) continue; tie(Math.min(o, q) * 256 + Math.max(o, q), dc ? r * M + c + 1 : (r + 1) * M + c, dc ? (r + 1) * M + c + 1 : (r + 1) * M + c + 1); }
  }
  const at = (c: number): P => [g.x0 + ((c % M) - 0.5) * g.step, g.z0 + (Math.floor(c / M) - 0.5) * g.step], out: Border[] = [];
  for (const [k, next] of [...pairs].sort((a, b) => a[0] - b[0])) {
    const ka = k >> 8, a = plan.nodes[ka]!.id, b = plan.nodes[k & 255]!.id, id: BorderId = `${a}|${b}`, chains: P[][] = [];
    const walk = (from: number): void => { const chain = [from]; for (let p = from; next.get(p)?.length;) { const q = next.get(p)![0]!; for (const [s, t] of [[p, q], [q, p]] as const) { const l = next.get(s)!; l.splice(l.indexOf(t), 1); } chain.push(q); p = q; } if (chain.length > 3) chains.push(chain.map(at)); };
    for (const [c, l] of next) if (l.length % 2 === 1) walk(c);
    for (const [c, l] of next) if (l.length) walk(c);
    const runs = chains.map(smooth).filter((p) => p.length * TRACE_M >= 24), stretches: Stretch[] = [], named = plan.lands.find((l) => l.id === landOf(a) && l.id === landOf(b))?.narrows;
    const own = named?.filter((w) => w.way ? (w.way[0] === a && w.way[1] === b) || (w.way[0] === b && w.way[1] === a) : meets(g, w, ka, k & 255)).map((w) => trace(g, ka, smooth(across(w))));
    for (const p of own ?? runs.map((r) => trace(g, ka, r))) for (const [from, to] of cut(p)) { const s = stretch(id, a, b, stretches.length, p.slice(from, to + 1)); if (s) stretches.push(s); }
    if (runs.length || stretches.length) out.push({ id, a, b, runs: runs.map((p) => p.filter((_, i) => i % 4 === 0 || i === p.length - 1)), stretches });
  }
  return out;
}
/** A narrow from rock to rock, and a good step into it on both sides. */
const INTO_M = 12;
function across({ a, b }: Pick<NarrowDef, 'a' | 'b'>): P[] { const l = hypot(b.x - a.x, b.z - a.z), dx = (b.x - a.x) / l, dz = (b.z - a.z) / l, n = Math.max(8, Math.round((l + 2 * INTO_M) / 16)); return Array.from({ length: n + 1 }, (_, i): P => { const m = -INTO_M + ((l + 2 * INTO_M) * i) / n; return [a.x + dx * m, a.z + dz * m]; }); }
/** One without a road: it belongs to the two whose ground lies before and behind it. */
function meets(g: Ground, w: NarrowDef, ka: number, kb: number): boolean { const l = hypot(w.b.x - w.a.x, w.b.z - w.a.z), nx = (w.b.z - w.a.z) / l, nz = -(w.b.x - w.a.x) / l, on = (s: number): number => { const c = Math.round(((w.a.x + w.b.x) / 2 + nx * s - g.x0) / g.step), r = Math.round(((w.a.z + w.b.z) / 2 + nz * s - g.z0) / g.step); return g.owner[r * g.n + c] ?? -1; }, p = on(45), q = on(-45); return (p === ka && q === kb) || (p === kb && q === ka); }
/** Squares have corners, a line of earth and trunks has none: each point goes halfway to its neighbours, a few times, and then there is one every few steps. */
function smooth(chain: readonly P[]): P[] {
  let q = [...chain]; for (let k = 0; k < 7; k++) q = q.map((c, i) => { const a = q[i - 1], b = q[i + 1]; return a && b ? [(a[0] + 2 * c[0] + b[0]) / 4, (a[1] + 2 * c[1] + b[1]) / 4] as const : c; });
  const pts: P[] = [q[0]!]; let left = TRACE_M;
  for (let i = 1; i < q.length; i++) { let [x, z] = q[i - 1]!; const [X, Z] = q[i]!; for (let l = hypot(X - x, Z - z); l >= left; l = hypot(X - x, Z - z)) { x += ((X - x) / l) * left; z += ((Z - z) / l) * left; pts.push([x, z]); left = TRACE_M; } left -= hypot(X - x, Z - z); }
  return pts;
}
/** The same with what one has to know of every point to build there. */
function trace(g: Ground, ka: number, pts: P[]): TracePoint[] {
  if (pts.length < 3) return [];
  // Which side is whose: most of what lies a few steps to the right of it.
  const dir = (i: number): P => { const a = pts[Math.max(0, i - 2)]!, b = pts[Math.min(pts.length - 1, i + 2)]!, l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  let says = 0; for (let i = 0; i < pts.length; i += 4) { const [dx, dz] = dir(i), [x, z] = pts[i]!; for (const s of [1, -1]) { const c = Math.round((x + dz * s * 26 - g.x0) / g.step), r = Math.round((z - dx * s * 26 - g.z0) / g.step); if (c >= 0 && r >= 0 && c < g.n && r < g.n && g.owner[r * g.n + c] === ka) says += s; } }
  if (says < 0) pts.reverse();
  return pts.map(([x, z], i) => { const [dx, dz] = dir(i); return { x, z, nx: dz, nz: -dx, ...lie(x, z) }; });
}
const nine = { height: new Float32Array(9), waterLevel: new Float32Array(9) }, SPAN = 5;
/** Is there anything to build on? Asked of the land's own numbers, without laying out a square of it for every step. */
function lie(x: number, z: number): { shut: boolean; road: boolean } {
  const l = theLand(), h = nine.height, road = contRoadDistance(x, z) < 1.2;
  if (l.sampleGrid) l.sampleGrid(x - SPAN, z - SPAN, SPAN, 3, nine); else for (let i = 0; i < 9; i++) { const px = x + ((i % 3) - 1) * SPAN, pz = z + (Math.floor(i / 3) - 1) * SPAN; h[i] = contHeight(px, pz); nine.waterLevel[i] = waterAt(px, pz)?.level ?? NaN; }
  const slope = hypot(h[5]! - h[3]!, h[7]! - h[1]!) / (2 * SPAN), deep = nine.waterLevel[4]! - h[4]!;
  return { road, shut: !road && (slope > LINE.cliff || deep > LINE.deep) };
}
/** Into stretches: one round every road that comes through, the rest in even pieces. */
function cut(p: readonly TracePoint[]): (readonly [from: number, to: number])[] {
  const per = LINE.stretch / TRACE_M, last = p.length - 1, gates: number[] = [];
  for (let i = 0; i <= last; i++) if (p[i]!.road) { let k = i; while (k < last && p[k + 1]!.road) k++; const m = (i + k) >> 1; if (!gates.length || m - gates[gates.length - 1]! > per * 0.5) gates.push(m); i = k; }
  const out: [number, number][] = [], even = (a: number, b: number): void => { const n = Math.max(1, Math.round((b - a) / per)); for (let i = 0; i < n; i++) out.push([Math.round(a + ((b - a) * i) / n), Math.round(a + ((b - a) * (i + 1)) / n)]); };
  let from = 0;
  gates.forEach((g, i) => { const a = Math.max(from, Math.round(g - per / 2)), next = gates[i + 1], b = Math.min(last, next === undefined ? Math.round(g + per / 2) : Math.min(Math.round(g + per / 2), (g + next) >> 1)); if (a - from > per * 0.35) { even(from, a); out.push([a, b]); } else out.push([from, b]); from = b; });
  if (last - from > per * 0.35 || !out.length) even(from, last); else out[out.length - 1]![1] = last;
  return out;
}
function stretch(border: BorderId, a: NodeId, b: NodeId, n: number, points: readonly TracePoint[]): Stretch | null {
  if (points.length < 6) return null;
  const mid = points[points.length >> 1]!, roads = points.flatMap((p, i) => (p.road ? [i] : [])); let gate = -1, best = 3;
  if (roads.length) gate = roads[roads.length >> 1]!;
  else for (let i = 0; i < points.length; i++) { if (points[i]!.shut) continue; let k = i; while (k + 1 < points.length && !points[k + 1]!.shut) k++; if (k - i > best) { best = k - i; gate = (i + k) >> 1; } i = k; }
  return { id: `${border}/${n}`, n, border, a, b, points, gate, road: roads.length > 0, x: mid.x, z: mid.z, r: Math.max(...points.map((p) => hypot(p.x - mid.x, p.z - mid.z))) };
}
