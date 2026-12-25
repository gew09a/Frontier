import { hypot } from '../exact.ts';
import { contRoads } from '../continent/index.ts';
import type { RoadLine } from '../continent/api.ts';
import type { Spot } from './ground.ts';

/** Ways from one place to another: along the roads where they help, straight across the country where they do not. */
interface Node extends Spot { next: { to: number; d: number }[] }
let graph: Node[] | null = null, builtFor: readonly RoadLine[] | null = null;
/** Two roads that end or cross this close together meet. */
const JOIN = 14;

function roadGraph(): Node[] {
  const roads = contRoads();
  if (graph && builtFor === roads) return graph;
  builtFor = roads;
  const nodes: Node[] = [], cells = new Map<string, number[]>(), key = (x: number, z: number) => `${Math.floor(x / JOIN)},${Math.floor(z / JOIN)}`;
  const link = (a: number, b: number): void => { const d = hypot(nodes[a]!.x - nodes[b]!.x, nodes[a]!.z - nodes[b]!.z); nodes[a]!.next.push({ to: b, d }); nodes[b]!.next.push({ to: a, d }); };
  for (const r of roads) {
    let last = -1;
    for (const p of r.points) {
      const me = nodes.length;
      nodes.push({ x: p.x, z: p.z, next: [] });
      if (last >= 0) link(last, me);
      for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) for (const o of cells.get(key(p.x + i * JOIN, p.z + k * JOIN)) ?? []) if (hypot(nodes[o]!.x - p.x, nodes[o]!.z - p.z) < JOIN) link(o, me);
      last = me;
    }
    // Only now: a road does not meet itself at every bend.
    for (let i = nodes.length - r.points.length; i < nodes.length; i++) { const k = key(nodes[i]!.x, nodes[i]!.z), c = cells.get(k); if (c) c.push(i); else cells.set(k, [i]); }
  }
  return graph = nodes;
}

const nearest = (nodes: readonly Node[], p: Spot): { i: number; d: number } => nodes.reduce((b, n, i) => { const d = hypot(n.x - p.x, n.z - p.z); return d < b.d ? { i, d } : b; }, { i: -1, d: Infinity });

/** Points to walk along from a to b. Across the country counts a little more than the same way on a road. */
export function wayBetween(a: Spot, b: Spot): Spot[] {
  const nodes = roadGraph(), straight = hypot(a.x - b.x, a.z - b.z), from = nearest(nodes, a), to = nearest(nodes, b);
  if (from.i < 0 || to.i < 0 || (from.d + to.d) > straight * 0.9) return [a, b];
  // The road net is a few thousand points. A plain list for the open ones is quick enough for something done once.
  const cost = new Float64Array(nodes.length).fill(Infinity), back = new Int32Array(nodes.length).fill(-1), open: number[] = [from.i];
  cost[from.i] = 0;
  while (open.length > 0) {
    let k = 0;
    for (let i = 1; i < open.length; i++) if (cost[open[i]!]! < cost[open[k]!]!) k = i;
    const i = open.splice(k, 1)[0]!;
    if (i === to.i) break;
    if (cost[i]! > straight * 4 + 400) return [a, b];
    for (const n of nodes[i]!.next) if (cost[i]! + n.d < cost[n.to]!) { if (cost[n.to] === Infinity) open.push(n.to); cost[n.to] = cost[i]! + n.d; back[n.to] = i; }
  }
  if ((cost[to.i]! + (from.d + to.d) * 1.3) > straight * 1.9 + 120) return [a, b];
  const out: Spot[] = [];
  for (let i = to.i; i >= 0; i = back[i]!) out.push({ x: nodes[i]!.x, z: nodes[i]!.z });
  return [a, ...out.reverse(), b];
}
export const lengthOf = (way: readonly Spot[]): number => way.reduce((s, p, i) => (i === 0 ? 0 : s + hypot(p.x - way[i - 1]!.x, p.z - way[i - 1]!.z)), 0);
/** The same way with a point about every `step` metres. */
export function evenly(way: readonly Spot[], step: number): Spot[] {
  const out: Spot[] = [way[0]!];
  let left = step;
  for (let i = 1; i < way.length; i++) {
    const a = way[i - 1]!, b = way[i]!, len = hypot(b.x - a.x, b.z - a.z);
    let at = 0;
    while (len - at >= left) { at += left; out.push({ x: a.x + ((b.x - a.x) * at) / len, z: a.z + ((b.z - a.z) * at) / len }); left = step; }
    left -= len - at;
  }
  const end = way.at(-1)!;
  // It ends where the way ends: a last step that would be a stumble becomes part of the one before.
  if (out.length > 1 && hypot(out.at(-1)!.x - end.x, out.at(-1)!.z - end.z) <= step * 0.3) out[out.length - 1] = end; else out.push(end);
  return out;
}
