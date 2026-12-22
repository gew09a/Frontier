import { AOI_LEAVE } from '@frontier/shared';
import type { EnemyEntity, Entity } from '../entities.ts';
import type { Zone } from '../zone.ts';

/** How often the neighbourhood of every player is woken, and how long that lasts. */
const WAKE_EVERY_TICKS = 10;
const STAY_AWAKE_MS = 1000;
/** Awake before anyone can see it, so nobody ever catches the world standing still. */
const WAKE_RADIUS = AOI_LEAVE + 8;

const near: Entity[] = [];

/** In a big world only what players could see is simulated. The cost follows players, not the map. */
export function wakeNeighbourhoods(zone: Zone): void {
  if (!zone.sleeps || zone.tick % WAKE_EVERY_TICKS !== 1) return;
  for (const p of zone.players.values()) {
    for (const e of zone.grid.query(p.move.x, p.move.z, WAKE_RADIUS, near)) if (e.kind === 'enemy') e.awakeUntil = Math.max(e.awakeUntil, zone.now + STAY_AWAKE_MS);
  }
}

/** Fights and the way home always finish; only calm enemies doze off. */
export const isAsleep = (zone: Zone, e: EnemyEntity): boolean => zone.sleeps && zone.now > e.awakeUntil && e.state === 'idle';
