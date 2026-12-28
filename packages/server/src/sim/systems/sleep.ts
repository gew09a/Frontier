import { AOI_LEAVE, trueDx } from '@frontier/shared';
import type { EnemyEntity, Entity, PlayerEntity } from '../entities.ts';
import { acrossFrom } from '../combat/rules.ts';
import { around, rouse, type Zone } from '../zone.ts';

/** How often the neighbourhood of every player is woken, and how long that lasts. */
const WAKE_EVERY_TICKS = 10;
const STAY_AWAKE_MS = 1000;
/** Awake before anyone can see it, so nobody ever catches the world standing still. */
const WAKE_RADIUS = AOI_LEAVE + 8;

const near: Entity[] = [];

/**
 * On the continent whoever stands about further away than this from everybody just stands there: nobody
 * can tell, and it is more than half of all there is. A walk that has been begun is finished.
 */
const LIVELY_M = 52;
/** For so long `nearest` holds: every player comes round once in that time. */
const ROUND_MS = WAKE_EVERY_TICKS * 50 + 25;

/** Keeps `nearest` up to date; true if it only stands about, too far away for this player to notice. */
function farOff(zone: Zone, e: EnemyEntity, p: PlayerEntity): boolean {
  const d = Math.hypot(trueDx(p.move.x, e.move.x), e.move.z - p.move.z);
  if (d < e.nearest || zone.now - e.nearestAt > ROUND_MS) { e.nearest = d; e.nearestAt = zone.now; }
  return d > LIVELY_M && e.ai.state === 'idle' && e.state === 'idle' && e.ai.since >= 0;
}

/** In a big world only what players could see is simulated. The cost follows players, not the map. */
export function wakeNeighbourhoods(zone: Zone): void {
  if (!zone.sleeps) return;
  if (zone.life) { wakeLand(zone); return; }
  if (zone.tick % WAKE_EVERY_TICKS !== 1) return;
  for (const p of zone.players.values()) {
    for (const e of around(zone, p.move.x, p.move.z, WAKE_RADIUS, near)) {
      if (e.kind !== 'enemy') continue;
      // Briarvale is as crowded as the continent, and saves in the same places: who knows how far off everybody is need not look for them, and far off nobody fidgets.
      if ((zone.vale || zone.dungeon) && farOff(zone, e, p)) continue;
      e.awakeUntil = Math.max(e.awakeUntil, zone.now + STAY_AWAKE_MS);
    }
  }
}

function wakeRound(zone: Zone, p: PlayerEntity, x: number, until: number): void {
  for (const e of zone.grid.query(x, p.move.z, WAKE_RADIUS, near)) {
    if (e.kind === 'player') continue;
    if (e.kind === 'enemy' && farOff(zone, e, p)) continue;
    if (e.awakeUntil < zone.now) rouse(zone, e);
    e.awakeUntil = until;
  }
}
/** The same where most are not even looked at while they sleep. A tenth of the players each tick, so that no tick does it all. */
function wakeLand(zone: Zone): void {
  const until = zone.now + STAY_AWAKE_MS;
  for (const p of zone.players.values()) {
    if ((zone.tick + p.id) % WAKE_EVERY_TICKS !== 1) continue;
    wakeRound(zone, p, p.move.x, until);
    // Near the mouth of a cave also those on the other side of it.
    const off = zone.underland ? acrossFrom(p.move.x, p.move.z) : 0; if (off !== 0) wakeRound(zone, p, p.move.x + off, until);
  }
  if (zone.tick % WAKE_EVERY_TICKS !== 6) return;
  for (const e of zone.lively.values()) {
    if (e.kind === 'player' || zone.now <= e.awakeUntil || e.activeAuras.length > 0 || (e.kind === 'enemy' ? e.state !== 'idle' || e.threat.entries.size > 0 : zone.now < e.nextSwingAt)) continue;
    zone.lively.delete(e.id);
    if (e.kind === 'enemy') zone.awake.delete(e.id);
  }
}

/** Fights and the way home always finish; only calm enemies doze off. */
export const isAsleep = (zone: Zone, e: EnemyEntity): boolean => zone.sleeps && zone.now > e.awakeUntil && e.state === 'idle';
