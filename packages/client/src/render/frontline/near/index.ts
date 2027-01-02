import type { NearId } from '@frontier/shared';
import { forestYards, moorYards, NEAR_LANDS, neighborHere, onNear } from '@frontier/shared/frontline';
import { structureFeed } from '../../env/continent/feed.ts';
import { marvels, type Marvel } from '../../env/continent/marvels.ts';

/** What the neighbor zones have of their own to look at (shared/frontline/near/sights), each in a file of its own, fetched when its ground has come and put away when that goes. */
const PAINTERS: Partial<Record<NearId, () => Promise<{ scene(): Marvel }>>> = { moors: () => import('./moors.ts'), eastwood: () => import('./eastwood.ts'), forest: () => import('./forest.ts') };
/** Whose ground lets one see it over the mountains: the crowns of the forest are there as soon as one of its neighbors is. */
const SEEN_FROM: Partial<Record<NearId, readonly NearId[]>> = { forest: ['eastwood', 'southcape'] };
export function showNear(): void {
  if (NEAR_LANDS.length === 0) return;
  // Said before anything is drawn: whoever tells the picture later has all of it looked through again.
  const yards = [...moorYards(), ...forestYards()].map((y) => ({ ...y, grade: 0.35 })); structureFeed.add({ id: 'near trodden', structures: () => [], yards: () => yards });
  const shown = new Set<string>();
  const look = (): void => { for (const { id } of NEAR_LANDS) { const make = PAINTERS[id as NearId], here = neighborHere(id) || (SEEN_FROM[id as NearId]?.some(neighborHere) ?? false); if (!make || here === shown.has(id)) continue; if (here) { shown.add(id); void make().then((m) => { if (shown.has(id)) marvels.add(m.scene()); }); } else { shown.delete(id); marvels.remove(`near-${id}`); } } };
  onNear(look); look();
}
