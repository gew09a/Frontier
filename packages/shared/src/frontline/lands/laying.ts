import { LAID, LAID_LANDS, LAID_SPOTS, LAID_WAYS, type LaidWay } from '../laid.ts';
import type { PlaceKind } from '../places/types.ts';
import { nodeId, type Good, type LandDef, type LandId, type NodeDef, type NodeId, type PlotDef, type Spot, type WayDef, type WildDef } from '../types.ts';

/** From the map (laid.ts, made together with the lands) to the list of one land: where things are, which roads there are and which of them leave the land comes from there; what they are called and what they give is said in the list. */
const spot = ([x, z, yaw]: readonly [number, number, number]): Spot => ({ x, z, yaw });
/** `mark`: a kind of the building kit (realm/wonders/kinds.ts), `giant` or `portal`. */
export interface Said { name: string; blurb: string; ring: NodeDef['ring']; good: Good; mark: string; /** What stood there before us (places/), and who commands it (foes.ts). */ place?: PlaceKind; lord?: string }
/** Off the roads: its name on the map, what it is, and the number of the node it lies near. `yaw`: which way it looks. */
export type WildSaid = readonly [at: keyof typeof LAID_SPOTS, kind: WildDef['kind'], near: number, yaw?: number];
/** Which number a place on the map has, and in which land. */
const NODE_OF = new Map<string, NodeId>(Object.entries(LAID_LANDS).flatMap(([land, places]) => places.map((p, i) => [p, nodeId(land, i)] as const)));

export interface LandSaid extends Omit<LandDef, 'nodes' | 'ways' | 'gates' | 'wilds' | 'wayside'> {
  /** In the order of their numbers, one for every place of this land on the map. */ nodes: readonly Said[]; wilds: readonly WildSaid[];
  /** Halfway along a road, by the numbers of its ends, stands one thing from before the war that one remembers it by; for a gate the other end is its whole id. */ wayside: readonly (readonly [a: number, b: number | NodeId, kind: string, s?: number])[];
}
/** `seedOf`: what the layouts and the people's names of a node are drawn from. Only the first land has words of its own, all others take the id. */
export function land(s: LandSaid, seedOf: (n: number) => string = (n) => nodeId(s.id, n)): LandDef {
  const places: readonly (keyof typeof LAID)[] = LAID_LANDS[s.id as keyof typeof LAID_LANDS], mine = (id: LandId, w: LaidWay): boolean => NODE_OF.get(w.a)!.startsWith(`${id}.`), home = (w: LaidWay): boolean => NODE_OF.get(w.b)!.startsWith(`${s.id}.`);
  if (places?.length !== s.nodes.length) throw new Error(`${s.id}: ${s.nodes.length} nodes in its list, ${places?.length ?? 0} on the map`);
  const way = (w: LaidWay): WayDef => ({ a: NODE_OF.get(w.a)!, b: NODE_OF.get(w.b)!, points: w.points }), out = LAID_WAYS.filter((w) => mine(s.id, w));
  return {
    ...s,
    nodes: s.nodes.map((q, n): NodeDef => {
      const l = LAID[places[n]!];
      return {
        id: nodeId(s.id, n), seed: seedOf(n), name: q.name, blurb: q.blurb, x: l.x, z: l.z, r: l.r, ring: q.ring, good: q.good, ...(q.place ? { place: q.place } : {}), ...(q.lord ? { lord: q.lord } : {}), banner: spot(l.banner), captain: spot(l.captain), yard: spot(l.yard),
        camps: l.camps.map(([x, z, a, r]) => ({ x, z, yaw: a, r })), plots: l.plots.map(([k, x, z, a, w, d]): PlotDef => ({ kind: k, x, z, yaw: a, w, d })), landmark: { kind: q.mark, ...spot(l.mark) },
      };
    }),
    ways: out.filter(home).map(way), gates: out.filter((w) => !home(w)).map(way),
    wilds: s.wilds.map(([at, kind, near, yaw = 0]): WildDef => { const [x, z, r] = LAID_SPOTS[at]; return { id: `w_${at}`, kind, near: nodeId(s.id, near), x, z, yaw, r }; }),
    wayside: s.wayside.map(([a, b, kind, k]) => ({ a: nodeId(s.id, a), b: typeof b === 'number' ? nodeId(s.id, b) : b, kind, ...(k === undefined ? {} : { s: k }) })),
  };
}
