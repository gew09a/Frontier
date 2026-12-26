import { copyMoveState, createMoveState } from '@frontier/shared';
import { respawn } from './combat/death.ts';
import { clearQueue } from './combat/playerCasts.ts';
import { stopCasting } from './combat/stopCasting.ts';
import { createPlayerControl, resetControl } from './control.ts';
import { getMoveSpeed, refreshWire, type PlayerEntity } from './entities.ts';
import type { Zone } from './zone.ts';

/**
 * A player continues on a new connection. The character stays where it is, with its health, effects,
 * cooldowns and enemies, but the new client counts its commands from one and knows of nothing that
 * was in progress: no cast, no target, no auto-attack. Whoever was dead comes back at the spawn, as after any other login.
 */
export function reclaimPlayer(zone: Zone, p: PlayerEntity): void {
  abandoned.delete(p);
  if (p.state === 'dead') respawn(zone, p);
  dropEverything(zone, p);
  // Movement time belongs to the character, not to the connection: changing hands earns no extra step.
  const { bank, grace, creditedAt, lastCommandAt } = p.control;
  p.control = Object.assign(createPlayerControl(getMoveSpeed(p)), { bank, grace, creditedAt, lastCommandAt });
  standStill(zone, p);
  // Messages meant for the old connection. The welcome that follows says everything that matters.
  p.outbox.length = 0;
  p.viewReset = false;
  // Between two ticks: this one has been sent already, so the change belongs to the next.
  refreshWire(p, zone.collision, zone.tick + 1);
}

/** The connection is gone, the character is not: it stands where it stood, and whatever was after it still is. */
export function abandonPlayer(zone: Zone, p: PlayerEntity): void {
  abandoned.add(p);
  dropEverything(zone, p);
  resetControl(p.control, getMoveSpeed(p));
  p.control.actions.length = 0;
  standStill(zone, p);
  p.outbox.length = 0;
}

const abandoned = new WeakSet<PlayerEntity>();
/** A body without anybody in it: nobody to count on. */
export const isAbandoned = (p: PlayerEntity): boolean => abandoned.has(p);

function dropEverything(zone: Zone, p: PlayerEntity): void {
  clearQueue(p, 'casting');
  stopCasting(zone, p, 'cancelled');
  p.target = null;
  p.self.auto = false;
  p.bankOpen = null;
  // The new client knows nothing of a mount, and a rider without a hand on the reins is no better off.
  p.mount = null;
}

function standStill(zone: Zone, p: PlayerEntity): void {
  copyMoveState(createMoveState(p.move.x, p.move.z, p.move.yaw, zone.collision), p.move);
  p.spd = 0;
}

/**
 * Is there anything to run away from by leaving? A fight, an effect that wears off, a cooldown:
 * none of them is stored with a character, so whoever could leave with one would come back without.
 */
export const hasUnfinished = (zone: Zone, p: PlayerEntity): boolean =>
  p.self.combat || p.engaged || p.activeAuras.some((a) => a.end !== Infinity) || Object.values(p.self.cds).some((at) => at > zone.now);
