import type { EvadeWhy } from '@frontier/shared';
import type { ClientEntity } from '../../contracts.ts';

/**
 * Where floating numbers go. Every owner has two columns (right: things I press, left: things that
 * tick), each split into lanes. A number takes the free lane nearest the middle and keeps it until
 * it has nearly faded, so numbers never print over each other and never jump around at random.
 */
export type Side = 1 | -1;

export const LANES = 7;
/** Order in which lanes are offered: the middle, then alternately above and below. */
const LANE_ORDER = [0, 1, -1, 2, -2, 3, -3] as const;
export const LANE_PX = 27;

export class LaneBook {
  private readonly freeAt = new Float64Array(LANES);
  /** Picks `span` neighbouring lanes (crits are taller) and holds them until `until`. Returns the lane offset. */
  take(now: number, until: number, span: 1 | 2 = 1): number {
    for (const l of LANE_ORDER) if (this.isFree(l, span, now)) return this.hold(l, span, until);
    // All busy: reuse whichever frees up first. Its number is the most faded one.
    let best = 0;
    for (let i = 1; i < LANES; i++) if (this.freeAt[i]! < this.freeAt[best]!) best = i;
    return this.hold(best - (LANES >> 1), 1, until);
  }
  reset(): void { this.freeAt.fill(0); }
  private index(lane: number): number { return lane + (LANES >> 1); }
  private isFree(lane: number, span: number, now: number): boolean {
    for (let s = 0; s < span; s++) {
      const i = this.index(lane + s);
      if (i >= LANES || this.freeAt[i]! > now) return false;
    }
    return true;
  }
  private hold(lane: number, span: number, until: number): number {
    for (let s = 0; s < span; s++) { const i = this.index(lane + s); if (i < LANES) this.freeAt[i] = until; }
    return lane;
  }
}

export interface FctPose { x: number; y: number; scale: number; alpha: number }

/** Time for the number to arc out from the body to its lane. */
const HOP = 0.16;
const DRIFT_PX = 12;

/** Pose at `t` (0..1 of `life` ms) relative to the owner. `span` lanes tall, `crit` overshoots. */
export function fctPose(t: number, lifeMs: number, side: Side, lane: number, span: 1 | 2, crit: boolean, calm: boolean, out: FctPose): FctPose {
  const s = (t * lifeMs) / 1000;
  const hop = Math.min(1, s / HOP);
  const ease = 1 - (1 - hop) ** 3;
  // Lanes further from the middle also sit further out: the column bows around the body.
  const reach = 40 + Math.abs(lane) * 6;
  out.x = side * reach * (0.45 + 0.55 * ease);
  out.y = -(lane + (span - 1) / 2) * LANE_PX - DRIFT_PX * t + (1 - ease) * 14;
  if (calm) out.scale = 1;
  else if (crit) out.scale = s < 0.07 ? 0.6 + (s / 0.07) * 1.15 : 1 + 0.75 * Math.exp(-(s - 0.07) * 16);
  else out.scale = s < 0.05 ? 0.7 + (s / 0.05) * 0.5 : 1 + 0.2 * Math.exp(-(s - 0.05) * 22);
  out.alpha = t < 0.68 ? 1 : Math.max(0, 1 - (t - 0.68) / 0.32);
  return out;
}

export type FctStyle = 'direct' | 'crit' | 'auto' | 'dot' | 'heal' | 'healcrit' | 'hot' | 'hurt' | 'hurtcrit' | 'word' | 'wordbig';
export const FCT_LIFE: Readonly<Record<FctStyle, number>> = {
  direct: 1050, crit: 1350, auto: 850, dot: 850, heal: 1150, healcrit: 1350, hot: 900, hurt: 1100, hurtcrit: 1300, word: 1100, wordbig: 1500,
};
/** Ticks arriving this close together become one number that counts up. */
export const MERGE_MS = 550;

/** Why somebody one was fighting turns round and is whole again. */
export const QUITS: Readonly<Record<EvadeWhy, string>> = {
  safe: 'You are on safe ground. Step outside to hunt',
  far: 'It came too far from its place and has gone home',
  way: 'It found no way to you and has gone home',
};
/** Damage words for a hit that did nothing. */
export const nullWord = (dst: Pick<ClientEntity, 'state'> | undefined): string => (dst?.state === 'evade' ? 'Evade' : 'Immune');
