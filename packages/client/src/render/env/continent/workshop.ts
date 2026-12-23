import { cellGround, planOf, type Land } from '@frontier/shared';
import { chartSteps } from '../../../ui/map/land/chart.ts';
import { dressCell } from '../kit/biomes/dressing.ts';
import { createBuilder } from './build.ts';
import type { Workshop } from './labour.ts';
import { plantFar, plantNear, type TreesOf } from './planting.ts';

/** The benches and tools of labour.ts for one land. The worker sets one up, and so does the page. */
export function createWorkshop(land: Land, trees: TreesOf = (cx, cz) => cellGround(cx, cz).scatter): Workshop {
  return {
    builder: createBuilder(land),
    cell: (cx, cz, dress) => ({ ground: cellGround(cx, cz), dress: dress ? dressCell(land, cx, cz, trees(cx, cz)) : null }),
    near: (i, j, out) => plantNear(land, trees, i, j, out),
    far: (i, j, out) => plantFar(land, i, j, out),
    chart: (o) => chartSteps(land, o),
    plan(region) { const p = planOf(region); if (!p) return { plan: null }; const { book: _, ...plan } = p; return { plan }; },
  };
}
