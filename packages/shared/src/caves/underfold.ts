import type { Collider } from '../world.ts';
import type { CaveDef, CaveSpot, Knot } from './index.ts';

/**
 * The Underfold: flint workings under the White Ewe of Hollowdown, older than any writing there. The bank north-east of her has a cut in it;
 * from there it goes down in a wide bow, under the plateau and back under the hill, until one stands under her heart. All of it at its true
 * place, so on the map one sees oneself walk below her.
 */
/** Here the grass comes up to the bank without a hump: whoever walks out again still has himself in the picture. */
const MOUTH = { x: -3792, z: 2290 } as const;
/** The mouth lies so much higher than the workings were first measured from. */
const HIGHER = 3.8;

/** x, z, metres under the mouth, half the width, height. */
const down = (y: number, list: readonly (readonly [x: number, z: number, under: number, wide: number, high: number])[]): Knot[] => list.map(([x, z, d, w, h]) => [x, z, y - d, w, h]);

/** Where the ways meet, so that they join up. */
const FLOOR = [-3834, 2338, 3.6] as const, FOLD = [-3861, 2378, 6.2] as const;
/** The hall under her heart, and the water in it. */
export const HEART = { x: -3917, z: 2437 } as const;
export const POOL = { x: -3931, z: 2446, r: 4.6, under: 10.95 + HIGHER } as const;

/** What one walks round. Drawn in client/src/render/env/caves/dress.ts, at the same places. */
const box = (x: number, z: number, hx: number, hz: number, yaw: number, h: number): Collider => ({ k: 'box', x, z, hx, hz, yaw, h, tag: 'cave' });
const STANDS: readonly Collider[] = [
  box(-3861.6, 2372.6, 1, 0.1, Math.PI / 2 - 0.12, 1.1), box(-3861.9, 2374.6, 1, 0.1, Math.PI / 2 + 0.05, 1.1), box(-3864.4, 2378.7, 1, 0.1, 0.16, 1.1), box(-3866.3, 2379, 1, 0.1, 0.05, 1.1), box(-3866.4, 2375.3, 0.85, 0.3, Math.PI / 2 + 0.3, 0.6),
  box(-3841.6, 2330.9, 0.3, 0.6, 0.9, 0.6), { k: 'circle', x: -3839.6, z: 2330.4, r: 0.5, h: 0.5, tag: 'cave' },
];

const at = (x: number, z: number, yaw?: number): CaveSpot => ({ x, z, ...(yaw === undefined ? {} : { yaw }) });
const E = 'hollowdown:';

