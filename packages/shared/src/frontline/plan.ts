import { LAID, LAID_SPOTS, LAID_WAYS, type LaidWay } from './laid.ts';
import type { PlaceKind } from './places/types.ts';
import type { FrontPlan, Good, NodeDef, NodeId, PlotDef, Spot, WayDef, WildDef } from './types.ts';

/**
 * The Far Shore as the war sees it: nine nodes, the ways between them, and what lies off the ways. Where things are comes out of the land
 * (laid.ts, made together with it); what they are called, what they give and what one knows them by is said here.
 */
type Place = keyof typeof LAID;
/** What a node's place on the land is called in the drawing and in `land.json`. */
export const PLACE_OF: Readonly<Record<NodeId, Place>> = { n0: 'threshold', n1: 'gullstair', n2: 'redmeadow', n3: 'bellows', n4: 'underbough', n5: 'longbridge', n6: 'windgate', n7: 'coldlantern', n8: 'highseat' };
const nodeOf = Object.fromEntries(Object.entries(PLACE_OF).map(([n, p]) => [p, n])) as Record<Place, NodeId>;

const spot = ([x, z, yaw]: readonly [number, number, number]): Spot => ({ x, z, yaw });
/** `mark`: a kind of the building kit (realm/wonders/kinds.ts), `giant` or `portal`. */
interface Said { name: string; blurb: string; ring: NodeDef['ring']; good: Good; mark: string; /** What was there before us, and who commands it. */ place?: PlaceKind; lord?: string }
const node = (id: NodeId, s: Said): NodeDef => {
  const l = LAID[PLACE_OF[id]];
  return {
    id, name: s.name, blurb: s.blurb, x: l.x, z: l.z, r: l.r, ring: s.ring, good: s.good, ...(s.place ? { place: s.place } : {}), ...(s.lord ? { lord: s.lord } : {}), banner: spot(l.banner), captain: spot(l.captain), yard: spot(l.yard),
    camps: l.camps.map(([x, z, a, r]) => ({ x, z, yaw: a, r })), plots: l.plots.map(([k, x, z, a, w, d]): PlotDef => ({ kind: k, x, z, yaw: a, w, d })), landmark: { kind: s.mark, ...spot(l.mark) },
  };
};
export const FRONT_NODES: readonly NodeDef[] = [
  node('n0', { name: 'Threshold', blurb: 'There is a hole in the air here, and our whole world is on the wrong side of it.', ring: 0, good: 'salt', mark: 'portal' }),
  node('n1', { name: 'Gull Stair', blurb: 'They watch the sea from up here. They were looking the wrong way.', ring: 1, good: 'stone', mark: 'great_horns', place: 'post', lord: 'orsk' }),
  node('n2', { name: 'Red Meadow', blurb: 'It was red before we came. Nobody is going to believe that.', ring: 1, good: 'hides', mark: 'rib_pair', place: 'village', lord: 'hekka' }),
  node('n3', { name: 'The Bellows', blurb: 'Fire comes out of the ground by itself, so they never had to learn to be careful with it.', ring: 2, good: 'iron', mark: 'stacked_hearths', place: 'works', lord: 'varruk' }),
  node('n4', { name: 'Underbough', blurb: 'Six men went round one of the trees to see how thick it is. They were back for supper.', ring: 2, good: 'timber', mark: 'giant', place: 'works', lord: 'sedge' }),
  node('n5', { name: 'Longbridge', blurb: 'One bridge, and it is theirs. Whoever has it eats.', ring: 2, good: 'grain', mark: 'barge_scale', place: 'village', lord: 'ghent' }),
  node('n6', { name: 'Windgate', blurb: 'The upper gate. The wind has been trying to get through it for longer than we have.', ring: 3, good: 'horn', mark: 'north_stones', place: 'post', lord: 'urda' }),
  node('n7', { name: 'Cold Lantern', blurb: 'There is a light in it at night. Nobody has ever seen one of them light it.', ring: 3, good: 'herbs', mark: 'cape_light', place: 'village', lord: 'lampwright' }),
  node('n8', { name: 'The High Seat', blurb: 'Eight warlords and one chair. That is how we knew they could be beaten.', ring: 4, good: 'iron', mark: 'stone_chair', place: 'town', lord: 'maugrim' }),
];

const way = (w: LaidWay): WayDef => ({ a: nodeOf[w.a], b: nodeOf[w.b], points: w.points });
export const FRONT_WAYS: readonly WayDef[] = LAID_WAYS.map(way);

const wild = (id: string, kind: WildDef['kind'], near: NodeId, at: keyof typeof LAID_SPOTS, yaw: number): WildDef => { const [x, z, r] = LAID_SPOTS[at]; return { id, kind, near, x, z, yaw, r }; };
export const FRONT_WILDS: readonly WildDef[] = [
  wild('w_grass_den', 'den', 'n5', 'den_grass', 2.4), wild('w_shoulder_den', 'den', 'n7', 'den_shoulder', -1.2), wild('w_cache', 'cache', 'n3', 'cache', 0), wild('w_ruin', 'ruin', 'n4', 'ruin', 0.6),
  wild('w_rift_strand', 'rift', 'n0', 'rift_strand', 0), wild('w_rift_grass', 'rift', 'n2', 'rift_grass', 0), wild('w_rift_bough', 'rift', 'n4', 'rift_bough', 0),
];

const door = FRONT_NODES[0]!.landmark, s0 = 13;
export const FRONT_PLAN: FrontPlan = {
  nodes: FRONT_NODES, ways: FRONT_WAYS, wilds: FRONT_WILDS,
  portal: { x: door.x, z: door.z, yaw: door.yaw },
  // Thirteen metres out of the portal, with one's back to it.
  start: { x: door.x + Math.sin(door.yaw) * s0, z: door.z + Math.cos(door.yaw) * s0, yaw: door.yaw },
};
export const frontNode = (id: NodeId): NodeDef => FRONT_NODES[Number(id[1])]!;
