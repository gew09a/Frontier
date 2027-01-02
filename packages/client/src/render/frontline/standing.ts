import { FRONT_HOME, FRONT_PLAN, HAUNTS, frontCell, inHaunt, jobEarth } from '@frontier/shared/frontline';
import { structureFeed } from '../env/continent/feed.ts';
import { showNear } from './near/index.ts';
import { showCapes } from './capes/index.ts';
import { marvels } from '../env/continent/marvels.ts';

/** What stands on the Far Shore for good (shared/frontline/install.ts), for the picture; its walls and clearings come with the land. */
export function showStanding(): void {
  showNear();
  const home = FRONT_HOME.banner, yards = [{ x: home.x, z: home.z, r: 20, grade: 0.4 }, { x: FRONT_PLAN.portal.x, z: FRONT_PLAN.portal.z, r: 12, grade: 0.4 }, ...HAUNTS.filter((h) => h.worn).flatMap((h) => h.clears.map((c) => ({ ...inHaunt(h, c), r: c[2] * 0.86, grade: 0.35 }))), ...jobEarth().map((q) => ({ ...q, grade: 0.34 }))];
  structureFeed.add({ id: 'front standing', structures: (cx, cz) => frontCell(cx, cz).structures, clears: (cx, cz) => frontCell(cx, cz).clears, yards: () => yards }); showCapes();
}
