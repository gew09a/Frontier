import type { Piece } from '../draft.ts';
import { TOOLS, type Ground } from '../grounds.ts';
import { both, way } from './tools.ts';

/** The Wyrmspine: everybody lives from her, and nobody has been told what is owed for it. What stands in the middle of each place: wonders/wyrm.ts. */
const { E, N, any, line, some } = TOOLS;

export const WYRM = {
  /** The Last of Her. A door for every family, and on every door a lock. */
  a_door_for_every_family: { open: 28, seat: [[0, -10.4, 9.2]], spot: [4.8, -1], want: ['flat'], crew: [[-14, 6], [14, 6], [-6.5, 20]], gates: [[0, 31]], worn: [[0, 0, 5.4], ...way(6, 31)], pieces: (r) => [
    ...both((s) => [['ore_cart', s * 10, 0, s * 0.5], ['bone_pile', s * 14, -9, any(r), 1.2], ['bone_pile', s * 16, -1, any(r)]]), ['tool_rack', -7, 3, 0.6], ['chop_block', 8, 5], ['barrels', 11, 7], ['campfire', -8, 9], ['bench', -5.6, 9, -E], ['bench', -10.4, 9, E], ['crane', 16, 1, -0.8, 1.2], ['notice_board', 8.6, 22, -0.2],
  ] },
  /** The Red Terraces. It is to keep the knights off, and it does. */
  to_keep_the_knights_off: { open: 28, seat: [[0, -8, 4.4]], spot: [4, -1], want: ['flat', 'open'], crew: [[-14, 5], [14, 5], [-6.5, 18]], gates: [[0, 31]], worn: [[0, 0, 5.2], ...way(6, 31)], pieces: (r) => [
    ...both((s) => [['garden', s * 14, -9, 0, 1.2], ['garden', s * 14, 0, 0, 1.2], ...line('low_wall', s * 20, -14, s * 20, 6, r, 0.14)]), ...line('low_wall', -18, 21, -6, 22, r, 0.1), ...line('low_wall', 6, 22, 18, 21, r, 0.1), ['tool_rack', 8, 3, -0.6], ['cart', -9, 8, 0.7], ['basket_heap', 9, 9, any(r)], ['bench', -6, 13, 0.5], ['signpost', 4, 27, 0.2],
  ] },
  /** The Molt. Two horns stand out over the top of it. */
  look_the_other_way: { open: 28, seat: [[0, -8.3, 8.3]], spot: [4.6, -0.8], want: ['flat'], crew: [[-14, 6], [14, 6], [-6.5, 20]], gates: [[0, 31]], worn: [[0, 0, 5.4], ...way(6, 31)], pieces: (r) => [
    ...both((s) => [['pelt_rack', s * 11, -5, s * 0.4, 1.3], ['pelt_rack', s * 14, 1, s * 0.7, 1.3], ['bench', s * 6, 9, N]]), ['f_basin', -8, 1, any(r), 1.4], ['bench', 0, 11, N], ['crates', 9, 4, any(r)], ['basket_heap', -10, 7, any(r)], ['bone_pile', 16, 9, any(r)], ['notice_board', 8.6, 22, -0.2],
  ] },
  /** The Marrow Run. What was in it has run as far as here, and has set. */
  it_has_set: { open: 28, seat: [[0, -12.1, 9.2]], spot: [5.2, -1], want: ['flat'], crew: [[-14, 6], [14, 6], [6.5, 21]], gates: [[0, 32]], worn: [[0, 0, 5.4], ...way(6, 32)], pieces: (r) => [
    ...both((s) => [['barrels', s * 9, -4, any(r)], ['candle_cluster', s * 7, 3]]), ['fish_rack', -12, 3, 0.7], ['cart', 11, 4, -0.7], ['tool_rack', -8, 7, 0.6], ['f_basin', 8, 9, any(r)], ['rowboat', -13, 12, 0.9], ['bone_pile', 15, -6, any(r)], ['bench', 6, 14, -0.5], ['notice_board', -8.6, 23, 0.2],
  ] },
  /** The Hatchery Yard. No day is ever Sunday. */
  welcome_on_sundays: { open: 28, seat: [[0, -8, 4.6]], spot: [4, -1.4], want: ['flat'], crew: [[-13, 6], [13, 6], [-6.5, 20]], gates: [[0, 30]], worn: [[0, 0, 5.4], ...way(6, 30)], pieces: (r) => [
    ...both((s) => [['garden', s * 9, -6, 0, 0.8], ['bench', s * 6, 5, s * 0.4], ...line('fence', s * 16, -12, s * 16, 6, r, 0.1)]), ['crates', -10, 3, any(r)], ['cord_wood', 11, 1, -0.3], ['ore_cart', 10, 7, -0.6], ['queue_rail', -3, 12, E], ['queue_rail', -3, 16, E], ['lamp_post', 4, 13], ['notice_board', 8.6, 22, -0.2],
  ] },
  /** The Rope-Walk. When it is about to rain they go tight. */
  it_will_rain: { open: 28, seat: [[0, -8.2, 7.4]], spot: [4.6, -0.8], want: ['flat'], crew: [[-14, 6], [14, 6], [6.5, 21]], gates: [[0, 30]], worn: [[0, 0, 5.4], ...way(6, 30)], pieces: (r) => [
    ...both((s) => [['fish_rack', s * 11, -3, s * 0.2, 1.3], ['fish_rack', s * 13, 3, s * 0.4, 1.3], ['carved_post', s * 8, 12, any(r)], ['carved_post', s * 8, 19, any(r)]]), ['tool_rack', -7, 4, 0.6], ['barrels', 8, 6], ['cart', -12, 10, 0.7], ['bench', 5.6, 15, -0.5], ['notice_board', -8.6, 23, 0.2],
  ] },
  /** The Knobs of Her Back. He got to thirty. */
  then_he_sat_down: { open: 28, seat: [[0, -9.9, 7]], spot: [4.4, -1], want: ['flat'], crew: [[-14, 6], [14, 6], [-6.5, 20]], gates: [[0, 31]], worn: [[0, 0, 5.4], ...way(6, 31)], pieces: (r) => [
    ...both((s) => [['bone_pile', s * 12, -7, any(r), 1.4], ['old_stone', s * 17, -2, any(r), 1.4], ['f_cairn', s * 9, 15, any(r)]]), ['tent', -16, 9, 1.6], ['campfire', -8, 6], ['bench', -8, 9, N], ['crates', 8, 3, any(r)], ['bench', 7, 9, -0.6], ['notice_board', 8.6, 23, -0.2],
  ] },
  /** The Open Hand. Palm up. */
  pennies_in_it: { open: 28, seat: [[0, -9, 5.6]], spot: [4.6, -0.8], want: ['flat', 'open'], crew: [[-14, 6], [14, 6], [-6.5, 20]], gates: [[0, 31]], worn: [[0, 0, 5.6], ...way(6, 31, 3.2)], pieces: (r) => [
    ...both((s) => [['bone_pile', s * 13, -8, any(r), 1.2], ['bench', s * 6, 4, s * 0.4], ['candle_cluster', s * 7.4, -4]]), ['cart', -11, 7, 0.7], ['tent', 17, 9, -1.8], ['barrels', 10, 8], ['tithe_desk', -8, 11, 0.6], ['lamp_post', 4, 15], ['signpost', -4, 26, 0.2], ['notice_board', 8.6, 21, -0.2],
  ] },
  /** The Ribs. One can walk down the middle. */
  as_in_a_church: { open: 30, seat: [[0, -11, 11], [0, -28, 11]], spot: [4.6, 0.4], want: ['high', 'flat'], crew: [[-14, 7], [14, 7], [-6.5, 20]], gates: [[0, 31], [0, -43]], worn: [[0, 0, 5.4], [0, -8, 3.4], [0, -16, 3.4], [0, -24, 3.4], [0, -32, 3.4], [0, -39, 3.4], ...way(6, 31, 3.2)], pieces: (r) => [
    ...both((s) => [['altar_stone', s * 2.9, -10.2, E, 0.7], ['altar_stone', s * 2.9, -16.8, E, 0.7], ['altar_stone', s * 2.9, -23, E, 0.7], ['candle_cluster', s * 8, 2], ['f_grave', s * 13, 4, 0.1], ['f_grave', s * 16, 5, -0.1], ['f_grave', s * 14, 9, 0]]), ['bench', -6, 6, 0.4], ['bench', 6, 7, -0.4], ['lamp_post', 4, 14], ['lamp_post', -4, 20], ['notice_board', 8.6, 25, -0.2], ...some('bone_pile', [[-17, -8, 1.2], [17, -12, 1.2]], r),
  ] },
  /** The Scorched Tents. On a Thursday, during the soup. */
  during_the_soup: { open: 28, seat: [[0, -10, 7]], spot: [4.4, -0.8], want: ['flat'], crew: [[-14, 6], [14, 6], [-6.5, 20]], gates: [[0, 31]], worn: [[0, 0, 5.4], ...way(6, 31)], pieces: (r) => [
    ...both((s) => [['tent', s * 13, -9, -s * 0.9], ['tent', s * 15, 1, -s * E], ['barricade', s * 9, -3, s * 0.3]]), ['weapon_rack', -8, 3, 0.6], ['campfire', 8, 7], ['bench', 5.6, 7, E], ['bench', 10.4, 7, -E], ['shield_rail', -10, 9, 0.5], ['tent', -13, 14, 2.3], ['crates', 12, 12, any(r)], ['notice_board', 8.6, 23, -0.2],
  ] },
  /** The Burnt Watch. The hat lies beside it, and somebody has made it up as a bed. */
  with_its_hat_off: { open: 28, seat: [[0, -9.4, 7.6]], spot: [-4.6, -0.6], want: ['flat'], crew: [[-14, 6], [14, 6], [-7, 20]], gates: [[0, 31]], worn: [[0, 0, 5.4], ...way(6, 31)], pieces: (r) => [
    ...both((s) => line('ruin_wall', s * 10, -14, s * 19, -6, r, 0.24)), ...[4, 9, 14].flatMap((z) => both((s) => [['f_nest', s * 7, z, any(r), 1.1], ['f_nest', s * 11, z + 0.8, any(r), 1.1]])), ...some('rubble', [[-12, -7, 1.2], [13, -5, 1.1]], r), ['bone_pile', -16, 4, any(r)], ['notice_board', 8.6, 22, -0.2],
  ] },
  /** The Dragonslayer's Tomb. Fourpence. */
  children_half_price: { open: 28, seat: [[0, -9, 5.4]], spot: [4.8, -0.6], want: ['flat'], crew: [[-14, 6], [15, 5], [6.5, 21]], gates: [[0, 32]], worn: [[0, 0, 5.6], ...way(6, 32, 3.2)], pieces: (r) => [
    ...both((s) => [['ruin_wall', s * 12, -7, E], ['candle_cluster', s * 7, 0], ['banner', s * 5, 15], ['banner', s * 5, 23]]), ['queue_rail', -2.6, 8, E], ['queue_rail', -2.6, 12, E], ['tithe_desk', 6, 9, -0.6], ['market', 13, 8, -1.2], ['bench', -8, 5, 0.6], ['chest_stack', 9, 3, -0.3], ['notice_board', -8.6, 20, 0.2],
  ] },
  /** The Long Jaw. One of them has been polished. */
  the_same_one_every_night: { open: 28, seat: [[-3.8, -8.6, 7.5], [3.8, -8.6, 7.5]], spot: [4.8, -0.8], want: ['flat'], crew: [[-14, 7], [14, 7], [-6.5, 20]], gates: [[0, 31]], worn: [[0, 0, 5.6], ...way(6, 31)], pieces: (r) => [
    ...both((s) => [['bone_pile', s * 14, -9, any(r), 1.3], ['old_stone', s * 15, 0, any(r), 1.3]]), ['barrels', -8, 2], ['f_basin', 8, 4, any(r)], ['tool_rack', -9, 7, 0.6], ['bench', 6, 9, -0.5], ['lamp_post', -4, 13], ['tent', 14, 13, -2.2], ['notice_board', 8.6, 22, -0.2],
  ] },
  /** The Counterpane. This is the end of the row where the face is. */
  where_the_face_is: { open: 28, seat: [[0, -11.8, 9.8]], spot: [5, -0.6], want: ['flat'], crew: [[-14, 7], [14, 7], [6.5, 21]], gates: [[0, 32]], worn: [[0, 0, 5.4], ...way(6, 32)], pieces: (r) => [
    ...both((s) => [['haystack', s * 13, -6, any(r), 0.9], ['candle_cluster', s * 7, 0], ['bench', s * 5.6, 10, N]]), ['basket_heap', -8, 4, any(r)], ['pelt_rack', 9, 5, -0.6], ['f_basin', -10, 9, any(r)], ['hide_hut', 15, 12, -2], ['lamp_post', 4, 16], ['notice_board', -8.6, 23, 0.2],
  ] },
  /** The Waiting Room. One grain has got stuck. */
  it_wont_be_long: { open: 28, seat: [[0, -9, 5]], spot: [4.4, -1], want: ['flat'], crew: [[-14, 6], [14, 6], [-6.5, 22]], gates: [[0, 30]], worn: [[0, 0, 5.4], ...way(6, 30)], pieces: (r) => [
    ...[4, 9, 14, 19].flatMap((z) => both((s) => [['altar_stone', s * 6.4, z, 0, 0.8], ['altar_stone', s * 11, z + 0.8, 0, 0.8]])), ['candle_cluster', -7, -4], ['candle_cluster', 7, -4], ['tithe_desk', -8, -1, 0.5], ['lamp_post', -3.6, 12], ['notice_board', 8.6, 24, -0.2], ...some('bone_pile', [[-15, -6], [15, -5]], r),
  ] },
  /** The Egg Vault. A hollow for each. */
  a_hollow_for_each: { open: 28, seat: [[0, -9.4, 6.9]], spot: [4.8, -0.6], want: ['flat'], crew: [[-14, 6], [14, 6], [6.5, 20]], gates: [[0, 31]], worn: [[0, 0, 5.4], ...way(6, 31)], pieces: (r) => [
    ...[3, 7, 11, 15].flatMap((z) => both((s) => [['f_grave', s * 6, z, 0, 0.8], ['f_grave', s * 9, z + 0.6, 0, 0.8], ['f_grave', s * 12, z, 0, 0.8]])), ...both((s) => [['old_stone', s * 12, -10, any(r), 1.5], ['candle_cluster', s * 7, -3]]), ['bench', -5, 19, 0.5], ['lamp_post', 4, 20], ['notice_board', -8.6, 25, 0.2],
  ] },
  /** The Way to the Table. The fork to the left. */
  fork_to_the_left: { open: 28, seat: [[0, -9, 6]], spot: [4.8, -1], want: ['flat', 'open'], crew: [[-14, 6], [14, 6], [-6.5, 19]], gates: [[0, 32], [0, -26]], worn: [[0, 0, 5.4], [0, -8, 3.2], [0, -15, 3.2], [0, -22, 3.2], ...way(6, 32, 3.4)], pieces: (r) => [
    ...both((s) => [['old_stone', s * 12, -8, any(r), 1.4], ['altar_stone', s * 6, 6, 0, 0.8], ['altar_stone', s * 6, 14, 0, 0.8], ['altar_stone', s * 6, 22, 0, 0.8], ['f_cairn', s * 11, 11, any(r)]]), ['barrels', 9, 1], ['chest_stack', -9, 2, 0.4], ['bone_pile', -15, 2, any(r)], ['notice_board', 9, 18, -0.4],
  ] },
} satisfies Record<string, Ground>;
