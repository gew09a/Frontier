import type { Piece } from '../draft.ts';
import { TOOLS, type Ground } from '../grounds.ts';
import { both, way } from './tools.ts';

/** Frostmere: guests who have been helped to pack. What stands in the middle of each place: wonders/frost.ts. */
const { E, W, N, any, line, some } = TOOLS;

export const FROST = {
  /** The Draughts. The largest barn has nine quilts sewn together for a door, and it is not enough. */
  nine_quilts: { open: 32, seat: [[0, -10.3, 8.8]], spot: [5, -0.6], want: ['flat', 'open'], crew: [[-14, 5], [14, 6], [-6.5, 23.5]], gates: [[0, 32]], worn: [[0, 0, 5.4], ...way(6, 32, 3), [-10, 3, 3], [10, 3, 3]], pieces: (r) => [
    ['cottage', -17, -3, 0.8], ['cottage', 18, 0, -1], ...both((s) => [['haystack', s * 11, -12, any(r)], ['pelt_rack', s * 7, 4, s * 0.3]]), ['well', -7, 10, any(r)], ['cart', 9, 11, 0.7], ['log_pile', 11, 5, 0.3], ['long_table', -9, 6, 0.4], ['basket_heap', -11, 8, any(r), 0.8], ...line('low_wall', -20, 18, -5, 20, r, 0.15), ...line('low_wall', 5, 20, 20, 18, r, 0.15), ['bench', 6, 15, -0.6], ['chop_block', 13, 7.6],
  ] },
  /** The Ice Sheds. Somebody has got into number four at night and stacked the blocks: a seat, a back, two arms. */
  rearranged: { open: 32, seat: [[0, -10.2, 7.6]], spot: [4.2, -1.2], want: ['flat', 'shore'], crew: [[-13, 4], [13, 6], [6.5, 20]], gates: [[0, 31]], worn: [[0, -1, 5], ...way(5, 31), [-10, 2, 3], [10, 2, 3]], pieces: (r) => [
    ...both((s) => [['barn', s * 18, -8, s * -0.5], ['cut_stones', s * 9, -8, 0.2, 1.2], ['cut_stones', s * 10, -4, 0.4], ['stone_sled', s * 7, 5, s * 0.4]]), ['tool_rack', -6, 0.6, 0.5], ['crane', 9, 3, -0.7, 1.1], ['tithe_desk', -9, 9, 0.7], ['hand_cart', 5, 11, 0.6], ['barrels', -12, 6], ['log_pile', 14, 11, 0.4], ['notice_board', -8.6, 20, 0.3], ['bench', 7.4, 16, -0.6], ...some('crates', [[-13, 13], [-11, 15]], r),
  ] },
  /** The Stacks. Number nine, Drip Lane. The whole house, from the cellar up, with straw between, and a label. */
  for_the_journey: { open: 32, seat: [[0, -9.4, 7]], spot: [4, -1], want: ['flat', 'open'], crew: [[-13, 4], [15, 3], [-6.5, 20]], gates: [[0, 31]], worn: [[0, -1, 5], ...way(5, 31), [-9, 5, 2.6], [9, 5, 2.6]], pieces: (r) => [
    ...both((s) => [5, 11, 17].flatMap((z, k): Piece[] => [[k % 2 ? 'chest_stack' : 'door_wall', s * 9, z, s * 0.2], [k % 2 ? 'long_table' : 'bench', s * 13, z, s * 0.4]])), ['haystack', -11, -8, any(r)], ['haystack', 12, -9, any(r), 0.9], ...some('basket_heap', [[-6, 3], [6.4, 8, 0.8]], r), ['barrels', -7, 13], ['hand_cart', 5, 14, 0.5], ['tithe_desk', 7, 2, -0.6], ['stone_sled', -16, 0, 0.9], ['carved_post', -4, 25], ['notice_board', 8.6, 25, -0.2],
  ] },
  /** The Neck. A post with a boat made fast to it. The boat hangs. That is where the water was, in April. */
  since_april: { open: 32, seat: [[0, -7.6, 5.6]], spot: [3.4, -1], want: ['shore', 'flat'], crew: [[-13, 4], [13, 5], [6.5, 19]], gates: [[0, 30]], worn: [[0, -1, 4.6], ...way(5, 30)], pieces: (r) => [
    ...both((s) => [['rowboat', s * 9, -7, s * 0.5, 1.2], ['net_rack', s * 8, 3, s * 0.3], ['duckboard', s * 5, -1, s * 0.6]]), ['f_ribs', -15, -11, 0.5, 1.6], ['duckboard', 13, -13, 0.4], ['hide_hut', -15, 10, 1.4], ['campfire', -9, 11], ['barricade', 6, 15, -0.3], ['barricade', -6, 16, 0.4], ['tithe_desk', 7, 9, -0.7], ['weapon_rack', 10, 11, -0.6], ...some('driftwood', [[-10, -14], [16, -4]], r), ['notice_board', 8.6, 23, -0.2],
  ] },
  /** The Roofless Shore. One piece of the ceiling is still up, on its pillar, with the lamp of Netmakers' Corner in it. */
  the_last_ceiling: { open: 32, seat: [[0, -10, 8.4]], spot: [4.6, 0], want: ['shore', 'flat'], crew: [[-15.5, 6.5], [14.5, 8], [-6.5, 20]], gates: [[0, 31]], worn: [[0, 0, 5], ...way(6, 31, 3)], pieces: (r) => [
    ...[4, 11, 18].flatMap((z, k) => both((s) => [[(['hull_house', 'sod_hut', 'net_rack'] as const)[k]!, s * 11, z, s * -E]])), ...both((s) => [['lamp_post', s * 4, 8], ['lamp_post', s * 4, 17], ['barrels', s * 6.4, 13]]), ['net_rack', -8, -2, 0.6], ['fish_rack', 9, -1, -0.5], ['rowboat', -14, -10, 0.8], ['long_table', 7, 9, -0.2], ['bench', 7, 11, N], ...some('cut_stones', [[-8, -13, 1.2], [9, -14, 1]], r), ['signpost', -3.6, 26, 0.2],
  ] },
  /** Where They Stand. The first of them has been standing for longest. There is ice from her knees to the ground. */
  the_first_of_them: { open: 32, seat: [[0, -10.4, 8.4]], spot: [4.4, -0.6], want: ['flat', 'open'], crew: [[-13.5, 4.5], [14, 5], [-6.5, 22]], gates: [[0, 34]], worn: [[0, 0, 5], ...way(6, 34, 2.4)], pieces: (r) => [
    ...some('haystack', [[-10, -3, 0.8], [11, -4, 0.8], [-6, 6, 0.6]], r), ['rider_tent', -17, 8, 1.4], ['rider_tent', 18, 9, -1.5], ['rider_tent', -13, 18, 2.2], ['campfire', -9, 11], ['campfire', 10, 13], ['fish_rack', 12, 8, -0.6], ['pelt_rack', -12, 13, 0.5], ['stone_sled', 7, 17, 0.7], ['bone_totem', -20, -8, 0.3], ['bone_totem', 21, -7, -0.3], ['bench', 7, 5, -2.4], ['watch_kettle', 9.4, 10.6, 0], ['carved_post', -4, 27], ['carved_post', 4, 27],
  ] },
  /** The Leaning Ice. The last there is, a stool, and a man who swears to it. The props are from this week. */
  swears_to_it: { open: 36, seat: [[0, -15.2, 12.5]], spot: [5, -0.4], want: ['high', 'flat'], crew: [[-14, 5], [15, 6], [-6.5, 22]], gates: [[0, 34]], worn: [[0, 1, 5.4], ...way(7, 34)], pieces: (r) => [
    ...both((s) => [['scaffold', s * 12, -8, s * 0.4, 1.4], ['cut_stones', s * 14, -2, s * 0.3, 1.2], ['log_pile', s * 10, 3, s * 0.4]]), ['tithe_desk', -5, 2, 0.4], ['bench', -5.4, 0.4, 0.4, 0.6], ['tool_rack', 9, 0, -0.6], ['crane', 16, -9, -0.6, 1.2], ['stone_sled', 7, 8, 0.4], ['stone_sled', -8, 10, 0.7], ['war_tent', -17, 12, 1.5], ['campfire', -10, 14], ['weapon_rack', -12, 9, 0.6], ['notice_board', 8.6, 26, -0.2], ...some('crates', [[13, 12], [14.4, 14]], r),
  ] },
  /** The Hut Line. The seventh. It stands on legs, for the snow, and its woodpile is higher than it is. */
  leave_it_cut: { open: 32, seat: [[0, -8.8, 6.4]], spot: [3.8, -1], want: ['flat', 'wood'], crew: [[-12, 4], [12, 6], [-6.5, 19]], gates: [[0, 30]], worn: [[0, -1, 5], ...way(5, 30, 2.2)], pieces: (r) => [
    ['chop_block', 5.4, 3, 0], ['cord_wood', 9, -6, 0.2], ['cord_wood', 9.4, -3, 0.2], ['cord_wood', 10, 0, 0.3], ['pelt_rack', -7, 2, 0.4], ['pelt_rack', -10, 5, 0.7], ['stone_sled', -6, 8, 0.6], ['fish_rack', 9, 8, -0.4], ['f_snare', -12, -8, 0.4], ['campfire', 4, 10], ['bench', 5.6, 12, -2.4], ['log_pile', -9, -9, 0.4], ['felled', 13, 14, 0.7], ['signpost', -3.4, 23, 0.3], ['skep', 7, 14, 0],
  ] },
  /** The Long Haul. A sledge as long as a street, with forty doors on it, going north. It has been put down for a moment. */
  back_in_a_minute: { open: 32, seat: [[0, -10.6, 9.8]], spot: [4.8, 0.6], want: ['flat', 'open'], crew: [[-14, 4], [14, 5], [-6.5, 21]], gates: [[0, 32]], worn: [[0, 1, 5], ...way(7, 32, 2.8), [-14, -8, 3], [14, -8, 3], [-21, -8, 3], [21, -8, 3]], pieces: (r) => [
    ...both((s) => [['stone_sled', s * 10, 4, s * 0.8], ['door_wall', s * 13, 10, s * 0.4], ['carved_post', s * 12, -3, 0]]), ['haystack', -9, 10, any(r), 0.8], ['campfire', 7, 12], ['bench', 9, 13.6, -2.4], ['crates', -6, 14, any(r)], ['barrels', 5, 17], ['hide_hut', 16, 18, -2], ['f_cairn', -11, 17], ['f_cairn', 9, 22], ['bone_pile', -16, -14, any(r)], ['signpost', -3.6, 25, 0.3], ['horse_line', -14, 20, 0.4],
  ] },
  /** The Stave Church. Four roofs, one over the other, tarred black, and not a seat to be had since the second hymn. */
  please_be_seated: { open: 32, seat: [[0, -10, 7]], spot: [4.6, 0], want: ['flat'], crew: [[-14, 5], [14, 6], [-6.5, 24]], gates: [[0, 33]], worn: [[0, 0, 5], ...way(6, 33)], pieces: (r) => [
    ...both((s) => [4, 8.4, 12.8].flatMap((z): Piece[] => [['bench', s * 7, z, N, 1.2], ['bench', s * 12, z, N, 1.2]])), ...both((s) => [['rune_stone', s * 4.6, 17, 0], ['carved_post', s * 4, 25], ['fold_wall', s * 9, 21, 0], ['fold_wall', s * 14, 21, 0], ['grave_light', s * 6, 1, 0]]), ['f_bell', -8, -2], ['stone_sled', 10, -4, 0.6], ['chest_stack', -11, -4, 0.4], ['crow_tree', 18, -13], ['long_table', -9, 17, 0.3],
  ] },
  /** The Moot Stone. Two hands. One is Ansa's. If one lies down in the other there is room for one's hat. */
  two_hands: { open: 32, seat: [[0, -8.8, 6.2]], spot: [3.6, -1.6], want: ['open', 'flat', 'high'], crew: [[-13, 4.5], [13, 5], [6.5, 20.5]], gates: [[0, 32]], worn: [[0, -2, 5], ...way(4, 32)], pieces: (r) => [
    ...both((s) => [[s * 7, 3, s * -0.8], [s * 10, 7, s * -1.1], [s * 12, 12, s * -1.4]].map(([x, z, a]): Piece => ['stone_bench', x!, z!, a!])), ['cut_stones', -10, -6, 0.3, 1.7], ['cut_stones', -13, 0, 0.8, 1.7], ['rune_stone', 10, -7, -0.4], ['rune_stone', 14, -3, -0.7], ['campfire', 0, 8], ['door_wall', 8, 17, -0.5], ['long_table', -8, 17, 0.4], ['carved_post', -4, 26], ['carved_post', 4, 26], ...some('f_cairn', [[-16, 9], [17, 8]], r, 1, 0),
  ] },
  /** The Cold Pantry. Three shelves. On the lowest one could stable a horse, and there are cheeses. */
  put_things_back: { open: 32, seat: [[0, -10.3, 6.9]], spot: [4.4, -1], want: ['flat', 'open'], crew: [[-16.5, 3], [12, 7.5], [-6.5, 21]], gates: [[0, 32]], worn: [[0, -1, 5], ...way(5, 32)], pieces: (r) => [
    ...both((s) => [['cut_stones', s * 10, -11, 0.2, 1.8], ['cistern', s * 9, 1, any(r), 1.5], ['cistern', s * 13, 4, any(r), 1.3], ['fallen_bell', s * 11, 11, 0.4, 1.2]]), ['apple_ladder', -5, -2, 0.4, 2], ['basket_heap', 6, 5, any(r), 1.5], ['notice_board', -5, 8, 0.4, 1.4], ['stone_sled', 6, 13, 0.6], ['war_tent', -16, 17, 2], ['tool_rack', -11, 16, 0.6], ...some('bone_pile', [[14, 17, 1.4], [-7, 17]], r), ['lamp_post', 4, 24],
  ] },
  /** White Goods. Two hundred pairs, stood on end by size to save room. One walks in under the largest, and there is a price on it. */
  by_the_pound: { open: 32, seat: [[0, -9, 6]], spot: [4.6, 0], want: ['flat'], crew: [[-13, 5], [13, 5], [-6.5, 20]], gates: [[0, 32]], worn: [[0, 0, 5], ...way(6, 32, 3), [-10, 3, 3], [10, 3, 3]], pieces: (r) => [
    ['tithe_scale', 9, 2, -0.5, 1.1], ...both((s) => [['stone_sled', s * 7, 8, s * 0.5], ['chest_stack', s * 12, 8, s * 0.4], ['war_tent', s * 17, 14, s * -1.7], ['f_ribs', s * 13, -11, s * 0.4, 1.7]]), ['tithe_desk', -8, 2, 0.6], ['crane', -13, -2, 0.7, 1.2], ['cord_wood', 14, -3, 0.4], ['watch_kettle', -9, 14, 0], ['bench', -10.4, 16, 0.6], ...some('barrels', [[6, 14], [7.4, 16]], r), ['tool_rack', 11, 13, -0.6], ['banner', 4.4, 25],
  ] },
  /** Upstairs. The newel post, with the knob, polished on one side at the height of a hand that is as high as a steeple. */
  hold_the_banister: { open: 32, seat: [[0, -10.4, 8]], spot: [5, 0], want: ['flat', 'high'], crew: [[-12.5, 6], [14.5, 7], [7, 21]], gates: [[0, 32]], worn: [[0, 0, 5], ...way(6, 32)], pieces: (r) => [
    ...both((s) => [['cut_stones', s * 12, -4, s * 0.2, 1.6], ['cut_stones', s * 15, 3, s * 0.4, 1.4]]), ['apple_ladder', -6, -1, 0.3, 2], ['scaffold', 9, 1, -0.4, 1.3], ['log_pile', 11, 6, 0.4], ['coal_sacks', -8, 5, any(r)], ['tent', -14, 12, 1.6, 1.2], ['tent', 16, 13, -1.7, 1.2], ['campfire', -9, 12], ['bench', -7.4, 13.4, 0.8], ['basket_heap', 7, 14, any(r), 1.2], ['f_cloak', 5, 18, 0.5, 1.8], ...some('rubble', [[-17, -12, 1.2], [17, -13, 1.2]], r), ['notice_board', 8.6, 25, -0.2],
  ] },
  /** The Rim. A ladle against the wall, the wall being a hill, and beside it onions, which one has to walk round. */
  smell_of_onions: { open: 32, seat: [[0, -10.3, 8.1]], spot: [4.6, 0], want: ['flat'], crew: [[-15, 5], [15, 6], [-6.5, 21]], gates: [[0, 32]], worn: [[0, 0, 5], ...way(6, 32), [-10, 4, 3], [10, 4, 3]], pieces: (r) => [
    ...both((s) => [['cistern', s * 10, -2, any(r), 1.7], ['long_table', s * 9, 6, s * 0.3, 1.5], ['coal_sacks', s * 13, 1, any(r)], ['cord_wood', s * 12, 13, s * 0.5]]), ['basket_heap', -6, 9, any(r), 1.6], ['basket_heap', 7, 11, any(r), 1.4], ['tool_rack', -14, 8, 0.8], ['ember_brazier', -6, 0, 0], ['ember_brazier', 7, -3, 0], ['chop_block', 5, 6, 0, 1.4], ['cage', -11, 18, any(r), 1.2], ['cage', 12, 18, any(r), 1.2], ['bone_pile', 0, 14, any(r), 1.2], ['notice_board', 8.6, 26, -0.2, 1.3],
  ] },
} satisfies Record<string, Ground>;
