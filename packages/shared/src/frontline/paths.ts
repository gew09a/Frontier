import { atan2, cos, hypot, sin } from '../exact.ts';
import { idsOf, nodeOf } from './theatre.ts';
import type { Convoy, FrontPlan, NodeId } from './types.ts';

/** Ways as whoever marches needs them: how long, who is next to whom, and where one is after so many metres. */
export interface Link { to: NodeId; way: number; length: number }
interface Net { links: Record<NodeId, Link[]>; cum: number[][] }
const nets = new WeakMap<FrontPlan, Net>();
function netOf(plan: FrontPlan): Net {
  let net = nets.get(plan);
  if (net) return net;
  const links = Object.fromEntries(plan.nodes.map((n) => [n.id, [] as Link[]])) as Record<NodeId, Link[]>, cum: number[][] = [];
  plan.ways.forEach((w, i) => {
    const c = [0];
    for (let k = 1; k < w.points.length; k++) c.push(c[k - 1]! + hypot(w.points[k]![0] - w.points[k - 1]![0], w.points[k]![1] - w.points[k - 1]![1]));
    cum.push(c);
    const length = c.at(-1)!;
    links[w.a].push({ to: w.b, way: i, length }); links[w.b].push({ to: w.a, way: i, length });
  });
  nets.set(plan, net = { links, cum });
  return net;
}
export const linksOf = (plan: FrontPlan, id: NodeId): readonly Link[] => netOf(plan).links[id];
export const linkBetween = (plan: FrontPlan, a: NodeId, b: NodeId): Link | null => linksOf(plan, a).find((l) => l.to === b) ?? null;

/** The shortest way over nodes that `ok` lets one through (the last one need not), by roads that are `open`. Without the first, or null. */
export function route(plan: FrontPlan, from: NodeId, to: NodeId, ok: (id: NodeId) => boolean, isOpen: (way: number) => boolean = () => true): NodeId[] | null {
  const far = new Map<NodeId, number>([[from, 0]]), back = new Map<NodeId, NodeId>(), open = new Set<NodeId>([from]);
  while (open.size) {
    let at: NodeId | null = null;
    for (const id of open) if (at === null || far.get(id)! < far.get(at)!) at = id;
    open.delete(at!);
    if (at === to) break;
    if (at !== from && !ok(at!)) continue;
    for (const l of linksOf(plan, at!)) { if (!isOpen(l.way)) continue; const d = far.get(at!)! + l.length; if (d < (far.get(l.to) ?? Infinity)) { far.set(l.to, d); back.set(l.to, at!); open.add(l.to); } }
  }
  if (!far.has(to) || from === to) return null;
  const out: NodeId[] = [];
  for (let id = to; id !== from; id = back.get(id)!) out.unshift(id);
  return out;
}
/** How many roads every node is from the nearest one for which `is` holds; one that is missing has none to go to. */
export function roadsFrom(plan: FrontPlan, is: (id: NodeId) => boolean): Map<NodeId, number> {
  const far = new Map<NodeId, number>(); for (const id of idsOf(plan)) if (is(id)) far.set(id, 0);
  // A map is walked in the order in which things were put into it, with those that are put in on the way.
  for (const [id, n] of far) for (const l of linksOf(plan, id)) if (!far.has(l.to)) far.set(l.to, n + 1);
  return far;
}
/** Roads to the nearest node for which `is` holds; Infinity: there is none. */
export function roadsTo(plan: FrontPlan, from: NodeId, is: (id: NodeId) => boolean): number {
  let ring: NodeId[] = [from];
  const seen = new Set(ring);
  for (let n = 0; ring.length; n++) {
    if (ring.some(is)) return n;
    ring = ring.flatMap((id) => linksOf(plan, id).map((l) => l.to)).filter((id) => !seen.has(id) && (seen.add(id), true));
  }
  return Infinity;
}

/** The point so many metres along a way, coming from `from`, and which way one looks there. */
export function pointOn(plan: FrontPlan, way: number, from: NodeId, at: number, out = { x: 0, z: 0, yaw: 0 }): { x: number; z: number; yaw: number } {
  const w = plan.ways[way]!, c = netOf(plan).cum[way]!, length = c.at(-1)!, forth = w.a === from, s = Math.max(0, Math.min(length, forth ? at : length - at));
  let i = 0;
  while (i < c.length - 2 && c[i + 1]! < s) i++;
  const a = w.points[i]!, b = w.points[i + 1]!, l = c[i + 1]! - c[i]! || 1, k = (s - c[i]!) / l, dx = b[0] - a[0], dz = b[1] - a[1];
  out.x = a[0] + dx * k; out.z = a[1] + dz * k; out.yaw = forth ? atan2(dx, dz) : atan2(-dx, -dz);
  return out;
}
/** The points of a way as somebody walks it who comes from `from`. */
export const pointsFrom = (plan: FrontPlan, way: number, from: NodeId): readonly (readonly [number, number])[] => { const w = plan.ways[way]!; return w.a === from ? w.points : [...w.points].reverse(); };
/** Where a convoy is; `behind`: so many metres further back, for the second wagon and the rearguard. */
export function whereIs(plan: FrontPlan, c: Pick<Convoy, 'from' | 'via' | 'at'>, behind = 0, out = { x: 0, z: 0, yaw: 0 }): { x: number; z: number; yaw: number } {
  const l = c.via[0] ? linkBetween(plan, c.from, c.via[0]) : null;
  if (!l) { const n = nodeOf(plan, c.from); out.x = n.yard.x; out.z = n.yard.z; out.yaw = n.yard.yaw; return out; }
  const s = c.at - behind;
  pointOn(plan, l.way, c.from, Math.max(0, s), out);
  // Whoever comes last has not left the yard yet.
  if (s < 0) { out.x += sin(out.yaw) * s; out.z += cos(out.yaw) * s; }
  return out;
}
/** Metres still to go. */
export function leftToGo(plan: FrontPlan, c: Pick<Convoy, 'from' | 'via' | 'at'>): number {
  let m = -c.at, from = c.from;
  for (const id of c.via) { m += linkBetween(plan, from, id)?.length ?? 0; from = id; }
  return Math.max(0, m);
}
