import { DUNGEONS, dungeonDoors, type DungeonId } from '@frontier/shared';
import { createNpc } from '../../sim/entities.ts';
import { addEntity, type Zone } from '../../sim/zone.ts';

/** Every dungeon has a door in the open country, at its site. A door works like a waystone that leads inside. */
export function addEntrances(zones: ReadonlyMap<string, Zone>): void {
  const land = zones.get('continent');
  if (!land) return;
  for (const d of dungeonDoors()) {
    const def = DUNGEONS[d.id];
    land.land?.put(d.key, d.built);
    const e = createNpc(land.nextId(), 'waystone', def.name, null, d.x, d.z, d.yaw, land.collision, { body: `door_${d.id}`, to: { zone: d.id, at: null, prompt: `Enter ${def.name}` } });
    e.radius = 2.2;
    addEntity(land, e);
  }
}

/** Only where dev commands are allowed: the coach in Larkwell goes straight to a dungeon as well, so that nobody has to walk there to try it. */
export function openDelves(zones: ReadonlyMap<string, Zone>, to: DungeonId): void { const vale = zones.get('briarvale'); if (vale) vale.delve = to; }
