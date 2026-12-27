import { CLASSES } from '@frontier/shared';
import { removeAuras } from '../sim/combat/auras.ts';
import { resetCasting } from '../sim/combat/playerCasts.ts';
import type { PlayerEntity } from '../sim/entities.ts';
import { emitAt, type Zone } from '../sim/zone.ts';

/** Full health and resources, no cooldowns, no lingering effects, back among the living. */
export function restore(zone: Zone, p: PlayerEntity): void {
  if (p.state === 'dead') {
    p.state = 'idle';
    emitAt(zone, { e: 'respawn', id: p.id }, p.move.x, p.move.z);
  }
  removeAuras(zone, p, (a) => a.def.harmful);
  p.hp = p.stats.maxHp;
  // Rage is earned in combat; mana and focus are what "full" means for everyone else.
  const { regenOoc, start } = CLASSES[p.classId].resource;
  p.self.res = regenOoc > 0 ? p.self.mres : Math.max(p.self.res, start);
  resetCasting(p);
}
