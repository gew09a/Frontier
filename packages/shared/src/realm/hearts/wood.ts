import type { Piece } from '../draft.ts';
import { TOOLS, type Ground } from '../grounds.ts';
import { ringOf, rows, type Tree } from './tools.ts';

/** The Elderwood. */
const { E, W, N, S, j, any, line, round, some, graves } = TOOLS;
/** On both sides of a way, at so many metres from the middle of it. */
const pairs = (kind: Piece[0], off: number, zs: readonly number[], turn = 0, s = 1): Piece[] => zs.flatMap((z): Piece[] => [[kind, -off, z, turn, s], [kind, off, z, -turn, s]]);
const way = (from: number, to: number, r = 2.8): [number, number, number][] => Array.from({ length: Math.round((to - from) / 6) + 1 }, (_, i): [number, number, number] => [0, from + i * 6, r]);

export const WOOD = {
  /** The Windfalls. Where the storm was at its worst it has thrown them on a heap, and in the lee of the heap somebody keeps a fire. */
  storm_heap: { open: 24, spot: [6.4, 9.6], want: ['flat'], crew: [[-2, 10], [-17, 14], [18, 10]], gates: [[0, 34]], worn: [[0, 10, 6], [-10, 12, 4], [11, 12, 4], ...way(18, 32)], pieces: (r) => [
    ['fallen_oak', -28, 13, 0.5, 1.25], ['fallen_oak', 22.6, 4, -0.7, 1.2], ['felled', -8, -21, 0.3, 1.1], ['felled', 27, -20, -0.4, 1.2], ['campfire', -2.4, 7], ['bench', -5.4, 7.6, E - 0.3], ['bench', -1.6, 10.2, N], ['burrow_hut', -12.6, 5.4, 0.9], ...some('log_pile', [[4, 4.4, 1.2], [-6.6, 16, 1], [13, 15.4, 1.2]], r), ['chop_block', 6, 14], ['cart', 9.4, 19, 0.6], ['cord_wood', -10, 19.4, 0.4], ['cord_wood', -11, 22, 0.44], ...some('rubble', [[-3, -6], [9, -7]], r, 1, 0.4),
  ] },
  /** Moss Gate. One goes in, or out: there are two stools and nobody has ever agreed about it. */
  wall_less: { open: 20, spot: [4.6, 6.2], want: ['flat', 'high'], crew: [[-4, 9], [4, -10]], gates: [[0, 40]], worn: [...way(-24, 38, 2.6), [0, 7, 5], [0, -8, 4]], pieces: (r) => [
    ...pairs('abbey_pillar', 5.4, [14, 22, 30], 0, 0.8).filter(() => r() > 0.16), ...pairs('glow_post', 3.3, [11, 18, 26, 34]), ...pairs('abbey_pillar', 5.6, [-13, -21], 0, 0.7).filter(() => r() > 0.2), ['bench', -6.4, 3.6, E], ['bench', 6.6, -3.6, W], ...some('rubble', [[-11, 2, 1.4], [12.4, -1, 1.5], [-9, -6], [10.4, 7]], r, 1, 0.5), ['signpost', 3.4, 38, 0.2], ['bramble', -13.6, 4, any(r)], ['bramble', 14.6, 4, any(r)], ['fallen_oak', 17, -13, 0.8, 1.1],
  ] },
  /** The Burning Ground: a clamp burns for five nights, and for five nights somebody has to look at it. */
  black_rings: { open: 26, spot: [0, 3.4], want: ['flat'], crew: [[0, 6], [-16, 5], [17, 4]], gates: [[0, 33]], worn: [[0, 5, 6], [-13, 4, 5], [13, 4, 5], ...way(12, 32)], pieces: (r) => [
    ['clamp', -13.4, -6, any(r)], ['clamp', 13.6, -7, any(r)], ['drawn_clamp', 0, -15.6, any(r)], ['drawn_clamp', -24, 9, any(r)], ['sod_hut', 24, 8, W], ['sod_hut', -7.6, 12.4, 2.4], ...[-22, -17.4, -12.8, 12.8, 17.4, 22].map((x): Piece => ['cord_wood', x, -20.6 + j(r, 0.4), j(r, 0.06)]), ...[-19.6, -15, 15, 19.6].map((x): Piece => ['cord_wood', x, -23.6, j(r, 0.06)]), ['wind_hurdle', -20.4, -3, E + 0.2], ['wind_hurdle', 19.4, -1, E - 0.2],
    ...some('coal_sacks', [[7.6, 12.6], [10.4, 14.6], [-15, 16]], r), ['cart', 7, 19, 0.4], ['campfire', 4.4, 4.6], ['tool_rack', -4.6, -4, S], ['rain_barrel', -9, 1.2], ['rain_barrel', 9.4, 1], ['stone_sled', -12, 21, 1.2],
  ] },
  /** The Ringed Acre: an acre, and they have done it properly. The tents are for those who wait until it dies. */
  pale_belts: { open: 27, spot: [0, 4.6], want: ['flat'], crew: [[0, 6], [-9, 3], [21, 15]], gates: [[0, 35]], worn: [[0, 5, 5], [-9, 0, 3], [9, 0, 3], [0, -10, 3], ...way(12, 34)], pieces: (r) => [
    ['chop_block', 1.8, 2], ['tool_rack', -3.6, 2.4, S], ['grind_stone', 4.6, 5.2, 0.6], ['stone_sled', 6, 16, 0.9], ['bandit_tent', 20.4, 11, -0.9], ['bandit_tent', 23.4, 17, -1.4], ['bandit_tent', 18.4, 22.6, -2.2], ['campfire', 17.6, 16.6], ['long_table', -17.6, 15.6, 0.4], ['bench', -17, 18, N + 0.4], ...some('cord_wood', [[-20.4, 21], [-19.8, 24]], r), ['pelt_rack', -12, 21.6, 0.3], ['barrels', -14.6, 11.6], ['notice_board', 3.6, 27, 0.2], ['cage', 13.6, 24.6, any(r)], ['log_pile', 0.6, -24, 0.1, 1.3], ['log_pile', 6.6, -24.6, 0.05, 1.2],
  ] },
  /** The Deep Fern. A path one arm wide, and at the end of it somebody has laid for two. */
  fern_room: { open: 9, spot: [0, -4.4], want: ['flat', 'low'], crew: [[0, 0], [-12, 11]], gates: [[0, 34]], worn: [[0, -1, 5.4], [2, 7, 2], [4, 12, 1.8], [2.4, 17, 1.8], [-1.6, 21, 1.8], [-2.6, 26, 1.8], [0, 31, 2]], pieces: (r) => [
    ['old_stone', -3.8, -3.4, 0.9, 0.8], ['old_stone', 3.9, -3, -0.9, 0.8], ['glow_post', -1.9, 1.8], ['glow_post', 1.9, 1.8], ['burrow_hut', 8.4, -6.6, -0.9], ['fallen_oak', -9.6, -11, 0.4, 1.1], ['candle_cluster', -1.4, -1.6, any(r), 0.7], ['basket_heap', 5.4, -4.4, any(r), 0.7], ['rain_barrel', 6.4, -9.4],
  ] },
  /** The Leaffall: six that are gold, in a ring, and somebody with a rake who has been told that it only wants keeping up with. */
  gold_ring: { open: 26, spot: [2.6, 4], want: ['flat'], crew: [[0, 8], [-11, -2]], gates: [[0, 34]], worn: [[0, 3, 5], [0, -7, 3], ...way(12, 32, 2.4)], pieces: (r) => [
    ['long_table', -3.4, -1.4, 0.3], ['bench', -4, 1.2, N + 0.3], ['bench', 5.6, 0.4, W], ['hand_cart', 6.6, 7.4, any(r)], ['basket_heap', 8.4, 5, any(r), 1.1], ['basket_heap', 9.4, 9, any(r), 0.8], ['tool_rack', -7.6, 5.4, E], ['root_house', -19, 9.6, 1.1], ...pairs('glow_post', 2.8, [13, 20, 27]), ['campfire', -1, 8.6], ['skep', 14.4, 2, any(r)], ['skep', 15.4, 4.4, any(r)], ['signpost', 3.4, 32, 0.1],
  ] },
  /** The Spill: a great many barrels for such a small beach. */
  barrel_beach: { open: 22, spot: [-3.4, 5], want: ['shore', 'flat'], crew: [[0, 8], [-17, 6], [18, 4]], gates: [[0, 33]], worn: [[0, 4, 7], [-14, 4, 5], [14, 4, 5], [0, -8, 4], ...way(14, 32)], pieces: (r) => [
    ['tread_crane', 6.4, -13, 0.2], ['tithe_scale', 0, 1.6, S], ['bandit_tent', -23, 12, 1.1], ['bandit_tent', -20.6, 18.4, 1.7], ['campfire', -17.4, 13], ['stone_sled', 10, 14, 0.8], ['cart', 16.4, 17, 0.5], ['pay_wagon', -13, 23, 0.7], ['net_rack', 23.4, 7, E], ['net_rack', 23.8, 12, E], ...some('crates', [[-6, -2], [12.6, 1.6], [4.6, 9.4]], r), ...some('barrels', [[-9, 9.6], [9, 6.6], [19.6, 9.4]], r), ['tool_rack', 14.4, -6, W], ['notice_board', -4.4, 25, 0.3], ['war_tent', -12, -14, 0.5],
  ] },
  /** The Named Wood: in rows on both sides, like people who have got up because somebody is coming in. */
  name_walk: { open: 14, spot: [0, -23.4], want: ['flat'], crew: [[0, 4], [-3, -14], [16, 6]], gates: [[0, 42]], worn: [...way(-20, 40, 2.6), [0, -22, 5]], pieces: (r) => [
    ...pairs('glow_post', 2.9, [36, 24, 12, 0, -12]), ...pairs('bench', 4.6, [18, -6], E), ...pairs('flower_bed', 4.4, [30, 6, -17], E), ...ringOf('old_stone', 7, 7.4, 0.8, 1.9, r, 0).map(([k, x, z, t, s]): Piece => [k, x, z - 24, t, s]).filter(([, x, z]) => !(Math.abs(x) < 3.4 && z > -23)), ['candle_cluster', -1.8, -25, any(r)], ['candle_cluster', 1.9, -25.2, any(r)], ...some('rain_barrel', [[-14.6, 20], [14.4, 9], [-14.8, -4]], r), ['hand_cart', 14, 25, any(r)], ['tool_rack', 13.4, 28.6, W], ['basket_heap', -13.4, 31, any(r), 0.8],
  ] },
  /** The Rent Table, swept every morning. The chairs are for people who are larger than one thinks. */
  spoon_court: { open: 19, spot: [0, 6.2], want: ['flat', 'wood'], crew: [[0, 9], [-9, 4]], gates: [[0, 33]], worn: [[0, 3, 7], [-7, 0, 4], [7, 0, 4], ...way(12, 32, 2.6)], pieces: (r) => [
    ...ringOf('old_stone', 9, 11.4, 1.35, 1.0, r, 0).filter(([, x, z]) => z < 7 || Math.abs(x) > 6), ...pairs('glow_post', 3, [12, 19, 26]), ...some('chest_stack', [[-6.6, -6], [8.6, 3.2]], r), ...some('crates', [[-8.4, 8.6, 0.8], [8.8, 9, 0.8]], r), ['candle_cluster', -4.9, 2.8, any(r)], ['candle_cluster', 4.9, 2.8, any(r)], ['tithe_desk', 6, 12.4, W], ['queue_rail', 7.4, 16, 0.1], ['queue_rail', 7.4, 19.6, 0.1], ['flower_bed', -7.4, 14], ['basket_heap', 12.4, 14, any(r), 0.8], ['burrow_hut', -15, 12.6, 1.4],
  ] },
  /** Ivy Court. There is a bench for the forest, twelve stones for the jury, and a box one stands in. */
  forest_assize: { open: 17, spot: [0, 3.6], want: ['flat'], crew: [[0, 7], [-8, -3], [9, 1]], gates: [[0, 34]], worn: [[0, 0, 6], [0, -7, 4], ...way(8, 32, 2.6)], pieces: (r) => [
    ...[0, 1].flatMap((k) => [0, 1, 2, 3, 4, 5].map((i): Piece => ['gravestone', -9.6 - k * 2.3, -5 + i * 2.1, E + j(r, 0.08), 0.9])), ...round('iron_fence', [[-1.7, 3], [-1.7, 1], [1.7, 1], [1.7, 3]], r, 0, 0.8), ...pairs('abbey_pillar', 7, [16, 8, -14.6], 0, 0.85), ['abbey_arch', 0, 21, S], ...line('abbey_wall', -15.4, -13, -15.4, 12, r, 0.3), ...line('abbey_wall', 15.4, -13, 15.4, 12, r, 0.35), ['tithe_desk', 6.2, -3.4, W + 0.3], ['name_wall', 11.4, 5, W], ...[8.4, 11.4, 14.4].flatMap((z): Piece[] => [['stone_bench', -3.6, z, N], ['stone_bench', 3.6, z, N]]), ...pairs('glow_post', 3, [25, 31]), ...some('bramble', [[-13, 15], [12.4, -15.6]], r),
  ] },
  /** The Weeping Rows: forty by forty, and this is where what they weep comes together. */
  forty_by_forty: { open: 10, spot: [3.6, 6], trees: (r) => rows('fir', [-34, -28, -22, -16, 16, 22, 28, 34], [-24, -17, -10, -3, 4, 11, 18, 25], r, 0.72, 0.06) as Tree[], want: ['flat'], crew: [[0, 4], [-10, 10], [11, -8]], gates: [[0, 36]], worn: [[0, 2, 7], [-9, 0, 4], [9, 0, 4], ...way(12, 34), ...[-31, -25, -19, 19, 25, 31].flatMap((x): [number, number, number][] => [[x, -14, 1.8], [x, 0, 1.8], [x, 14, 1.8]])], pieces: (r) => [
    ...[-34, -28, -22, -16, 16, 22, 28, 34].flatMap((x) => [-24, -17, -10, -3, 4, 11, 18, 25].map((z): Piece => ['rain_barrel', x + (x < 0 ? 1.1 : -1.1), z + 0.4, any(r), 0.72])).filter(() => r() > 0.3), ['queue_rail', -13, 14, E], ['queue_rail', 13, 14, E], ['hand_cart', -6, 12, 0.6], ['hand_cart', 7.4, 14.6, any(r)], ['shed', -10.6, -13, 0.3], ['scaffold', 11.6, -14, -0.3], ['tool_rack', -4.6, -14.6, S], ['watchtower', 9.6, 22, 0.2, 0.9], ['campfire', 0, 7.6], ['bench', -2.8, 8.4, E], ['barrels', 6.6, 9.6], ['notice_board', 3.6, 28, 0.2], ['cord_wood', -9.6, -8.6, 0.05],
  ] },
  /** The Listening Stones: nine, and all of them have turned round to hear what one is going to say. */
  nine_ears: { open: 21, spot: [0, 3.2], want: ['open', 'flat'], crew: [[0, 6], [-20, 10]], gates: [[0, 34]], worn: [[0, 0, 7], [0, 9, 3], ...way(15, 32, 2.6)], pieces: (r) => [
    ['altar_stone', 0, 0, S, 0.9], ...some('candle_cluster', [[-2, 1.6], [2.1, 1.4], [0, -2]], r), ...pairs('old_stone', 4.6, [19, 26, 33], 0.3, 0.9), ...some('rubble', [[-9, -9], [10.6, -6.6]], r, 1, 0.4), ['bench', -6.4, 4.4, E - 0.4], ['fallen_oak', 20.6, -11, 1.1, 1.05], ...some('bone_pile', [[8.6, 8]], r, 0.8),
  ] },
  /** The Silk Water: washed, folded, and put out by the yard. Whatever is in the parcels at the back has stopped moving. */
  silk_market: { open: 20, spot: [0, 1.4], want: ['flat', 'shore'], crew: [[0, 6], [-13, 6], [13, 5]], gates: [[0, 34]], worn: [[0, 4, 6], [-10, 5, 4], [10, 5, 4], ...way(12, 32, 2.6)], trees: () => [['deadtree', -19, -9, 1.5], ['deadtree', 19.6, -10, 1.45], ['deadtree', -24, 8, 1.3], ['deadtree', 25, 7, 1.35], ['deadtree', -11, -20, 1.4], ['deadtree', 12, -20.6, 1.5]], pieces: (r) => [
    ['silk_tree', 0, -13.6, 0.2], ['web_veil', -14.6, -14.4, 0.55], ['web_veil', 15, -15, -0.55], ['web_veil', -21.8, -0.6, 1.2], ['web_veil', 22.6, -1.6, -1.2], ...some('cocoon', [[-6, -16], [-2.4, -21, 1.3], [5.6, -17], [8, -14.6, 1.2], [-9.6, -13], [12.6, -8.6]], r), ['silk_shroud', -6.6, -9.6, 0.3], ['silk_shroud', 7.4, -9.4, -0.4], ['long_table', 0, -1.4, 0], ['red_thread', -3.4, 12, 0.2], ['red_thread', 3.6, 14.6, -0.2], ['web_gate', 0, 22, S], ['rowboat', -18.6, 17, 0.8], ['rowboat', 19.4, 18, 2.2], ...some('bone_pile', [[14.6, 12]], r, 0.7),
  ] },
  /** The Moth Lofts. It is always washing day, and nobody has ever seen who takes it in. */
  folded_wings: { open: 19, spot: [0, 5.6], want: ['flat', 'wood'], crew: [[0, 9], [-14, 3], [15, 2]], gates: [[0, 33]], worn: [[0, 5, 5.4], [-9, 2, 3], [9, 2, 3], ...way(12, 32, 2.6)], pieces: (r) => [
    ['wash_line', -7.4, 9.4, 0.3], ['wash_line', 7.6, 9.8, -0.3], ['wash_line', -12, 14, 0.5], ['wash_line', 12.4, 14.4, -0.5], ['apple_ladder', -10.6, -1.6, 0.4], ['apple_ladder', 11.4, -2.4, -0.5], ['apple_ladder', 1.8, -11.4, 0.2], ['tree_house', -20.6, 8.6, 1.2], ['long_table', -2.4, 1.2, 0.1], ...some('basket_heap', [[4, 1.6, 0.9], [5.6, 3.4, 0.7], [-5.4, 4.4, 0.7]], r), ...pairs('marsh_lantern', 2.9, [14, 21, 28]), ...some('cocoon', [[5, -9.6], [-5.4, -8]], r), ['skep', 15.6, 7, any(r)], ['rain_barrel', -14.6, 9.4],
  ] },
  /** The Stumps. Nine of them, an acre of sky, and wagons for what stood in between. */
  open_sky: { open: 34, spot: [1.6, 5], want: ['flat'], crew: [[0, 9], [-19, 13], [20, -4]], gates: [[0, 38]], worn: [[0, 8, 6], [-12, 8, 4], [12, 7, 4], ...way(16, 38)], pieces: (r) => [
    ...some('felled', [[-28, -10, 1.2], [-28, -24, 1.1], [28, -25, 1.25]], r, 1), ['stone_sled', -14.6, 12.6, 1.1, 1.2], ['log_pile', -20, 17, 0.1, 1.3], ['log_pile', -20.4, 20, 0.05, 1.3], ['log_pile', -14.6, 18.6, 0.1, 1.2], ['cart', 14.4, 15, 0.7], ['cart', 19, 19.6, 1], ['cord_wood', 23.6, 8, E], ['cord_wood', 26.4, 8, E], ['cord_wood', 23.6, 12.8, E], ['war_tent', 29, -8, -0.9], ['war_banner', 24.6, -5, any(r)], ['campfire', 21.6, -1], ['chop_block', 5.4, 9.4], ['chop_block', -5, 11.4], ['tool_rack', -8.4, 16.4, 0.3], ['grind_stone', 8.6, 12.6, 0.4], ['crow_tree', -30, 9, any(r)], ['signpost', 3.6, 35, 0.2],
  ] },
  /** The Speaking Stones: open to the west, where it is. */
  sea_mouths: { open: 24, spot: [0, 5.4], want: ['open', 'flat'], crew: [[0, 9], [18, 8]], gates: [[0, 34]], worn: [[0, 3, 7], ...way(12, 32, 2.6)], pieces: (r) => [
    ['altar_stone', 0, 2.2, S, 0.8], ...some('driftwood', [[-10, 9.6], [12.4, 6.6]], r), ...pairs('old_stone', 4.4, [18, 25, 32], 0.4, 0.85), ['bench', -6, 6.4, E - 0.5], ['bench', 6.2, 6.2, W + 0.5], ...some('rubble', [[-16, -7], [15.4, -8, 1.3], [2, -16]], r, 1, 0.3), ['fallen_oak', -25, 17, 1.2, 1.1], ...some('candle_cluster', [[-2.2, 3.4], [2.3, 3.2]], r),
  ] },
  /** The Swallowed Tower. The door is still where it was. One pulls at the bell, and somebody up there says that they are not at home. */
  not_at_home: { open: 15, spot: [4.2, 6.8], want: ['flat'], crew: [[0, 11], [-13, 8], [14, 4]], gates: [[0, 34]], worn: [[0, 8, 4.4], [0, 14, 3], ...way(20, 32, 2.6)], pieces: (r) => [
    ...round('castle_wall', [[6, 19.4], [20, 17], [22, -6]], r, 0.35), ...round('castle_wall', [[-6, 19.4], [-20.6, 16], [-22, -8]], r, 0.4), ...pairs('glow_post', 3, [12, 25, 31]), ['stone_bench', -5.4, 8.6, 0.6], ['well', 11, 9.6, any(r)], ...some('rubble', [[-9.6, 11.6, 1.4], [10, -9.4, 1.6], [16, 11, 1.2], [-15.6, 2, 1.3]], r), ['throne_ruin', -14.6, 11.6, 1.1], ['bramble', 13.6, -4, any(r)], ['bramble', -18, -2, any(r)], ['notice_board', 5.4, 13.4, -0.4], ['statue', -7.4, 15.4, 0.5, 0.7],
  ] },
  /** The Heart's Ground: the Company goes in at the root of it, and what comes out goes away by the cart. */
  root_mouth: { open: 15, spot: [6, 13.4], want: ['flat'], crew: [[0, 17], [-13, 15], [15, 14], [0, 26]], gates: [[0, 44]], worn: [[0, 13, 5], [-11, 15, 4.4], [12, 15, 4.4], ...way(20, 42)], pieces: (r) => [
    ['scaffold', -7.6, 9.4, 0.5], ['scaffold', 9, 8.8, -0.6], ['ore_cart', -3.4, 19.4, 0.3], ['ore_cart', 3.6, 25, -0.2], ['war_tent', -21, 14.6, 1.1], ['war_tent', 22, 13, -1.1], ['bandit_tent', 18.6, 22, -1.7], ['bandit_tent', -18, 23.6, 1.8], ['campfire', -13.6, 18.4], ['campfire', 13.6, 18.8], ...some('crates', [[-9, 14], [9.6, 15.4], [6.6, 21.4]], r), ...some('barrels', [[11.6, 12], [-6.4, 21]], r), ['tool_rack', -12.6, 11.6, 0.6], ['pay_wagon', 10.4, 27, 0.3], ['stone_sled', -8.6, 28, 1.1], ...pairs('ember_brazier', 4.2, [16.6, 33]), ['war_banner', -5.4, 38, 0.2], ['war_banner', 5.4, 38, -0.2], ['spike_wall', -9.4, 37, 0.15], ['spike_wall', 9.4, 37, -0.15], ['cage', -16, 9.6, any(r)],
  ] },
  /** The Dim Edge: the lamps go on for a while. At the end somebody has put a chair, so that he could sit and look at it. */
  lamp_row: { open: 12, spot: [0, -27.6], want: ['flat'], crew: [[0, 2], [-8, -14], [12, 8]], gates: [[0, 40]], worn: way(-26, 38, 2.6), trees: () => [['deadtree', -14, -22, 1.5], ['deadtree', 13.6, -26, 1.6], ['deadtree', -18, -34, 1.5], ['deadtree', 19, -14, 1.4], ['deadtree', 8, -36, 1.6], ['deadtree', -7, -38, 1.7]], pieces: (r) => [
    ...pairs('lamp_post', 3.4, [36, 27, 18]), ['bench', 0, -25, N], ['ruin_house', -13.6, 9, 1.2], ['burnt_house', 14, 14, -1.1], ['ruin_house', 13.4, -5, -1.3], ...line('fence', -7.6, 14, -7.4, -10, r, 0.3), ...line('fence', 7.6, 5, 7.4, -18, r, 0.35), ['cart', -7, 21, 0.3], ['well', 9.6, 21.6, any(r)], ...some('barrels', [[5.4, 12], [-5.2, -4]], r), ...graves(r, -13, -13, 3, 2), ['crow_tree', 9.6, -23, any(r)], ['signpost', 3.6, 38.6, 0.2], ['tithe_desk', -5.4, 30, E],
  ] },
} satisfies Record<string, Ground>;
