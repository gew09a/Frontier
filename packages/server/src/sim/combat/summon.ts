import { ENEMIES, addThreat, resolveCollisions, type EnemyId } from '@frontier/shared';
import { requestState } from '../ai/types.ts';
import { createEnemy, type EnemyEntity } from '../entities.ts';
import { addEntity, removeEntity, type Zone } from '../zone.ts';

/** Call adds into the fight, spread around the summoner and already angry at the same people. */
export function summon(zone: Zone, by: EnemyEntity, enemy: string, count: number): void {
  if (!Object.hasOwn(ENEMIES, enemy)) throw new Error(`cannot summon unknown enemy ${enemy}`);
  const def = ENEMIES[enemy as EnemyId];
  // Adds scale with their master.
  const level = Math.max(1, def.level + by.level - by.def.level);
  for (let i = 0; i < count; i++) {
    const a = by.move.yaw + Math.PI / 2 + (i * Math.PI * 2) / count;
    const r = by.radius + def.radius + 0.8;
    const p = resolveCollisions(zone.collision, by.move.x + Math.sin(a) * r, by.move.z + Math.cos(a) * r, def.radius);
    const e = createEnemy(zone.nextId(), def, level, p.x, p.z, by.move.yaw, 0, null, zone.collision);
    e.summoner = by.id;
    for (const id of by.threat.entries.keys()) { addThreat(e.threat, id, 1); e.credit.add(id); }
    e.ai.reactAt = zone.now + 500 + i * 150;
    requestState(e, 'alert');
    addEntity(zone, e);
  }
}

export function dismissSummons(zone: Zone, by: EnemyEntity): void {
  for (const e of [...zone.enemies.values()]) if (e.summoner === by.id && e.state !== 'dead') removeEntity(zone, e.id);
}
