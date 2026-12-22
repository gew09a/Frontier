import { AREAS, NODES, TOWN, VALE_SPAWN, nodePoints, type ZoneId } from '@frontier/shared';
import { createNpc, type Journey } from '../sim/entities.ts';
import { addEntity, type Zone } from '../sim/zone.ts';

/** Ways from one zone to another: waystones, and the coach between Larkwell's road and Dawnhold. */

const YARD = 'Proving Field', VALE = 'Larkwell';
/** Beside Carter Bram, where the coach from Dawnhold stops. */
const COACH_STOP = { x: AREAS.dawnroad.x - 9, z: AREAS.dawnroad.z + 1.5, yaw: -Math.PI / 2 };

function stone(zone: Zone, x: number, z: number, name: string, to: Journey, body?: string): number {
  // Stands exactly on the waystone building, so it must not be pushed out of its collider.
  const e = createNpc(zone.nextId(), 'waystone', name, zone.living ? 'dawnhold' : null, x, z, 0.4, zone.collision, { to, ...(body ? { body } : {}) });
  e.radius = body ? 0.5 : 0.9;
  addEntity(zone, e);
  return e.id;
}

/** Dawnhold's stands wherever the town is rebuilt, so the townsfolk bring it along. */
export function stonesOfDawnhold(zone: Zone): number[] {
  const { x, z } = NODES.dawnhold, { respawn } = nodePoints('dawnhold');
  return [
    stone(zone, x, z, `Waystone to the ${YARD}`, { zone: 'sandbox', at: null, prompt: `Travel to the ${YARD}` }),
    stone(zone, respawn.x - 3.6, respawn.z + 1.2, 'Carter Edda', { zone: 'briarvale', at: COACH_STOP, prompt: 'Take the coach to Briarvale' }, 'folk_carter'),
  ];
}

/** The rest of them, once all zones are there. A stone to a zone that is not loaded is not put up. */
export function addStones(zones: ReadonlyMap<string, Zone>): void {
  const yard = zones.get('sandbox'), vale = zones.get('briarvale'), frontier = zones.get('frontier');
  if (yard && (vale || frontier)) {
    const { x, z } = yard.def.spawn;
    if (vale) stone(yard, x + 3.4, z + 0.8, `Waystone to ${VALE}`, { zone: 'briarvale', at: null, prompt: `Travel to ${VALE}` });
    if (frontier) stone(yard, x - 3.4, z + 0.8, 'Waystone to Dawnhold', { zone: 'frontier', at: null, prompt: 'Travel to Dawnhold' });
  }
  if (!vale) return;
  vale.travel = frontier !== undefined;
  if (yard) stone(vale, TOWN.x - 9.5, TOWN.z + 15.5, `Waystone to the ${YARD}`, { zone: 'sandbox', at: null, prompt: `Travel to the ${YARD}` });
  stone(vale, AREAS.northwatch.x - 2.4, AREAS.northwatch.z + 9, `Waystone to ${VALE}`, { zone: 'briarvale', at: VALE_SPAWN, prompt: `Travel to ${VALE}` });
}
