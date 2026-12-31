import { AT_HOME, CAVES, behind, beside, builtOver, cellGround, contHeight, clearOfWonders, findCell, insideHouse, layTown, planOf, townOf, townPieces, wornIn, type Land, type Mouth, type RegionId } from '@frontier/shared';
import { roundSteps } from '../../../ui/atlas/round.ts';
import { chartSteps } from '../../../ui/map/land/chart.ts';
import { dressCell } from '../kit/biomes/dressing.ts';
import { bankCell, cooled, footCell, roadsideCell, warm } from './banks.ts';
import { createBuilder } from './build.ts';
import { hedgeCell } from './hedges.ts';
import { trailCell } from './trails.ts';
import type { Workshop } from './labour.ts';
import { skirtCell } from './skirts.ts';
import { campCell, edgeCell, vergeCell } from './strewn.ts';
import { thicketCell } from './thickets.ts';
import { plantFar, plantNear, type TreesOf } from './planting.ts';
import { wearOf } from './wear.ts';

/** Bushes and flowers make way for what somebody has left there, or nobody would ever see it. */
function clearOfFinds<T extends { x: number; z: number }>(list: readonly T[], cx: number, cz: number): readonly T[] { const { clearings } = findCell(cx, cz); return clearings.length ? list.filter((p) => !clearings.some((c) => (c.x - p.x) ** 2 + (c.z - p.z) ** 2 < (c.r + 0.5) ** 2)) : list; }
/** No bush grows through a floor, and no stone lies in a bed of beans. */
function clearOfTowns<T extends { x: number; z: number }>(list: readonly T[], cx: number, cz: number): readonly T[] { const town = townPieces(cx, cz); return clearOfWonders(list, cx, cz).filter((p) => !builtOver(p.x, p.z) && !insideHouse(p.x, p.z, 1.3) && !town.some((s) => (s.x - p.x) ** 2 + (s.z - p.z) ** 2 < 3.6)); }
/** What leans on a wall stands nearer to a house than anything that grows. */
function clearOfStreets<T extends { x: number; z: number }>(list: readonly T[], cx: number, cz: number): readonly T[] { return clearOfWonders(list, cx, cz).filter((p) => !builtOver(p.x, p.z) && !insideHouse(p.x, p.z, 0)); }
let mouths: readonly Mouth[] | null = null;
/** Nor does anything hang in the air where the hill is cut open, or stand in the way of whoever goes in. */
function clearOfCaves<T extends { x: number; z: number }>(list: T[]): T[] {
  mouths ??= CAVES.filter((c) => c.zone === 'continent').flatMap((c) => c.plan(contHeight).mouths.filter((m) => m.from === 0));
  return list.some((p) => mouths!.some((m) => Math.abs(m.x - p.x) < 9 && Math.abs(m.z - p.z) < 9)) ? list.filter((p) => !mouths!.some((m) => { const b = behind(m, p.x, p.z); return b > -4 && b < 4 && Math.abs(beside(m, p.x, p.z)) < m.half + 1.4; })) : list;
}
/** Feet have kept a track free of stones and flowers: whoever walks it finds nothing in the middle. At its rim they may lie. */
function clearOfTracks<T extends { x: number; z: number; s: number }>(list: readonly T[], cx: number, cz: number): readonly T[] { const worn = wornIn(cx, cz); return worn.length ? list.filter((p) => !worn.some((w) => (w.x - p.x) ** 2 + (w.z - p.z) ** 2 < (w.r * 0.8 + p.s * 0.6) ** 2)) : list; }
/** The benches and tools of labour.ts for one land. The worker sets one up, and so does the page. */
export function createWorkshop(land: Land, trees: TreesOf = (cx, cz) => cellGround(cx, cz).scatter): Workshop {
  return {
    builder: createBuilder(land),
    cell: (cx, cz, dress) => ({ ground: cellGround(cx, cz), hot: warm(land, trees(cx, cz)), dress: dress ? clearOfCaves([...cooled(land, clearOfTracks(clearOfTowns(clearOfFinds(dressCell(land, cx, cz, trees(cx, cz)), cx, cz), cx, cz), cx, cz)), ...clearOfTowns(clearOfWonders([...bankCell(land, cx, cz), ...footCell(land, cx, cz), ...roadsideCell(land, cx, cz), ...trailCell(land, cx, cz)], cx, cz), cx, cz), ...clearOfWonders(hedgeCell(land, cx, cz), cx, cz).filter((p) => !builtOver(p.x, p.z)), ...clearOfTowns(thicketCell(land, cx, cz, trees), cx, cz), ...clearOfStreets([...skirtCell(land, cx, cz, trees), ...vergeCell(land, cx, cz)], cx, cz), ...clearOfTowns([...campCell(land, cx, cz, trees), ...edgeCell(land, cx, cz, trees)], cx, cz)]) : null }),
    *town(id) { const { hub } = planOf(id.split(':')[0] as RegionId)!.places.get(id)!, steps = layTown(hub!); if (steps) while (!steps.next().done) yield 0.5; return townOf(hub!)!; },
    wear: (o, out) => wearOf(land, trees, o, out),
    near: (i, j, out) => plantNear(land, trees, i, j, out),
    far: (i, j, out) => plantFar(land, i, j, out),
    chart: (o) => (AT_HOME || o.whole ? chartSteps : roundSteps)(land, o),
  };
}
