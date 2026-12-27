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
  /** The roof of a mill as big as a church, and the gable its loft door is in: the rest is under the fen. */
  sunken_mill: {
    clear: 21,
    walls: [{ x: -4.2, z: -0.6, hx: 2.7, hz: 0.7, h: 10 }, { x: 4.2, z: -0.6, hx: 2.7, hz: 0.7, h: 10 }, { x: 0, z: -9.6, hx: 7, hz: 8.4, h: 13 }, /* The wheel in its pit, the house of its axle, and the sluice. */ { x: 11.5, z: -1.9, hx: 4.6, hz: 1.1, h: 5 }, { x: 11.3, z: -5.6, hx: 2.8, hz: 1.9, h: 3 }, { x: 18.2, z: -0.9, hx: 1.5, hz: 0.5, h: 4 }, { x: -3.8, z: 1.7, r: 1, h: 1.1 }, { x: 3.9, z: 1.5, r: 0.8, h: 1 }],
  },
  /** A cleft in a bluff, curtained with silk. */
  silkfall: {
    clear: 19,
    walls: [{ x: -4.5, z: -2.3, hx: 2.7, hz: 2.2, h: 10 }, { x: 4.6, z: -2.4, hx: 2.7, hz: 2.2, h: 10 }, { x: 0.2, z: -5, hx: 2.6, hz: 2.4, h: 12 }, { x: -8.4, z: -3.2, hx: 2.4, hz: 2.6, h: 7, yaw: 0.4 }, { x: 8.6, z: -3.6, hx: 2.4, hz: 2.5, h: 6, yaw: -0.42 }, { x: 5.3, z: 1.9, r: 1.3, h: 0.9 }],
  },
  /** A lighthouse, the keeper's one room against the foot of it, and two racks of bottles. */
  stormglass_light: {
    clear: 17,
    walls: [{ x: 0, z: -4.7, r: 4.3, h: 24 }, { x: -1.25, z: -0.3, hx: 0.3, hz: 0.5, h: 3.4 }, { x: 1.25, z: -0.3, hx: 0.3, hz: 0.5, h: 3.4 }, { x: -6.4, z: -3.6, hx: 2.2, hz: 2.1, h: 3.4, yaw: 0.18 }, { x: 2.9, z: 0.75, hx: 1.05, hz: 0.3, h: 1.8, yaw: -0.42 }, { x: 4.7, z: -0.35, hx: 1.05, hz: 0.3, h: 1.8, yaw: -0.75 }],
  },
  /** The oldest tree of the wood, with a crack at its root. */
  hollow_heart: {
    clear: 21,
    walls: [{ x: 0, z: -11.2, r: 10.1, h: 30 }, { x: -4.1, z: -1.5, hx: 2.5, hz: 2.5, h: 8, yaw: 0.24 }, { x: 4.1, z: -1.5, hx: 2.5, hz: 2.5, h: 8, yaw: -0.24 }, { x: 3.9, z: 2.3, r: 0.9, h: 1.1 }, { x: -3.7, z: 2.9, r: 0.6, h: 0.9 }],
  },
  /** One wall of a church with an empty window in it, and a small porch that somebody sweeps. */
  undercroft: {
    clear: 17,
    walls: [{ x: -4, z: -1.4, hx: 2.65, hz: 0.7, h: 12 }, { x: 4, z: -1.4, hx: 2.65, hz: 0.7, h: 9 }, { x: 0, z: -2.4, hx: 1.6, hz: 0.5, h: 5 }, { x: -1.42, z: -0.15, hx: 0.24, hz: 0.45, h: 3 }, { x: 1.42, z: -0.15, hx: 0.24, hz: 0.45, h: 3 }, { x: -6.3, z: -0.9, hx: 0.7, hz: 1.1, h: 9 }, { x: 6.3, z: -0.9, hx: 0.7, hz: 1.1, h: 6 }],
  },
  /** The timbered mouth of a pit in a bluff of slate, the headframe behind it, a hut for tallies, a full tub. */
  griffon_shaft: {
    clear: 21,
    walls: [{ x: -4.6, z: -2.2, hx: 2.6, hz: 1.9, h: 6 }, { x: 4.6, z: -2.2, hx: 2.6, hz: 1.9, h: 6 }, { x: 0.2, z: -7.8, hx: 7.6, hz: 5.4, h: 7 }, { x: -8.6, z: -5.6, hx: 2.6, hz: 3.2, h: 3 }, { x: 8.9, z: -5.8, hx: 2.6, hz: 3.4, h: 3 }, { x: 8.2, z: -0.9, hx: 1.55, hz: 1.35, h: 3.2, yaw: -0.24 }, { x: 2.75, z: 3.6, hx: 0.75, hz: 0.98, h: 1.4, yaw: 0.3 }, { x: -5.5, z: 2.3, r: 1.7, h: 1.3 }],
  },
  /** A gate between two square towers, what there is of the wall, a gallows and a drum. */
  deserters_keep: {
    clear: 18,
    walls: [{ x: -3.85, z: -1.9, hx: 1.95, hz: 2.3, h: 10 }, { x: 3.85, z: -1.9, hx: 1.95, hz: 2.3, h: 8.6 }, { x: 0, z: -3, hx: 1.9, hz: 0.5, h: 7 }, { x: -8.6, z: -2.4, hx: 3, hz: 0.75, h: 4.4 }, { x: 7.8, z: -2.4, hx: 2.1, hz: 0.75, h: 2.4 }, { x: 3.5, z: 2.7, r: 0.5, h: 1.6 }, { x: -5.5, z: 2.3, hx: 1.2, hz: 0.9, h: 1, yaw: 0.35 }],
  },
};
export const frontOf = (id: string): Front => (Object.hasOwn(FRONTS, id) ? FRONTS[id]! : PLAIN);
