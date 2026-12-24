import { PEOPLE, TICK_MS, resolveCollisions, type PersonId } from '@frontier/shared';
import { steerToward } from '../../sim/ai/steering.ts';
import { createNpc, type EnemyEntity } from '../../sim/entities.ts';
import { addEntity, emitAt, removeEntity, type Zone } from '../../sim/zone.ts';

/** Enemies who have been talked out of it: they get up and go where they were sent, and everybody can see them go. */
interface Leaver { id: number; to: { x: number; z: number }; until: number; saysAt: number; text: string; pace: number }
const going = new WeakMap<Zone, Leaver[]>();
const PACE = 4.4, FOR_MS = 9000, GETS_UP_MS = 700;

export function sendsHome(zone: Zone, e: EnemyEntity, to: PersonId, text: string, pace = PACE): void {
  const d = PEOPLE[to], npc = createNpc(zone.nextId(), 'thing', e.def.name, null, e.move.x, e.move.z, e.move.yaw, zone.collision, { body: e.def.body ?? e.def.id });
  removeEntity(zone, e.id);
  addEntity(zone, npc);
  const list = going.get(zone) ?? [];
  list.push({ id: npc.id, to: { x: d.x, z: d.z }, until: zone.now + FOR_MS, saysAt: zone.now + GETS_UP_MS, text, pace });
  going.set(zone, list);
}

/** Somebody who has been let go, for everybody to see: off he runs, and that was him. */
export function letsGo(zone: Zone, body: string, name: string, from: { x: number; z: number }, to: { x: number; z: number }, text: string, forMs: number, pace: number): void {
  const npc = createNpc(zone.nextId(), 'thing', name, null, from.x, from.z, Math.atan2(to.x - from.x, to.z - from.z), zone.collision, { body });
  addEntity(zone, npc);
  const list = going.get(zone) ?? [];
  list.push({ id: npc.id, to, until: zone.now + forMs, saysAt: zone.now + 300, text, pace });
  going.set(zone, list);
}

/** Zone system. */
export function runLeavers(zone: Zone): void {
  const list = going.get(zone);
  if (!list?.length) return;
  for (const l of [...list]) {
    const e = zone.npcs.get(l.id);
    if (!e || zone.now >= l.until) { if (e) removeEntity(zone, e.id); list.splice(list.indexOf(l), 1); continue; }
    if (l.text && zone.now >= l.saysAt) { emitAt(zone, { e: 'say', id: e.id, text: l.text }, e.move.x, e.move.z); l.text = ''; }
    if (zone.now < l.saysAt) continue;
    const dir = steerToward(zone.collision, e.move.x, e.move.z, l.to.x, l.to.z, 0.4, 0), step = (l.pace * TICK_MS) / 1000;
    if (dir.x === 0 && dir.z === 0) { e.spd = 0; continue; }
    const at = resolveCollisions(zone.collision, e.move.x + dir.x * step, e.move.z + dir.z * step, 0.4);
    e.move.x = at.x; e.move.z = at.z; e.move.y = zone.collision.height(at.x, at.z); e.move.yaw = Math.atan2(dir.x, dir.z); e.spd = l.pace;
    zone.grid.update(e);
  }
}
