import { trueDx, DIVING, FLYING, INPUT_DT, headingOf, paceAt, paceNotice, planPace, settlePace, stepMovement } from '@frontier/shared';
import { runAction } from '../actions.ts';
import { noteCommand } from '../activity.ts';
import { endGuard } from '../combat/arrival.ts';
import { onMoveWhileCasting } from '../combat/playerCasts.ts';
import { consumeCommands, planCommands, takeReadyAction } from '../control.ts';
import { getMoveSpeed, type PlayerEntity } from '../entities.ts';
import { forEach } from '../faults.ts';
import { recordTrail } from '../trail.ts';
import type { Zone } from '../zone.ts';

/** Ticks without input before a player is shown standing still; one late packet is not a stop. */
const DRY_TICKS_TO_STOP = 3;

/**
 * Runs each player's movement commands, and fires pending actions exactly on the movement step
 * they were pressed on. No command means no movement: the server never extrapolates.
 */
export const runPlayerCommands = (zone: Zone): void => forEach(zone, zone.players, 'moving', runCommands);

function runCommands(zone: Zone, p: PlayerEntity): void {
  const c = p.control;
  const planned = planCommands(c, zone.now, zone.lateMs);
  runActions(zone, p);
  const x0 = p.move.x, z0 = p.move.z;
  let n = 0;
  // An action may teleport the player, which empties the queue mid-loop.
  for (; n < planned && n < c.queue.length; n++) {
    const cmd = c.queue[n]!;
    // Being stopped (stunned, dead) counts at once; every other change on the command it was announced for.
    const speed = getMoveSpeed(p) === 0 ? 0 : paceAt(c.pace, cmd.seq);
    if (!p.aboard) stepMovement(p.move, cmd, speed, zone.collision, p.radius); else p.move.yaw = cmd.yaw;
    c.ackSeq = cmd.seq;
    c.heading = headingOf(cmd);
    noteCommand(p, cmd);
    settlePace(c.pace, cmd.seq);
    c.moving = !p.aboard && (Math.abs(cmd.mx) + Math.abs(cmd.mz) + (p.move.mode === DIVING ? Math.abs(cmd.my ?? 0) : 0) > 0.01 || !p.move.grounded || p.move.dashT > 0);
    recordTrail(p.trail, cmd.at, p.move.x, p.move.z);
    // Pressed a key, not merely set down on the ground.
    if (p.activeAuras.length > 0 && (cmd.mx !== 0 || cmd.mz !== 0)) endGuard(zone, p);
    if (c.moving && p.casting) onMoveWhileCasting(zone, p, cmd.seq, cmd.at);
    if (c.actions.length > 0) runActions(zone, p);
  }
  consumeCommands(c, n);
  // Real displacement, so a player running into a rock is not animated at full sprint.
  // (A floor that turns moves him, not his legs.)
  if (p.aboard) p.spd = 0;
  else if (n > 0 && zone.collision.turns?.(p.move.x, p.move.z)) p.spd = Math.hypot(p.move.vx, p.move.vz);
  else if (n > 0) p.spd = Math.min(p.move.dashT > 0 || p.move.mode === FLYING ? Infinity : c.pace.spd * 1.05, Math.hypot(trueDx(x0, p.move.x), p.move.z - z0) / (n * INPUT_DT));
  else if (c.dryTicks >= DRY_TICKS_TO_STOP) p.spd = 0;
}

/** After everything that can slow someone down or free them: tell the client before it happens. */
export const runPace = (zone: Zone): void => forEach(zone, zone.players, 'announcing speed', announcePace);
const announcePace = (_: Zone, p: PlayerEntity): void => planPace(p.control.pace, getMoveSpeed(p), p.control.ackSeq, paceNotice(p.oneWayMs));

function runActions(zone: Zone, p: PlayerEntity): void {
  for (let a = takeReadyAction(p.control, zone.now); a; a = takeReadyAction(p.control, zone.now)) runAction(zone, p, a);
}
