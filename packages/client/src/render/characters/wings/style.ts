import type { V3 } from '../../materials/geo/index.ts';

/** How something flies, as opposed to what it is made of. Lengths in rig units, angles in radians, for scale 1. */
export interface FlightStyle {
  /** Wing beats per second when working hard. Big things beat slowly: scaled by the root of the size. */
  rate: number;
  /** How far the arm swings to either side of level when hovering. */
  amp: number;
  /** m/s from which it would rather glide than row. */
  glide: number;
  /** How far it stands on its tail when hovering. */
  rear: number;
  /** How much the body rises and falls with every beat. */
  heave: number;
  /** Held above level while gliding. */
  rise: number;
  /** Never comes down: the height it keeps over the ground (bats, moths, ghosts with wings). */
  aloft?: number;
  /** Hind legs in fast flight, from where they stand: up and back; and how far they still dangle when hovering. */
  tuck: readonly [up: number, back: number]; dangle: number;
  /** Centre of the body: what it turns around in the air, as [y, z]. */
  centre: readonly [number, number];
  /** How the wing lies when it is folded, left side, as directions seen from the ribs: upper arm, forearm, fingers, and where its upper side then faces. Walkers on their wrists only use `hand`, `face` and `fan`. */
  fold: { arm: V3; fore: V3; hand: V3; face: V3; /** Angle between folded fingers. */ fan: number };
  /** Resting line of the tail, link by link: up is positive; and how springy it is. */
  tail: readonly number[]; whip: number;
  /** Half thickness of the tail at its root and tip: how close to the ground it lies. */
  girth: readonly [number, number];
}
