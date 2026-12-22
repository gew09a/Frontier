import { FLYING, endFlight, startFlight } from '@frontier/shared';
import { clearQueue } from '../sim/combat/playerCasts.ts';
import { stopCasting } from '../sim/combat/stopCasting.ts';
import type { PlayerEntity } from '../sim/entities.ts';
import type { Zone } from '../sim/zone.ts';
import { dropCrate } from './questLog.ts';

/** On the back of something with wings, and down from it. A tool for developers so far; the rules are those of a mount. */
export const FLYING_MOUNT = 'mount_wyvern';

export function mountUp(zone: Zone, p: PlayerEntity, body: string = FLYING_MOUNT): void {
  if (p.state === 'dead' || p.mods.stunned || p.move.mode === FLYING) return;
  // Both hands are for the reins.
  clearQueue(p, 'mounted');
  stopCasting(zone, p, 'cancelled');
  dropCrate(p);
  p.self.auto = false;
  p.mount = body;
  startFlight(p.move);
}

/** Wherever that is: it is a long way down, but nobody gets hurt. */
export function dismount(zone: Zone, p: PlayerEntity): void {
  if (p.mount === null) return;
  p.mount = null;
  endFlight(p.move, zone.collision);
}
