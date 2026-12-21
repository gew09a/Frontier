import { GCD_MS, type PlayerAbilityDef } from '@frontier/shared';
import type { ClientEntity } from '../../contracts.ts';
import { enemyDef } from './levels.ts';

export interface SweepInput { srv: number; gcd: boolean; gcdStart: number; gcdEnd: number; cdEnd: number; cdMs: number }
export interface Sweep {
  /** Elapsed fraction 0..1; 1 = nothing to show. */
  p: number;
  /** Ms left on the ability's own cooldown (0 while only the GCD is running). */
  left: number;
  cooling: boolean;
}

/** Whichever ends later is what the player is waiting for. */
export function sweepOf(i: SweepInput, out: Sweep): Sweep {
  const cdLeft = i.cdEnd - i.srv, gcdLeft = i.gcd ? i.gcdEnd - i.srv : 0;
  out.left = 0; out.cooling = false; out.p = 1;
  if (cdLeft > 0 && cdLeft >= gcdLeft) {
    out.left = cdLeft; out.cooling = true;
    out.p = clamp(1 - cdLeft / Math.max(1, i.cdMs));
  } else if (gcdLeft > 0) {
    out.p = clamp((i.srv - i.gcdStart) / Math.max(1, i.gcdEnd - i.gcdStart || GCD_MS));
  }
  return out;
}
const clamp = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

const PLAYER_BODY = 0.45;
/** Same distance the cast check uses: my centre to the target's edge. */
export const edgeDistance = (me: ClientEntity, t: ClientEntity): number =>
  Math.min(Math.hypot(t.x - me.x, t.z - me.z), Math.hypot(t.net.x - me.x, t.net.z - me.z)) - (enemyDef(t)?.radius ?? PLAYER_BODY);

/** Out of range for the current target. Abilities that need no such target are never "out of range". */
export function outOfRange(def: Pick<PlayerAbilityDef, 'target' | 'range'>, me: ClientEntity, t: ClientEntity | null): boolean {
  if (!t || t.state === 'dead') return false;
  if (def.target === 'enemy') return t.hostile && edgeDistance(me, t) > def.range;
  if (def.target === 'ally') return !t.hostile && t.kind === 'player' && t !== me && edgeDistance(me, t) > def.range;
  return false;
}
