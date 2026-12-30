import type { StructureKind } from '../frontier/layout.ts';
import { cos, sin } from '../exact.ts';
import { deckOf, type Deck } from '../settlements/decks.ts';
import type { Collider } from '../world.ts';

/**
 * What the Vhar burn their fires on: a mountain of black steps, and one stair up the front of it. Somebody who fights his way there walks up to the fire, so it is no
 * box one bumps into but ground: a deck for each step of the mountain and a slope for the stair, steep and still not too steep for feet (CONTINENT_CLIMB). Whoever draws it keeps to
 * these numbers, whatever it looks like (client templeKit.ts does). Origin in the middle of its footprint, the stair to +z.
 */
export interface Stepped {
  /** Half its width and its depth at the foot, and at the top. */ readonly foot: readonly [hx: number, hz: number]; readonly crown: readonly [hx: number, hz: number];
  /** Where the middle of the mountain is, along z: the stair is before it. */ readonly back: number; /** Up to where the fire stands. */ readonly high: number; readonly tiers: number;
  /** Half the width of the stair, and of the walls beside it that somebody could sit on. */ readonly stair: number; readonly curb: number; /** Rise per metre. */ readonly steep: number;
}
const PYRE: Stepped = { foot: [7.6, 6.8], crown: [3, 2.8], back: -3.1, high: 10, tiers: 4, stair: 1.9, curb: 2.5, steep: 0.98 };
const TEMPLE: Stepped = { foot: [20, 16.5], crown: [6.6, 6], back: -16.3, high: 44, tiers: 9, stair: 4.2, curb: 5.6, steep: 1.02 };
export const STEPPED: Readonly<Partial<Record<StructureKind, Stepped>>> = { vhar_pyre: PYRE, vhar_pyre_cold: PYRE, vhar_temple: TEMPLE, vhar_temple_cold: TEMPLE };
/** The k-th step of the mountain, 0 the lowest: half its width and depth, and how high its top is. They draw in quickly at first and then less. */
export const steppedTier = (s: Stepped, k: number): { hx: number; hz: number; top: number } => { const t = (k / (s.tiers - 1)) ** 0.86; return { hx: s.foot[0] + (s.crown[0] - s.foot[0]) * t, hz: s.foot[1] + (s.crown[1] - s.foot[1]) * t, top: (s.high * (k + 1)) / s.tiers }; };
/** Along z: where the stair ends on top, and where it begins on the ground. */
export const stairOf = (s: Stepped): { top: number; foot: number } => { const top = s.back + s.crown[1]; return { top, foot: top + s.high / s.steep }; };

const TOE_M = 1.5;
interface At { readonly kind: string; readonly x: number; readonly z: number; readonly yaw: number }
/** What one stands on there, over the ground `y`. Nothing for whatever is no such mountain. */
export function decksOf(o: At, y: number): Deck[] {
  const s = STEPPED[o.kind as StructureKind]; if (!s) return []; const c = cos(o.yaw), n = sin(o.yaw), at = (v: number): [number, number] => [o.x + n * v, o.z + c * v], out: Deck[] = [];
  for (let k = 0; k < s.tiers; k++) { const t = steppedTier(s, k); out.push(deckOf(...at(s.back), t.hx, t.hz, o.yaw, y + t.top, 0)); }
  // It goes on under the ground for a little: the land before it may lie a hand lower than in the middle, and nobody steps up on to an edge that high.
  const { top, foot } = stairOf(s), long = foot + TOE_M - top; out.push(deckOf(...at((top + foot + TOE_M) / 2), s.curb, long / 2, o.yaw, y + s.high - (long / 2) * s.steep, -s.steep));
  return out;
}
/** For whoever cannot climb: arrows, eyes, those who look for a way round. Each stands on the step it is part of (`top: 0`), so that nobody on the stair ever feels it. */
export function steppedColliders(o: At): Collider[] {
  const s = STEPPED[o.kind as StructureKind]; if (!s) return []; const c = cos(o.yaw), n = sin(o.yaw), out: Collider[] = [], { hx, hz } = steppedTier(s, 0), side = (hx - s.curb) / 2;
  const put = (u: number, v: number, x: number, z: number): void => { out.push({ k: 'box', x: o.x + u * c + v * n, z: o.z - u * n + v * c, hx: x, hz: z, yaw: o.yaw, h: s.high / s.tiers, tag: o.kind, top: 0 }); };
  for (const e of [-1, 1]) put(e * (s.curb + side), s.back + hz - 0.6, side, 0.6); for (const e of [-1, 1]) put(e * (hx - 0.6), s.back, 0.6, hz - 1.2); put(0, s.back - hz + 0.6, hx, 0.6);
  return out;
}
