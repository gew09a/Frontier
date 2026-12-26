import type { CastStopReason } from '@frontier/shared';
import type { Entity, PlayerEntity } from '../entities.ts';
import { emitAt, type Zone } from '../zone.ts';
import { cancelTelegraphs } from './telegraphs.ts';

/**
 * End a cast that did not complete, whoever is casting. Returns false when nothing was being
 * cast. A player's GCD is given back: a mistake costs time but never a second mistake.
 */
export function stopCasting(zone: Zone, e: Entity, reason: CastStopReason, by?: number): boolean {
  const cast = e.casting;
  if (!cast) return false;
  e.casting = null;
  e.cast = null;
  if (e.kind === 'player') {
    settleSwing(e, cast.start, zone.now);
    if (cast.def.gcd) e.self.gcdEnd = 0;
    e.busyUntil = zone.now;
  } else {
    cancelTelegraphs(zone, e.id, false);
    // Stopping a big spell has to buy its whole cooldown, or the reward is seeing it again at once.
    const [min, max] = e.def.abilityGapMs, pace = zone.dungeon?.pace(e) ?? 1;
    if (cast.def.cooldownMs > 0) e.cooldowns.set(cast.def.id, zone.now + cast.def.cooldownMs * pace);
    e.nextAbilityAt = zone.now + (min + zone.rng() * (max - min)) * pace;
  }
  emitAt(zone, by === undefined ? { e: 'castStop', src: e.id, abil: cast.def.id, reason } : { e: 'castStop', src: e.id, abil: cast.def.id, reason, by }, e.move.x, e.move.z);
  return true;
}

/** The swing timer stands still while casting: push it back by the time the cast took. */
export function settleSwing(p: PlayerEntity, castStart: number, castEnd: number): void {
  p.nextSwingAt = p.nextSwingAt > castStart ? p.nextSwingAt + (castEnd - castStart) : castEnd;
}
