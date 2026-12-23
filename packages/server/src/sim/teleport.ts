import { copyMoveState, createMoveState, resolveCollisions, startFlight } from '@frontier/shared';
import { resetCasting } from './combat/playerCasts.ts';
import { resetControl } from './control.ts';
import { getMoveSpeed, type PlayerEntity } from './entities.ts';
import type { Zone } from './zone.ts';

/** Move a player instantly, within the zone or into another one it was just added to. The client drops its entities and prediction history on `zone`. */
export function teleportPlayer(zone: Zone, p: PlayerEntity, x: number, z: number, yaw: number = p.move.yaw): void {
  const at = resolveCollisions(zone.collision, x, z, p.radius);
  copyMoveState(createMoveState(at.x, at.z, yaw, zone.collision), p.move);
  if (p.mount !== null) startFlight(p.move);
  resetControl(p.control, getMoveSpeed(p));
  // The client forgets its casts and timers on `zone`, so both sides start clean.
  resetCasting(p);
  p.spd = 0;
  zone.grid.update(p);
  p.viewReset = true;
  p.outbox.push({ t: 'zone', zone: zone.def.id, x: p.move.x, z: p.move.z, yaw });
}
