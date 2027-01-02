import { CELL_M, NEAR_ON, trueX, type LandCollision } from '@frontier/shared';
import { NEAR_LANDS, NEAR_M, NEAR_REST_MS, neighborHere, nearArrives, nearLeaves, onNear, metersTo } from '@frontier/shared/frontline';
import type { Zone } from '../../sim/zone.ts';
import { fetchNeighbor, readNeighbor } from '../land.ts';
import type { FrontPart } from './settle.ts';

/**
 * The neighbors of the coast on the server (docs/worldgen.md, "Land by place"): the ground of one is there as soon as anybody comes within `NEAR_M.server` of it, and is given up when nobody
 * has been near for some minutes. Whoever is put right into one (he logs in there, a griffon, a command) has it at once, for the price of one long step.
 */
const LOOK_MS = 500, AT_ONCE_M = 130;
interface Now { next: number; coming: Set<string>; seen: Map<string, number> }
const states = new WeakMap<Zone, Now>();

function renew(zone: Zone): void { onNear((there) => { (zone.collision as Partial<LandCollision>).renew?.((cx, cz) => there((cx - 1) * CELL_M, (cz - 1) * CELL_M, (cx + 2) * CELL_M, (cz + 2) * CELL_M)); }); }
/** Before anybody is put there: the ground he will stand on. */
export function bringUnder(zone: Zone, x: number, z: number): void { if (zone.front) for (const n of NEAR_LANDS) if (!neighborHere(n.id) && metersTo(n, trueX(x), z) < AT_ONCE_M) nearArrives(n.id, readNeighbor(n.id)); }

export const neighborsOfTheShore: FrontPart = {
  id: 'neighbors',
  settle(zone) { if (!NEAR_ON) return; states.set(zone, { next: 0, coming: new Set(), seen: new Map() }); renew(zone); },
  run(zone) {
    const s = states.get(zone); if (!s || zone.now < s.next) return; s.next = zone.now + LOOK_MS;
    for (const n of NEAR_LANDS) {
      let m = Infinity; for (const p of zone.players.values()) m = Math.min(m, metersTo(n, trueX(p.move.x), p.move.z));
      const here = neighborHere(n.id); if (m < NEAR_M.leave) s.seen.set(n.id, zone.now);
      if (!here && m < AT_ONCE_M) nearArrives(n.id, readNeighbor(n.id));
      else if (!here && m < NEAR_M.server && !s.coming.has(n.id)) { s.coming.add(n.id); void fetchNeighbor(n.id).then((l) => { nearArrives(n.id, l); }, (err: unknown) => { zone.faults.push({ what: `the land of ${n.name}`, e: null, err }); }).finally(() => { s.coming.delete(n.id); }); }
      else if (here && m > NEAR_M.leave && zone.now - (s.seen.get(n.id) ?? 0) > NEAR_REST_MS) nearLeaves(n.id);
    }
  },
};
