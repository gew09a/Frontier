import { contSites, nameSites, placeWaystone, raiseSites, setCellSource } from '../continent/index.ts';
import { findCell } from '../finds/pieces.ts';
import { structureColliders } from '../frontier/layout.ts';
import { BOOKS } from './books.ts';
import { realmCell } from './cell.ts';
import { planOf } from './plan.ts';

/** What stands in a cell, for feet and for eyes. Loading this module is all it takes. */
setCellSource((cx, cz) => {
  const c = realmCell(cx, cz), f = findCell(cx, cz), { clearings } = f;
  return { scatter: clearings.length ? c.scatter.filter((t) => !clearings.some((n) => (n.x - t.x) ** 2 + (n.z - t.z) ** 2 < (n.r + t.r) ** 2)) : c.scatter, colliders: structureColliders(f.structures.length ? [...c.structures, ...f.structures] : c.structures) };
});
// A hub's name is the name of the place it stands on. Half a mile south of a town is not that town.
nameSites(Object.fromEntries(BOOKS.flatMap((b) => Object.values(b.draft.hubs).filter((h) => !h.at.dir && !h.at.toward).map((h) => [h.at.by, h.name]))));

let done: unknown = null;
/** Works out every region that is written, and puts the waystones where the hubs have room for them. Once the land is there, before anybody sets foot on it. */
export function settleRealm(): void {
  if (done === contSites()) return;
  done = contSites();
  const plans = BOOKS.map((b) => planOf(b.id)!);
  raiseSites(plans.flatMap((p) => p.sites));
  for (const p of plans) for (const [site, at] of Object.entries(p.stones)) {
    placeWaystone(site, at);
    const hub = [...p.places.values()].find((h) => h.hub && Math.hypot(h.hub.stone.x - at.x, h.hub.stone.z - at.z) < 0.1);
    if (hub) nameSites({ [site]: hub.row.name });
  }
}
