import { cellGround, type GrowthLand, type Land } from '@frontier/shared';
import { dressCell } from '../kit/biomes/dressing.ts';
import { createBuilder, type BuildLand } from './build.ts';
import type { Workshop } from './labour.ts';
import { plantFar, plantNear, type TreesOf } from './planting.ts';

/** The benches and tools of labour.ts for one land. The worker sets one up, and so does the page. */
export function createWorkshop(land: BuildLand & Pick<Land, 'road'>, trees: TreesOf = (cx, cz) => cellGround(cx, cz).scatter): Workshop {
  const grow: GrowthLand = land;
  return {
    builder: createBuilder(land),
    cell: (cx, cz, dress) => ({ ground: cellGround(cx, cz), dress: dress ? dressCell(grow, cx, cz, trees(cx, cz)) : null }),
    near: (i, j, out) => plantNear(land, trees, i, j, out),
    far: (i, j, out) => plantFar(land, i, j, out),
  };
}
