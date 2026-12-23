import { ARRIVAL_PROTECTION_MS, RESPAWN_AURA, RESPAWN_PROTECTION_MS } from '@frontier/shared';
import type { PlayerEntity } from '../entities.ts';
import { nearbySafe } from '../safe.ts';
import type { Zone } from '../zone.ts';
import { applyAura, refreshAuras } from './auras.ts';
import { snapshotAttacker } from './rules.ts';

/**
 * Somebody comes back into the world where they left it, and that may be in the middle of a battle by
 * now. Their client still has to load the country, so the character would be cut down behind the
 * loading screen. Nobody can hurt them until they do something. Only for those who were really gone:
 * whoever reconnects to a character that is still standing there gets nothing out of it.
 */
export function guardArrival(zone: Zone, p: PlayerEntity): void {
  if (zone.dungeon || nearbySafe(zone, p.move.x, p.move.z, 0)) return;
  applyAura(zone, p, RESPAWN_AURA, snapshotAttacker(p), zone.now);
  const guard = p.activeAuras.find((a) => a.def.id === RESPAWN_AURA);
  if (!guard) return;
  guard.end = zone.now + ARRIVAL_PROTECTION_MS;
  refreshAuras(p);
}

/** The first step: from here on it is the short protection of somebody freshly risen, and no longer. Striking ends it at once. */
export function endGuard(zone: Zone, p: PlayerEntity): void {
  const guard = p.activeAuras.find((a) => a.def.id === RESPAWN_AURA), end = zone.now + RESPAWN_PROTECTION_MS;
  if (guard && guard.end > end) { guard.end = end; refreshAuras(p); }
}
