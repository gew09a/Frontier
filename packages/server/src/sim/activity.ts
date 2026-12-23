import type { ActionIntent, TimedCommand } from './control.ts';
import type { PlayerEntity } from './entities.ts';
import type { Zone } from './zone.ts';

/**
 * Who is really playing. Everything that scales with the number of players asks here, so that a
 * window left open over night neither feeds a siege nor makes its boss tougher. Judged only by
 * input that has reached the server.
 */
export const IDLE_AFTER_MS = 5 * 60_000;

export const isActive = (zone: Zone, p: PlayerEntity): boolean => zone.now - p.lastInputAt < IDLE_AFTER_MS;

export function activePlayers(zone: Zone): number {
  let n = 0;
  for (const p of zone.players.values()) if (isActive(zone, p)) n++;
  return n;
}

/** Clients send commands all the time. Only those that go somewhere were pressed by someone; looking around was not. */
export function noteCommand(p: PlayerEntity, cmd: TimedCommand): void {
  if (cmd.jump || Math.abs(cmd.mx) + Math.abs(cmd.mz) + Math.abs(cmd.my ?? 0) > 0.01) p.lastInputAt = Math.max(p.lastInputAt, cmd.at);
}

/** Clients change targets and drop casts by themselves when something dies. */
const BY_ITSELF: ReadonlySet<ActionIntent['t']> = new Set(['target', 'auto', 'stopCast']);
export function noteAction(p: PlayerEntity, msg: ActionIntent, at: number): void {
  if (!BY_ITSELF.has(msg.t)) p.lastInputAt = Math.max(p.lastInputAt, at);
}
