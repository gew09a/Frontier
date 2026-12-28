import type { Piece } from '../draft.ts';
import { TOOLS, type Ground } from '../grounds.ts';
import { both, way } from './tools.ts';

/** The Pale Waste: a dinner that has been snowed up for nine hundred years. What stands in the middle of each place: wonders/pale.ts. */
const { E, W, N, S, any, j, line, some, graves } = TOOLS;

export const PALE = {
  /** The Kitchen Garden. The ridge of the glasshouse has come up through the snow. Inside there is still a row of something. */
  still_labelled: { open: 28, seat: [[0, -10.4, 9]], spot: [4.4, -0.4], want: ['flat', 'open'], crew: [[-13, 5], [13, 5], [-9, 19.5]], gates: [[0, 31]], worn: [[0, 0, 5], ...way(6, 31), [-10, 5, 2.4], [10, 5, 2.4]], pieces: (r) => [
    ...[3, 7.6, 12.2, 16.8].flatMap((z) => both((s) => [['cold_frame', s * 7, z, 0], ['veg_bed', s * 11.4, z, 0], ['signpost', s * 15, z, j(r, 0.2), 0.7]])), ['hand_cart', -5, 19, 0.7], ['tool_rack', 7, -2, -0.4], ['basket_heap', -6.6, -1, any(r), 0.8], ['scarecrow', 9, 21, 0], ['rain_barrel', -8, -3.4], ...line('low_wall', -20, 22, -6, 23, r, 0.15), ...line('low_wall', 6, 23, 20, 22, r, 0.15), ['shed', 17, -6, -0.9],
  ] },
  /** Outside the Walls. The baker's chimney is warm, and there are rungs in it, and a basket on a string. */
  one_of_them_is_warm: { open: 28, seat: [[0, -8.6, 5.6]], spot: [3.4, -2], want: ['flat'], crew: [[-12, 5], [12, 6], [-6.5, 20]], gates: [[0, 30]], worn: [[0, -2, 5], ...way(4, 30)], pieces: (r) => [
    ...some('chimney_stack', [[-10, -4, 0.8], [11, -6, 0.9], [-14, 6, 0.7], [15, 5, 0.8], [-8, -15, 0.8], [9, -16, 0.7]], r, 1, 0), ['bench', -4.6, -1, 0.8], ['bench', 5.6, 2, -1], ['long_table', -7, 4, 0.4], ['basket_heap', 6.6, -3.4, any(r), 0.7], ['hand_cart', -5, 9, 0.6], ['campfire', 7, 9], ['notice_board', 8.6, 21, -0.2], ['stone_sled', 10, 13, 0.8], ...some('crates', [[-9, 11], [-10.4, 13]], r), ['signpost', -4, 26, 0.2],
  ] },
  /** The King's Road. They have a coach on the hook, out of the shaft as far as the windows, and nobody likes to look in. */
  as_far_as_the_windows: { open: 28, seat: [[0, -9.3, 7.6]], spot: [4, -0.6], want: ['flat', 'open'], crew: [[-13, 5], [13, 5], [-6.5, 20]], gates: [[0, 31]], worn: [[0, 0, 5], ...way(6, 31, 3), [-10, 1, 3], [10, 1, 3]], pieces: (r) => [
    ...both((s) => [['scaffold', s * 8.4, -7, s * 0.2, 1.2], ['log_pile', s * 9, 2, s * 0.3], ['rubble', s * 12, -12, any(r), 1.2], ['lamp_post', s * 5, 9]]), ['tool_rack', -6, 2, 0.4], ['crates', 7.4, 5, any(r)], ['barrels', 9, 7], ['tent', -14, 13, 1.8, 1.2], ['tent', 15, 14, -1.9, 1.2], ['campfire', -9, 14], ['stone_sled', 6, 14, 0.6], ['signpost', -4, 24, 0.3], ['bench', -10.4, 16, 0.7], ['coal_sacks', 12, 10, any(r)],
  ] },
  /** The Gate. One walks in under the top of the arch and has to duck. The sentries stand where they stood, only higher up. */
  who_goes_there: { open: 28, seat: [[-6.4, -8, 4.4], [6.4, -8, 4.4]], spot: [2, 0.6], want: ['flat', 'open'], crew: [[-13, 6], [13, 6], [-8.5, 22], [0, -20]], gates: [[0, 33], [0, -30]], worn: [...[-26, -20, -14, -8, -2, 4, 10, 16, 22, 28, 33].map((z): [number, number, number] => [0, z, 2.8])], pieces: (r) => [
    ...both((s) => [...line('castle_wall', s * 12, -8, s * 28, -9, r, 0.16), ['ember_brazier', s * 5, 5, 0], ['weapon_rack', s * 8, 4, s * -0.5], ['banner', s * 4.4, 12], ['barricade', s * 6, 19, s * 0.4]]), ['tithe_desk', -7, 9, 0.6], ['war_tent', 16, 12, -1.7], ['bench', 9, 8, -2.2], ['rubble', -14, -16, any(r), 1.2], ['rubble', 13, -18, any(r)], ['notice_board', 8.6, 27, -0.2],
  ] },
  /** The Shafts. Number two hundred and six. It was two hundred and seven yesterday. */
  number_206: { open: 28, seat: [[0, -8, 5]], spot: [4, -1], want: ['flat'], crew: [[-12, 4], [12, 6], [6.5, 20.5], [-10, 16]], gates: [[0, 31]], worn: [[0, -1, 5], ...way(5, 31), [-10, 4, 3], [10, 4, 3]], pieces: (r) => [
    ...([[-9, 2], [9, 1], [-13, 10], [13, 10], [-8, 18], [9, 18]] as const).flatMap(([x, z]): Piece[] => [['dug_pit', x, z, any(r), 1], ['signpost', x + 2.6, z + 1.8, 0.2, 0.7]]), ['ore_cart', 5.6, 5, 0.3], ['ore_cart', -5, 9, 0.1], ['tool_rack', 7, -5, -0.6], ['log_pile', -8, -7, 0.3], ...some('rubble', [[-15, -4, 1.3], [15, -6, 1.2]], r), ['tent', 17, 3, -1.4, 1.2], ['watch_kettle', -4, 14, 0], ['bench', -5.6, 15.4, 0.6], ['cord_wood', 15, 15, 0.8],
  ] },
  /** The Cold Stairs. The door to the family, with an uncle on either side. Somebody has swept, and put down a mat. */
  wipe_your_feet: { open: 28, seat: [[0, -11.3, 7]], spot: [4, -1.6], want: ['flat'], crew: [[-13.5, 2], [13, 5], [-6.5, 20]], gates: [[0, 32]], worn: [[0, -1, 5], ...way(5, 32, 3)], pieces: (r) => [
    ...both((s) => [['frozen_wall', s * 11, -11, s * 0.2], ['frozen_wall', s * 17, -9, s * 0.4], ['angel_statue', s * 5, 5, s * -0.5], ['angel_statue', s * 5, 14, s * -0.5], ['grave_light', s * 3.6, 9, 0], ['grave_light', s * 3.6, 19, 0], ['stone_bench', s * 8, 2, s * -0.8]]), ...graves(r, -15, 9, 3, 4), ...graves(r, 15, 9, 3, 4), ['tool_rack', -6, -2.6, 0.4], ['weapon_rack', 8, -4, -0.4], ['candle_cluster', 1.6, 24, any(r)],
  ] },
  /** The Iced Hall. One dormer looks out. It has candles in it, and they burn from the wick upwards. */
  best_not_to_look: { open: 28, seat: [[0, -9.6, 7.6]], spot: [3.4, -1.4], want: ['flat', 'open'], crew: [[-13, 4], [14.5, 5], [6.5, 19]], gates: [[0, 31]], worn: [[0, -1, 5], ...way(5, 31, 2.2)], pieces: (r) => [
    ...some('chimney_stack', [[-9, -13, 1.1], [10, -12, 1], [-15, 2, 0.9], [16, 0, 1]], r, 1, 0), ...line('fence', -20, 9, -6, 9, r, 0.2), ...line('fence', 6, 9, 20, 9, r, 0.2), ['apple_ladder', -5, -2.4, 0.5, 1.3], ['bench', 6.6, 2, -2.4], ['f_cloak', 5, 4, 0.6], ['frozen_tower', -18, -9, 0.2], ['stone_sled', 9, 14, 0.7], ['tent', -13, 16, 1.9, 1.1], ['campfire', -8, 17], ...some('crates', [[12, 5], [13.4, 7]], r), ['signpost', 4, 25, 0.2],
  ] },
  /** The Breaking Edge. Half a house. The other half went on a Tuesday, and the table was laid across. */
  went_on_a_tuesday: { open: 28, seat: [[0, -9.8, 7.8]], spot: [4.4, -0.6], want: ['shore', 'flat'], crew: [[-11.5, 6], [13, 6], [-6.5, 20]], gates: [[0, 31]], worn: [[0, 0, 5], ...way(6, 31)], pieces: (r) => [
    ...both((s) => [['frozen_wall', s * 13, -11, s * 0.3], ['queue_rail', s * 7, -2, s * 0.2], ['queue_rail', s * 10.4, -3, s * 0.4]]), ['f_ribs', -16, 4, 0.7, 1.7], ['rowboat', 16, 0, 0.8, 1.2], ['chest_stack', -6, 4, 0.5], ['bench', -8, 6, 0.7], ['long_table', 8, 6, -0.3], ['hand_cart', -5, 11, 0.8], ...some('crates', [[-10, 3], [-9, 9]], r), ['sod_hut', 14, 15, -1.8], ['campfire', 8, 14], ['notice_board', 8.6, 24, -0.3], ['log_pile', -13, 13, 0.6],
  ] },
  /** The Long Silence. The bell that says when it has stopped snowing. They have had to wrap it up. */
  it_has_not_been_rung: { open: 28, seat: [[0, -8.9, 6.4]], spot: [3.8, -1.4], want: ['flat', 'open'], crew: [[-13, 4], [13, 5], [-6.5, 19]], gates: [[0, 31]], worn: [[0, -1, 4.6], ...way(5, 31, 2.2)], pieces: (r) => [
    ...both((s) => [7, 12, 17].map((x): Piece => ['f_cairn', s * x, 3 + x * 0.3, any(r), 1])), ['stone_bench', -6, 2, 0.8], ['stone_bench', 6.4, 3, -0.8], ['chest_stack', 8, -3, -0.5], ['basket_heap', -7, -4, any(r), 0.9], ['hide_hut', -15, 13, 1.6], ['hide_hut', 16, 12, -1.7], ['rune_stone', -11, -11, 0.3], ['rune_stone', 12, -12, -0.3], ['tithe_desk', 6, 10, -0.6], ['stone_sled', -7, 14, 0.5], ['carved_post', -4, 24], ['carved_post', 4, 24],
  ] },
  /** The Blue Wall. All the snow there has been, in order, and at the very bottom one line as thin as a tablecloth. */
  the_first_evening: { open: 28, seat: [[0, -11, 8]], spot: [5, -0.4], want: ['flat'], crew: [[-13, 5], [14, 7], [-6.5, 21]], gates: [[0, 32]], worn: [[0, 0, 5], ...way(6, 32), [-10, 1, 3], [10, 1, 3]], pieces: (r) => [
    ...both((s) => [['frozen_wall', s * 13, -12, s * 0.3], ['frozen_wall', s * 19, -9, s * 0.5], ['ember_brazier', s * 7, 1, 0]]), ['apple_ladder', -5, -1.6, 0.3, 1.8], ['apple_ladder', -9, -2.4, 0.2, 1.4], ['long_table', 9, 6, -0.4], ['chest_stack', 12, 4, -0.6], ['bench', 9.6, 8, N - 0.4], ['notice_board', -6, 9, 0.5], ['tool_rack', -9, 4, 0.7], ['tent', -14, 15, 2, 1.2], ['campfire', -8, 16], ...some('cut_stones', [[14, 12], [15.4, 15]], r), ['signpost', 4, 27, 0.2],
  ] },
  /** The Skylights. The tallest spire of the house has come through, and at the top of it somebody has left the light on. */
  nobody_has_sat_down: { open: 30, seat: [[0, -10, 7]], spot: [4.8, -0.6], want: ['high', 'flat'], crew: [[-14, 5], [14, 6], [-6.5, 22]], gates: [[0, 35]], worn: [[0, 0, 5.4], ...way(6, 35, 2.8)], pieces: (r) => [
    ...some('chimney_stack', [[-14, -8, 1.2], [15, -10, 1.1], [-11, 9, 0.9], [13, 11, 0.9]], r, 1, 0), ...both((s) => [['cold_frame', s * 8, 3, s * 0.2], ['cold_frame', s * 11, 6, s * 0.1], ['cold_frame', s * 8, 9, s * -0.1], ['frozen_tower', s * 20, -4, 0], ['angel_statue', s * 5, 17, s * -0.4]]), ['bench', 6.6, 5.4, -2.4], ['apple_ladder', -5.4, -1, 0.4, 1.6], ['long_table', -7, 14, 0.4], ['stone_sled', 9, 19, 0.6], ['tent', -15, 20, 2.1, 1.2], ['signpost', 4, 29, 0.2],
  ] },
  /** The Frozen Quay. The Homeward, with her sails set, up to the rail in ice. The gangway is down. */
  all_aboard: { open: 28, seat: [[0, -9, 7.4]], spot: [5, 0.6], want: ['flat', 'open'], crew: [[-14, 5], [14, 6], [-6.5, 22]], gates: [[0, 33]], worn: [[0, 1, 5], ...way(7, 33)], pieces: (r) => [
    ...[4, 9, 14].flatMap((z) => both((s) => [['crates', s * 6, z, any(r)], ['chest_stack', s * 9, z + 1, s * 0.3]])).filter(() => r() > 0.15), ['f_ribs', -18, -14, 0.5, 2.4], ['f_ribs', 19, -12, -0.4, 2], ['rowboat', -15, -4, 0.7, 1.3], ['rowboat', 16, -3, -0.6, 1.3], ['long_table', -9, 18, 0.4], ['f_bell', 7, 1.6], ['queue_rail', -4, 19, E], ['queue_rail', 4, 19, E], ['sod_hut', 15, 18, -1.9], ['lamp_post', -4, 26],
  ] },
  /** The Rows. Two of them lean together. On each stands who it is, and under that who is being him. */
  being_him: { open: 28, seat: [[0, -9.5, 7.6]], spot: [3.8, -2], want: ['flat', 'open'], crew: [[-11, 4], [13, 6], [-6.5, 23]], gates: [[0, 33]], worn: [[0, -1, 5], ...way(5, 33), [-10, 4, 2.2], [10, 4, 2.2]], pieces: (r) => [
    ...graves(r, -13, 7, 5, 5), ...graves(r, 13, 7, 5, 5), ...both((s) => [['stone_bench', s * 5, 5, s * -E], ['grave_light', s * 3.4, 12, 0], ['grave_light', s * 3.4, 20, 0], ['iron_fence', s * 9, 20, 0], ['iron_fence', s * 13.6, 20, 0]]), ['tool_rack', -7, -4, 0.5], ['long_table', 8, -5, -0.4], ['candle_cluster', 9, -3, any(r)], ['crow_tree', -17, -11], ['carved_post', 6, 26],
  ] },
  /** The Other Table. Four hundred of them, all different, and at the head of it one that somebody has made out of the rest. */
  all_different: { open: 28, seat: [[0, -10, 5.6]], spot: [4, -2], want: ['flat', 'open'], crew: [[-14, 4], [14, 6], [-6.5, 23]], gates: [[0, 34]], worn: [[0, -2, 5], ...way(4, 34), [-5, 8, 2.4], [5, 8, 2.4]], pieces: (r) => [
    ...[2, 5.8, 9.6, 13.4, 17.2].flatMap((z, k): Piece[] => [['long_table', 0, z, E], ...both((s) => [[k % 2 ? 'bench' : 'stone_bench', s * 2.6, z, s * -E, 0.8]])]).filter(([, x, z]) => !(x === 0 && z > 16)), ...both((s) => [4, 9, 14].map((z): Piece => ['bench', s * (7 + r() * 2), z, any(r), 0.9])), ['war_tent', -17, -6, 0.9], ['war_tent', 18, -5, -0.9], ['ember_brazier', -6, -4, 0], ['ember_brazier', 7, -5, 0], ['coal_sacks', 14, 16, any(r)], ['pay_wagon', -14, 18, 1.1], ['banner', -4, 26], ['banner', 4, 26],
  ] },
  /** The Cold Miles. The coach stands where it stood. The step is down, and in the snow before it is the first shoe. */
  she_got_out_here: { open: 28, seat: [[0, -8, 6.4]], spot: [3.6, 0], want: ['flat', 'open', 'road'], crew: [[-13, 4], [13, 6], [-6.5, 21]], gates: [[0, 32]], worn: [[0, 0, 4], ...way(6, 32, 2)], pieces: (r) => [
    ...both((s) => [10, 18, 26].map((z): Piece => ['carved_post', s * 5, z, 0, 0.8])), ['horse_line', -9, -6, 0.3], ['chest_stack', 7, -5, -0.4], ['chest_stack', 8.4, -3, 0.5], ['f_cloak', 2, 9, 0.4], ['f_cloak', -1.4, 17, 1.2], ['campfire', -7, 5], ['hide_hut', -16, 9, 1.4], ['stone_bench', 6.6, 6, -1], ['frozen_wall', 15, -10, -0.3], ...some('f_cairn', [[-12, 16], [12, 15]], r, 1, 0), ['signpost', 4.4, 13, 0.4], ['rune_stone', -11, -12, 0.3],
  ] },
  /** The King's Teeth. In Bonechapel they have carved him, with the nut. He opens, if one is strong enough. */
  which_nut: { open: 28, seat: [[0, -9.2, 5.8]], spot: [3.8, -1.4], want: ['flat', 'open'], crew: [[-13, 5], [13, 5], [-6.5, 21]], gates: [[0, 33]], worn: [[0, -1, 5], ...way(5, 33)], pieces: (r) => [
    ...both((s) => [['old_stone', s * 9, -8, 0, 1.8], ['old_stone', s * 14, -5, 0, 1.5], ['old_stone', s * 18, 1, 0, 1.2], ['stone_bench', s * 6, 6, s * -0.7], ['carved_post', s * 4, 14], ['carved_post', s * 4, 22]]), ['tithe_scale', 9, 4, -0.5, 0.7], ['basket_heap', -7, 2, any(r)], ['basket_heap', -8.4, 4, any(r), 0.8], ['hide_hut', 16, 15, -1.8], ['campfire', 10, 16], ['tool_rack', -10, 8, 0.8], ...some('rubble', [[-15, 12], [-6, -15, 0.8]], r), ['notice_board', 8.6, 27, -0.2],
  ] },
} satisfies Record<string, Ground>;
