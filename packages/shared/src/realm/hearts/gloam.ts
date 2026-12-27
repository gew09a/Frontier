import type { Piece } from '../draft.ts';
import { TOOLS, type Ground } from '../grounds.ts';
import { rows } from './tools.ts';

/** Gloamwood: where nobody pays, and what comes to the window about it. What stands in the middle of each: wonders/gloam.ts. */
const { E, W, N, S, j, any, line, some, graves } = TOOLS;
const both = (of: (side: -1 | 1) => readonly Piece[]): Piece[] => [...of(-1), ...of(1)];
const way = (from: number, to: number, r = 2.6): [number, number, number][] => Array.from({ length: Math.round((to - from) / 6) + 1 }, (_, i): [number, number, number] => [0, from + i * 6, r]);

export const GLOAM = {
  /** The Noon Slope. Benches in rows, a stall for buns, and before them a dial as high as a house with one hour on it. */
  one_hour_only: { open: 20, seat: [[0, -13, 5]], spot: [3.4, -5.4], want: ['flat', 'open'], crew: [[-15, 4], [15, 6], [0, 23]], gates: [[0, 33]], worn: [[0, -5, 5], ...way(4, 32), [-12, 8, 3], [12, 8, 3]], pieces: (r) => [
    ...[3, 7.4, 11.8, 16.2].flatMap((z, k) => both((s) => [5.6, 10.2, 14.8].map((x): Piece => ['bench', s * x, z + Math.abs(x) * 0.12, N - s * 0.12, 1.1 - k * 0.02]))).filter(() => r() > 0.1), ['tithe_desk', 6.4, 22, -0.5], ['market', -9, 24, 0.9], ['notice_board', 5, 29, -0.2], ...both((s) => [['queue_rail', s * 3.6, 21, E], ['queue_rail', s * 3.6, 25, E], ['lamp_post', s * 8, -8]]), ...some('barrels', [[-13, 22], [-6.4, 27]], r), ...line('fence', -20, 20, -20, -6, r, 0.2), ...line('fence', 20, -6, 20, 20, r, 0.25),
  ] },
  /** The Round. The fortieth post. Something has come out of the lamp on it, the way a chick comes out of an egg. */
  number_forty: { open: 16, seat: [[0, -6, 3.4]], spot: [3.2, -1], want: ['flat', 'road'], crew: [[-13, 6], [12, 8], [0, -17]], gates: [[0, 30]], worn: [[0, -4, 5], ...way(4, 30)], pieces: (r) => [
    ...[8, 17, 26].flatMap((z) => both((s) => [['lamp_post', s * 4, z]])).filter((_, i) => i !== 3), ['apple_ladder', -3.4, 1.4, 0.7, 1.4], ['hand_cart', 6, 3, 0.8], ...some('crates', [[8, 1], [9.4, 3, 0.8]], r), ['bench', -6, 5, 0.9], ...some('bone_pile', [[-7, -9], [6, -12]], r, 1, 0.5), ['cart', -11, 17, 1.2], ['barricade', 12, 17, -0.8], ...some('bramble', [[-14, -10], [14, -9], [-9, -16]], r), ['old_stone', 10, -4, 0.4, 0.8], ['signpost', 4.4, 29, 0.2],
  ] },
  /** The High Numbers. Two hundred and eleven, the last of the street. After it there is a doorstep, and no house. */
  the_last_number: { open: 14, seat: [[0, -9, 5]], spot: [9.4, -3], want: ['flat'], crew: [[-12, 7], [13, 6], [0, 20]], gates: [[-4, 33]], worn: [[0, 0, 5], [9, -2, 3], ...way(6, 32, 3)], pieces: (r) => [
    ['townhouse', -13, -8, 0.06], ['burnt_house', -22, -5, 0.3], ['ruin_house', -15, 12, E], ['burnt_house', 15, 13, W], ['ruin_house', 16, 24, W], ['cottage', -16, 23, E], ['cut_stones', 11.4, -7, 0, 1.2], ['gravestone', 8.4, -6.4, 0.1, 0.8], ...both((s) => [6, 15, 24].map((z): Piece => ['lamp_post', s * 5, z])), ['well', 5.6, 8, any(r)], ['cart', -6.4, 18, 1.4], ...line('fence', 8, -12, 19, -11, r, 0.2), ...some('barrels', [[-7, -3], [-8.4, -1.6]], r), ['rubble', 17, -5, any(r)],
  ] },
  /** Ashgarden. The stove they burnt everything in, and round it, in beds, raked, what has come up. */
  raked_every_day: { open: 18, seat: [[0, -11, 5.4]], spot: [3.6, -3], want: ['flat'], crew: [[-14, 5], [14, 4], [0, 21]], gates: [[0, 32]], worn: [[0, -3, 5], ...way(4, 32), [-9, 6, 2.4], [9, 6, 2.4]], pieces: (r) => [
    ...[1, 6, 11, 16].flatMap((z) => both((s) => [6.4, 12, 17.6].map((x): Piece => ['flower_bed', s * x, z, j(r, 0.04), 1.2]))).filter(() => r() > 0.08), ...both((s) => [['stone_sled', s * 9, -5, s * 0.5], ['coal_sacks', s * 7.4, -9.4, any(r)], ['scarecrow', s * 9.2, 13.4, 0]]), ['tool_rack', -6, -3.4, 0.4], ['hand_cart', 5, 21, 0.7], ['cord_wood', -12, -10, 0.2], ['cord_wood', 12, -11, -0.2], ...line('fence', -22, 20, -5, 21, r, 0.12), ...line('fence', 5, 21, 22, 20, r, 0.12), ...line('fence', -22, -4, -22, 19, r, 0.15), ...line('fence', 22, -4, 22, 19, r, 0.15), ['bench', -4, 24, N],
  ] },
  /** Mourners' Row. They are in line. These three have been in it longest, and are stone up to the eyes. */
  first_in_the_line: { open: 20, seat: [[-7, -8, 3], [1.4, -9, 3], [9.6, -8, 3]], spot: [4.8, -3], want: ['flat', 'open'], crew: [[-14, 6], [15, 5], [2, 20]], gates: [[0, 32]], worn: [[0, -4, 5], [-8, -4, 3], [9, -4, 3], ...way(4, 32)], pieces: (r) => [
    ...Array.from({ length: 9 }, (_, i): Piece => ['old_stone', -26 + i * 6.4 + j(r, 0.5), 3.4 + j(r, 0.6), N + j(r, 0.2), 0.7 + r() * 0.3]).filter(([, x]) => Math.abs(x) > 4), ...graves(r, -14, 14, 4, 3), ...graves(r, 14, 14, 4, 3), ...both((s) => [['stone_bench', s * 5, 10, s * -E], ['crow_tree', s * 23, -9]]), ['queue_rail', -18, -4, 0.05], ['queue_rail', 18.6, -4, -0.05], ['cart', 9, 24, 0.7], ...some('rubble', [[-20, -12], [18, -13, 0.8]], r), ['notice_board', -4.4, 27, 0.3],
  ] },
  /** The Black Tents. The large one is open at the front, and before it stands a chair with its back to one. */
  a_chair_for_you: { open: 14, seat: [[0, -10, 7]], spot: [0, 1], want: ['flat'], crew: [[-10, 4], [10, 5], [0, 20], [-17, -6]], gates: [[0, 32]], worn: [[0, 1, 5], ...way(6, 32), [-11, 5, 3.4], [11, 5, 3.4]], pieces: (r) => [
    ...both((s) => [['war_tent', s * 15, 1, -s * 1.1], ['war_tent', s * 17, 11, -s * 1.5], ['war_tent', s * 13, 20, -s * 2.2], ['tent', s * 21, -8, -s * 0.8]]), ['long_table', -6.4, 6, 0.4], ['bench', -6, 8, N + 0.4], ['bench', -7, 4.2, 0.4], ...some('crates', [[7, 7], [8.4, 9.4, 0.8], [6, 10.4]], r), ...some('barrels', [[-9.4, 13], [9, 15]], r), ['cage', 11, -3, any(r)], ['weapon_rack', -10, -2, 0.7], ...both((s) => [['shield_rail', s * 5, 14, s * 0.3], ['shield_rail', s * 5, 25, s * 0.2]]),
  ] },
  /** The Blind Church. Its west front, eleven windows, and the hods and trowels lying where whoever did it went in for the last brick. */
  bricked_from_within: { open: 14, seat: [[0, -9, 7.4]], spot: [4.6, 1.4], want: ['flat'], crew: [[-13, 6], [12, 5], [0, 20]], gates: [[0, 32]], worn: [[0, 1, 5], ...way(8, 32)], pieces: (r) => [
    ...line('abbey_wall', -8, -14, -8, -31, r, 0.12), ...line('abbey_wall', 8, -14, 8, -31, r, 0.2), ['abbey_wall', -5, -32, 0], ['abbey_wall', 1, -32, 0], ...graves(r, -15, 4, 3, 5), ...graves(r, 16, 6, 3, 5), ['cut_stones', 6.4, 3.4, 0.2], ['cut_stones', -7, 1.4, 0.5, 0.9], ['stone_sled', 9, 2, 1.1], ['scaffold', -10.4, -2.4, 0], ...both((s) => [['iron_fence', s * 5.6, 18, 0], ['iron_fence', s * 10, 18, 0], ['iron_fence', s * 14.4, 18, 0]]), ['crow_tree', -19, 20], ...some('rubble', [[12, -9], [-12, -19]], r), ['fallen_bell', 12, -20, 0.6, 1.2],
  ] },
  /** The Sleeping Firs. The largest has been given crutches, so that it does not have to wake up. */
  mind_the_crutches: { open: 9, seat: [[0, -6, 5]], spot: [4.6, 0.6], trees: (r) => rows('fir', [-24, -15, 15, 24], [-22, -12, -2, 8, 18], r, 0.95, 0.2), want: ['flat', 'wood'], crew: [[-10, 5], [11, 7], [0, 19]], gates: [[0, 32]], worn: [[0, 1, 5], ...way(7, 32, 2.2)], pieces: (r) => [
    ['long_table', -7, 4, 0.5], ['stone_bench', 7, 6, -0.7], ['notice_board', -4, 12, 0.3], ['notice_board', 4.4, 21, -0.2], ['felled', -14, 13, 0.7], ['log_pile', 10, 1.4, 0.4], ...some('leaf_drift', [[-5, -12], [7, -10, 0.8], [-9, -3, 0.7]], r), ['tool_rack', -10, 0, E], ...both((s) => [['shield_rail', s * 3.6, 26, s * 0.2]]), ['bramble', 13, -8, any(r)],
  ] },
  /** The Wake Garden. Of yew, clipped every Thursday: somebody lying down, and somebody who sits with him. */
  clipped_on_thursdays: { open: 14, seat: [[0, -7, 6]], spot: [4.6, 1], want: ['flat'], crew: [[-13, 4], [13, 6], [0, 20]], gates: [[0, 33]], worn: [[0, 2, 5], ...way(8, 32), [-11, 2, 2.2], [11, 2, 2.2], [-11, 10, 2.2], [11, 10, 2.2]], pieces: (r) => [
    ...both((s) => [-13, -7, -1, 5, 11, 17].map((z): Piece => ['hedge', s * 17, z, E, 1.5])), ...both((s) => [6, 11].map((x): Piece => ['hedge', s * x, 17.6, 0, 1.3])), ['hedge', -8, -17, 0, 1.6], ['hedge', 0, -17.4, 0, 1.6], ['hedge', 8, -17, 0, 1.6], ...both((s) => [['topiary', s * 6, 21, 0], ['topiary', s * 11, 6, s * 0.4], ['stone_bench', s * 6.4, 7, s * -1.2], ['flower_bed', s * 11, -3, 0.1], ['grave_light', s * 3.4, 24, 0]]), ['long_table', -6, 2, 0.3], ['apple_ladder', 7.6, -3.4, -0.6, 1.3], ['tool_rack', 12.6, 12, W], ['bench', 0, -14.6, 0],
  ] },
  /** The Blackwater. The derrick, and in the net, still dripping, what they took for stars. */
  a_good_catch: { open: 14, seat: [[0, -8, 5]], spot: [3.6, -0.6], want: ['shore', 'flat'], crew: [[-12, 5], [12, 6], [0, 19]], gates: [[0, 31]], worn: [[0, -1, 5], ...way(6, 31), [-10, 0, 3], [10, 0, 3]], pieces: (r) => [
    ['rowboat', -10, -8, 0.4, 1.3], ['rowboat', 11, -9, -0.3, 1.3], ['rowboat', -16, 2, 1.2, 1.1], ['net_rack', -8, 4, 0.3], ['net_rack', 9, 4, -0.3], ['net_rack', 14, 0, E], ...both((s) => [['duckboard', s * 3, 4, 0], ['duckboard', s * 3, 10, 0]]), ...some('barrels', [[6, 8], [7.4, 9.6], [-5.4, 9]], r), ['sod_hut', -13, 15, 2.2], ['campfire', -6.4, 14], ...some('driftwood', [[-19, -10, 1.3], [18, -13, 1.4]], r), ['bench', 6.4, 13.6, N], ['signpost', -3.6, 27, 0.3],
  ] },
  /** The Long Ropes. Where all of them meet there is a knot, as large as a cow, so that nobody has to ask. */
  the_knot: { open: 16, seat: [[0, -5, 5]], spot: [3.8, 1.6], want: ['flat', 'open'], crew: [[-14, 6], [14, 4], [0, -18]], gates: [[0, 32]], worn: [[0, 0, 5], ...way(6, 32), [-12, -5, 2.6], [12, -5, 2.6], [-20, -7, 2.4], [20, -7, 2.4]], pieces: (r) => [
    ...both((s) => [8, 14, 20, 26].map((z): Piece => ['queue_rail', s * 2.7, z, E, 1.2])), ...both((s) => [10, 16, 22].map((x): Piece => ['queue_rail', s * x, -2.4 - x * 0.12, s * 0.1, 1.2])), ['sash_mast', -14, 12, 0.4, 0.9], ['longhouse', 17, 15, -2.2], ['bench', -5.6, 4, 0.8], ['tool_rack', 7, 6, -0.6], ...some('coal_sacks', [[9, 8], [10.4, 5]], r), ['net_rack', -12, 2, 0.6, 1.2], ['signpost', -9, -10, 0.4], ['f_bell', 6, -3], ['cart', 11, 21, -0.4], ['osier_rack', -9, 19, 0.5],
  ] },
  /** The Lantern Heaps. The oldest of them, ninety years high, with a stair in it and a rail. */
  sorted_by_year: { open: 16, seat: [[0, -11, 8]], spot: [4, -1], want: ['flat'], crew: [[-13, 5], [13, 7], [0, 21]], gates: [[0, 33]], worn: [[0, 0, 5], ...way(6, 33), [-13, 3, 3], [13, 3, 3]], pieces: (r) => [
    ...([[-15, -3, 1.9], [15, -4, 1.7], [-18, 10, 1.6], [18, 9, 1.8], [-11, 19, 1.3], [12, 20, 1.4]] as const).map(([x, z, s]): Piece => ['loot_pile', x, z, any(r), s]), ...both((s) => [['signpost', s * 9.6, 1, 0], ['signpost', s * 13, 14, 0], ['ore_cart', s * 5.6, 12, s * 0.2]]), ['tithe_desk', 6.6, 4, -0.7], ['bench', 8.4, 5.6, -2.4], ['tool_rack', -7, 3, 0.6], ['crates', -8.4, 6, 0.4], ['hand_cart', -5.6, 23, 0.8], ['war_tent', 20, 20, -2], ...some('rubble', [[-8, 12, 0.6], [8, 16, 0.6]], r),
  ] },
  /** The Still Pool. One willow stands in it, in full leaf, with the sun on it. There is no sun. */
  eleven_in_the_morning: { open: 14, seat: [[0, -7, 5.6]], spot: [3.4, 0.6], want: ['flat', 'low'], crew: [[-13, 4], [13, 3], [0, 19]], gates: [[0, 31]], worn: [[0, 1, 4], ...way(6, 31, 2.2)], pieces: (r) => [
    ...some('old_stone', [[-8, -2, 0.8], [8.6, -4, 0.9], [-6, -14, 0.8], [7, -14, 0.7]], r), ['stone_bench', -5.6, 3.6, 2.4], ['stone_bench', 6, 4.6, -2.4], ['f_cloak', -4, 5.6, 0.4], ['basket_heap', -7.4, 5.4, any(r), 0.6], ['long_table', 9, 8, -0.4], ['bench', 9.6, 9.8, N - 0.4], ...[-13, 13].map((x): Piece => ['crow_tree', x, 13]), ...some('driftwood', [[-12, -8], [13, -9]], r), ['duckboard', 0, 4, 0], ['duckboard', 0, 9.6, 0.1], ['signpost', 3, 27, 0.2],
  ] },
  /** The House of Curtains. A front with nine windows, and over all of it, drawn, one pair. */
  a_fine_afternoon: { open: 16, seat: [[0, -11, 8]], spot: [4.4, 0], want: ['flat'], crew: [[-13, 6], [13, 6], [0, 22], [-15, -6]], gates: [[0, 34]], worn: [[0, 0, 6], ...way(6, 34, 3.2), [-10, 4, 2.6], [10, 4, 2.6]], pieces: (r) => [
    ['fountain', 0, 12, 0], ...both((s) => [['hedge', s * 13, -4, E, 1.5], ['hedge', s * 13, 2, E, 1.5], ['hedge', s * 8, 21, 0, 1.4], ['angel_statue', s * 5, 5, s * -0.4], ['angel_statue', s * 5, 19, s * -0.6], ['long_table', s * 9, 9, s * 0.3], ['bench', s * 9.4, 10.8, N + s * 0.3], ['banner', s * 4, 27], ['stone_bench', s * 8, 15, s * -0.8]]), ['awning', -9, 9, 0.3], ['candle_cluster', 9, 7.4, any(r)], ['pay_wagon', 17, 14, 1.2], ['pay_wagon', 19, 20, 1.4],
  ] },
  /** The Works. The tower with the hoist, one vat still hanging in it, and forty more waiting their turn. */
  one_note_held: { open: 16, seat: [[0, -10, 6]], spot: [4, -1.4], want: ['flat'], crew: [[-13, 4], [13, 5], [0, 21], [0, -21]], gates: [[0, 33]], worn: [[0, -1, 5], ...way(6, 33, 3), [-12, 0, 3.4], [12, 0, 3.4]], pieces: (r) => [
    ...[2, 6.2, 10.4].flatMap((z) => both((s) => [9, 13.2, 17.4].map((x): Piece => ['cistern', s * x, z + j(r, 0.2), any(r), 1.1]))).filter(() => r() > 0.12), ...line('abbey_wall', -12, -18, -12, -6, r, 0.1), ...line('abbey_wall', 12, -18, 12, -6, r, 0.2), ...both((s) => [['abbey_arch', s * 6, 17, 0], ['barrels', s * 5.6, 4.4]]), ['ore_cart', -5, 9, 0.2], ['ore_cart', 4.6, 13, 0], ['crane', 17, -4, -0.9], ['name_wall', -17, 17, 1], ['resin_still', 15.6, 18, -1.2], ['coal_sacks', -8, 14, any(r)], ...some('rubble', [[-16, -9], [9, 22, 0.8]], r),
  ] },
  /** The Rent Office. The door has a brass plate. What has been put through it for ninety years has begun to come out again. */
  please_push: { open: 14, seat: [[0, -9, 7]], spot: [3.4, 0.4], want: ['flat'], crew: [[-13, 5], [13, 6], [0, 21]], gates: [[0, 32]], worn: [[0, 1, 5], ...way(7, 32, 3)], pieces: (r) => [
    ...both((s) => [5, 9.4, 13.8, 18.2].map((z): Piece => ['queue_rail', s * 3.4, z, E])), ['notice_board', -6.4, 4, 0.5], ['tithe_desk', 8, 6, -0.6], ['chest_stack', 10, 3.4, -0.8], ...some('crates', [[-9, 2], [-10.4, 4.4, 0.8], [11, 9]], r), ['ruin_house', -16, -4, 0.5], ['burnt_house', 17, -5, -0.4], ...both((s) => [['lamp_post', s * 5.4, 24], ['stone_bench', s * 7, 13, s * -E], ['iron_fence', s * 10, -1, 0]]), ['pay_wagon', 12, 17, -0.7], ['name_wall', -13, 14, E], ['rubble', 9, -14, any(r)],
  ] },
  /** The Unlit Tree. On the one side the benches of those who used to come and ask it how it was, on the other the Chandlery, with a drill. */
  never_tapped: { open: 34, seat: [[0, -9, 9], [0.4, 6.8, 3.6]], spot: [4.4, 4.6], want: ['flat'], crew: [[0, 15], [-17, 9], [19, 6]], gates: [[0, 38]], worn: [[0, 6, 6], [-11, 9, 5], [12, 10, 6], ...way(14, 36)], pieces: (r) => [
    ...[13, 17.5, 22].flatMap((d, k) => [-1.02, -0.78, -0.54].map((a): Piece => ['stone_bench', Math.sin(a) * d - 2, Math.cos(a) * d - 3 + k * 0.4, a + N, 1])).filter(() => r() > 0.14), ['old_stone', -21, 2, E, 1.1], ['old_stone', -22.4, 9.6, E - 0.2, 0.9],
    ['bandit_tent', 19, 14.6, -2.2], ['bandit_tent', 23.4, 9, -1.7], ['cart', 10.6, 16.4, 0.5], ...some('crates', [[14.4, 9.4], [16, 11.4, 0.8]], r), ...some('barrels', [[12.4, 5.4], [20.4, 19]], r), ['cord_wood', 24.6, 2, 0.2], ['tool_rack', 11, 1.6, W], ['stone_sled', 6.6, 13.6, 0.9], ['notice_board', 7.4, 24, -0.4], ...some('rubble', [[-13, 22, 0.8], [-26, -9]], r, 1, 0.3), ['bramble', -17, -13, any(r)], ['bramble', 16, -15, any(r)],
  ] },
} satisfies Record<string, Ground>;
