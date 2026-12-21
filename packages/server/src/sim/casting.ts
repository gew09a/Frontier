import type { CastIntent } from './control.ts';
import type { PlayerEntity } from './entities.ts';
import type { Zone } from './zone.ts';

/**
 * A cast request, delivered on the movement step it was pressed on. `player.move` is the exact
 * state the client had on that step. Combat arrives in M2; until then every cast is declined so
 * the client's optimistic feedback rolls back through the real path.
 */
export function handleCast(_zone: Zone, player: PlayerEntity, msg: CastIntent): void {
  player.outbox.push({ t: 'castResult', req: msg.req, ok: false, reason: 'unknown' });
}
