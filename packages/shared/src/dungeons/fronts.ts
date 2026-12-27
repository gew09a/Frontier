/**
 * What one stands before in the country, as far as one can bump into it: x to the right of whoever comes out, z the way he
 * looks, the doorway at the origin. How it looks is drawn on the same numbers in the client's env/kit/fronts/. By the
 * dungeon's id; one that is not in list.ts yet has no door, whatever stands here.
 */
export type FrontWall = { x: number; z: number; hx: number; hz: number; h: number; /** Against the front. */ yaw?: number } | { x: number; z: number; r: number; h: number };
export interface Front { walls: readonly FrontWall[]; /** Trees make way this far for the building and for whoever arrives. */ clear: number }

/** For whoever has none of his own: a doorway of cut stones in a bank of earth. */
const PLAIN: Front = { clear: 13, walls: [{ x: -3.1, z: -1.2, hx: 1.5, hz: 1.3, h: 4.6 }, { x: 3.1, z: -1.2, hx: 1.5, hz: 1.3, h: 4.6 }, { x: 0, z: -2.4, hx: 1.7, hz: 0.6, h: 4.6 }] };

export const FRONTS: Readonly<Record<string, Front>> = {
  /** A gable with a doorway, a stump of a tower on its left hand, and what is left of the nave. */
  drowned_abbey: {
    clear: 17,
    walls: [{ x: -3.7, z: -0.5, hx: 2, hz: 0.75, h: 9 }, { x: 3.7, z: -0.5, hx: 2, hz: 0.75, h: 8 }, { x: 0, z: -2.2, hx: 1.9, hz: 0.6, h: 8 }, { x: -7.4, z: -1.6, r: 2.1, h: 13 }, { x: 5.4, z: -4.2, hx: 0.6, hz: 3.4, h: 5 }, { x: -5.6, z: -5.4, hx: 0.6, hz: 2.4, h: 5 }],
  },
};
export const frontOf = (id: string): Front => (Object.hasOwn(FRONTS, id) ? FRONTS[id]! : PLAIN);
