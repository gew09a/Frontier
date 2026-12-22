import { BOSS_CAMP, ENEMIES, resolveCollisions } from '@frontier/shared';
import { arriveMorghul } from '../world/siegeArmy.ts';
import { mayAppear } from '../world/strongholds.ts';
import { createEnemy } from './entities.ts';
import { addEntity, emitAt, removeEntity, type SpawnSlot, type Zone } from './zone.ts';

export function runSpawner(zone: Zone): void {
  for (const slot of zone.slots) {
    if (slot.entityId === null && zone.now >= slot.respawnAt && (!zone.living || mayAppear(zone, slot))) fillSlot(zone, slot);
  }
}

function fillSlot(zone: Zone, slot: SpawnSlot): void {
  const def = ENEMIES[slot.spawn.enemy];
  const p = resolveCollisions(zone.collision, slot.spawn.x, slot.spawn.z, def.radius);
  const yaw = (zone.rng() * 2 - 1) * Math.PI;
  const e = createEnemy(zone.nextId(), def, slot.spawn.level ?? def.level, p.x, p.z, yaw, slot.spawn.roam, slot, zone.collision);
  slot.entityId = e.id;
  addEntity(zone, e);
  if (slot.spawn.camp === BOSS_CAMP) arriveMorghul(zone, e);
}

/** Dev `resetZone`: every enemy is replaced by a fresh one on the next tick. */
export function resetEnemies(zone: Zone): void {
  for (const id of [...zone.enemies.keys()]) removeEntity(zone, id);
  for (const t of zone.telegraphs) emitAt(zone, { e: 'teleStop', id: t.id }, t.x, t.z);
  zone.telegraphs = [];
  zone.impacts = [];
  for (const slot of zone.slots) { slot.entityId = null; slot.respawnAt = 0; }
}
