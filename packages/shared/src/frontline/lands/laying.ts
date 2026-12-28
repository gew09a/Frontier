import { nodeId, type Good, type LandId, type NodeDef, type PlotDef, type Spot, type WayDef, type WaysideDef, type WildDef } from '../types.ts';
import type { Laid, LaidWay } from '../laid.ts';
import type { PlaceKind } from '../places/types.ts';

/** From the map (laid.ts, made together with the land) to the list of a land: where things are comes from there, what they are called and what they give is said beside it. */
const spot = ([x, z, yaw]: readonly [number, number, number]): Spot => ({ x, z, yaw });
/** `mark`: a kind of the building kit (realm/wonders/kinds.ts), `giant` or `portal`. */
export interface Said { name: string; blurb: string; ring: NodeDef['ring']; good: Good; mark: string; /** What stood there before us (places/), and who commands it (foes.ts). */ place?: PlaceKind; lord?: string }
/** The desk one writes a land at. `laid`: its places on the map by their names there; `seeds`: only the first land has words of its own for what its layouts are drawn from, all others take the id. */
export function laying<P extends string>(land: LandId, laid: Readonly<Record<P, Laid>>, seedOf: (n: number) => string = (n) => nodeId(land, n)): {
  node(n: number, place: P, s: Said): NodeDef;
  ways(places: readonly P[], all: readonly LaidWay[]): readonly WayDef[];
  wild(id: string, kind: WildDef['kind'], near: number, at: readonly [x: number, z: number, r: number], yaw: number): WildDef;
  wayside(list: readonly (readonly [a: number, b: number, kind: string, s?: number])[]): readonly WaysideDef[];
} {
  return {
    node(n, place, s) {
      const l = laid[place];
      return {
        id: nodeId(land, n), seed: seedOf(n), name: s.name, blurb: s.blurb, x: l.x, z: l.z, r: l.r, ring: s.ring, good: s.good, ...(s.place ? { place: s.place } : {}), ...(s.lord ? { lord: s.lord } : {}), banner: spot(l.banner), captain: spot(l.captain), yard: spot(l.yard),
        camps: l.camps.map(([x, z, a, r]) => ({ x, z, yaw: a, r })), plots: l.plots.map(([k, x, z, a, w, d]): PlotDef => ({ kind: k, x, z, yaw: a, w, d })), landmark: { kind: s.mark, ...spot(l.mark) },
      };
    },
    ways: (places, all) => all.flatMap((w) => { const a = places.indexOf(w.a as string as P), b = places.indexOf(w.b as string as P); return a < 0 || b < 0 ? [] : [{ a: nodeId(land, a), b: nodeId(land, b), points: w.points }]; }),
    wild: (id, kind, near, [x, z, r], yaw) => ({ id, kind, near: nodeId(land, near), x, z, yaw, r }),
    wayside: (list) => list.map(([a, b, kind, s]) => ({ a: nodeId(land, a), b: nodeId(land, b), kind, ...(s === undefined ? {} : { s }) })),
  };
}
