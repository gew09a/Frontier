import { cos, sin } from '../../exact.ts';
import type { Rng } from '../../rng.ts';
import type { ScatterKind } from '../../frontier/layout.ts';
import type { Piece } from '../draft.ts';
import type { Ground, TOOLS } from '../grounds.ts';

/**
 * What people do in a wood that is older than they are, and what it does with what they leave there. Before these, one storm had been
 * through fifteen places of nineteen in the Elderwood. In metres right of and before the middle, like all grounds.
 */
export const oldwoodGrounds = ({ E, W, N, S, j, any, one, line, some }: typeof TOOLS) => {
  type Tree = readonly [kind: ScatterKind, x: number, z: number, s: number];
  const arc = (kind: Piece[0], r: number, n: number, a: number, b: number, s: number, rng: Rng, lost = 0, turn = 0): Piece[] => Array.from({ length: n }, (_, i): Piece => { const t = a + ((i + 0.5) / n) * (b - a); return [kind, sin(t) * r, cos(t) * r, t + turn, s]; }).filter(() => rng() >= lost);
  const grid = (kind: ScatterKind, xs: readonly number[], zs: readonly number[], r: Rng, s: number, lost = 0.08): Tree[] => xs.flatMap((x) => zs.map((z): Tree => [kind, x + j(r, 0.35), z + j(r, 0.35), s * (0.9 + r() * 0.2)])).filter(() => r() >= lost);
  return {
    /** Cut to the stool every eleven years, and up it comes again, a dozen poles from one root. This is the third year. */
    coppice: { want: ['flat'], crew: [[0, 3]], worn: [[0, 2, 5], [-8, 5, 3], [8, 5, 3], [0, 11, 3]], gates: [[0, 16]], trees: (r) => grid('birch', [-16, -10.6, -5.2, 5.2, 10.6, 16], [-14, -9], r, 0.5), pieces: (r, h): Piece[] => [
      ['cord_wood', -9, 0.4, 0.06], ['cord_wood', -13.6, 0.8, -0.05], ['cord_wood', 9.2, 0.6, 0.04], ['cord_wood', 13.8, 1, -0.06], ['wind_hurdle', -4.6, -4, j(r, 0.2), 0.94], ['wind_hurdle', 4.4, -3.8, j(r, 0.2), 0.94], ['chop_block', 1.4, -0.6], ['chop_block', -2.6, 1.2], [one(r, h.shed), 0, -18.6, S], ['tool_rack', 5.4, -14.2, S], ['cart', 9.4, 7.8, 0.8], ['campfire', -5.6, 7.4], ['bench', -8, 8.6, 2.2], ['basket_heap', 4.6, 7.2, any(r), 0.7],
    ] },
    /** One stands in the hole, the other above him, and by evening it is a floor for somebody. */
    saw_pit: { want: ['flat'], crew: [[0, 4], [-10, 3]], worn: [[0, 1, 7], [-10, 2, 4], [10, 2, 4], [0, 11, 3]], gates: [[0, 16]], pieces: (r): Piece[] => [
      ['dug_pit', -3, -4, S], ['log_pile', -10.6, -6, E, 1.2], ['log_pile', -13.4, -5.6, E, 1.2], ['log_pile', -12, -1.4, E, 1.1], ['cord_wood', 7.4, -5.6, 0.03], ['cord_wood', 7.6, -3.2, 0.03], ['cord_wood', 12.8, -5.4, -0.04], ['cord_wood', 12.6, -3, -0.04], ['stone_sled', -7, 5, 0.9], ['shed', 3.8, -9.6, S], ['tool_rack', 0.4, -10, S], ['grind_stone', 6.4, 1.6, any(r)], ['felled', 14.6, 6, any(r), 0.9], ['bench', 3.4, 5, N], ['barrels', 9.8, 2.6],
    ] },
    /** Oak bark, water, and a year of patience. It is quite true what they say about the smell. */
    tan_yard: { want: ['flat', 'low'], crew: [[0, 5], [9, 3]], worn: [[0, 2, 6], [-9, 4, 4], [9, 4, 4], [0, 12, 3]], gates: [[0, 17]], pieces: (r): Piece[] => [
      ...[-9.6, 0, 9.6].map((x): Piece => ['pond', x, -5.4, j(r, 0.1), 0.62]), ...line('duckboard', -14, -1.4, 14, -1.4, r, 0.05), ...[-13, -9.6, 9.8, 13.2].map((x): Piece => ['pelt_rack', x, 5.6 + j(r, 0.4), j(r, 0.12)]), ...[-11.4, 11.4].map((x): Piece => ['pelt_rack', x, 9.2, j(r, 0.12)]), ...some('barrels', [[-4.6, -9.4], [-3, -10.4], [4.8, -9.6]], r), ['shed', 0.6, -12.4, S], ['cord_wood', -9.8, -11, 0.05], ['cord_wood', 9.8, -11, -0.05], ['long_table', 2.6, 2.6, j(r, 0.06)], ['basket_heap', -3.8, 3.6, any(r), 0.8], ['hand_cart', 5.6, 7, any(r)],
    ] },
    /** Logs leant against each other in the shade, and on every one of them supper. Some of it one should not eat. */
    mushroom_logs: { want: ['wood', 'low'], crew: [[0, 3]], worn: [[0, 4, 3.4], [-6, 5, 2.4], [6, 5, 2.4], [0, 10, 2.4]], gates: [[0, 14]], pieces: (r): Piece[] => [
      ...[-12, -7.2, -2.4, 2.4, 7.2, 12].flatMap((x) => [-9.4, -5.2, -1].map((z): Piece => ['log_pile', x + j(r, 0.4), z + j(r, 0.3), E + j(r, 0.16), 0.72])).filter(() => r() > 0.1), ['basket_heap', -9.6, 4.4, any(r), 0.8], ['basket_heap', 9.2, 5, any(r), 0.65], ['burrow_hut', 13.6, 6.4, W, 0.86], ['bench', 4.2, 7.4, N], ['hand_cart', -4, 7.6, any(r)], ['glow_post', -14.6, 3, 0], ['glow_post', 14, 0.8, 0], ['rain_barrel', 11, 8.6],
    ] },
    /** They let the pigs in from Michaelmas on, and count them in the evening. One does not always get the same number. */
    pannage: { want: ['flat', 'wood'], crew: [[-2, 6]], worn: [[0, 1, 6], [8, -2, 4], [0, 10, 2.8]], gates: [[0, 15]], trees: (r) => [['oak', -8.4, -4, 1.05 + r() * 0.2], ['oak', 4.6, -9.6, 1.1], ['beech', 14, 4.6, 0.95]], pieces: (r): Piece[] => [
      ['wallow', -1.6, -2, any(r)], ['pig_sty', 10.4, -6.6, W + 0.3], ['pig_sty', 12.2, -1.8, W], ['trough', 6.6, -1.6, E], ['trough', 6.8, 1.6, E], ['sow_nest', -13.4, -11, any(r), 0.8], ...line('wattle', -16, 10, -3, 12.4, r, 0.12), ...line('wattle', 3, 12.4, 16, 10, r, 0.12), ...line('wattle', 16, 10, 17.4, -9, r, 0.16), ...line('wattle', -16, 10, -18, -6, r, 0.2), ['shed', 11.6, 7.4, W], ['basket_heap', 3.4, 7.8, any(r), 0.75],
    ] },
    /** Whoever is lost sits down here until somebody comes who is not. The oldest of the trees has the floor. */
    moot_ring: { want: ['flat', 'wood'], crew: [[0, 6], [-6, -4]], worn: [[0, 0, 7.4], [0, 10, 2.8], [0, 16, 2.6]], gates: [[0, 21]], trees: () => [['oak', 0, -1.4, 1.5]], pieces: (r): Piece[] => [
      ...arc('bench', 8.4, 11, 0.42, 5.86, 1, r, 0.1, N), ...arc('carved_post', 11.6, 8, 0.5, 5.78, 1.2, r, 0), ['altar_stone', 0, 3.6, S, 0.62], ['glow_post', -2.6, 13], ['glow_post', 2.6, 13], ['glow_post', -2.6, 18], ['glow_post', 2.6, 18], ['candle_cluster', -1.4, 4.4, any(r), 0.8], ['candle_cluster', 2.2, 2.6, any(r), 0.7], ['flower_bed', -5.4, 12.2], ['flower_bed', 5.4, 12.2],
    ] },
    /** Ladders, rope, smoke, and no gloves. The bees were here first and have never said it was all right. */
    honey_trees: { want: ['wood'], crew: [[0, 5]], worn: [[0, 2, 5], [0, 10, 2.6]], gates: [[0, 14]], trees: () => [['oak', -8, -5, 1.2], ['beech', 0.6, -9, 1.15], ['oak', 9, -4.6, 1.15]], pieces: (r): Piece[] => [
      ['apple_ladder', -5.8, -3.4, 2.4], ['apple_ladder', 2.4, -6.8, 0.4], ['apple_ladder', 6.8, -2.8, -0.9], ...[-12.4, -10.8, 11.6, 13.2].map((x): Piece => ['skep', x, 1.4 + j(r, 0.4), any(r)]), ...[-3.4, -1.6, 3.8].map((x): Piece => ['skep', x, -3.4 + j(r, 0.4), any(r)]), ['lavender', -11.4, 5.4, 0.2, 0.7], ['lavender', 11.6, 5.6, -0.2, 0.7], ['long_table', 2, 2.6, 0.1], ['barrels', 6, 4], ['campfire', -4.6, 4.6], ['chop_block', -7.4, 6.6],
    ] },
    /** Three trunks on one sled, and eight horses that have been through here so often that nobody steers any more. */
    timber_haul: { along: 'road', off: 4, crew: [[-8, 5], [14, -5]], worn: [[-18, 6, 4], [-10, 6.4, 4], [12, -6, 4], [20, -6.4, 4]], gates: [[-30, 0], [30, 0]], pieces: (r): Piece[] => [
      ['stone_sled', -16, 6, E, 1.2], ['log_pile', -9.4, 8.4, j(r, 0.06), 1.3], ['log_pile', -9.4, 11.2, j(r, 0.06), 1.3], ['log_pile', -4.8, 9.6, j(r, 0.06), 1.2], ['horse_line', 11, -7.4, j(r, 0.05)], ['horse_line', 17, -7.6, j(r, 0.05)], ['trough', 6.4, -7.2, 0.1], ['haystack', 22.6, -9, any(r), 0.75], ['cart', -24, 7.4, 1.4], ['cord_wood', 14, 7, 0.04], ['cord_wood', 19, 7.4, -0.05], ['chop_block', 9.6, 7.6], ['campfire', 14.6, -11.4], ['bench', 11.4, -12.4, 0.6], ['signpost', -29, 5, 0.3],
    ] },
    /** It fell before there were names for years. Somebody has cut steps in it, and somebody else has moved in underneath. */
    giants_bole: { want: ['wood', 'flat'], crew: [[2, 7]], worn: [[1, 6, 4.4], [-7, 5, 3], [0, 12, 2.6]], gates: [[0, 16]], pieces: (r): Piece[] => [
      ['fallen_oak', -3, -3.4, j(r, 0.06), 1.35], ['burrow_hut', -11.4, 3.6, E - 0.3, 0.9], ['campfire', 2.6, 5], ['bench', 5.4, 6.2, W - 0.4], ['bench', 0.2, 7.6, N], ['log_pile', 9.8, 5.4, 0.7], ['pelt_rack', -8.6, 9, 0.7], ['basket_heap', -5.4, 6.6, any(r), 0.7], ['glow_post', 7.4, 10.4, 0], ['glow_post', -4.8, 11.6, 0], ['rain_barrel', -9, 1], ['veg_bed', -14.6, 8.6, 0.9], ['veg_bed', -15.8, 7, 0.9], ['flower_bed', 13.4, 1.6],
    ] },
    /** Doors in a bank, and behind them it is as warm in January as in June. */
    root_cellars: { want: ['flat'], crew: [[0, 4]], worn: [[0, 1, 5.4], [-8, 1, 3.4], [8, 1, 3.4], [0, 10, 2.8]], gates: [[0, 15]], pieces: (r, h): Piece[] => [
      ...[-13.4, -6.8, 0, 6.8, 13.4].map((x, i): Piece => ['burrow_hut', x, -7.4 - (i % 2) * 0.8, S + j(r, 0.1), 0.95]), [one(r, h.home), -13.6, 6.4, E], ['garden', 13.6, 5.4, W], ['garden', 13.8, 9.4, W], ...some('barrels', [[-9.8, -4.4], [3.6, -4.2], [10.4, -4.4]], r), ['basket_heap', -3.4, -4, any(r), 0.8], ['sack_heap', 6.6, -3.8, any(r)], ['well', 3.4, 3.4, any(r)], ['log_pile', -5.8, 8.8, 0.3], ['wash_line', -9.6, 11.6, 0.1], ['hen_house', 8.6, 10.8, N], ['glow_post', -2.8, 12, 0], ['glow_post', 2.8, 12, 0],
    ] },
    /** Seven walls and a wood. The wood does not think of it as a ruin. */
    ivy_hall: { want: ['flat'], crew: [[0, 2], [-9, 7]], worn: [[0, 0, 4], [0, 7, 3], [0, 14, 2.6]], gates: [[0, 19]], trees: (r) => [['oak', -4.6, -6.4, 0.95 + r() * 0.2], ['beech', 9.4, -10.8, 0.9]], pieces: (r): Piece[] => [
      ['abbey_arch', 0, 11, S], ...[-7.4, 7.4].flatMap((x) => [6.6, 0, -6.6].map((z): Piece => ['abbey_pillar', x, z, any(r), 0.9 + r() * 0.25])).filter(() => r() > 0.12), ...line('abbey_wall', -12.6, -12, -12.6, 6.6, r, 0.25), ...line('abbey_wall', 12.6, -12, 12.6, 6.6, r, 0.3), ['bramble', 9.6, 3.6, any(r), 0.85], ['bramble', -10, -9.6, any(r), 0.9], ['throne_ruin', 0, -11.4, S], ['stone_bench', -4, 2.6, E], ['stone_bench', 4, 2.6, W], ['glow_post', -3.4, 14.6, 0], ['glow_post', 3.4, 14.6, 0], ['rubble', 5, -7.6, any(r)], ['flower_bed', -9.8, 10.8],
    ] },
    /** Rows, a tap in every trunk, a pail under every tap. Somebody comes round twice a day and does not look up. */
    tapped_rows: { want: ['flat'], crew: [[0, 4], [-9, 8]], worn: [[-12, 5, 2], [-6, 5, 2.2], [0, 5, 2.6], [6, 5, 2.2], [12, 5, 2], [0, 11, 2.6]], gates: [[0, 16]], trees: (r) => grid('fir', [-14.4, -8.6, -2.9, 2.9, 8.6, 14.4], [-13, -7.4, -1.8], r, 0.6, 0.05), pieces: (r): Piece[] => [
      ...[-14.4, -8.6, -2.9, 2.9, 8.6, 14.4].flatMap((x) => [-11.6, -6, -0.4].map((z): Piece => ['rain_barrel', x + j(r, 0.2), z, any(r), 0.72])).filter(() => r() > 0.12), ['hand_cart', -4.6, 6, 1.4], ['hand_cart', 9, 5.6, -1.2], ...some('barrels', [[13.4, 8.4], [15.2, 7.4], [11.8, 9.6]], r), ['watch_kettle', -11, 9, 0.4], ['cord_wood', -15.6, 6.4, E], ['shed', 6.6, 11.4, N], ['notice_board', 2.6, 13.4, 0.2],
    ] },
    /** White from one trunk to the next. Light comes through as through a curtain, and something is behind the curtain. */
    silk_sheets: { want: ['wood'], crew: [[0, 2], [9, -5]], worn: [[0, 8, 2.6]], gates: [[0, 14]], trees: () => [['deadtree', -13, 3, 1.3], ['deadtree', 0.4, -5.6, 1.4], ['deadtree', 13.4, 2.4, 1.3], ['deadtree', -9, -13, 1.2], ['deadtree', 9.6, -13.4, 1.25]], pieces: (r): Piece[] => [
      ['web_veil', -6.6, -1.4, 0.55, 0.95], ['web_veil', 7, -1.8, -0.55, 0.95], ['web_veil', 0.2, -13.4, j(r, 0.05), 1.1], ['cocoon', -4.4, 3.4, any(r)], ['cocoon', 5.2, 4.4, any(r)], ['cocoon', 1.4, -9, any(r), 1.2], ['cocoon', -10.6, -6.6, any(r)], ['silk_shroud', 10.6, -7.4, any(r)], ['red_thread', 0.4, 5.6, 0.1], ...some('bone_pile', [[-1.4, -2.6, 0.7], [7.6, 1.2, 0.6]], r), ['cart', -9, 8.4, any(r)],
    ] },
    /** Three hundred spoons, by size. The table is swept every morning, and nobody has ever been seen with a broom. */
    small_court: { want: ['flat', 'wood'], crew: [[0, 5], [-7, 1]], worn: [[0, 1, 5.4], [0, 9, 2.6]], gates: [[0, 14]], pieces: (r): Piece[] => [
      ['long_table', -1.4, -1.6, S], ['old_stone', -6.8, -6.4, 0.5, 0.9], ['old_stone', 0.2, -8.4, 0, 1.15], ['old_stone', 7, -6.2, -0.5, 0.95], ...arc('gravestone', 11.4, 7, 1.2, 5.1, 0.8, r, 0.1, N), ...[-4.4, -2.2, 2.4, 4.6].map((x): Piece => ['crates', x, 4.4 + j(r, 0.3), any(r), 0.5]), ['candle_cluster', -4.2, -3.6], ['candle_cluster', 4.4, -3.4], ['glow_post', -3, 10.4, 0], ['glow_post', 3, 10.4, 0], ['chest_stack', 8.6, 0.8, W], ['flower_bed', -9.4, 3.8],
    ] },
  } as const satisfies Record<string, Ground>;
};
