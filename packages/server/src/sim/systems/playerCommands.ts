import { INPUT_DT, stepMovement } from '@frontier/shared';
import { handleCast } from '../casting.ts';
import { consumeCommands, planCommands, takeReadyAction } from '../control.ts';
import { getMoveSpeed, type PlayerEntity } from '../entities.ts';
import type { Zone } from '../zone.ts';

/** Ticks without input before a player is shown standing still; one late packet is not a stop. */
const DRY_TICKS_TO_STOP = 3;

/**
 * Runs each player's movement commands, and fires pending actions exactly on the movement step
 * they were pressed on. No command means no movement: the server never extrapolates.
 */
export function runPlayerCommands(zone: Zone): void {
  for (const p of zone.players.values()) {
    const c = p.control;
    const n = planCommands(c, zone.now);
    runActions(zone, p);
    const x0 = p.move.x, z0 = p.move.z;
    for (let i = 0; i < n; i++) {
      const cmd = c.queue[i]!;
      // Speed is re-read every step: an action on the previous step may have changed it.
      stepMovement(p.move, cmd, getMoveSpeed(p), zone.collision, p.radius);
      c.ackSeq = cmd.seq;
      if (c.actions.length > 0) runActions(zone, p);
    }
    consumeCommands(c, n);
    // Real displacement, so a player running into a rock is not animated at full sprint.
    if (n > 0) p.spd = Math.hypot(p.move.x - x0, p.move.z - z0) / (n * INPUT_DT);
    else if (c.dryTicks >= DRY_TICKS_TO_STOP) p.spd = 0;
  }
}

function runActions(zone: Zone, p: PlayerEntity): void {
  for (let a = takeReadyAction(p.control, zone.now); a; a = takeReadyAction(p.control, zone.now)) handleCast(zone, p, a);
}
