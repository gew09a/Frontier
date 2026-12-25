import { cos, sin } from '../../exact.ts';
import type { ScatterKind } from '../../frontier/layout.ts';
import type { Rng } from '../../rng.ts';
import type { Piece } from '../draft.ts';
import type { Ground, TOOLS } from '../grounds.ts';

/**
 * Dawnreach, which is rich and at war, and the Highmarch, which is neither rich nor ever at peace: what is only found there. In metres right
 * of and before the middle, like all grounds.
 */
export const crownGrounds = ({ E, W, N, S, j, any, one, line, some }: typeof TOOLS) => {
  type Tree = readonly [kind: ScatterKind, x: number, z: number, s: number];
  const arc = (kind: Piece[0], r: number, n: number, a: number, b: number, s: number, rng: Rng, lost = 0, turn = 0): Piece[] => Array.from({ length: n }, (_, i): Piece => { const t = a + ((i + 0.5) / n) * (b - a); return [kind, sin(t) * r, cos(t) * r, t + turn, s]; }).filter(() => rng() >= lost);
  return {
    // ── Dawnreach ──
    /** Green rooms with a corridor between them, three men high. Somebody with a basket is always one room further on. */
    hop_garden: { want: ['flat', 'open'], crew: [[0, 2], [-9, -4]], worn: [[-14, 1, 2], [-8, 1, 2], [0, 1, 3.4], [8, 1, 2], [14, 1, 2], [0, 9, 2.8]], gates: [[0, 15]], pieces: (r): Piece[] => [
      ...[-15, -9, -3, 3, 9, 15].flatMap((x) => [-13, -9.4, -5.8, -2.2, 4.8, 8.4].map((z): Piece => ['bean_row', x + j(r, 0.1), z, E, 1.5])).filter(([, x, z]) => r() > 0.07 && !(z > 4 && Math.abs(x) < 4)), ['basket_heap', -5.8, 1.8, any(r), 0.9], ['basket_heap', 6, 0.4, any(r), 0.7], ['apple_ladder', 11.8, -0.4, 0.3], ['harvest_wagon', 0.6, 12.4, E + 0.1], ['sack_heap', -3.8, 11, any(r), 1.2], ['sack_heap', -5.4, 12, any(r)], ['drawn_clamp', 19.6, 6, any(r), 0.6],
    ] },
    /** Sheets, shirts, shirts. White as far as one sees, and damp to the knee. */
    bleaching: { want: ['flat', 'open'], crew: [[0, 0], [8, 9]], worn: [[-10, 1, 2.4], [-4, 1, 2.4], [2, 1, 2.4], [8, 1, 2.4], [0, 9, 3]], gates: [[0, 15]], pieces: (r): Piece[] => [
      ...[-13.8, -9.2, -4.6, 0, 4.6, 9.2, 13.8].flatMap((x) => [-11, -7.4, -3.8, 5].map((z): Piece => ['wash_line', x + j(r, 0.2), z, j(r, 0.05), 1.05])).filter(([, x, z]) => r() > 0.08 && !(z > 4 && Math.abs(x) < 3)), ...[-17.6, 17.6].map((x): Piece => ['drying_sail', x, -5, E]), ['trough', -9.4, 9.6, 0.1], ['trough', -6.6, 9.8, 0.1], ['pump', -8, 11.4, N], ['basket_heap', 5.4, 9.4, any(r), 0.8], ['basket_heap', -3.4, 2.6, any(r), 0.65], ['long_table', 11, 10, 0.05], ['shed', 15, 11.4, N], ['hand_cart', 2.6, 2.4, any(r)],
    ] },
    /** For looking at. Box in the shape of birds, gravel that is raked before breakfast, and a bench nobody may use. */
    clipped_garden: { want: ['flat', 'open'], crew: [[0, 5], [0, -5]], worn: [[0, 0, 4.4], [0, 6, 2.4], [0, 12, 2.4], [0, -6, 2.4], [-7, 0, 2.2], [7, 0, 2.2]], gates: [[0, 18]], trees: () => [['poplar', -16, 13, 0.8], ['poplar', 16, 13, 0.8], ['poplar', -16, -14, 0.85], ['poplar', 16, -14, 0.85]], pieces: (r): Piece[] => [
      ['fountain', 0, 0, S, 0.8], ...([[-1, -1], [1, -1], [-1, 1], [1, 1]] as const).flatMap(([a, b]): Piece[] => [['topiary', a * 6.4, b * 6.4, Math.PI / 4 * a * b + (b < 0 ? N : S)], ['flower_border', a * 3.4, b * 8.6, E], ['flower_border', a * 9.4, b * 3.2, S], ['flower_bed', a * 9.8, b * 9.8]]), ...line('hedge', -12.6, -12.4, 12.6, -12.4, r, 0), ...line('hedge', -12.6, -12.4, -12.6, 13, r, 0), ...line('hedge', 12.6, -12.4, 12.6, 13, r, 0), ...line('hedge', -12.6, 13, -2.6, 13, r, 0), ...line('hedge', 2.6, 13, 12.6, 13, r, 0), ['rose_arch', 0, 13, S, 1.3], ['statue', 0, -9.8, S, 0.8], ['stone_bench', -5, 0, E], ['stone_bench', 5, 0, W],
    ] },
    /** Forty beds in the open, made. The sisters go round with a lamp, and nobody has told them. */
    field_hospital: { want: ['flat'], crew: [[0, 4], [-7, -3]], worn: [[0, 0, 4], [-7, -3, 2.6], [7, -3, 2.6], [0, 8, 3]], gates: [[0, 14]], pieces: (r): Piece[] => [
      ...[-12.6, -8.2, 8.2, 12.6].flatMap((x) => [-10.6, -7, -3.4, 0.2].map((z): Piece => ['bench', x + j(r, 0.15), z, S + j(r, 0.06), 1.1])), ['awning', -10.4, -13.4, S], ['awning', 10.4, -13.4, S], ['war_tent', 0, -10.4, S, 1.1], ['long_table', 0, -3.4, 0.04], ['wash_line', -5, 6, 0.4], ['wash_line', -9.4, 6.6, -0.1], ['trough', 5.4, 4.6, 0.2], ['barrels', 3.6, -7.4], ['chest_stack', -3.8, -7, 0.3], ...[-4.6, 4.6].map((x): Piece => ['lamp_post', x, 0.4]), ['cart', 10.4, 7.4, 1.8], ...some('gravestone', [[16.8, -9], [16.8, -5.6], [16.8, -2.2]], r, 0.95),
    ] },
    /** They come at first light for the hay and pretend not to see the hide. The King used to pretend not to see the deer. */
    deer_park: { want: ['open'], crew: [[-10, 5]], worn: [[0, 0, 4.4], [-9, 5, 2.6], [0, 9, 2.4]], gates: [[0, 14]], trees: (r): readonly Tree[] => [['oak', -14, -8, 1.15 + r() * 0.2], ['chestnut', 12.6, -10, 1.1], ['oak', 15.6, 7.4, 1]], pieces: (r): Piece[] => [
      ['hay_cover', 0, -3, j(r, 0.2), 0.85], ['trough', 5.4, -0.6, E + 0.2], ['trough', -5.6, -1.4, E - 0.2], ['outlook', -14.6, 7, E + 0.5, 0.8], ...line('fence', -18, 12.4, -3, 12.4, r, 0.12), ...line('fence', 3, 12.4, 18, 12.4, r, 0.12), ['statue', 8.6, 9.4, S, 0.8], ['stone_bench', 5.8, 9.8, N], ['log_pile', -10.4, 10.2, 0.3], ['old_stone', 3.4, -11.6, any(r), 0.8],
    ] },
    /** Paper boats and candle ends. What has not sunk has come back here, and nobody likes to throw it away twice. */
    lamp_shore: { want: ['shore', 'flat'], crew: [[0, -3]], worn: [[0, -4, 4.6], [0, -11, 2.6]], gates: [[0, -16]], pieces: (r): Piece[] => [
      ...[-10.6, -5.4, 0.2, 5.6, 10.8].map((x, i): Piece => ['candle_boats', x, 3.6 + (i % 2) * 2.4, j(r, 0.4)]), ...[-13, -8, 8, 13].map((x): Piece => ['grave_light', x, -1 + j(r, 0.4), any(r)]), ['duckboard', 0, 0.8, E], ['duckboard', 0, 4.2, E], ['long_table', -5.6, -7.6, 0.2], ['open_shelf', 5.6, -9.4, S], ['bench', -9.4, -3.6, S], ['bench', 9.6, -3.6, S], ...some('candle_cluster', [[-3, -2.4], [3.2, -2], [6.6, -5.4]], r), ['rowboat', 14.6, 2.6, 0.7], ['carved_post', -2.2, -12.6, S], ['carved_post', 2.2, -12.6, S],
    ] },
    /** All that anybody has nailed to it, and one asks oneself who takes it down. The bench is for those who are waiting for an answer. */
    letter_tree: { want: ['open', 'high'], crew: [[0, 6]], worn: [[0, 1, 6], [0, 10, 2.6]], gates: [[0, 15]], open: 10, trees: () => [['fieldelm', 0, -3, 1.5]], pieces: (r): Piece[] => [
      ...arc('notice_board', 5.4, 4, 1.7, 4.6, 0.9, r, 0), ['bench', -5.4, 3, 2.3], ['bench', 5.4, 3, -2.3], ['tithe_desk', 7, -4.6, -0.7], ['chest_stack', -7.2, -5, 0.6], ['lamp_post', -3.4, 4.4], ['lamp_post', 3.4, 4.4], ...line('low_wall', -12, 9, -3, 11.4, r, 0.1), ...line('low_wall', 3, 11.4, 12, 9, r, 0.1), ['signpost', 4, 13.6, 0.4], ['stone_bench', 0, -9.6, S],
    ] },
    /** Water to the hocks, gates standing in it by themselves, and a hayrick that has begun to travel. */
    drowned_meadow: { want: ['low', 'flat'], crew: [[0, 6]], worn: [[-14, 7, 2], [-7, 7.6, 2.4], [0, 8, 2.6], [7, 7.6, 2.4], [14, 7, 2]], gates: [[0, 13]], open: 8, trees: () => [['willow', -17, -10, 0.9], ['willow', 17.6, -2, 0.85]], pieces: (r): Piece[] => [
      ['pond', -10.4, -5.4, 0.3, 1.5], ['pond', 1.4, -2.6, -0.2, 1.35], ['pond', 11.8, -6.6, 0.2, 1.45], ...line('wattle', -18, 1.6, -4, 3, r, 0.35), ...line('wattle', 5, 3, 18, 2, r, 0.35), ['yard_gate', -0.4, 4, S], ['haystack', -5.4, -11, any(r), 0.9], ['haystack', 6, -12, any(r), 0.8], ['duckboard', -4, 5.8, 0], ['duckboard', 0, 5.9, 0], ['duckboard', 4, 5.8, 0], ['sluice', 6.4, -4, E, 0.6], ['cart', 14.4, 9.6, 0.4], ['reed_stand', -13, 1.4, 0.4], ['reed_stand', 8.6, 0.4, -0.3],
    ] },
    // ── The Highmarch ──
    /** Everything the hill gave that was not iron. The oldest heap has a rowan on it, and somebody has put a bench under that. */
    spoil_tips: { want: ['open'], crew: [[0, 5], [-9, 2]], worn: [[0, 4, 5], [-9, 4, 3.4], [9, 4, 3.4], [0, 11, 2.8]], gates: [[0, 16]], trees: () => [['rowan', 14.6, 6.8, 0.8]], pieces: (r): Piece[] => [
      ...[[-13, -6, 2.6], [-7, -10, 3.2], [0.6, -8, 2.8], [8, -10.6, 3.3], [14, -5, 2.6]].map(([x, z, s]): Piece => ['rubble', x! + j(r, 0.6), z! + j(r, 0.6), any(r), s!]), ...some('rubble', [[-9.6, -4.4, 1.5], [4.4, -4.8, 1.4], [10.4, -3, 1.6]], r), ['ore_cart', -4, 1.4, 0.3], ['ore_cart', 5.4, 0.4, -0.4], ['ore_cart', 1, 6, any(r)], ['scaffold', -3.6, -4.6, S], ['cut_stones', 12, 2.4, any(r)], ['bench', 12.6, 8.4, 2.4], ['tool_rack', -11.6, 1.6, E], ['shed', -14, 7.6, E], ['hand_cart', -6.4, 8, any(r)],
    ] },
    /** Ninety-nine of them, cut by both clans, each about the other. The hundredth stone is up, and empty, and they take turns to guard it. */
    verse_stones: { want: ['flat', 'open'], crew: [[0, 4], [-8, 0]], worn: [[0, 0, 5], [0, 8, 3]], gates: [[0, 14]], pieces: (r): Piece[] => [
      ...[-10.4, -5.2, 5.2, 10.4].map((x): Piece => ['name_wall', x, -7.6 + Math.abs(x) * 0.12, S - x * 0.03]), ['old_stone', 0, -8.6, S, 1.3], ...[-12.4, 12.4].flatMap((x) => [-2, 2.6].map((z): Piece => ['name_wall', x, z, x < 0 ? E : W, 0.9])), ['cut_stones', -5.6, 2.4, any(r)], ['cut_stones', -7.8, 3.8, any(r), 0.8], ['tool_rack', -3.6, 4.6, 0.6], ['campfire', 4.6, 3.4], ['bench', 7, 4.6, W], ['banner', -3, -8.2], ['banner', 3, -8.2], ['ale_pole', 8.4, 7.4, 0.4], ['barrels', 10, 6.4],
    ] },
    /** Three roofs of turf that are only lived in when there is grass. In winter one sees nothing here but three bumps. */
    summer_huts: { want: ['open', 'flat'], crew: [[0, 4], [9, 6]], worn: [[0, 1, 6], [-8, 1, 3.4], [8, 1, 3.4], [0, 10, 2.8]], gates: [[0, 15]], pieces: (r): Piece[] => [
      ['sod_hut', -9.6, -5.4, E - 0.7], ['sod_hut', 0, -8.4, S], ['sod_hut', 9.8, -5.2, W + 0.7], ['campfire', 0, 0], ['watch_kettle', 4, 3, any(r), 0.8], ['long_table', -4.4, 3.4, 0.5], ...line('fold_wall', -16, 7, -4, 11.4, r, 0.12), ...line('fold_wall', 4, 11.4, 16, 7, r, 0.12), ...line('fold_wall', -16, 7, -17, -4, r, 0.2), ['trough', 12.4, 3, E], ['hung_flock', 14.6, -0.6, W], ['barrels', -5.4, -8.6], ['log_pile', 5.6, -9.4, 0.3], ['rain_barrel', 12.6, -7.6], ['stone_shepherd', -13.6, -8.4, any(r), 0.8],
    ] },
    /** Four thousand cattle a year used to go this way, and every one of them was somebody's before. */
    drove_road: { along: 'line', off: 7, want: ['open'], crew: [[-12, 0], [16, 1]], worn: [[-36, 0, 3], [-28, 0, 3.2], [-20, 0, 3.2], [-12, 0, 3.4], [-4, 0, 3.4], [4, 0, 3.4], [12, 0, 3.4], [20, 0, 3.2], [28, 0, 3.2], [36, 0, 3]], gates: [[-41, 0], [41, 0]], pieces: (r): Piece[] => [
      ...line('fold_wall', -36, -6.4, 34, -6, r, 0.16), ...line('fold_wall', -34, 6.4, 6, 6.6, r, 0.16), ...line('fold_wall', 18, 6.6, 36, 6.4, r, 0.16), ['stone_shepherd', -37.6, 7.4, any(r), 0.8], ['stone_shepherd', 37.6, -7.4, any(r), 0.8], ['trough', 8.6, 9.4, 0.1], ['trough', 12, 9.6, 0.1], ['well', 10.4, 13, any(r)], ['haystack', 15.6, 12.4, any(r), 0.8], ['notice_board', 5.4, 8.6, 0.4], ['cart', -22, 9.6, 1.4], ['campfire', -16.4, 10.4], ['bench', -14, 11.6, 2.8],
    ] },
    /** Sheep out of the wind, on a night in February that they still speak of. It is a cross of walls, and there is always one side that is right. */
    wind_cross: { want: ['open', 'high'], crew: [[4, 5]], worn: [[4, 4, 3.4], [-4, 4, 3.4], [-4, -4, 3.4], [4, -4, 3.4]], gates: [[6, 13]], pieces: (r): Piece[] => [
      ...line('fold_wall', -13, 0, -0.8, 0, r, 0.04), ...line('fold_wall', 0.8, 0, 13, 0, r, 0.04), ...line('fold_wall', 0, -13, 0, -0.8, r, 0.04), ...line('fold_wall', 0, 0.8, 0, 13, r, 0.04), ['haystack', 6.6, -4.6, any(r), 0.7], ['haystack', -6.4, 5, any(r), 0.65], ['trough', -4.6, -7.4, 0.3], ['stone_shepherd', 11.4, 11, any(r), 0.9], ['bone_pile', -8.4, -4.4, any(r), 0.5], ['campfire', 5, 6.6],
    ] },
    /** Bent ribs of ash under hides, a big fire, a small dog. Where they put it up last night is still warm. */
    drovers_halt: { want: ['flat', 'road'], crew: [[0, 3], [8, 4]], worn: [[0, 0, 6], [9, 3, 4], [0, 9, 2.8]], gates: [[0, 14]], pieces: (r, h): Piece[] => [
      ['hide_hut', -8.6, -4.6, E - 0.8, 0.95], [one(r, h.home.includes('hide_hut') ? (['hide_hut', 'war_tent'] as const) : (['tent', 'war_tent'] as const)), 0.4, -8, S], ['hide_hut', 9, -5, W + 0.8, 0.9], ['campfire', 0, 0], ['bench', -3, 2, 2], ['log_pile', 3.4, 2.4, N + 0.3, 0.8], ['horse_line', 11.4, 3.4, W + 0.2], ['pelt_rack', -11.4, 2.4, E], ['cart', -9, 7.6, 0.6], ['barrels', -4.8, -7.6], ['trough', 9, 8.4, 0.2], ['weapon_rack', 4.4, -5.4, 0.4],
    ] },
  } as const satisfies Record<string, Ground>;
};
