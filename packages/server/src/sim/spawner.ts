import { ENEMIES, NOT_IN_SIGHT_M, WAITS_AT_MOST_MS, resolveCollisions } from '@frontier/shared';
import { onAppear } from '../world/guests.ts';
import { onArrival } from '../world/realm/settle.ts';
import { mayAppear } from '../world/strongholds.ts';
import { createEnemy } from './entities.ts';
import { takeOut } from './faults.ts';
import { addEntity, emitAt, removeEntity, type SpawnSlot, type Zone } from './zone.ts';

/** A continent has thousands of slots, and nobody waits for a wolf to the twentieth of a second. */
const LAND_EVERY_TICKS = 4;

export function runSpawner(zone: Zone): void {
  if (zone.life && zone.tick % LAND_EVERY_TICKS !== 0) return;
  for (const slot of zone.slots) {
    if (slot.entityId !== null || zone.now < slot.respawnAt || (zone.living && !mayAppear(zone, slot))) continue;
    if (inSomebodysFace(zone, slot)) continue;
    try { fillSlot(zone, slot); } catch (err) {
      const half = slot.entityId === null ? undefined : zone.enemies.get(slot.entityId);
      if (half) takeOut(zone, half, 'appearing', err); else { zone.faults.push({ what: `spawning ${slot.spawn.enemy}`, e: null, err }); slot.respawnAt = zone.now + 30_000; }
    }
  }
}

/** The first ones of a place are simply there; whoever comes back waits until nobody stands on the spot. */
function inSomebodysFace(zone: Zone, slot: SpawnSlot): boolean {
  if (slot.respawnAt === 0 || zone.dungeon || slot.spawn.role === 'siege' || zone.now > slot.respawnAt + WAITS_AT_MOST_MS || (slot.spawn.respawnMs ?? ENEMIES[slot.spawn.enemy].respawnMs) < 60_000) return false;
  for (const p of zone.players.values()) if (Math.hypot(p.move.x - slot.spawn.x, p.move.z - slot.spawn.z) < NOT_IN_SIGHT_M) return true;
  return false;
}

function fillSlot(zone: Zone, slot: SpawnSlot): void {
  const def = ENEMIES[slot.spawn.enemy];
  const p = resolveCollisions(zone.collision, slot.spawn.x, slot.spawn.z, def.radius);
  const yaw = (zone.rng() * 2 - 1) * Math.PI;
  const e = createEnemy(zone.nextId(), def, slot.spawn.level ?? def.level, p.x, p.z, yaw, slot.spawn.roam, slot, zone.collision);
  slot.entityId = e.id;
  addEntity(zone, e);
  if (zone.realm) onArrival(zone, e, slot);
  onAppear(zone, e, slot);
}

/** Dev `resetZone`: every enemy is replaced by a fresh one on the next tick. */
export function resetEnemies(zone: Zone): void {
  for (const id of [...zone.enemies.keys()]) removeEntity(zone, id);
  for (const t of zone.telegraphs) emitAt(zone, { e: 'teleStop', id: t.id }, t.x, t.z);
  zone.telegraphs = [];
  zone.impacts = [];
  for (const slot of zone.slots) { slot.entityId = null; slot.respawnAt = 0; }
  zone.life?.graves.clear();
}
