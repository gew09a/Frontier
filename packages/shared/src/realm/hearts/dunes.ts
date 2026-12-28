import type { Piece } from '../draft.ts';
import { TOOLS, type Ground } from '../grounds.ts';
import { both, way } from './tools.ts';

/** The Sunscar: a country in which everybody keeps a hand over his cup. What stands in the middle of each place: wonders/dunes.ts. */
const { E, W, N, any, line, some } = TOOLS;

export const DUNES = {
  /** The Dry Side. A funnel as large as a house, on legs, for the day it rains here. The queue for it has rails. */
  in_case_of_rain: { open: 26, seat: [[0, -10.7, 7.3]], spot: [3.8, -1.2], want: ['flat', 'open'], crew: [[-13, 5], [13, 6], [-6.5, 21]], gates: [[0, 32]], worn: [[0, -1, 5], ...way(5, 32), [-9, 3, 3], [9, 3, 3]], pieces: (r) => [
    ...both((s) => [6, 10.4, 14.8].map((z): Piece => ['queue_rail', s * 2.8, z, E])), ...both((s) => [[s * 9, -6], [s * 12.6, -3], [s * 9.4, 1]].map(([x, z]): Piece => ['cistern', x!, z!, any(r), 1])), ['bench', -8, 9, 2.6], ['bench', -11, 11, 2.4], ['bench', 9, 10, -2.6], ['awning', 14, 11, -0.8], ['mud_house', -17, 14, 1.4], ['notice_board', 8.6, 21, -0.3], ['crates', 15, 8, any(r)], ...line('low_wall', -20, -14, -6, -18, r, 0.2), ...line('low_wall', 6, -18, 20, -14, r, 0.2),
  ] },
  /** The Thorn Flats. One tree has caught more cloth than all the others together. Somebody comes and irons it. */
  going_somewhere: { open: 26, seat: [[0, -8.4, 5.7]], spot: [3.6, -1.6], want: ['flat', 'open'], crew: [[-13, 4], [10, 5.5], [6.5, 20]], gates: [[0, 31]], worn: [[0, -2, 5], ...way(4, 31)], pieces: (r) => [
    ['long_table', -6, 3, 0.4], ['bench', -6.6, 4.8, N + 0.4], ['basket_heap', -9, 1.4, any(r)], ['basket_heap', 7.4, 2, any(r), 0.8], ...both((s) => [['pelt_rack', s * 9, 9, s * 0.4], ['pelt_rack', s * 13, 6, s * 0.7]]), ['wash_line', 6, 12, 0.3], ['f_wagon', -14, 16, 0.8], ['f_wagon', 15, 18, -1.1], ...some('bone_pile', [[10, -12], [-12, -10]], r), ...some('bramble', [[-17, -4], [17, -3], [-8, 22], [9, 23]], r, 0.9), ['awning', 12, 13, -0.6],
  ] },
  /** Colossus Feet. They come as far as the shin. Between the toes somebody has a stall, for the shade. */
  the_rest_was_going: { open: 38, seat: [[0, -14.6, 15]], spot: [5.6, 2.4], want: ['high', 'flat'], crew: [[-15, 5], [15, 7], [6.5, 24]], gates: [[0, 37]], worn: [[0, 3, 6], ...way(9, 36, 3)], pieces: (r) => [
    ['market', -11, 6, 0.8], ['awning', 13, 3, -0.6], ['bench', 12, 5.4, -2.6], ...some('rubble', [[-18, -4, 1.4], [18, -8, 1.2], [-7, 14, 0.8]], r), ['cart', 10, 15, 0.6], ['crates', -14, 9, any(r)], ['barrels', -8.4, 9.4], ['apple_ladder', 9, -1, -0.4, 1.7], ['notice_board', 8.6, 28, -0.2], ['colossus_head', -23, 12, 1.2, 1.2], ['obelisk', 22, 14, 0.2, 0.9], ...line('low_wall', -20, 20, -6, 24, r, 0.25),
  ] },
  /** The Red Bowl. The whole mesa is an oven, and this is the door of it. */
  baked_at_noon: { open: 26, seat: [[0, -10, 6.5]], spot: [4, -1], want: ['flat'], crew: [[-12, 5], [12, 5], [-6.5, 20]], gates: [[0, 31]], worn: [[0, -1, 5.4], ...way(5, 31), [-10, 3, 3], [10, 3, 3]], pieces: (r) => [
    ...both((s) => [['long_table', s * 8, 3, s * 0.2], ['long_table', s * 13.4, 6, s * 0.4], ['cord_wood', s * 10, -9, s * 0.2], ['basket_heap', s * 6, 6, any(r), 0.9], ['mud_house', s * 18, 14, s * -1.2]]), ['tool_rack', -6.6, -1.6, 0.3], ['hand_cart', 6, 11, 0.6], ['coal_sacks', 12, -5, any(r)], ['coal_sacks', -12, -5, any(r)], ['cistern', -8, 14, any(r)], ['awning', 9, 16, -0.4], ['bench', -5, 17, N], ['notice_board', 8.6, 26, -0.2],
  ] },
  /** The Ribbon. A wheel to lift the river into the fields. Every bucket on it has been sealed by the Measure. */
  every_bucket_sealed: { open: 26, seat: [[0, -8.6, 6.2]], spot: [4.4, -0.6], want: ['shore', 'flat'], crew: [[-13, 5], [13, 6], [6.5, 21]], gates: [[0, 31]], worn: [[0, 0, 5], ...way(6, 31), [-10, 2, 3], [10, 2, 3]], pieces: (r) => [
    ...line('low_wall', -22, -1, -7, -1, r, 0.06), ...line('low_wall', -22, 2, -7, 2, r, 0.1), ...both((s) => [['veg_bed', s * 9, 8, 0.1], ['veg_bed', s * 13, 8, 0.1], ['veg_bed', s * 9, 12, 0.1], ['veg_bed', s * 13, 12, 0.1]]), ['tithe_desk', 8, 2.6, -0.7], ['bench', 10, 4, -2.4], ['awning', 9.4, 3, -0.6], ['mud_house', 19, -3, -1.3], ['cistern', -5, 7, 0], ['cistern', -7, 10, 1], ['notice_board', -8.6, 20, 0.3], ['weapon_rack', 14, 0, -0.8], ['banner', 6, 19], ['net_rack', -16, 14, 0.4],
  ] },
  /** The White Pan. An anchor, standing. The nearest sea is a hundred miles off, and the salt has it by the arms. */
  here_we_stop: { open: 26, seat: [[0, -8, 4.4]], spot: [3.4, -2], want: ['flat', 'open'], crew: [[-13, 5], [14, 4], [6.5, 20]], gates: [[0, 33]], worn: [[0, -2, 5], ...way(4, 32), [-9, 4, 2.6], [9, 4, 2.6]], pieces: (r) => [
    ...[1, 5, 9, 13].flatMap((z) => both((s) => [8, 12, 16].map((x): Piece => ['gravestone', s * x, z, 0, 0.7]))).filter(() => r() > 0.1), ...[3, 7, 11].flatMap((z) => both((s) => [['stone_bench', s * 10, z, 0], ['stone_bench', s * 14, z, 0]])), ['f_ribs', -15, -13, 0.6, 2], ['f_ribs', 16, -12, -0.5, 1.8], ['ore_cart', 5, 14, 0.2], ['tool_rack', -5.4, -1, 0.5], ['cut_stones', -7, -5, 0.3, 1.1], ['cut_stones', 7.6, -6, -0.2, 1.1], ['signpost', 4, 27, 0.2], ['awning', -8, 20, 0.6],
  ] },
  /** The Long Dunes. A mast with a face on it, made of bits of mirror. Whoever stands before it is there four hundred times. */
  you_again: { open: 26, seat: [[0, -8.1, 4.4]], spot: [3.2, -2], want: ['open', 'flat'], crew: [[-13, 4], [13.5, 7.5], [-6.5, 20]], gates: [[0, 32]], worn: [[0, -2, 5], ...way(4, 32, 2.2)], pieces: (r) => [
    ...both((s) => [[s * 8, -3, s * -0.7], [s * 12, 4, s * -1.1], [s * 13, 12, s * -1.6]].map(([x, z, a]): Piece => ['shield_rail', x!, z!, a!])), ['rider_tent', -17, -6, 1], ['rider_tent', 18, -5, -1], ['carpet_roof', -10, 17, 0.6], ['campfire', -8, 11], ['long_table', 9, 17, -0.4], ['chest_stack', 12, 15, -0.7], ...some('f_cairn', [[-5, 8], [5, 8], [-5, 22], [5, 22]], r, 0.8, 0), ['f_pennant', 0, -14], ['bench', -11, 9, 1.2], ['horse_line', 14, 22, 0.3],
  ] },
  /** The Glass Field. Where the largest one came down it has stayed: a tree of glass, upside down, or the right way up. */
  it_came_from_above: { open: 26, seat: [[0, -8.5, 6.8]], spot: [4, -1], trees: () => [[-14, -8, 1.4], [14, -10, 1.6], [-17, 4, 1.1], [17, 3, 1.2], [-9, -16, 1.3], [9, -17, 1.2], [-12, 13, 0.9], [13, 14, 1]].map(([x, z, s]) => ['fulgurite', x!, z!, s!] as const), want: ['open', 'flat'], crew: [[-12, 5], [12.5, 6.5], [-6.5, 20]], gates: [[0, 31]], worn: [[0, -1, 5], ...way(5, 31)], pieces: (r) => [
    ['long_table', 8, 3, -0.4], ['basket_heap', 10.4, 4.4, any(r), 0.8], ['stone_sled', -7, 4, 0.7], ['tool_rack', -9, 1, 0.8], ['awning', 9, 9, -0.6], ['rider_tent', -17, 17, 2.2], ['campfire', -11, 19], ...some('cut_stones', [[-6, -14, 0.8], [7, -13, 0.7]], r), ['crates', 12, 10, any(r)], ['notice_board', 8.6, 24, -0.3], ...some('f_cairn', [[-4, 14], [4, 14]], r, 0.8, 0),
  ] },
  /** The Needle's Eye. Somebody has threaded it. The rope is as thick as a horse, and nobody knows who is sewing. */
  threaded: { open: 26, seat: [[0, -11, 7]], spot: [5, 0.6], want: ['high', 'flat', 'open'], crew: [[-14, 5], [14, 5], [-6.5, 21]], gates: [[0, 33]], worn: [[0, 0, 5], ...way(6, 33)], pieces: (r) => [
    ...some('cliff', [[-14, -13, 1.1], [15, -14, 1.2], [-19, -5, 0.8], [20, -6, 0.8]], r), ...some('rubble', [[-9, -2, 1.1], [10, -4, 1], [-5, 9, 0.7]], r), ['crane', 9, 6, -0.6, 1.1], ['coal_sacks', 12, 8, any(r)], ['tool_rack', -8, 5, 0.6], ['awning', -12, 11, 0.7], ['bench', -11, 13, 2.4], ['mud_house', 17, 16, -1.8], ['barrels', 13, 12], ['signpost', 4, 27, 0.2], ['net_rack', -15, 17, 0.8],
  ] },
  /** The Tomb Road. The seventh, painted last week, by the look of it, and the week before that. */
  number_seven: { open: 26, seat: [[0, -11, 7]], spot: [4.4, 0], want: ['flat'], crew: [[-12.5, 3], [13, 5], [-6.5, 22.5]], gates: [[0, 33]], worn: [[0, 0, 5.4], ...way(6, 33, 3.2)], pieces: (r) => [
    ...both((s) => [['tomb_guardian', s * 6, 8, s * -E], ['tomb_guardian', s * 6, 17, s * -E], ['tomb_wall', s * 12, -11, 0], ['tomb_wall', s * 18, -10, s * -0.2], ['tomb_column', s * 9, -2], ['obelisk', s * 7, 27]]), ['apple_ladder', -5, -1, 0.5, 1.3], ['barrels', -7.4, 0.6], ['bench', 9, 3, -2], ['long_table', -12, 10, 0.8], ['cage_wagon', 14, 14, -0.7], ...some('crates', [[-13, 6], [-14.4, 8]], r), ['rubble', 15, -4, any(r)],
  ] },
  /** The Dry Wells. The ninth. A lid, a chain, a lock as large as a man, and beside it the key, which does not fit. */
  under_lock: { open: 26, seat: [[0, -8.3, 6.4]], spot: [3.8, -0.6], want: ['flat', 'open'], crew: [[-12, 5], [13, 5], [-6.5, 18.5]], gates: [[0, 31]], worn: [[0, 0, 5], ...way(6, 31), [-9, 0, 3], [9, 0, 3]], pieces: (r) => [
    ...both((s) => [['well', s * 11, -3, 0.2], ['well', s * 18, -1, 0.4], ['iron_fence', s * 6, 6, s * 0.2], ['iron_fence', s * 10.6, 6.6, s * 0.1], ['notice_board', s * 5, 13, s * -0.3]]), ['tithe_desk', 8, 3, -0.6], ['weapon_rack', -8, 3, 0.6], ['war_tent', -15, 13, 1.6], ['war_tent', 16, 13, -1.6], ['cistern', 7, 17, any(r)], ['barricade', -5, 22, 0.3], ['barricade', 6, 23, -0.4], ...some('crates', [[12, 9], [13.4, 7]], r), ['banner', -9.4, 25],
  ] },
  /** The Salt Shore. It is as large as a barn, it sits under a sheet, and there is a notice: SALT. */
  not_a_frog: { open: 26, seat: [[0, -11.2, 8.4]], spot: [4.4, -0.6], want: ['shore', 'flat'], crew: [[-13, 5], [13, 5], [-6.5, 20.5]], gates: [[0, 32]], worn: [[0, 0, 5], ...way(6, 32), [-10, 2, 2.6], [10, 2, 2.6]], pieces: (r) => [
    ...both((s) => [6, 12, 18].map((z): Piece => ['notice_board', s * (5 + z * 0.2), z, s * -0.4])), ['rowboat', -13, -8, 0.6, 1.2], ['rowboat', 14, -9, -0.5, 1.2], ['net_rack', -11, 6, 0.4], ['net_rack', 12, 7, -0.4], ['cage', 9, 12, any(r)], ['cage', 11, 14, any(r), 0.9], ['stilt_hut', -17, 14, 1.6], ['long_table', -8, 11, 0.4], ...some('barrels', [[-10, 13], [7, 1]], r), ['bench', 5.6, 22, -0.5], ['duckboard', 0, -17, 0],
  ] },
  /** The Half-Buried. This one looks as though he had only just been told that he may go. */
  told_to_wait: { open: 26, seat: [[0, -11.2, 8.4]], spot: [4.4, -0.6], want: ['flat', 'open'], crew: [[-14, 5], [14, 6], [-6.5, 21]], gates: [[0, 32]], worn: [[0, 0, 5], ...way(6, 32)], pieces: (r) => [
    ['colossus_head', -14, -6, 0.6, 1.2], ['colossus_head', 15, -4, -0.7, 1.05], ['colossus_head', -11, 12, 1.4, 0.8], ['colossus_head', 12, 14, -1.2, 0.9], ['tool_rack', 7, 2, -0.5], ['stone_sled', -7, 3, 0.6], ['scaffold', -7.6, -5, 0.3, 1.1], ['bench', 6, 7, -2.6], ['bench', 8.6, 9, -2.4], ['tithe_desk', -6, 8, 0.6], ['awning', -7, 18, 0.5], ...some('rubble', [[10, -13], [-6, -17, 0.8]], r), ['obelisk', 5, 26, 0.1, 0.7],
  ] },
  /** The Broken Stair. Forty one steps, for kings, and after the forty first there is only the view. */
  mind_the_last_step: { open: 26, seat: [[0, -11, 7]], spot: [5, 0], want: ['flat', 'open'], crew: [[-15.5, 3], [14, 5], [-6.5, 22.5]], gates: [[0, 32]], worn: [[0, 0, 5.4], ...way(6, 32, 3)], pieces: (r) => [
    ...both((s) => [['tomb_column', s * 8, 4], ['tomb_column', s * 8, 12], ['tomb_column', s * 8, 20], ['tomb_guardian', s * 13, -4, s * -0.4]]), ...some('cut_stones', [[-12, 6, 1.4], [12, 8, 1.3], [-15, 14, 1.2], [15, 16, 1.4], [-10, 22]], r), ...some('rubble', [[-17, -10, 1.3], [17, -12, 1.3]], r), ['bench', 5.4, 9, -E], ['f_cloak', -5, 6, 0.4], ['rider_tent', 18, 22, -2], ['cart', -16, 20, 1],
  ] },
  /** The King's Table. As high as a man can reach, and laid, with great care, for one. */
  one_cup: { open: 28, seat: [[0, -8.7, 10.4]], spot: [5.2, 2.4], want: ['flat', 'open'], crew: [[-14, 3], [11.5, 4.5], [-6.5, 22]], gates: [[0, 34]], worn: [[0, 2, 5.4], ...way(8, 34, 2.8)], pieces: (r) => [
    ...both((s) => [['obelisk', s * 12, -13, 0], ['obelisk', s * 14, 6, 0], ['stone_bench', s * 6, 9, s * -0.6], ['tomb_wall', s * 17, -4, s * -E], ['flower_bed', s * 5, 15, 0], ['cistern', s * 9, 13, 0]]), ['basket_heap', -7, 4, any(r), 0.5], ['apple_ladder', -5, 1.6, 0.4, 1.2], ['war_tent', 18, 18, -2.2], ['weapon_rack', 13, 15, -0.7], ['banner', 15, 11], ...some('rubble', [[-15, 13], [-18, 18, 0.8]], r), ['bench', 4.6, 24, -0.5],
  ] },
} satisfies Record<string, Ground>;
