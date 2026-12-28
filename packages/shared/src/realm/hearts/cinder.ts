import type { Piece } from '../draft.ts';
import { TOOLS, type Ground } from '../grounds.ts';
import { both, ringOf, way } from './tools.ts';

/** The Cinderlands: it has not rained stones for eleven years, and they are worried. What stands in the middle of each place: wonders/cinder.ts. */
const { E, N, any, line, some } = TOOLS;

export const CINDER = {
  /** The Long Acres. One stick for the whole village, and what is written on it goes up higher than a house. */
  fingers_and_falls: { open: 26, seat: [[0, -8, 4]], spot: [3.6, -1.4], want: ['flat', 'open'], crew: [[-13, 4], [13, 6], [-6.5, 19]], gates: [[0, 32]], worn: [[0, -1, 5], ...way(5, 32)], pieces: (r) => [
    ...both((s) => [['garden', s * 13, -8, 0], ['garden', s * 13, 0, 0], ['scarecrow', s * 9, -13, s * 0.3], ['haystack', s * 19, 6, any(r), 0.9]]), ['cart', -9, 10, 0.6], ['tool_rack', 7, 6, -0.5], ['bench', -5, 3, 0.6], ['bench', 5.4, 9, -0.5], ...some('barrels', [[-11, 13], [12, 12]], r), ...line('low_wall', -20, 22, -5, 23, r, 0.1), ...line('low_wall', 5, 23, 20, 22, r, 0.1), ['signpost', 4, 28, 0.2],
  ] },
  /** The Pumice Fields. A rock as large as a house, on three milking stools, and a rope round it because of the wind. */
  on_three_stools: { open: 26, seat: [[0, -10.3, 7]], spot: [4, -1.4], want: ['flat', 'open'], crew: [[-13, 4], [13, 5], [-6.5, 20]], gates: [[0, 31]], worn: [[0, -1, 5], ...way(5, 31)], pieces: (r) => [
    ...([[-14, -8, 1.3], [15, -9, 1.5], [-18, 6, 1.1], [18, 8, 1.2], [-9, 14, 0.8], [10, 15, 0.7]] as const).map(([x, z, s]): Piece => ['old_stone', x, z, any(r), s]), ['notice_board', -5, 3, 0.4], ['stone_sled', 8, 5, 0.7], ['bench', -7, 9, 0.5], ['tithe_scale', 8, 11, -0.4], ['fence', -11, 21, 0.1], ['fence', 11, 21, -0.1], ['crates', -12, 9], ['signpost', 4, 27, 0.2],
  ] },
  /** The Clinker Heaps. This is the largest of them. It has got its knees drawn up, and it is still warm in the lap. */
  found_its_feet: { open: 26, seat: [[0, -11.3, 7.3]], spot: [4.6, -1], want: ['flat'], crew: [[-13, 5], [13, 5], [-6.5, 20]], gates: [[0, 31]], worn: [[0, 0, 5.4], ...way(6, 31, 3)], pieces: (r) => [
    ...both((s) => [['ore_cart', s * 9, -5, s * 0.4], ['rubble', s * 13, -9, any(r), 1.8], ['rubble', s * 17, 0, any(r), 1.5], ['coal_sacks', s * 10, 4]]), ...line('duckboard', -2, 8, -2, 24, r, 0.1), ['crane', -11, 11, 0.6, 1.2], ['tool_rack', 9, 9, -0.6], ['bench', 6, 14, -0.5], ['ember_brazier', -6, 5], ['notice_board', 8.6, 22, -0.2],
  ] },
  /** The Waiting Ground. There are two hundred bowls, in rows, and behind them the one that they all put money together for. */
  what_the_bowls_are_for: { open: 26, seat: [[0, -12.7, 7]], spot: [4.4, -2.4], want: ['flat', 'open'], crew: [[-14, 8], [14, 9], [-6.5, 22]], gates: [[0, 33]], worn: [[0, -3, 5], ...way(4, 33)], pieces: (r) => [
    ...[3, 8, 13, 18].flatMap((z, k) => [-14.4, -11.2, -8, -4.8, 4.8, 8, 11.2, 14.4].map((x): Piece => ['f_basin', x, z + (k % 2) * 0.4, any(r), 0.7])).filter(([, x, z]) => !(x! > 10 && z! < 11) && !(x! < -10 && z! < 10 && z! > 6)), ['bench', -9, -3, 0.5], ['bench', 9, -4, -0.5], ...both((s) => [['tent', s * 19, -2, -s * E], ['candle_cluster', s * 6.4, -7]]), ['notice_board', -8.6, 26, 0.3], ['shield_rail', 8, 23, -0.3],
  ] },
  /** The Buried Bastion. The top of the wall, up to the parapet, and a man on it, who has not moved. */
  still_at_his_post: { open: 26, seat: [[0, -11, 9]], spot: [4.6, -1], want: ['flat', 'open'], crew: [[-14, 5], [14, 5], [-6.5, 21]], gates: [[0, 32]], worn: [[0, 0, 5.4], ...way(6, 32, 3)], pieces: (r) => [
    ...both((s) => line('ruin_wall', s * 9, -11, s * 27, -9, r, 0.2)), ['dug_pit', -9, 1, 0.2, 1.3], ['scaffold', -13, -3, 0.4, 1.1], ['scaffold', 12, -3, -0.3, 1.1], ['stone_sled', 8, 4, -0.6], ['barrels', -6, 6], ['tithe_desk', 9, 10, -0.5], ...some('crates', [[-11, 9], [12, 13]], r), ...some('rubble', [[-17, -4, 1.2], [17, -3, 1.3]], r), ['tent', -15, 16, 2.4], ['signpost', 4, 28, 0.2],
  ] },
  /** The Black Forge. The first gate, in iron, and what she left of it: she had it to drink. */
  she_drank_it: { open: 26, seat: [[0, -9, 5.6]], spot: [4.4, -0.6], want: ['flat'], crew: [[-12.5, 3.5], [13, 5], [-6.5, 20]], gates: [[0, 31]], worn: [[0, 0, 5.4], ...way(6, 31)], pieces: (r) => [
    ['smithy', -17, -5, 0.7, 1.1], ['chimney_stack', 13, -8, any(r), 1.2], ['chimney_stack', -11, -13, any(r)], ...both((s) => [['coal_sacks', s * 8, -3], ['ore_cart', s * 10, 6, s * 0.5]]), ['tool_rack', 7, 3, -0.5], ['crane', 14, 3, -0.7, 1.3], ['barrels', -7, 4], ['ruin_house', 19, 13, -1.8], ['bench', -6, 12, 0.5], ['notice_board', 8.6, 23, -0.2], ...some('rubble', [[-15, 6, 1.3], [16, -1]], r),
  ] },
  /** Her Throat. A door with four bolts, on the outside, and over it a horn, so that one can hear her without going in. */
  listening_to_her: { open: 26, seat: [[0, -11.1, 8.4]], spot: [4.4, -1], want: ['flat'], crew: [[-13, 5], [13, 5], [-6.5, 20]], gates: [[0, 31]], worn: [[0, 0, 5.4], ...way(6, 31)], pieces: (r) => [
    ...both((s) => [['cliff', s * 11, -13, any(r), 1.1], ['cliff', s * 17, -9, any(r), 0.9]]), ['bench', -5, 2.4, 0.4], ['bench', -8, 6, 0.7], ['tool_rack', 8, 3, -0.6], ['weapon_rack', -10, 11, 0.7], ['tithe_desk', 9, 10, -0.5], ['lamp_post', -4, 15], ['lamp_post', 4, 22], ...some('barrels', [[12, 0], [-13, 0]], r), ['notice_board', -8.6, 24, 0.2],
  ] },
  /** The Sinking Road. Somebody has cut it open, to see. There are eleven of them, one on top of the other, with a kerb each. */
  the_road_under_it: { open: 26, seat: [[0, -10.1, 7.6]], spot: [4.6, -1], want: ['flat'], crew: [[-13, 5], [13, 5], [-6.5, 20]], gates: [[0, 31]], worn: [[0, 0, 5.4], ...way(6, 31, 3.2)], pieces: (r) => [
    ...both((s) => [['cut_stones', s * 9, -3, s * 0.3, 1.2], ['stone_sled', s * 8, 5, s * 0.6]]), ['barricade', -4, 9, 0.2], ['barricade', 5, 12, -0.3], ['cart', -12, 10, 0.9], ['crane', 13, -5, -0.5, 1.3], ['tool_rack', -7, 1, 0.5], ['sunk_coach', -17, -4, 0.8], ...some('rubble', [[-13, -9, 1.3], [14, 9]], r), ['campfire', 11, 14], ['notice_board', 8.6, 24, -0.2], ['lamp_post', -4, 26],
  ] },
  /** The Yellow Vents. It grows, a hand's breadth a year, and one of them has grown round somebody's hat. */
  one_gets_used_to_it: { open: 26, seat: [[0, -10.4, 6.8]], spot: [4.2, -1.2], want: ['flat'], crew: [[-13, 5], [13, 5], [-6.5, 20]], gates: [[0, 31]], worn: [[0, 0, 5], ...way(6, 31)], pieces: (r) => [
    ...([[-12, -8, 1.3], [13, -7, 1.4], [-16, 3, 1], [17, 4, 1.1]] as const).map(([x, z, s]): Piece => ['rubble', x, z, any(r), s]), ...both((s) => [['crates', s * 9, 1, any(r)], ['barrels', s * 10, 8]]), ['tool_rack', -6, 3, 0.5], ['pelt_rack', 7, 5, -0.4], ['ore_cart', 6, 12, 0.6], ['tent', -13, 14, 2.3], ['bench', -5, 13, 0.6], ['notice_board', 8.6, 23, -0.2],
  ] },
  /** The Looking-Glass. It came down the beach as a wave does, and stopped as a wave does not. There is a table in it, laid. */
  what_it_ran_over: { open: 26, seat: [[0, -11.8, 9.2]], spot: [4.6, -0.6], want: ['flat', 'open'], crew: [[-14, 5], [14, 5], [-6.5, 21]], gates: [[0, 32]], worn: [[0, 0, 5.4], ...way(6, 32)], pieces: (r) => [
    ...([[-13, -10, 1.4], [14, -11, 1.6], [-17, 0, 1.1], [18, -1, 1.2]] as const).map(([x, z, s]): Piece => ['old_stone', x, z, any(r), s]), ['rowboat', -11, 5, 0.9, 1.2], ['tool_rack', 8, 3, -0.5], ['stone_sled', 9, 8, 0.6], ['bench', -5, 4, 0.4], ['bench', -4, 10, 0.3], ['crates', 11, 14, any(r)], ['fish_rack', -13, 13, 0.7], ['signpost', 4, 28, 0.2],
  ] },
  /** The Cold Shoulder. A row of stoves, with their pipes up, and a perch on every pipe. One is asked to take turns. */
  please_take_turns: { open: 26, seat: [[0, -9.3, 6.7]], spot: [4.4, -0.6], want: ['flat', 'open'], crew: [[-13, 6], [13, 6], [6.5, 19]], gates: [[0, 31]], worn: [[0, 0, 5.4], ...way(6, 31)], pieces: (r) => [
    ...both((s) => [['cord_wood', s * 9, -6, s * 0.2], ['cord_wood', s * 9, -2, s * 0.2], ['f_nest', s * 14, -9, any(r), 1.4], ['bone_pile', s * 15, 3, any(r)]]), ['chop_block', -7, 3], ['coal_sacks', 8, 3], ['bench', 6, 9, -0.5], ['basket_heap', -8, 9, any(r)], ['cottage', -18, 13, 2.2], ['notice_board', -8.6, 20, 0.3], ['f_cairn', 9, 20],
  ] },
  /** Old Mother. They tip their hats to her. When the wind took too many of them somebody put up a post. */
  hats_off: { open: 26, seat: [[0, -8, 4]], spot: [3.6, -1.4], want: ['flat', 'open', 'high'], crew: [[-13, 5], [13, 6], [-6.5, 20]], gates: [[0, 31]], worn: [[0, -1, 5], ...way(5, 31)], pieces: (r) => [
    ...ringOf('f_cairn', 9, 14, 1.1, 0.35).map(([k, x, z, y, s]): Piece => [k, x, z! - 4, y, s]).filter(([, x, z]) => z! < 4 || Math.abs(x!) > 7), ['bench', -5, 3, 0.5], ['bench', 6, 4, -0.5], ['bench', 0, 9, N], ['shield_rail', -9, 9, 0.5], ['pelt_rack', 9, 11, -0.5], ['lamp_post', 4, 18], ['notice_board', -8.6, 24, 0.2],
  ] },
  /** The Glass Chapel. One of the sisters, with a blanket over her arm. She has been going round the beds for two hundred years. */
  she_is_on_nights: { open: 26, seat: [[0, -9.8, 5.9]], spot: [3.8, -1], want: ['flat'], crew: [[-13, 6], [13, 6], [-6.5, 20]], gates: [[0, 31]], worn: [[0, 0, 5], ...way(6, 31)], pieces: (r) => [
    ...[-3, 3, 9].flatMap((z) => both((s) => [['altar_stone', s * 8, z, E, 0.8], ['candle_cluster', s * 10.6, z + 1]])), ...both((s) => line('ruin_wall', s * 15, -14, s * 15, 12, r, 0.2)), ['altar_stone', -4.6, -8, 0.2, 0.7], ['f_basin', 5, 6], ['chest_stack', -6, 13, 0.3], ['bench', 6, 15, -0.5], ['notice_board', 8.6, 23, -0.2], ...some('rubble', [[-12, -10], [12, -11]], r),
  ] },
  /** The Foundry Yard. Two whistles on one boiler. The one is for coming on. Nobody remembers what the other sounds like. */
  the_other_whistle: { open: 26, seat: [[0, -9, 5]], spot: [4.2, -1], want: ['flat'], crew: [[-13, 6], [13, 5], [-6.5, 20]], gates: [[0, 31]], worn: [[0, 0, 5.4], ...way(6, 31, 3)], pieces: (r) => [
    ...both((s) => [['chimney_stack', s * 12, -10, any(r), 1.2], ['coal_sacks', s * 8, -5], ['ore_cart', s * 9, 7, s * 0.4]]), ['name_wall', -9, 1, 0.8], ['tithe_desk', 8, 2, -0.6], ...line('duckboard', -2.6, 8, -2.6, 24, r, 0), ['barrels', -10, 12], ['crates', 11, 12, any(r)], ['lamp_post', -5, 17], ['lamp_post', 5, 23], ['bench', 6, 15, -0.5],
  ] },
  /** The Low Kilns. This one is for pots as large as a man. It is lit. Somebody has put very small beds in it. */
  forty_ovens: { open: 26, seat: [[0, -10, 5.4]], spot: [4.4, -1.4], want: ['flat'], crew: [[-13, 6], [13, 6], [-6.5, 20]], gates: [[0, 31]], worn: [[0, 0, 5.4], ...way(6, 31)], pieces: (r) => [
    ...both((s) => [-11, -4, 4, 11].map((z, i): Piece => ['cistern', s * (13 + (i % 2) * 2), z + (s > 0 ? 1.4 : 0), any(r), 0.9])).filter(([, , z]) => z! < 3 || z! > 8), ...both((s) => [['cord_wood', s * 8, -2, s * 0.3]]), ['barrels', -7, 4], ['basket_heap', 8, 9, any(r)], ['tool_rack', 6, 5, -0.5], ['cart', -8, 14, 0.7], ['bench', 5.6, 15, -0.5], ['notice_board', -8.6, 23, 0.3],
  ] },
  /** The Red Seam. The second gate. It is of glass, and it has a crack in it as long as a street. He kept it. */
  the_second_gate: { open: 26, seat: [[0, -9.3, 6.6]], spot: [4.6, -0.6], want: ['flat'], crew: [[-12, 8.5], [14, 5], [-6.5, 20]], gates: [[0, 31]], worn: [[0, 0, 5.4], ...way(6, 31, 3)], pieces: (r) => [
    ...both((s) => [['scaffold', s * 9, -8, s * 0.2, 1.2], ['haystack', s * 11, -3, any(r), 0.8], ['crane', s * 15, -6, -s * 0.7, 1.4]]), ['lava_forge', -15, 4, 0.8], ['tool_rack', 8, 3, -0.5], ['stone_sled', -7, 5, 0.7], ['coal_sacks', 12, 8], ['long_table', -9, 12, 0.5], ['bench', 6, 13, -0.5], ['barrels', 11, 14], ['notice_board', 8.6, 23, -0.2],
  ] },
  /** Nobody's Village. A maypole, with eleven ribbons, all tied ready. Under each of the pots there is a key. */
  back_by_spring: { open: 26, seat: [[0, -7, 5.1]], spot: [3.8, 0.4], want: ['flat', 'open'], crew: [[-12, 7], [12, 7], [-6.5, 23]], gates: [[0, 32]], worn: [[0, -4, 7], ...way(5, 32)], pieces: (r) => [
    ['cottage', -17, -8, 1.1], ['cottage', 17, -9, -1.1], ['cottage', -9, -20, 0.4], ['cottage', 9, -21, -0.4], ['cottage', -19, 6, 1.6], ['cottage', 19, 5, -1.6], ['well', 8, 3, any(r)], ['bench', -5, 3.6, 0.5], ['bench', 6, 10, -0.5], ...both((s) => [['flower_bed', s * 12, -2, any(r)], ['fence', s * 7, 19, s * 0.1]]), ['cart', -9, 13, 0.8], ['notice_board', 8.6, 25, -0.2],
  ] },
  /** The Far Ledge. Somebody put up a man sowing, in the good old days, and she buried him to the belt. His hand is still out. */
  nothing_was_ever_sown: { open: 26, seat: [[0, -12.1, 7]], spot: [4.2, -2], want: ['flat', 'open'], crew: [[-13, 5], [13, 5], [-6.5, 20]], gates: [[0, 31]], worn: [[0, -1, 5], ...way(5, 31, 2.4)], pieces: (r) => [
    ...both((s) => [['scarecrow', s * 12, -9, s * 0.4], ['f_cairn', s * 9, 4]]), ['fallen_oak', -15, 2, 0.8, 0.8], ['cart', 11, 3, 1.1], ['tool_rack', -7, 2, 0.6], ['basket_heap', 8, 9, any(r)], ['f_ribs', 17, -4, 0.5], ['tent', -13, 13, 2.2], ['campfire', -9, 11], ['signpost', 4, 27, 0.2],
  ] },
  /** The Sweepings. Weathercocks, mostly. They all still turn, and no two of them the same way. */
  from_four_hundred_roofs: { open: 26, seat: [[0, -11, 7]], spot: [4.8, -1], want: ['flat'], crew: [[-13, 6], [13, 6], [-6.5, 20]], gates: [[0, 31]], worn: [[0, 0, 5.4], ...way(6, 31)], pieces: (r) => [
    ...both((s) => [['rubble', s * 13, -8, any(r), 1.7], ['rubble', s * 16, 2, any(r), 1.4], ['apple_ladder', s * 8.4, -4, s * 0.8, 1.4]]), ['cart', -8, 5, 0.8], ['hand_cart', 8, 4, -0.7], ['chimney_stack', -18, 8, any(r)], ['basket_heap', 9, 11, any(r)], ['tool_rack', -7, 12, 0.5], ['bench', 5.6, 16, -0.5], ['notice_board', -8.6, 23, 0.2],
  ] },
  /** The Steaming Shore. Supper is done in a minute. The pot goes down on a beam as long as a mast, and one counts. */
  done_in_a_minute: { open: 26, seat: [[0, -9.7, 7.3]], spot: [4.4, -1], want: ['shore', 'flat'], crew: [[-13, 6], [13, 6], [-7, 20]], gates: [[0, 31]], worn: [[0, 0, 5.4], ...way(6, 31)], pieces: (r) => [
    ['long_table', -8, 4, 0.3], ['long_table', 9, 5, -0.3], ['bench', -8, 6, 0.3], ['bench', 9, 7, -0.3], ...both((s) => [['net_rack', s * 11, -7, s * 0.5], ['rowboat', s * 16, -4, s * 0.8, 1.1], ['fish_rack', s * 13, 12, s * 0.4]]), ['cistern', -5.6, 0.6, 0, 0.8], ['barrels', 7, 12], ...some('crates', [[-10, 13], [12, -2]], r), ['notice_board', 8.6, 23, -0.2],
  ] },
  /** An Allotment. It says: please water. They have, all of them, everybody who came by, for eleven years. */
  please_water: { open: 26, seat: [[0, -8.6, 5.5]], spot: [3.8, -0.8], want: ['flat', 'open'], crew: [[-12, 6], [13, 6], [-6.5, 20]], gates: [[0, 31]], worn: [[0, 0, 4.6], ...way(6, 31, 2.4)], pieces: (r) => [
    ...both((s) => [['garden', s * 9, -10, 0], ['garden', s * 9, -3, 0], ['garden', s * 16, -10, 0], ['garden', s * 16, -3, 0], ['fence', s * 5, 13, 0], ['fence', s * 9, 13, 0], ['fence', s * 13, 13, 0]]), ['scarecrow', -5.4, 3, 0.3], ['well', 8, 6, any(r)], ['storehouse', -17, 8, 1.2], ['barrels', 5.6, 3], ['hand_cart', -9, 7, 0.6], ['bench', 5, 16, -0.4], ['signpost', 4, 26, 0.2],
  ] },
  /** Waving Point. One can see a ship from here for an hour and ten minutes. It was hard on the arm. */
  to_save_the_arm: { open: 26, seat: [[0, -8, 4]], spot: [3.6, -1.2], want: ['open', 'high', 'flat'], crew: [[-13, 6], [13, 6], [-6.5, 20]], gates: [[0, 31]], worn: [[0, -1, 5], ...way(5, 31)], pieces: (r) => [
    ...line('fence', -16, -14, 16, -14, r, 0), ...[-9, -4.5, 5, 9.5].map((x): Piece => ['bench', x, -11, N]), ['f_lookout', 6, -6, N, 1.2], ['bench', -6, 3, 0.5], ['market', -10, 9, 0.8], ['basket_heap', 8, 6, any(r)], ['barrels', 11, 10], ['f_pennant', -15, -11], ['f_pennant', 15, -11], ['notice_board', 8.6, 23, -0.2],
  ] },
  /** The Tents of the Leaving. The ticket office. It is open on Thursday. The queue has got a stove, and a school. */
  open_on_thursday: { open: 26, seat: [[0, -9.6, 5.2]], spot: [3.8, -2], want: ['flat'], crew: [[-13, 6], [13, 6], [-6.5, 21]], gates: [[0, 32]], worn: [[0, -2, 4.6], ...way(4, 32, 3)], pieces: (r) => [
    ...[-2, 3, 8, 13, 18].map((z): Piece => ['queue_rail', -2.6, z, E]), ...[1, 6, 11, 16].map((z): Piece => ['chest_stack', -5, z, E, 0.8]), ['tent', -10, -5, 0.7], ['tent', 10, -6, -0.7], ['tent', 12, 13, -2], ['tent', -12, 15, 2.2], ['campfire', 7, 6], ['long_table', 8, 10, -0.2], ['bench', 8, 12, -0.2], ['cart', 15, 4, 0.9], ['crates', -9, 11, any(r)], ['f_bell', 5, -5], ['notice_board', 8.6, 25, -0.2],
  ] },
} satisfies Record<string, Ground>;
