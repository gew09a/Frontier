import { CLASSES } from '@frontier/shared';
import type { Spot } from '@frontier/shared/proving';
import { refreshAuras } from '../../sim/combat/auras.ts';
import { resetCasting } from '../../sim/combat/playerCasts.ts';
import type { PlayerEntity } from '../../sim/entities.ts';
import { teleportPlayer } from '../../sim/teleport.ts';
import { emitAt, removeEntity, type Zone } from '../../sim/zone.ts';

/** As if nothing had ever happened to him: on his feet, full of health, everything ready, nothing on him. */
export function restore(zone: Zone, p: PlayerEntity, at: Spot | null): void {
  const fell = p.state === 'dead';
  p.activeAuras = []; refreshAuras(p);
  p.state = 'idle'; p.hp = p.stats.maxHp; p.self.res = CLASSES[p.classId].resource.start;
  p.lastCombatAt = -Infinity; p.busyUntil = 0; p.nextSwingAt = 0; p.self.auto = false; p.self.combat = false; p.target = null;
  p.procReady.clear(); resetCasting(p);
  if (at) teleportPlayer(zone, p, at.x, at.z, at.yaw);
  if (fell) emitAt(zone, { e: 'respawn', id: p.id }, p.move.x, p.move.z);
}
/** Nothing of the last round goes on into this one: no shot in the air, no trap on the ground, no beast that was called for a while. */
export function clearGround(zone: Zone): void {
  for (const f of zone.fields) emitAt(zone, { e: 'fieldStop', id: f.id, sprung: false }, f.x, f.z);
  zone.fields.length = 0; zone.impacts.length = 0; zone.telegraphs.length = 0;
  for (const id of [...zone.companions]) { const c = zone.npcs.get(id); if (c?.pack && c.pack.until !== Infinity) { removeEntity(zone, id); zone.companions.delete(id); } }
}
