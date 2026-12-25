import { OUT_OF_SIGHT_M, VALE_HAS_NIGHT, dayShare, nightAt } from '@frontier/shared';
import { removeEntity, type Zone } from '../../sim/zone.ts';

/** The hour in Briarvale, off the clock on the wall like everybody's sky (shared/day.ts). `now` can be replaced: tests have no time to wait for the evening. */
export const wallClock = { now: (): number => Date.now(), hasNight: VALE_HAS_NIGHT };
export const isDark = (): boolean => wallClock.hasNight && nightAt(dayShare(wallClock.now())) > 0.5;

/** Far enough off that nobody sees them go. Whoever stands closer sees them sink into the ground first. */
const UNSEEN_M = OUT_OF_SIGHT_M, SINKS_MS = 1600;
const going = new WeakMap<object, number>();

/**
 * Those who are only about in the dark (`night` in their spawn): they come with it, and with the first light they are gone.
 * A fight is finished first. Called every other second.
 */
export function runNight(zone: Zone): void {
  const dark = isDark();
  for (const slot of zone.slots) {
    if (!slot.spawn.night) continue;
    if (dark) { if (slot.entityId === null && slot.respawnAt === Infinity) slot.respawnAt = zone.now; continue; }
    if (slot.entityId === null) { slot.respawnAt = Infinity; continue; }
    const e = zone.enemies.get(slot.entityId);
    if (!e || e.state !== 'idle') continue;
    const at = going.get(e);
    let seen = false; for (const p of zone.players.values()) if (Math.hypot(p.move.x - e.move.x, p.move.z - e.move.z) < UNSEEN_M) seen = true;
    if (seen && at === undefined) { going.set(e, zone.now + SINKS_MS); e.march = null; e.roam = 0; e.ai.errand = { doing: 'buried', until: Infinity, yaw: e.move.yaw }; e.ai.state = 'idle'; e.ai.since = -1; continue; }
    if (seen && at !== undefined && zone.now < at) continue;
    removeEntity(zone, e.id); slot.entityId = null; slot.respawnAt = Infinity;
  }
}
