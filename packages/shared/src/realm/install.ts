import { hypot, sq } from '../exact.ts';
import { contHeight, contSites, forgetCells, nameSites, placeWaystone, raiseSites, setCellSource } from '../continent/index.ts';
import { findCell } from '../finds/pieces.ts';
import { BOOKS } from './books.ts';
import { realmCell } from './cell.ts';
import { openHomes, solidOf } from './homes.ts';
import { createLocator, planOf } from './plan.ts';
import type { RegionId } from '../continent/api.ts';
import type { Structure } from '../frontier/layout.ts';
import type { TownStage } from '../town/types.ts';
import { growing, hubOfTown, townOf } from './builtTown.ts';
import { hashString } from '../rng.ts';
import type { HubPlan } from './hubs.ts';
import { clearOfWonders, openWonders } from './wonders.ts';
import { clearOfGiants, giantColliders, openGiants } from './giants/index.ts';
import { openTownscapes, townPieces, townTrees } from './townscape.ts';

/** What stands in a cell, for feet and for eyes. Loading this module is all it takes. */
setCellSource((cx, cz) => {
  const c = realmCell(cx, cz), f = findCell(cx, cz), { clearings } = f, town = townPieces(cx, cz), planted = townTrees(cx, cz), more = town.length + f.structures.length > 0;
  let scatter = clearings.length ? c.scatter.filter((t) => !clearings.some((n) => sq(n.x - t.x) + sq(n.z - t.z) < sq(n.r + t.r))) : c.scatter;
  // What grew there by itself makes way for a bed, a bench or a tree that somebody has planted.
  if (town.length + planted.length > 0) scatter = [...scatter.filter((t) => ![...town, ...planted].some((n) => sq(n.x - t.x) + sq(n.z - t.z) < sq(t.r + 2.4))), ...planted];
  scatter = clearOfGiants(clearOfWonders(scatter, cx, cz), cx, cz);
  const walls = solidOf(more ? [...c.structures, ...f.structures, ...town] : c.structures), legs = giantColliders(cx, cz);
  return { scatter, colliders: legs.length ? [...walls, ...legs] : walls };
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
  openWonders(plans);
  openGiants(contHeight, plans);
  openHomes(plans);
  openTownscapes();
  for (const p of plans) for (const [site, at] of Object.entries(p.stones)) {
    placeWaystone(site, at);
    const hub = [...p.places.values()].find((h) => h.hub && hypot(h.hub.stone.x - at.x, h.hub.stone.z - at.z) < 0.1);
    if (hub) nameSites({ [site]: hub.row.name });
  }
}

/** The same town at another stage of its life, for pictures: `most` is what it may become. Not for a running game. */
export function showStage(id: string, stage: TownStage, most: TownStage): HubPlan {
  const region = id.split(':')[0]!, plan = planOf(region as RegionId)!, place = plan.places.get(id)! as { hub: HubPlan }, h = plan.book.draft.hubs[id.slice(region.length + 1)]!, old = new Set(place.hub.structures), at = place.hub.town ?? createLocator(plan.book, () => {}).find(h.at), site = { ...contSites()[0]!, id, x: at.x, z: at.z, yaw: place.hub.town?.yaw ?? (hashString(id) % 628) / 100 };
  // At the stage it has, with everything its author has asked for.
  const own = { camp: 2, village: 4, town: 5, city: 6 }[h.kind] === stage && most === stage, hub = hubOfTown(id, h, site, own ? {} : { stage, most, wanted: growing(most), wall: stage >= 6 ? 'stone_wall' : stage === 5 ? 'palisade' : null }), open = plan as { structures: readonly Structure[]; clearings: readonly { x: number; z: number; r: number }[] };
  open.structures = [...plan.structures.filter((s) => !old.has(s)), ...hub.structures]; open.clearings = [...plan.clearings, ...hub.lanes.map((l) => ({ x: l.x, z: l.z, r: l.r + 2 })), ...townOf(hub)!.strips.flatMap((q) => q.points.map((p) => ({ x: p.x, z: p.z, r: q.half + 2.4 }))), ...townOf(hub)!.plots.map((p) => ({ x: (p.quad[0].x + p.quad[2].x) / 2, z: (p.quad[0].z + p.quad[2].z) / 2, r: hypot(p.w, p.d) / 2 + 1 }))]; place.hub = hub;
  const plans = BOOKS.map((b) => planOf(b.id)!); openHomes(plans); openTownscapes(); forgetCells(); return hub;
}
