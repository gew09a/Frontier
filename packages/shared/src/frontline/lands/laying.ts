import { LAID, LAID_LANDS, LAID_NARROWS, LAID_PICKETS, LAID_SPOTS, LAID_WAYS, type LaidWay } from '../laid.ts';
import type { PlaceKind } from '../places/types.ts';
import { nodeId, type Good, type LandDef, type LandId, type NarrowDef, type NodeDef, type NodeId, type PicketDef, type PlotDef, type PlotKind, type Spot, type WayDef, type WildDef } from '../types.ts';
import type { Nature } from '../wild/types.ts';

/** From the map (laid.ts, made together with the lands) to the list of one land: where things are, which roads there are and which of them leave the land comes from there; what they are called and what they give is said in the list. */
const spot = ([x, z, yaw]: readonly [number, number, number]): Spot => ({ x, z, yaw });
/** `mark`: a kind of the building kit (realm/wonders/kinds.ts), `giant` or `portal`. */
export interface Said { name: string; blurb: string; ring: NodeDef['ring']; good: Good; mark: string; /** What stood there before us (places/), and who commands it (foes.ts). */ place?: PlaceKind; lord?: string;
  /** What stands somewhere else than the map has put it, because a road runs there by now. */ moved?: Readonly<Partial<Record<'yard' | PlotKind, readonly [x: number, z: number, yaw: number]>>> }
/** Off the roads: its name, what it is, and the number of the node it lies near. `yaw`: which way it looks. `spot`: where it is and how much room it has; left out: where the map has made room for something of that name (and there the mouth of a cave knows which way it looks). `cave`: what sort of cave; left out: that of the country over it. */
export type WildSaid = readonly [at: string, kind: WildDef['kind'], near: number, yaw?: number, spot?: readonly [x: number, z: number, r: number], cave?: Nature];
/** Which number a place on the map has, and in which land. */
const NODE_OF = new Map<string, NodeId>(Object.entries(LAID_LANDS).flatMap(([land, places]) => places.map((p, i) => [p, nodeId(land, i)] as const)));

export interface LandSaid extends Omit<LandDef, 'nodes' | 'ways' | 'gates' | 'wilds' | 'wayside' | 'pickets' | 'narrows'> {
  /** In the order of their numbers, one for every place of this land on the map. */ nodes: readonly Said[]; wilds: readonly WildSaid[];
  /** Halfway along a road, by the numbers of its ends, stands one thing from before the war that one remembers it by; for a gate the other end is its whole id. */ wayside: readonly (readonly [a: number, b: number | NodeId, kind: string, s?: number])[];
}
/** `seedOf`: what the layouts and the people's names of a node are drawn from. Only the first land has words of its own, all others take the id. */
export function land(s: LandSaid, seedOf: (n: number) => string = (n) => nodeId(s.id, n)): LandDef {
  const places: readonly (keyof typeof LAID)[] = LAID_LANDS[s.id as keyof typeof LAID_LANDS], mine = (id: LandId, w: LaidWay): boolean => NODE_OF.get(w.a)!.startsWith(`${id}.`), home = (w: LaidWay): boolean => NODE_OF.get(w.b)!.startsWith(`${s.id}.`);
  if (places?.length !== s.nodes.length) throw new Error(`${s.id}: ${s.nodes.length} nodes in its list, ${places?.length ?? 0} on the map`);
  const way = (w: LaidWay): WayDef => ({ a: NODE_OF.get(w.a)!, b: NODE_OF.get(w.b)!, points: w.points, ...(w.paved ? { paved: true } : {}) }), out = LAID_WAYS.filter((w) => mine(s.id, w));
  const open = LAID_NARROWS.filter((q) => s.countries.some((c) => c.id === q.between[0]));
  const posts = LAID_PICKETS.filter((p) => NODE_OF.get(p.near)!.startsWith(`${s.id}.`));
  return {
    ...s,
    nodes: s.nodes.map((q, n): NodeDef => {
      const l = LAID[places[n]!];
      return {
        id: nodeId(s.id, n), seed: seedOf(n), name: q.name, blurb: q.blurb, x: l.x, z: l.z, r: l.r, ring: q.ring, good: q.good, ...(q.place ? { place: q.place } : {}), ...(q.lord ? { lord: q.lord } : {}), banner: spot(l.banner), captain: spot(l.captain), yard: spot(q.moved?.yard ?? l.yard), ground: l.ground,
        camps: l.camps.map(([x, z, a, r]) => ({ x, z, yaw: a, r })), plots: l.plots.map(([k, x, z, a, w, d]): PlotDef => ({ kind: k, ...spot(q.moved?.[k] ?? [x, z, a]), w, d })), landmark: { kind: q.mark, ...spot(l.mark) },
      };
    }),
    ways: out.filter(home).map(way), gates: out.filter((w) => !home(w)).map(way),
    wilds: s.wilds.map(([at, kind, near, yaw = 0, own, cave]): WildDef => { const spot: readonly [x: number, z: number, r: number, yaw?: number] | undefined = own ?? LAID_SPOTS[at as keyof typeof LAID_SPOTS]; if (!spot) throw new Error(`${s.id}: nobody has said where ${at} is`); const [x, z, r, out] = spot; return { id: `w_${at}`, kind, near: nodeId(s.id, near), x, z, yaw: out ?? yaw, r, ...(cave ? { cave } : {}) }; }),
    wayside: s.wayside.map(([a, b, kind, k]) => ({ a: nodeId(s.id, a), b: typeof b === 'number' ? nodeId(s.id, b) : b, kind, ...(k === undefined ? {} : { s: k }) })),
    ...(posts.length ? { pickets: posts.map((p, n): PicketDef => ({ id: `p_${n}`, x: p.x, z: p.z, yaw: p.yaw, r: p.r, near: NODE_OF.get(p.near)!, ...(p.way ? { way: [NODE_OF.get(p.way[0])!, NODE_OF.get(p.way[1])!] as const } : {}) })) } : {}),
    ...(open.length ? { narrows: open.map(({ id, a, b, between, way: w }): NarrowDef => ({ id, a: { x: a[0], z: a[1] }, b: { x: b[0], z: b[1] }, between, ...(w ? { way: [NODE_OF.get(w[0])!, NODE_OF.get(w[1])!] as const } : {}) })) } : {}),
  };
}