export const UNDERFOLD: CaveDef = {
  id: 'underfold', name: 'The Underfold', zone: 'continent', area: `${E}white_ewe`, sheet: 1,
  plan(land) {
    const top = land(MOUTH.x, MOUTH.z), y = top - HIGHER;
    return {
      mouths: [{ id: 'underfold', x: MOUTH.x, z: MOUTH.z, yaw: 0, half: 1.7, from: 0, to: 1 }],
      colliders: STANDS,
      shape: {
        rough: 0.85, seed: 41,
        arms: [
          // In, and round the bend before anybody outside could look further.
          down(top, [[-3792, 2282, 0, 2.6, 5], [-3792, 2290, 0, 2.3, 3.9], [-3791, 2299, 0.9, 2.3, 3.9], [-3796.5, 2310, 2.4, 3, 4.7], [-3810, 2317.5, 4.2, 2.3, 3.9], [-3823, 2326, 5.8, 2.6, 4.2], [FLOOR[0], FLOOR[1], FLOOR[2] + HIGHER, 7.2, 5.4]]),
          // A second bay of the floor where they knapped: nobody has made it round.
          down(y, [[FLOOR[0], FLOOR[1], FLOOR[2], 6, 5], [-3841, 2332, 3.7, 4.2, 4.2]]),
          // Along the flint, and no higher than it lay: here somebody runs with his head in, and the lens hangs close behind him.
          down(y, [[FLOOR[0], FLOOR[1], FLOOR[2], 3, 3.6], [-3843, 2347, 4.4, 1.85, 2.9], [-3851, 2356, 5, 1.75, 2.8], [-3856, 2366, 5.6, 1.95, 3], [FOLD[0], FOLD[1], FOLD[2], 3, 3.6]]),
          // The long way, for whoever has a load, or a fight, with him.
          down(y, [[FLOOR[0], FLOOR[1], FLOOR[2], 3.4, 4], [-3829, 2351, 4.3, 2.5, 4], [-3825.5, 2363, 5, 3, 4.5], [-3833, 2375, 5.6, 2.4, 3.9], [-3846, 2381, 6, 2.8, 4.2], [FOLD[0], FOLD[1], FOLD[2], 8.6, 5.2]]),
          // A blind one: they gave it up.
          down(y, [[-3825.5, 2363, 5, 1.9, 3], [-3814, 2368, 5.2, 1.7, 2.9], [-3807, 2375, 5.3, 2.6, 2.9]]),
          // Down to the heart.
          down(y, [[FOLD[0], FOLD[1], FOLD[2], 4, 4], [-3872, 2390, 7.3, 2.3, 3.9], [-3879, 2402, 8.4, 2.6, 4.2], [-3891, 2411, 9.4, 2.2, 3.9], [-3904, 2424, 10.1, 7.5, 6.6], [HEART.x, HEART.z, 10.4, 11, 9.4], [-3930, 2445, 10.5, 7.4, 6.6]]),
        ],
        pillars: [[-3909, 2440, 1.5], [-3839.5, 2340, 0.9], [-3855.5, 2385, 0.9]],
        shelves: [
          { x: POOL.x, z: POOL.z, r: POOL.r - 0.4, y: y - 11.4, slope: 4.2 },
          // Where they stood to reach the upper band.
          { x: -3920.5, z: 2430.5, r: 2.4, y: y - 9.4, slope: 2.4 },
        ],
      },
    };
  },
  life: {
    spawns: [
      { enemy: `${E}gallery_bat`, level: 10, roam: 3, ...at(-3796.5, 2309) },
      { enemy: `${E}knapper`, level: 10, roam: 0, ...at(-3841.5, 2331, -2.2) },
      { enemy: `${E}mower`, level: 10, roam: 2, ...at(-3830, 2343) },
      { enemy: `${E}mower`, level: 10, roam: 3, ...at(-3826, 2363) },
      { enemy: `${E}gallery_bat`, level: 10, roam: 1.5, ...at(-3808, 2374) },
      { enemy: `${E}mower`, level: 10, roam: 2, ...at(-3845, 2381) },
      { enemy: `${E}pale_tup`, level: 10, roam: 3, mild: true, ...at(-3863, 2374) },
      { enemy: `${E}pale_tup`, level: 10, roam: 3, mild: true, ...at(-3857, 2382) },
      { enemy: `${E}pale_tup`, level: 10, roam: 2.5, mild: true, ...at(-3866, 2380) },
      { enemy: `${E}knapper`, level: 11, roam: 1, ...at(-3879, 2401) },
      { enemy: `${E}mower`, level: 11, roam: 1.5, ...at(-3902, 2420) },
      { enemy: `${E}knapper`, level: 11, roam: 1, ...at(-3920.5, 2431, 2.4) },
      { enemy: `${E}goodman_edge`, level: 11, roam: 0, ...at(-3920, 2441, 2.2) },
    ],
    people: [{ id: `${E}lisle`, ...at(-3933.2, 2440.6, 1.9) }],
    things: [
      { id: `${E}lisle_leaf`, ...at(-3790.4, 2297.8) }, { id: `${E}lisle_leaf`, ...at(-3838.5, 2334.5) }, { id: `${E}lisle_leaf`, ...at(-3808, 2374.6) }, { id: `${E}lisle_leaf`, ...at(-3864.5, 2374) }, { id: `${E}lisle_leaf`, ...at(-3890, 2410.4) }, { id: `${E}lisle_leaf`, ...at(-3905, 2427) },
    ],
  },
};
