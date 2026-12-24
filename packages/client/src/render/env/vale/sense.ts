import { BRIARVALE, BROOK, BROOK_HALF, VALE_BOUNDS as B, VALE_ROADS, VALE_STRUCTURES, WATER_Y, brookAt, courses, doorsToRoads, gatesInWalls, inRoads, lakeAt, onWater, valeHeight, valeLand, valeRoadDistance, type Drawn, type Ground, type Model, type Trouble } from '@frontier/shared';
import { finish } from '../../../steps.ts';
import { KIT, type KitId } from '../kit/structures.ts';
import { propGeometry } from '../kit/prop.ts';
import { valeSteps } from './index.ts';

const models = new Map<string, Model>();
/** The near model of a kind, as plain numbers. */
export function modelOf(key: string): Model {
  let m = models.get(key); if (m) return m;
  const i = key.lastIndexOf(':'), g = propGeometry(KIT[key.slice(0, i) as KitId].build(Number(key.slice(i + 1)), 0));
  models.set(key, m = { p: g.getAttribute('position').array, f: g.index!.array }); return m;
}
/** Everything one sees in Briarvale that is not land, grass, water or alive. */
export function valeDrawn(): Drawn[] {
  return [...finish(valeSteps(BRIARVALE)).standing].map((it) => ({ kind: it.key.slice(0, it.key.lastIndexOf(':')), x: it.x, y: it.y, z: it.z, yaw: it.yaw, sx: it.sx, sy: it.sy, sz: it.sz, model: modelOf(it.key) }));
}
export const valeGroundSense: Ground = {
  height: valeLand, walk: valeHeight, road: valeRoadDistance,
  water(x, z) { const lake = lakeAt(x, z) < 1.3 && valeLand(x, z) < WATER_Y ? WATER_Y : null, b = brookAt(x, z); return b.d < BROOK_HALF && b.y > valeLand(x, z) ? Math.max(b.y, lake ?? -Infinity) : lake; },
};
const lakeHere = (x: number, z: number): number | null => (lakeAt(x, z) < 1.3 && valeLand(x, z) < WATER_Y ? WATER_Y : null);
/** Everything in Briarvale that makes no sense. */
export const valeTroubles = (list: readonly Drawn[] = valeDrawn()): Trouble[] => [
  ...inRoads(list, valeGroundSense), ...doorsToRoads(list, valeGroundSense), ...gatesInWalls(list, VALE_ROADS), ...onWater(list, valeGroundSense),
  ...courses([{ name: 'the Lark', points: BROOK, half: BROOK_HALF }], valeGroundSense, { spring: (x, z) => VALE_STRUCTURES.some((s) => s.kind === 'spring_head' && Math.hypot(s.x - x, s.z - z) < 4), still: lakeHere, edge: (x, z) => x < B.minX + 2 || x > B.maxX - 2 || z < B.minZ + 2 || z > B.maxZ - 2 }),
];
