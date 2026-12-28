import { LAID, LAID_SPOTS, LAID_WAYS, type LaidWay } from './laid.ts';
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
/** `mark`: a kind of the building kit (realm/wonders/kinds.ts) or `giant`; where, from the middle of the node, and which way it looks. */
interface Said { name: string; blurb: string; ring: NodeDef['ring']; good: Good; mark: readonly [kind: string, dx: number, dz: number, yaw: number] }
const node = (id: NodeId, s: Said): NodeDef => {
  const l = LAID[PLACE_OF[id]], [kind, dx, dz, yaw] = s.mark;
  return {
    id, name: s.name, blurb: s.blurb, x: l.x, z: l.z, r: l.r, ring: s.ring, good: s.good, banner: spot(l.banner), captain: spot(l.captain), yard: spot(l.yard),
    camps: l.camps.map(([x, z, a, r]) => ({ x, z, yaw: a, r })), plots: l.plots.map(([k, x, z, a, w, d]): PlotDef => ({ kind: k, x, z, yaw: a, w, d })), landmark: { kind, x: l.x + dx, z: l.z + dz, yaw },
  };
};
export const FRONT_NODES: readonly NodeDef[] = [
  node('n0', { name: 'Threshold', blurb: 'There is a hole in the air here, and our whole world is on the wrong side of it.', ring: 0, good: 'grain', mark: ['portal', -62, -18, 1.4] }),
  node('n1', { name: 'Gull Stair', blurb: 'They dry hides up here, where the wind does the work. One smells it before one sees it.', ring: 1, good: 'hides', mark: ['great_horns', 10, -92, 2.6] }),
  node('n2', { name: 'Red Meadow', blurb: 'It was red before we came. Nobody is going to believe that.', ring: 1, good: 'herbs', mark: ['blanket_wall', 60, 84, 3] }),
  node('n3', { name: 'The Bellows', blurb: 'Fire comes out of the ground by itself, so they never had to learn to be careful with it.', ring: 2, good: 'iron', mark: ['cold_forge', 62, 78, 3.6] }),
  node('n4', { name: 'Underbough', blurb: 'Six men went round one of the trees to see how thick it is. They were back for supper.', ring: 2, good: 'timber', mark: ['giant', 20, 118, 0] }),
  node('n5', { name: 'Longbridge', blurb: 'One bridge, and it is theirs. Whoever has it eats.', ring: 2, good: 'salt', mark: ['barge_scale', 62, 40, 1.4] }),
  node('n6', { name: 'Windgate', blurb: 'The upper gate. The wind has been trying to get through it for longer than we have.', ring: 3, good: 'stone', mark: ['north_stones', 60, -86, 3.6] }),
  node('n7', { name: 'Cold Lantern', blurb: 'There is a light in it at night. Nobody has ever seen one of them light it.', ring: 3, good: 'horn', mark: ['cape_light', 54, 70, 3.8] }),
  node('n8', { name: 'The High Seat', blurb: 'Eight warlords and one chair. That is how we knew they could be beaten.', ring: 4, good: 'iron', mark: ['stone_chair', 116, 0, -1.57] }),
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
