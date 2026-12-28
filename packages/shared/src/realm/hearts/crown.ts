import type { Piece } from '../draft.ts';
import { TOOLS, type Ground } from '../grounds.ts';
import { both, ringOf, way } from './tools.ts';

/** Stormcrown: a farm above the clouds, and all those who have come up to complain about it. What stands in the middle of each place: wonders/crown.ts. */
const { E, N, any, line, some } = TOOLS;

export const CROWN = {
  /** The Iron Gate. They had asked for iron, and people sent what they had. */
  they_sent_what_they_had: { open: 26, seat: [[0, -8, 5]], spot: [4.2, -1], want: ['flat'], crew: [[-13, 5], [13, 5], [-6.5, 20]], gates: [[0, 31], [0, -24]], worn: [[0, 0, 5.4], [0, -9, 3], [0, -16, 2.6], ...way(6, 31)], pieces: (r) => [
    ...[0, 1, 2].flatMap((i) => both((s) => [['carved_post', s * (9 + i * 5), -7 + i * 2, any(r), 0.9]])), ['crates', -8, 1, any(r)], ['tool_rack', 8, 2, -0.6], ['cart', -10, 9, 0.7], ['bench', 6, 8, -0.5], ['notice_board', -8.6, 14, 0.3], ['smithy', -18, -3, 0.8], ...some('barrels', [[11, 9], [-13, 0]], r), ['ember_brazier', 5, 15], ['tent', 15, 15, -2.3],
  ] },
  /** The Lightning School. The globe has Stormcrown on it, as a hole. */
  out_in_the_sea: { open: 26, seat: [[0, -9.7, 6.5]], spot: [4, -1], want: ['flat'], crew: [[-14, 6], [14, 6], [-6.5, 21]], gates: [[0, 32]], worn: [[0, 0, 5.2], ...way(6, 32)], pieces: (r) => [
    ...line('ruin_wall', -15, -15, 15, -15, r, 0.1), ...both((s) => line('ruin_wall', s * 17, -13, s * 17, 10, r, 0.24)), ...[3, 8, 13].flatMap((z) => [-11, -7, 7, 11].map((x): Piece => ['bench', x, z, N, 0.9])), ['notice_board', -6, -7, 0.4], ['tithe_desk', 7, -5, -0.5], ['chest_stack', -10, -9, 0.3], ['lamp_post', 4, 20], ['signpost', -4, 28, 0.2],
  ] },
  /** The Fallen Observatory. The roof has come down in one piece, and the telescope is still in it. */
  noted_as_a_nuisance: { open: 26, seat: [[0, -13.6, 8.4]], spot: [5.2, -0.2], want: ['flat'], crew: [[-14, 5], [14, 5], [6.5, 20]], gates: [[0, 31]], worn: [[0, 0, 5.4], ...way(6, 31)], pieces: (r) => [
    ['ruin_house', -17, -10, 0.6], ...both((s) => line('ruin_wall', s * 9, -17, s * 20, -13, r, 0.2)), ...some('rubble', [[-10, -3, 1.3], [12, -4, 1.4], [17, 6, 1.1]], r), ['tithe_desk', -7, 3, 0.6], ['chest_stack', -10, 6, 0.4], ['bench', 6, 6, -0.4], ['tool_rack', 9, 1, -0.6], ['tent', 14, 13, -2.2], ['campfire', 9, 12], ['notice_board', -8.6, 22, 0.2],
  ] },
  /** The Rod Line. They have put a coat on a mast, so that somebody could sleep in for once. */
  one_night_off: { open: 26, seat: [[0, -8, 4.4]], spot: [4, -1], want: ['flat', 'open', 'high'], crew: [[-13, 5], [13, 5], [-6.5, 20]], gates: [[0, 31]], worn: [[0, 0, 5.2], ...way(6, 31)], pieces: (r) => [
    ...[9, 14, 19].flatMap((x, i) => both((s) => [['carved_post', s * x, -9 + i * 1.4, any(r), 0.9]])), ['weapon_rack', -8, 2, 0.6], ['campfire', 7, 5], ['bench', 9.6, 5, -E], ['bench', 7, 8, N], ['pelt_rack', -11, 8, 0.8], ['tent', -14, 14, 2.3], ['tent', 14, 14, -2.3], ['barrels', 11, 9], ['notice_board', 8.6, 22, -0.2],
  ] },
  /** The Foot of It. Whoever has turned round here has left what he had brought, and has written on it why. */
  something_at_home: { open: 26, seat: [[0, -11.1, 7.6]], spot: [4.4, -1], want: ['flat'], crew: [[-13, 5], [13, 5], [-6.5, 20]], gates: [[0, 31]], worn: [[0, 0, 5.4], ...way(6, 31, 3)], pieces: (r) => [
    ...both((s) => [['tent', s * 14, -5, -s * E], ['bench', s * 7, 4, s * 0.4], ['f_cairn', s * 10, 17, any(r)]]), ['campfire', -8, 8], ['bench', -10.5, 8, E], ['bench', -8, 11, N], ['crates', 9, 1, any(r)], ['pelt_rack', 11, 9, -0.6], ['market', -16, 5, 1.2], ['signpost', 4, 27, 0.2], ['notice_board', -8.6, 23, 0.2], ['cart', 13, 14, -0.6],
  ] },
  /** The Dry Camp. It is a small one, and in the barrel there is a cupful. */
  a_cupful: { open: 26, seat: [[0, -9.4, 7.6]], spot: [3.8, -1.6], want: ['flat'], crew: [[-13, 5], [13, 5], [-6.5, 20]], gates: [[0, 31]], worn: [[0, -1, 5.4], ...way(5, 31)], pieces: (r) => [
    ...both((s) => [['tent', s * 14, -7, -s * 1.1], ['tent', s * 16, 3, -s * E], ['barrels', s * 9, -4, any(r)], ['barrels', s * 10, 1, any(r)]]), ['campfire', 8, 8], ['bench', 5.6, 8, E], ['bench', 10.4, 8, -E], ['fish_rack', -9, 7, 0.7], ['crates', -12, 11, any(r)], ['cart', -8, 14, 0.5], ['weapon_rack', 12, 13, -0.6], ['notice_board', 8.6, 23, -0.2],
  ] },
  /** Widow Tarn. A mangle, and what one needs one for. */
  whites_on_a_monday: { open: 26, seat: [[0, -10.8, 8.4]], spot: [4.6, -1], want: ['flat'], crew: [[-14, 5], [14, 5], [-6.5, 20]], gates: [[0, 31]], worn: [[0, 0, 5.4], ...way(6, 31)], pieces: (r) => [
    ...both((s) => [['fish_rack', s * 11, -5, s * 0.3, 1.2], ['fish_rack', s * 13, 1, s * 0.6, 1.2]]), ['f_basin', -7, 2, any(r), 1.4], ['f_basin', -9, 5, any(r), 1.1], ['campfire', 8, 3], ['barrels', 10, 6], ['basket_heap', 7, 9, any(r)], ['cord_wood', -13, 9, 0.6], ['hide_hut', 16, 12, -2], ['bench', -6, 13, 0.5], ['notice_board', 8.6, 23, -0.2],
  ] },
  /** The Drying Ground. It turns by itself, and there is something on it still. */
  it_turns_by_itself: { open: 26, seat: [[0, -8.1, 6.8]], spot: [3.8, -2], want: ['flat', 'open'], crew: [[-14, 6], [14, 6], [-6.5, 21]], gates: [[0, 32]], worn: [[0, -2, 5.4], ...way(4, 32)], pieces: (r) => [
    ...both((s) => [['fish_rack', s * 12, -6, s * 0.2, 1.3], ['fish_rack', s * 15, 0, s * 0.4, 1.3], ['carved_post', s * 9, 9, any(r), 0.8], ['carved_post', s * 9, 17, any(r), 0.8]]), ['basket_heap', -7, 2, any(r)], ['basket_heap', 8, 4, any(r)], ['bench', -8, 11, 0.6], ['stone_sled', 12, 11, -0.5], ['notice_board', 8.6, 24, -0.2],
  ] },
  /** The Hanging Floors. Five of them, each on its hook, with a label. */
  not_sent: { open: 26, seat: [[0, -9.6, 8.6]], spot: [4.6, -0.8], want: ['flat'], crew: [[-14, 6], [14, 6], [-6.5, 20]], gates: [[0, 31]], worn: [[0, 0, 5.4], ...way(6, 31)], pieces: (r) => [
    ...both((s) => [['scaffold', s * 14, -8, s * 0.3, 1.1], ['crates', s * 9, 2, any(r)]]), ['tithe_desk', -7, 4, 0.6], ['chest_stack', -10, 6, 0.4], ['tool_rack', 8, 6, -0.6], ['crane', 15, 1, -0.7, 1.2], ['bench', 6, 12, -0.5], ['lamp_post', -4, 15], ['lamp_post', 4, 22], ['notice_board', -8.6, 25, 0.2],
  ] },
  /** The Folds. Two over one, one over two, and then up. */
  it_got_up: { open: 26, seat: [[0, -9.3, 7.3]], spot: [4.4, -0.8], want: ['flat'], crew: [[-14, 6], [14, 6], [-6.5, 20.5]], gates: [[0, 31]], worn: [[0, 0, 5.4], ...way(6, 31)], pieces: (r) => [
    ...line('low_wall', -20, -12, -9, -14, r, 0.1), ...both((s) => [...line('low_wall', s * 19, -10, s * 19, 8, r, 0.16), ...line('low_wall', s * 18, 13, s * 7, 18, r, 0.1)]), ['fence', 10, -12, 0.2], ['stone_sled', 8, 4, -0.6], ['tool_rack', -8, 3, 0.6], ['haystack', -14, 11, any(r), 0.8], ['bench', -6, 11, 0.5], ...some('rubble', [[11, -6, 1.2], [-12, -7]], r), ['notice_board', 8.6, 23, -0.2],
  ] },
  /** The Stone Choir. With their mouths open. */
  about_to_begin: { open: 26, seat: [[0, -9.4, 8.6]], spot: [4.8, -0.6], want: ['flat', 'open'], crew: [[-14, 6], [14, 6], [-6.5, 21]], gates: [[0, 32]], worn: [[0, 0, 5.6], ...way(6, 32)], pieces: (r) => [
    ...([[-13, -8, 1.3], [13, -7, 1.2], [-17, -2, 1.1], [17, 0, 1.4]] as const).map(([x, z, s]): Piece => ['old_stone', x, z, any(r), s]), ...[7, 12, 17].flatMap((z) => both((s) => [['bench', s * 5, z, N], ['bench', s * 9, z + 0.6, N]])), ['candle_cluster', -7, -3], ['candle_cluster', 8, -3.4], ['notice_board', -8.6, 25, 0.2],
  ] },
  /** The Near Cloud. She stands in the frame because of the wind. */
  from_the_left: { open: 26, seat: [[0, -9.8, 7]], spot: [4.2, -1], want: ['flat', 'open'], crew: [[-14, 5], [14, 5], [-6.5, 21]], gates: [[0, 32]], worn: [[0, 0, 5.4], ...way(6, 32)], pieces: (r) => [
    ...line('fence', -20, -14, 20, -14, r, 0.1), ...both((s) => line('fence', s * 20, -12, s * 20, 8, r, 0.16)), ['barn', -17, -4, 1.2], ['f_basin', 8, 0, any(r)], ['tool_rack', 7, 5, -0.6], ['barrels', 11, 3], ['haystack', 13, 10, any(r), 0.8], ['bench', -6, 9, 0.5], ['cart', -9, 14, 0.7], ['signpost', 4, 27, 0.2],
  ] },
  /** The Long Drive. Which of them goes where, and on what day. */
  who_gets_what: { open: 26, seat: [[0, -8, 4]], spot: [3.8, -1.4], want: ['flat', 'open'], crew: [[-14, 4], [14, 4], [-6.5, 21]], gates: [[0, 32], [0, -24]], worn: [[0, -1, 5.4], [0, -15, 3.4], [0, -21, 3], ...way(5, 32, 3.6)], pieces: (r) => [
    ...both((s) => [...line('low_wall', s * 11, -16, s * 13, 6, r, 0.14), ['carved_post', s * 7, 17, any(r)], ['carved_post', s * 7, 25, any(r)]]), ['bench', -7, 2, 0.6], ['tithe_desk', 7, 3, -0.6], ['shield_rail', -9, 9, 0.5], ['f_basin', 9, 10, any(r)], ['tent', -17, 13, 2.2], ['stone_sled', 16, 11, -0.6], ['notice_board', 4.6, 12, -0.3],
  ] },
  /** The Last Pitch. Up here, says each of the flags. */
  up_here: { open: 26, seat: [[0, -9, 5]], spot: [4.2, -0.8], want: ['flat'], crew: [[-13, 5], [13, 5], [-6.5, 19.5]], gates: [[0, 31]], worn: [[0, 0, 5.2], ...way(6, 31)], pieces: (r) => [
    ...both((s) => [['tent', s * 14, -3, -s * 1.3], ['f_cairn', s * 9, 15, any(r)]]), ['crates', 8, 0, any(r)], ['pelt_rack', -9, 3, 0.6], ['campfire', 8, 7], ['bench', 5.6, 7, E], ['bench', 10.4, 7, -E], ['tool_rack', -7, 8, 0.5], ...some('rubble', [[-11, -9, 1.3], [12, -10, 1.3]], r), ['notice_board', -8.6, 22, 0.2], ['shield_rail', 10, 19, -0.3],
  ] },
  /** Her Ledges. Half a cart, some ribs, and one feather. */
  like_a_nail_into_cheese: { open: 26, seat: [[0, -9, 5]], spot: [4.4, -0.8], want: ['flat'], crew: [[-12.5, 4], [12.5, 4], [-6.5, 20]], gates: [[0, 31]], worn: [[0, 0, 5.4], ...way(6, 31)], pieces: (r) => [
    ...both((s) => [['bone_pile', s * 9, -4, any(r), 1.2], ['bone_pile', s * 15, 5, any(r)], ['old_stone', s * 13, -9, any(r), 1.4]]), ['f_nest', -16, -3, any(r), 1.8], ['sunk_coach', 16, -2, -0.8], ['crates', -8, 5, any(r)], ['haystack', 9, 9, any(r), 0.7], ['log_pile', -11, 12, 0.6], ['tent', 14, 15, -2.3], ['notice_board', -8.6, 23, 0.2],
  ] },
  /** The Overdue. She has been tied down since the fourteenth of April, and it is not this year's. */
  since_the_fourteenth_of_april: { open: 26, seat: [[0, -10.2, 8.4]], spot: [4.4, 0.6], want: ['flat', 'open'], crew: [[-14, 7], [14, 7], [-6.5, 22]], gates: [[0, 33]], worn: [[0, 1, 5.4], ...way(7, 33)], pieces: (r) => [
    ...both((s) => [['stone_sled', s * 9, 2, s * 0.6], ['carved_post', s * 13, -6, any(r)], ['carved_post', s * 13, -13, any(r)]]), ['tool_rack', -7, 5, 0.6], ['barrels', 10, 6], ['barrels', 12, 9], ['tithe_desk', 7, 9, -0.6], ['bench', -6, 12, 0.5], ['tent', -16, 14, 2.3], ['notice_board', 8.6, 24, -0.2],
  ] },
  /** Hammerhead. From up there one sees where it rained, and where it did not. */
  where_it_rained: { open: 26, seat: [[0, -10, 5.4]], spot: [4.2, -1.2], want: ['flat', 'high'], crew: [[-13, 5], [13, 5], [-6.5, 20]], gates: [[0, 31]], worn: [[0, 0, 5.2], ...way(6, 31)], pieces: (r) => [
    ...both((s) => [['old_stone', s * 13, -9, any(r), 1.4], ['f_cairn', s * 9, 14, any(r)]]), ['bench', -6, 2, 0.5], ['bench', -8, 6, 0.8], ['tithe_desk', 8, 4, -0.6], ['chest_stack', 11, 6, -0.4], ['shield_rail', -10, 10, 0.5], ['tent', 15, 12, -2], ['campfire', 11, 12], ['notice_board', 8.6, 23, -0.2],
  ] },
  /** The Top. A chair, and under it a stone for each night. */
  a_stone_a_night: { open: 26, seat: [[0, -11.3, 7.2]], spot: [4.4, -1], want: ['flat', 'high'], crew: [[-14, 6], [14, 6], [-6.5, 21]], gates: [[0, 32]], worn: [[0, 0, 5.4], ...way(6, 32)], pieces: (r) => [
    ...ringOf('f_cairn', 7, 15, 0.9, 0.5).map(([k, x, z, y, s]): Piece => [k, x, z! - 6, y, s]).filter(([, x, z]) => z! < 2 && Math.abs(x!) > 7), ...some('rubble', [[-9, -2, 1.2], [10, -4, 1.1]], r), ['stone_sled', -7, 4, 0.6], ['bench', 6, 5, -0.4], ['shield_rail', -8, 10, 0.5], ['lamp_post', 4, 16], ['signpost', -4, 27, 0.2],
  ] },
  /** The Ring and the Rope. */
  hold_on: { open: 26, seat: [[0, -9, 6.4]], spot: [4.4, -0.8], want: ['flat', 'open'], crew: [[-14, 6], [14, 6], [-6.5, 21]], gates: [[0, 32]], worn: [[0, 0, 6], ...way(7, 32, 3.4)], pieces: (r) => [
    ...both((s) => [['bench', s * 7, 3, s * 0.4], ['stone_sled', s * 13, 2, s * 0.5], ['tent', s * 17, 10, -s * 1.9]]), ...some('rubble', [[-11, -10, 1.4], [12, -9, 1.3]], r), ['barrels', -9, 8], ['f_basin', 9, 8, any(r)], ['campfire', -8, 13], ['notice_board', 8.6, 24, -0.2],
  ] },
} satisfies Record<string, Ground>;
