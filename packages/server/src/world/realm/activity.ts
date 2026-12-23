import type { TaleDef } from '@frontier/shared';
import type { PlayerEntity } from '../../sim/entities.ts';
import type { Zone } from '../../sim/zone.ts';

/**
 * The one hook for whoever wants to know that people are busy around a place: every finished quest and every piece
 * of work from a board is reported here, with where it was handed in. Settlements grow on it.
 */
export interface Activity {
  zone: Zone; player: PlayerEntity;
  x: number; z: number;
  tale: TaleDef;
  /** Work from a board, which can be done again and again. */
  repeated: boolean;
  /** What it was worth in experience: a long quest counts for more than an errand. */
  xp: number;
}
type Listener = (a: Activity) => void;
const listeners = new Set<Listener>();
/** Called in the tick it happens, after the player has been paid. Returns how to stop listening. */
export function onActivity(fn: Listener): () => void { listeners.add(fn); return () => { listeners.delete(fn); }; }

export function reportActivity(zone: Zone, player: PlayerEntity, tale: TaleDef): void {
  if (listeners.size === 0) return;
  const a: Activity = { zone, player, x: player.move.x, z: player.move.z, tale, repeated: tale.repeat !== undefined, xp: tale.rewards.xp };
  // Whoever listens badly must not cost anybody their reward.
  for (const fn of listeners) try { fn(a); } catch (err) { zone.faults.push({ what: 'counting activity', e: null, err }); }
}
