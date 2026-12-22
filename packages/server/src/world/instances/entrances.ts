import { DUNGEONS, DUNGEON_IDS, siteById } from '@frontier/shared';
import { createNpc } from '../../sim/entities.ts';
import { addEntity, type Zone } from '../../sim/zone.ts';

/** Every dungeon has a door in the open country, at its site. A door is a waystone that leads inside. */
export function addEntrances(zones: ReadonlyMap<string, Zone>): void {
  const land = zones.get('continent');
  if (!land) return;
  for (const id of DUNGEON_IDS) {
    const def = DUNGEONS[id], site = siteById(def.site);
    if (!site) continue;
    const e = createNpc(land.nextId(), 'waystone', def.name, null, site.x, site.z, site.yaw, land.collision, { to: { zone: id, at: null, prompt: `Enter ${def.name}` } });
    e.radius = 1.6;
    addEntity(land, e);
  }
}
