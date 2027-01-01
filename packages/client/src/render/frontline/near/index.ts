import type { NearId } from '@frontier/shared';
import { NEAR_LANDS, neighborHere, onNear } from '@frontier/shared/frontline';
import { marvels, type Marvel } from '../../env/continent/marvels.ts';

/** What the neighbor zones have of their own to look at (shared/frontline/near/sights), each in a file of its own, fetched when its ground has come and put away when that goes. */
const PAINTERS: Partial<Record<NearId, () => Promise<{ scene(): Marvel }>>> = { moors: () => import('./moors.ts'), eastwood: () => import('./eastwood.ts') };
export function showNear(): void {
  const shown = new Set<string>();
  const look = (): void => { for (const { id } of NEAR_LANDS) { const make = PAINTERS[id as NearId], here = neighborHere(id); if (!make || here === shown.has(id)) continue; if (here) { shown.add(id); void make().then((m) => { if (shown.has(id)) marvels.add(m.scene()); }); } else { shown.delete(id); marvels.remove(`near-${id}`); } } };
  onNear(look); look();
}
