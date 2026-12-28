import { DOORSTEP_M, DUNGEONS, dungeonDoors } from '@frontier/shared';
import { createNpc } from '../../sim/entities.ts';
import type { SafeCircle } from '../../sim/safe.ts';
import { addEntity, type Zone } from '../../sim/zone.ts';

/** Whoever comes out, or stands there while the picture is coming up, has this much ground nobody follows him onto, as before a waystone. */
const STEP_SAFE_M = 9;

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
  land.safe = [...land.safe, ...dungeonDoors().map((d): SafeCircle => ({ node: null, x: d.x + Math.sin(d.yaw) * DOORSTEP_M, z: d.z + Math.cos(d.yaw) * DOORSTEP_M, r: STEP_SAFE_M, town: false }))];
}

/** Only where dev commands are allowed: the coach in Larkwell also goes straight to the dungeon somebody is just right for, so that nobody has to walk there to try it. */
export function openDelves(zones: ReadonlyMap<string, Zone>): void { const vale = zones.get('briarvale'); if (vale) vale.delves = true; }
