import { atan2, cos, hypot, sin } from '../exact.ts';
import type { FrontPlan, LandDef, NodeDef, NodeId, PicketDef, WayDef } from './types.ts';

/** Pickets: where they are and which road each of them holds. How they fare is in war/pickets.ts. */
const at = (w: WayDef, share: number): { x: number; z: number; dx: number; dz: number } => {
  const l = w.points.map((p, i) => (i ? hypot(p[0] - w.points[i - 1]![0], p[1] - w.points[i - 1]![1]) : 0)), all = l.reduce((a, b) => a + b, 0); let left = all * share, i = 1;
  while (i < l.length - 1 && left > l[i]!) left -= l[i++]!;
  const a = w.points[i - 1]!, b = w.points[i]!, k = l[i] ? left / l[i]! : 0; return { x: a[0] + (b[0] - a[0]) * k, z: a[1] + (b[1] - a[1]) * k, dx: (b[0] - a[0]) / (l[i] || 1), dz: (b[1] - a[1]) / (l[i] || 1) };
};
export const wayLength = (w: WayDef): number => w.points.reduce((m, p, i) => (i ? m + hypot(p[0] - w.points[i - 1]![0], p[1] - w.points[i - 1]![1]) : 0), 0);
/** Beside the road, in the ditch and not on it. */
const ASIDE_M = 14, /** A road longer than this has two. */ LONG_M = 1150;
/** One on every road of a land and on those that lead out of it, near the place that lies deeper, and well away from the portal. Until the map says where they are. */
export function layPickets(l: LandDef, lands: readonly LandDef[]): PicketDef[] {
  const nodes = new Map(lands.flatMap((o) => o.nodes).map((n) => [n.id, n])), out: PicketDef[] = [], first = l === lands[0];
  for (const w of [...l.ways, ...l.gates]) {
    const a = nodes.get(w.a), b = nodes.get(w.b); if (!a || !b) continue;
    // The one of the two they hold it for: the deeper, and always one of this land.
    const mine = (n: NodeDef): boolean => l.nodes.includes(n), deep = !mine(b) ? a : !mine(a) ? b : b.ring >= a.ring ? b : a, near = deep === b ? a : b, from = near === a ? 0 : 1, to = 1 - from;
    for (const share of near.ring === 0 && mine(near) ? [0.7] : wayLength(w) > LONG_M ? [0.36, 0.7] : [0.55]) {
      const p = at(w, from + (to - from) * share), side = from === 0 ? 1 : -1, home = share < 0.5 && near.ring > 0 && mine(near) ? near : deep, x = p.x + p.dz * ASIDE_M * side, z = p.z - p.dx * ASIDE_M * side;
      out.push({ id: `p_${first ? '' : `${l.id}_`}${out.length}`, x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10, yaw: atan2(-p.dx * side, -p.dz * side), r: 13, near: home.id, way: [w.a, w.b] });
    }
  }
  return out;
}

interface Net { ways: Map<string, number>; at: Map<number, PicketDef[]>; by: Map<NodeId, PicketDef[]>; ids: Map<string, PicketDef>; along: Map<string, number> }
const nets = new WeakMap<FrontPlan, Net>();
function netOf(plan: FrontPlan): Net {
  const had = nets.get(plan); if (had) return had;
  const net: Net = { ways: new Map(), at: new Map(), by: new Map(), ids: new Map(), along: new Map() };
  for (const p of plan.pickets) {
    // Its road, and how far along it (from `a`) it stands.
    let way = -1, least = Infinity, along = 0;
    plan.ways.forEach((w, i) => {
      if (p.way ? !((w.a === p.way[0] && w.b === p.way[1]) || (w.a === p.way[1] && w.b === p.way[0])) : w.a !== p.near && w.b !== p.near) return;
      let gone = 0; for (let k = 0; k < w.points.length; k++) { const [x, z] = w.points[k]!; if (k) gone += hypot(x - w.points[k - 1]![0], z - w.points[k - 1]![1]); const d = hypot(x - p.x, z - p.z); if (d < least) { least = d; way = i; along = gone; } }
    });
    if (way < 0) continue;
    net.ids.set(p.id, p); net.ways.set(p.id, way); net.along.set(p.id, along); (net.at.get(way) ?? net.at.set(way, []).get(way)!).push(p);
    for (const id of [plan.ways[way]!.a, plan.ways[way]!.b]) (net.by.get(id) ?? net.by.set(id, []).get(id)!).push(p);
  }
  nets.set(plan, net); return net;
}
export const picketOf = (plan: FrontPlan, id: string): PicketDef | undefined => netOf(plan).ids.get(id);
/** The road it holds, by its number in the plan; and which pickets a road has. */
export const wayOf = (plan: FrontPlan, id: string): number => netOf(plan).ways.get(id)!;
export const picketsOn = (plan: FrontPlan, way: number): readonly PicketDef[] => netOf(plan).at.get(way) ?? [];
/** Round a place, on all the roads that lead to it: as long as they are theirs it is fed. */
export const picketsRound = (plan: FrontPlan, id: NodeId): readonly PicketDef[] => netOf(plan).by.get(id) ?? [];
/** Metres along its road, for whoever comes from there. */
export const alongFrom = (plan: FrontPlan, id: string, from: NodeId): number => { const n = netOf(plan), w = plan.ways[n.ways.get(id)!]!, a = n.along.get(id)!; return w.a === from ? a : wayLength(w) - a; };
export const besideRoad = (p: PicketDef, out: number): { x: number; z: number } => ({ x: p.x + sin(p.yaw) * out, z: p.z + cos(p.yaw) * out });
