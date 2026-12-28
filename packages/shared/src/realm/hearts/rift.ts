import type { Piece } from '../draft.ts';
import { TOOLS, type Ground } from '../grounds.ts';
import { both, way } from './tools.ts';

/** The Riven: they live on what is left, by rope, by weight and by whatever blows over. What stands in the middle of each place: wonders/rift.ts. */
const { E, N, any, line, some } = TOOLS;

export const RIFT = {
  /** The Hawsers. There were twelve, and this one does not lie down. */
  it_does_not_lie_down: { open: 28, seat: [[0, -10, 9]], spot: [4.4, -1], want: ['flat'], crew: [[-14, 6], [14, 6], [-6.5, 20]], gates: [[0, 31]], worn: [[0, 0, 5.4], ...way(6, 31)], pieces: (r) => [
    ...both((s) => [['carved_post', s * 13, -7, any(r)], ['carved_post', s * 16, 0, any(r)]]), ['crane', 14, -12, -0.5, 1.2], ['tool_rack', -7, 3, 0.6], ['barrels', 8, 3], ['stone_sled', 10, 7, -0.5], ['bench', -6, 10, 0.5], ['tent', -15, 13, 2.3], ['campfire', 8, 12], ['notice_board', 8.6, 22, -0.2],
  ] },
  /** The Last Fire. It was never put out, in case somebody was late. */
  in_case_of_somebody_late: { open: 28, seat: [[0, -8, 4.8]], spot: [4.2, -1], want: ['flat'], crew: [[-14, 6], [13, 7], [-6.5, 20]], gates: [[0, 31]], worn: [[0, 0, 5.4], ...way(6, 31)], pieces: (r) => [
    ...both((s) => [['cord_wood', s * 9, -8, s * 0.3], ['bench', s * 6, 3, s * 0.5], ['bench', s * 8, 7, s * 0.8]]), ['long_table', 0, 11, 0], ['bench', 0, 13, N], ['bench', 0, 9, 0], ['chest_stack', -10, -2, 0.4], ['tent', 15, 4, -1.7], ['hide_hut', -16, 10, 2], ['lamp_post', 4, 18], ['notice_board', -8.6, 24, 0.2],
  ] },
  /** The Arches. The tenth is across. */
  the_tenth_is_across: { open: 28, seat: [[-2.2, -8.1, 5.9], [4.4, -8.1, 5.5]], spot: [4.6, -1], want: ['flat'], crew: [[-14, 6], [14, 6], [-6, 20]], gates: [[0, 31]], worn: [[0, 0, 5.4], ...way(6, 31)], pieces: (r) => [
    ...both((s) => [['ruin_house', s * 17, -4, -s * E], ['crates', s * 9, 2, any(r)]]), ...some('rubble', [[-12, -10, 1.2], [13, -11, 1.3]], r), ['cart', -10, 8, 0.6], ['tool_rack', 7, 5, -0.6], ['bench', -5.6, 13, 0.5], ['lamp_post', 4, 14], ['lamp_post', -4, 21], ['notice_board', 8.6, 24, -0.2],
  ] },
  /** The Sundering. There is still a light under the door. */
  light_under_the_door: { open: 28, seat: [[0, -8, 4.4]], spot: [4, -1], want: ['flat'], crew: [[-14, 6], [14, 6], [-6.5, 20]], gates: [[0, 31]], worn: [[0, 0, 5.4], ...way(6, 31)], pieces: (r) => [
    ...both((s) => [...line('ruin_wall', s * 9, -15, s * 19, -11, r, 0.2), ['ruin_house', s * 17, 2, -s * E]]), ['chest_stack', -7, 1, 0.5], ['long_table', 8, 4, -0.4], ['bench', -6, 7, 0.4], ['basket_heap', 10, 9, any(r)], ['cord_wood', -11, 11, 0.7], ...some('rubble', [[-10, -5], [11, -4, 1.2]], r), ['lamp_post', 4, 15], ['notice_board', -8.6, 23, 0.2],
  ] },
  /** The Catch. Stones that have been falling for twenty-six years. */
  still_falling: { open: 28, seat: [[0, -10, 5]], spot: [4.6, -1.6], want: ['flat', 'open'], crew: [[-14, 6], [14, 6], [-6.5, 21]], gates: [[0, 32]], worn: [[0, 0, 5.6], ...way(6, 32, 3.2)], pieces: (r) => [
    ...both((s) => [['rubble', s * 11, -13, any(r), 1.6], ['old_stone', s * 14, -5, any(r), 1.4], ['fish_rack', s * 11, 2, s * 0.5, 1.2]]), ['basket_heap', -7, 4, any(r)], ['crates', 8, 6, any(r)], ['cart', -11, 10, 0.7], ['tool_rack', 8, 11, -0.5], ['bench', -5.4, 15, 0.5], ['hide_hut', 17, 12, -2], ['notice_board', 8.6, 24, -0.2],
  ] },
  /** The Faultworks. Four is very quiet. */
  number_four_is_quiet: { open: 28, seat: [[0, -9, 6]], spot: [4.6, -0.8], want: ['flat'], crew: [[-14, 6], [14, 6], [-6.5, 20]], gates: [[0, 31]], worn: [[0, 0, 5.4], ...way(6, 31)], pieces: (r) => [
    ...both((s) => [['ore_cart', s * 9, 0, s * 0.6], ['rubble', s * 12, -8, any(r), 1.5], ['rubble', s * 16, -1, any(r), 1.3]]), ['tool_rack', -7, 5, 0.6], ['coal_sacks', 8, 6], ['smithy', -18, 7, 1.2], ['crates', 11, 10, any(r)], ['tent', 16, 13, -2.2], ['lamp_post', -4, 14], ['notice_board', 8.6, 22, -0.2],
  ] },
  /** The Hall of Four. The case is still open. */
  not_to_be_interrupted: { open: 28, seat: [[0, -9, 5.4]], spot: [-4.6, -1], want: ['flat'], crew: [[-14, 6], [14, 6], [-7, 21]], gates: [[0, 32]], worn: [[0, 0, 5.4], ...way(6, 32)], pieces: (r) => [
    ...both((s) => [...line('ruin_wall', s * 15, -15, s * 16, 8, r, 0.16), ['chest_stack', s * 9, -6, s * 0.4]]), ...line('ruin_wall', -13, -16, 13, -16, r, 0.1), ...[7, 11, 15].flatMap((z) => both((s) => [['bench', s * 5.4, z, N], ['bench', s * 9.6, z, N]])), ['queue_rail', 3, 20, E], ['candle_cluster', -8, -2], ['notice_board', 8.6, 27, -0.2],
  ] },
  /** The Lean. All of it leans one way. */
  and_no_wind: { open: 28, seat: [[-5.6, -8.6, 4.8], [3.6, -8.6, 6.4]], spot: [4, -1], want: ['flat', 'open'], crew: [[-14, 6], [14, 6], [5.5, 20]], gates: [[0, 31]], worn: [[0, 0, 5], ...way(6, 31)], pieces: (r) => [
    ...both((s) => line('fence', s * 19, -14, s * 19, 8, r, 0.2)), ...line('low_wall', -17, -15, 17, -16, r, 0.14), ['haystack', -13, 3, any(r), 0.8], ['stone_sled', 9, 4, -0.5], ['bench', -6, 4, 0.5], ['tool_rack', -9, 9, 0.7], ['cart', 11, 11, -0.7], ['basket_heap', 7, 14, any(r)], ['signpost', 4, 26, 0.2], ['notice_board', -8.6, 21, 0.2],
  ] },
  /** The Split Temple. The sermon is said to have been better on the right. */
  better_on_the_right: { open: 28, seat: [[0, -9, 4.8]], spot: [4.4, -1], want: ['flat'], crew: [[-14, 6], [17.5, 4], [6.5, 20]], gates: [[0, 31]], worn: [[0, 0, 5.4], ...way(6, 31)], pieces: (r) => [
    ...line('ruin_wall', 13, -15, 14, 9, r, 0.14), ...line('ruin_wall', 1, -16, 12, -16, r, 0.1), ...[4, 8, 12, 16].map((z): Piece => ['bench', 6.6, z, N]), ['candle_cluster', 7, -4], ['candle_cluster', -7, -6], ['altar_stone', -6, 2, 0.4, 0.9], ['scaffold', -11, 3, 0.4], ['stone_sled', -9, 9, 0.6], ...some('rubble', [[-13, -9, 1.3], [-15, 1]], r), ['notice_board', -8.6, 22, 0.2],
  ] },
  /** The Loose Ground. In the morning everybody's farm is another size. */
  how_much_one_has: { open: 28, seat: [[0, -10.6, 8.4]], spot: [4.8, -1], want: ['flat', 'open'], crew: [[-14, 6], [14, 6], [-6.5, 20]], gates: [[0, 31]], worn: [[0, 0, 5.4], ...way(6, 31)], pieces: (r) => [
    ...line('low_wall', -20, -10, -10, 3, r, 0.12), ...line('low_wall', 12, -14, 19, 3, r, 0.12), ...line('low_wall', -17, 17, -6, 13, r, 0.12), ['tithe_desk', 8, 4, -0.6], ['bench', -6, 6, 0.4], ['stone_sled', -13, 8, 0.8], ['tool_rack', 9, 9, -0.5], ['cart', 14, 13, -0.6], ['haystack', -16, -4, any(r), 0.8], ['notice_board', 8.6, 21, -0.2], ['signpost', -4, 27, 0.2],
  ] },
  /** The Slant. The bubble is right up at one end. */
  since_breakfast: { open: 28, seat: [[0, -9.8, 8.7]], spot: [4.8, -1], want: ['flat'], crew: [[-14, 6], [14, 6], [-6.5, 20]], gates: [[0, 31]], worn: [[0, 0, 5.4], ...way(6, 31)], pieces: (r) => [
    ...both((s) => [['scaffold', s * 15, -8, s * 0.2, 1.1], ['cut_stones', s * 10, 1, s * 0.4]]), ['cottage', -18, 6, 1.9], ['tithe_desk', 8, 6, -0.6], ['tool_rack', -7, 5, 0.6], ['barrels', 12, 8], ['bench', -5.6, 12, 0.5], ['cart', 13, 14, -0.7], ['notice_board', 8.6, 22, -0.2], ...some('rubble', [[-13, -3], [16, 1]], r),
  ] },
  /** The Scald. Hot, says the one, and cold, says the other. */
  hot_says_the_one: { open: 28, seat: [[0, -11.4, 9.8]], spot: [4.8, -0.8], want: ['flat'], crew: [[-14, 7], [14, 7], [-6.5, 21]], gates: [[0, 32]], worn: [[0, 0, 5.4], ...way(6, 32)], pieces: (r) => [
    ...both((s) => [['f_basin', s * 8, 2, any(r), 1.3], ['bench', s * 6, 7, s * 0.4], ['fish_rack', s * 12, 1, s * 0.5]]), ['cord_wood', -14, -7, 0.4], ['cord_wood', -15, -3, 0.5], ['barrels', 14, -5], ['basket_heap', 9, 11, any(r)], ['pelt_rack', -10, 11, 0.6], ['hide_hut', 17, 12, -2.1], ['lamp_post', 4, 16], ['notice_board', -8.6, 24, 0.2],
  ] },
  /** The High Tideline. It is waiting for it to come back. */
  waiting_for_the_tide: { open: 28, seat: [[0, -9.5, 6]], spot: [4.8, -0.8], want: ['flat', 'open'], crew: [[-14, 6], [14, 6], [-6.5, 20]], gates: [[0, 31]], worn: [[0, 0, 5.4], ...way(6, 31)], pieces: (r) => [
    ['rowboat', -11, -3, 0.7, 1.3], ['rowboat', 13, 0, -0.9, 1.3], ['rowboat', -13, 9, 1.4, 1.2], ...both((s) => [['fish_rack', s * 9, 5, s * 0.4, 1.1]]), ['barrels', 8, 9], ['tool_rack', -7, 2, 0.6], ['bench', 6, 13, -0.5], ['crates', 14, 12, any(r)], ['f_bell', -5, 15], ['notice_board', 8.6, 23, -0.2], ['old_stone', 16, -9, any(r), 1.3],
  ] },
  /** The Gate Field. It is locked all the same. */
  locked_all_the_same: { open: 28, seat: [[0, -8, 4.4]], spot: [4.4, -1], want: ['flat', 'open'], crew: [[-14, 6], [14, 6], [-6.5, 20]], gates: [[0, 31]], worn: [[0, 0, 5.4], ...way(6, 31)], pieces: (r) => [
    ...both((s) => [['old_stone', s * 12, -10, any(r), 1.4], ['altar_stone', s * 7, 5, s * 0.3, 0.8], ['shield_rail', s * 10, 11, s * 0.4]]), ['tool_rack', -7, 0, 0.6], ['tent', 16, 2, -1.7], ['campfire', 9, 6], ['bench', 9, 9, N], ['crates', -12, 5, any(r)], ['lamp_post', 4, 17], ['notice_board', -8.6, 23, 0.2],
  ] },
  /** The Broken Causeway. Fire on one side, sea on the other. */
  where_they_meet: { open: 28, seat: [[0, -9.8, 9.2]], spot: [4.8, -0.4], want: ['flat'], crew: [[-14, 6], [14, 6], [-6.5, 20]], gates: [[0, 31]], worn: [[0, 0, 5.4], ...way(6, 31)], pieces: (r) => [
    ['chimney_stack', -14, -9, any(r)], ['rubble', -12, -2, any(r), 1.4], ['ember_brazier', -8, 2], ['ember_brazier', -9, 8], ['rowboat', 13, -4, -0.6, 1.2], ['f_basin', 9, 2, any(r), 1.2], ['fish_rack', 11, 7, -0.6], ['tool_rack', -6, 12, 0.5], ['bench', 6, 12, -0.5], ['weapon_rack', -13, 10, 0.8], ['notice_board', 8.6, 22, -0.2],
  ] },
  /** The Hush. It has stopped at one side. */
  one_could_hear_a_pin: { open: 28, seat: [[0, -9.6, 6.7]], spot: [4.8, -0.8], want: ['flat'], crew: [[-14, 6], [14, 6], [-6.5, 20]], gates: [[0, 31]], worn: [[0, 0, 5.4], ...way(6, 31)], pieces: (r) => [
    ...[5, 9, 13, 17].flatMap((z) => both((s) => [['bench', s * 5.6, z, N], ['bench', s * 9.8, z + 0.4, N]])), ...both((s) => [['old_stone', s * 13, -9, any(r), 1.4], ['candle_cluster', s * 7, -2]]), ['chest_stack', -9, 0, 0.4], ['f_bell', 10, -1], ['tent', -17, 8, 1.8], ['notice_board', 8.6, 24, -0.2],
  ] },
  /** World's Edge. All forty are tight. */
  all_forty_are_tight: { open: 28, seat: [[-3, -9, 6], [3, -9, 6]], spot: [4.8, -0.8], want: ['flat', 'open'], crew: [[-14, 6], [14, 6], [-6.5, 21]], gates: [[0, 32]], worn: [[0, 0, 6], ...way(7, 32, 3.2)], pieces: (r) => [
    ...both((s) => [['carved_post', s * 13, -4, any(r)], ['carved_post', s * 13, 3, any(r)], ['bench', s * 6, 7, s * 0.4]]), ['tool_rack', -8, 2, 0.6], ['crates', 10, 3, any(r)], ['barrels', 12, 8], ['campfire', -9, 11], ['tent', -16, 9, 1.8], ['tent', 17, 12, -2], ['lamp_post', 4, 16], ['notice_board', -8.6, 24, 0.2],
  ] },
  /** Quarrel Down. Nobody can say any more what about. */
  what_about: { open: 28, seat: [[0, -10, 7.4]], spot: [5, 0.2], want: ['flat', 'open'], crew: [[-14, 7], [14, 7], [-6.5, 22]], gates: [[0, 33]], worn: [[0, 1, 5.6], ...way(7, 33, 3.2)], pieces: (r) => [
    ...[-15, -5, 5, 15].map((x, i): Piece => [(['ember_brazier', 'f_basin', 'old_stone', 'shield_rail'] as const)[i]!, x, x * x * 0.02 - 1.4 + (Math.abs(x) < 6 ? 6 : 0), 0, 1]), ...both((s) => [['banner', s * 8, 12], ['banner', s * 12, 16], ['barricade', s * 11, 4, s * 0.4]]), ['weapon_rack', -9, 8, 0.6], ['bench', 5, 17, -0.4], ['tent', 18, 9, -1.8], ['notice_board', -8.6, 25, 0.2],
  ] },
} satisfies Record<string, Ground>;
