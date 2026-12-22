import { copyMoveState, createMoveState } from '@frontier/shared';
import { respawn } from './combat/death.ts';
import { clearQueue } from './combat/playerCasts.ts';
import { stopCasting } from './combat/stopCasting.ts';
import { createPlayerControl } from './control.ts';
import { getMoveSpeed, refreshWire, type PlayerEntity } from './entities.ts';
import type { Zone } from './zone.ts';

/**
 * A player continues on a new connection. The character stays where it is, with its health, effects,
 * cooldowns and enemies, but the new client counts its commands from one and knows of nothing that
 * was in progress: no cast, no target, no auto-attack. Whoever was dead comes back at the spawn, as after any other login.
 */
export function reclaimPlayer(zone: Zone, p: PlayerEntity): void {
  if (p.state === 'dead') respawn(zone, p);
  clearQueue(p, 'casting');
  stopCasting(zone, p, 'cancelled');
  p.target = null;
  p.self.auto = false;
  p.control = createPlayerControl(getMoveSpeed(p));
  copyMoveState(createMoveState(p.move.x, p.move.z, p.move.yaw, zone.collision), p.move);
  p.spd = 0;
  // Messages meant for the old connection. The welcome that follows says everything that matters.
  p.outbox.length = 0;
  p.viewReset = false;
  // Between two ticks: this one has been sent already, so the change belongs to the next.
  refreshWire(p, zone.collision, zone.tick + 1);
}
