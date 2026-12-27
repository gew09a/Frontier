import { ENEMIES, resolveCollisions, type EnemyId } from '@frontier/shared';
import { createEnemy, type EnemyEntity, type PlayerEntity } from '../sim/entities.ts';
import { putInto, zoneOf, type World } from '../sim/world.ts';
import { addEntity, removeEntity, type Zone } from '../sim/zone.ts';
import { copyOf, dropCopy, freshCopy } from '../world/instances/copies.ts';
import { restore } from './restore.ts';

/** Enemies out of nowhere and into it, and a dungeon from its beginning: for the one who runs the game (dev/desk.ts). */

/** So many of those he has called may be about at once. */
export const CALLED_MAX = 20;
const AHEAD_M = 8, SIDE_M = 2.4, ROAM_M = 4;

/** Those called that are still alive, with the zone they are in. */
export class Called {
  private readonly all = new Map<EnemyEntity, Zone>();
  get alive(): number { for (const [e, zone] of this.all) if (e.state === 'dead' || !zone.enemies.has(e.id)) this.all.delete(e); return this.all.size; }
  /** Before him, side by side. Returns how many have come. */
  call(zone: Zone, p: PlayerEntity, id: EnemyId, n: number, level: number | undefined): number {
    const def = ENEMIES[id], many = Math.min(n, CALLED_MAX - this.alive), { x, z, yaw } = p.move;
    for (let i = 0; i < many; i++) {
      const aside = (i - (many - 1) / 2) * SIDE_M, at = resolveCollisions(zone.collision, x + Math.sin(yaw) * AHEAD_M + Math.cos(yaw) * aside, z + Math.cos(yaw) * AHEAD_M - Math.sin(yaw) * aside, def.radius);
      const e = createEnemy(zone.nextId(), def, level ?? def.level, at.x, at.z, yaw + Math.PI, ROAM_M, null, zone.collision);
      addEntity(zone, e);
      this.all.set(e, zone);
    }
    return Math.max(0, many);
  }
  dismiss(): number { let n = 0; for (const [e, zone] of this.all) if (e.state !== 'dead' && zone.enemies.has(e.id)) { removeEntity(zone, e.id); n++; } this.all.clear(); return n; }
}

/** Without a fight, a body or anything in its pockets. Whoever belongs there comes back in his usual time. */
export function removeFoe(zone: Zone, id: number): string | null {
  const e = zone.enemies.get(id);
  if (!e) return null;
  if (e.slot) { const wait = e.slot.spawn.respawnMs ?? e.def.respawnMs; e.slot.entityId = null; e.slot.respawnAt = wait > 0 ? zone.now + wait : Infinity; e.slot = null; }
  removeEntity(zone, id);
  return e.def.name;
}

/** The dungeon he is in, from its beginning: everybody in it stands at the entrance of a new one. */
export function renewDungeon(world: World, p: PlayerEntity): number | null {
  const old = copyOf(world, zoneOf(world, p));
  if (!old) return null;
  const fresh = freshCopy(world, old);
  if (!fresh) return null;
  const inside = [...old.zone.players.values()];
  for (const o of inside) { if (o.state === 'dead') restore(old.zone, o); putInto(world, o, fresh.zone, fresh.zone.dungeon!.entrance); }
  dropCopy(world, old);
  return inside.length;
}
