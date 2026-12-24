import { builtOver, cellGround, clearOfWonders, findCell, insideHouse, townPieces, type Land } from '@frontier/shared';
import { chartSteps } from '../../../ui/map/land/chart.ts';
import { dressCell } from '../kit/biomes/dressing.ts';
import { createBuilder } from './build.ts';
import { hedgeCell } from './hedges.ts';
import type { Workshop } from './labour.ts';
import { thicketCell } from './thickets.ts';
import { plantFar, plantNear, type TreesOf } from './planting.ts';

/** Bushes and flowers make way for what somebody has left there, or nobody would ever see it. */
function clearOfFinds<T extends { x: number; z: number }>(list: readonly T[], cx: number, cz: number): readonly T[] { const { clearings } = findCell(cx, cz); return clearings.length ? list.filter((p) => !clearings.some((c) => (c.x - p.x) ** 2 + (c.z - p.z) ** 2 < (c.r + 0.5) ** 2)) : list; }
/** No bush grows through a floor, and no stone lies in a bed of beans. */
function clearOfTowns<T extends { x: number; z: number }>(list: readonly T[], cx: number, cz: number): readonly T[] { const town = townPieces(cx, cz); return clearOfWonders(list, cx, cz).filter((p) => !builtOver(p.x, p.z) && !insideHouse(p.x, p.z, 1.3) && !town.some((s) => (s.x - p.x) ** 2 + (s.z - p.z) ** 2 < 3.6)); }
/** The benches and tools of labour.ts for one land. The worker sets one up, and so does the page. */
export function createWorkshop(land: Land, trees: TreesOf = (cx, cz) => cellGround(cx, cz).scatter): Workshop {
  return {
    builder: createBuilder(land),
    cell: (cx, cz, dress) => ({ ground: cellGround(cx, cz), dress: dress ? [...clearOfTowns(clearOfFinds(dressCell(land, cx, cz, trees(cx, cz)), cx, cz), cx, cz), ...clearOfWonders(hedgeCell(land, cx, cz), cx, cz).filter((p) => !builtOver(p.x, p.z)), ...clearOfTowns(thicketCell(land, cx, cz, trees), cx, cz)] : null }),
    near: (i, j, out) => plantNear(land, trees, i, j, out),
    far: (i, j, out) => plantFar(land, i, j, out),
    chart: (o) => chartSteps(land, o),
  };
}
