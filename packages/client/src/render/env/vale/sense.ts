import { BRIARVALE, areaAt, BROOK, BROOK_HALF, FOOTPRINTS, LAKE, VALE_BOUNDS as B, VALE_ROADS, VALE_STRUCTURES, WATER_Y, brookAt, courses, doorsToRoads, gatesInWalls, inRoads, isHouse, clips, lonePieces, valeStanding, throughFloors, lakeAt, onGround, onWater, valeHeight, valeLand, valeRoadDistance, type Drawn, type Ground, type Model, type StructureKind, type Trouble } from '@frontier/shared';
import { finish } from '../../../steps.ts';
import { KIT, type KitId } from '../kit/structures.ts';
import { DEEP_M, hasBase } from '../kit/base.ts';
import { propGeometry } from '../kit/prop.ts';
import { valeSteps } from './index.ts';

/** What stands on roots. */
const TREE = /^(tree|pine|deadtree|oak|beech|fir|snag|birch|willow|webtree|spruce|larch|chestnut|mossoak|fieldelm|poplar|rowan|appletree|burnttree|stump)$/;
const models = new Map<string, Model>();
/** The near model of a kind, as plain numbers. */
export function modelOf(key: string): Model {
  let m = models.get(key); if (m) return m;
  const i = key.lastIndexOf(':'), g = propGeometry(KIT[key.slice(0, i) as KitId].build(Number(key.slice(i + 1)), 0));
  // Earth that has gathered round a trunk is ground, not a thing (Paint.foot above 1); and up to the hip a tree is roots, which go round and under whatever is there.
  const kind = key.slice(0, i), tree = TREE.test(kind), all = g.index!.array, fx = g.getAttribute('aFx'), at = g.getAttribute('position'), f: number[] = [];
  for (let t = 0; t < all.length; t += 3) { const v = [all[t]!, all[t + 1]!, all[t + 2]!]; /* Its base is for a hillside, under the ground. */ if (v.some((q) => at.getY(q) < 0.02 - DEEP_M && at.getY(q) > - DEEP_M - 0.02) && hasBase(kind)) continue; if (v.every((q) => fx.getZ(q) > 1.001) || (tree && v.every((q) => at.getY(q) < 1))) continue; f.push(...v); }
  const used = new Set(f), from = at.array, p: number[] = [], to = new Map<number, number>(); for (const i of used) { to.set(i, p.length / 3); p.push(from[i * 3]!, from[i * 3 + 1]!, from[i * 3 + 2]!); }
  models.set(key, m = { p, f: f.map((i) => to.get(i)!) }); return m;
}
/** Everything one sees in Briarvale that is not land, grass, water or alive. */
export function valeDrawn(): Drawn[] {
  return [...finish(valeSteps(BRIARVALE)).standing].map((it) => {
    const kind = it.key.slice(0, it.key.lastIndexOf(':')), own = kind.replace(/_open$/, '') as StructureKind, f = isHouse(kind) && own in FOOTPRINTS ? FOOTPRINTS[own] : null;
    return { kind, x: it.x, y: it.y, z: it.z, yaw: it.yaw, right: it.right ?? 0, front: it.front ?? 0, stiff: it.stiff === true, based: hasBase(kind), sx: it.sx, sy: it.sy, sz: it.sz, model: modelOf(it.key), ...(f?.k === 'box' ? { solid: [f.hx * it.sx, f.hz * it.sz, Math.min(f.h, 2.6)] as const } : {}) };
  });
}
export const valeGroundSense: Ground = {
  height: valeLand, walk: valeHeight, road: valeRoadDistance,
  water(x, z) { const lake = lakeAt(x, z) < 1.3 && valeLand(x, z) < WATER_Y ? WATER_Y : null, b = brookAt(x, z); return b.d < BROOK_HALF && b.y > valeLand(x, z) ? Math.max(b.y, lake ?? -Infinity) : lake; },
};
const lakeHere = (x: number, z: number): number | null => (lakeAt(x, z) < 1.3 && valeLand(x, z) < WATER_Y ? WATER_Y : null);
/** Everything in Briarvale that makes no sense. */
export const valeTroubles = (list: readonly Drawn[] = valeDrawn()): Trouble[] => [
  ...lonePieces(valeStanding()).map((s): Trouble => ({ rule: 'stub', what: s.kind, x: s.x, z: s.z, much: 1, say: 'fences nothing: a single piece' })),
  ...inRoads(list, valeGroundSense), ...doorsToRoads(list, valeGroundSense), ...gatesInWalls(list, VALE_ROADS), ...clips(list), ...throughFloors(list), ...onGround(list, valeGroundSense), /* What the lake has given back lies on the far shore. */ ...onWater(list, valeGroundSense, (d) => areaAt(d.x, d.z) === 'farshore' && /raft|boat/.test(d.kind)),
  ...courses([{ name: 'the Lark', points: BROOK, half: BROOK_HALF }], valeGroundSense, { spring: (x, z) => VALE_STRUCTURES.some((s) => s.kind === 'spring_head' && Math.hypot(s.x - x, s.z - z) < 4), still: lakeHere, into: LAKE, edge: (x, z) => x < B.minX + 2 || x > B.maxX - 2 || z < B.minZ + 2 || z > B.maxZ - 2 }),
];
