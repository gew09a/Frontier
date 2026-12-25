import { cos, sin } from '../../exact.ts';
import type { Rng } from '../../rng.ts';
import type { Piece } from '../draft.ts';
import type { Ground, TOOLS } from '../grounds.ts';

/**
 * What people do on chalk hills with sheep on them, and at the two streams below: every one of these belongs to one or two places,
 * so that one knows where one is without reading it. Before them eleven places of fourteen had the same walls and nine the same
 * burnt farm. In metres right of and before the middle, like all grounds.
 */
export const downsGrounds = ({ E, W, N, S, j, any, one, line, some }: typeof TOOLS) => {
  /** Pieces on a ring round (x, z), looking outwards, from angle a to angle b. */
  const arc = (kind: Piece[0], x: number, z: number, r: number, n: number, a = 0, b = Math.PI * 2, s = 1, rng?: Rng, lost = 0): Piece[] => Array.from({ length: n }, (_, i): Piece => { const t = a + ((i + 0.5) / n) * (b - a); return [kind, x + sin(t) * r, z + cos(t) * r, t, s]; }).filter(() => !rng || rng() >= lost);
  /** Rows of one kind side by side, each bent a little like every field that oxen have ploughed. */
  const beds = (kind: Piece[0], x: number, z: number, n: number, rows: number, dx: number, dz: number, r: Rng, lost = 0.06): Piece[] => Array.from({ length: n * rows }, (_, i): Piece => { const c = (i % n) - (n - 1) / 2, k = Math.floor(i / n); return [kind, x + c * dx, z + k * dz + c * c * 0.07 + j(r, 0.08), -c * 0.05]; }).filter(() => r() >= lost);
  return {
    // ── Up on the downs ──
    /** Puddled clay and chalk: it never dries, and nobody knows why. Trodden all round, since every flock comes here twice a day. */
    dew_pond: { want: ['open', 'flat'], crew: [[7, 6]], worn: [[0, 0, 9.4], [0, 10, 4], [0, 17, 3]], gates: [[0, 21]], open: 6, trees: () => [['hawthorn', -10, -7, 1.05], ['hawthorn', 11.4, -4, 0.8]], pieces: (r): Piece[] => [
      ['pond', 0, 0, any(r), 1.35], ...arc('fold_wall', 0, 0, 12.4, 6, 2.2, 4.3, 1, r, 0.12), ['trough', 9.4, 4.4, E + j(r, 0.3)], ['trough', 10.2, 1, E + j(r, 0.3)], ['stone_bench', -7.6, 8.6, 2.4], ['stone_shepherd', -11.8, 5.4, any(r), 0.75], ['hay_cover', 13.4, -10.6, 0.5, 0.8],
    ] },
    /** Two days in June: catch her, turn her over, and out of the coat in one piece. Hurdles for those who still wait, fleeces on the lines, sacks at the scale. */
    shearing: { want: ['flat', 'open'], crew: [[0, 3], [-9, 9]], worn: [[0, 0, 6.4], [-9, 1, 5], [9, 2, 5], [0, 11, 3.4]], gates: [[0, 17]], pieces: (r): Piece[] => [
      ['awning', -3.4, -4.6, S + j(r, 0.06)], ['awning', 1.2, -4.8, S + j(r, 0.06)], ['long_table', 9.6, -5.4, j(r, 0.08)], ['tool_rack', -6.6, -5.8, S], ['sack_heap', 4.6, -7.2, any(r)], ['sack_heap', 6, -8.4, any(r), 1.15], ['sack_heap', 13.8, -3.8, any(r)],
      ['hung_flock', 12.4, 1.6, W + j(r, 0.1)], ['hung_flock', 12.9, 6.4, W + j(r, 0.1)], ['hung_flock', 15.6, 3.6, W + j(r, 0.1)],
      ...line('wind_hurdle', -20, -7, -8.5, -8, r, 0.05), ...line('wind_hurdle', -20, -7, -21, 6, r, 0.08), ...line('wind_hurdle', -21, 6, -9.4, 7, r, 0.2), ...line('wind_hurdle', -14.6, -7.4, -15, 1.6, r, 0.1), ['trough', -17.6, -2, 0.2], ['haystack', -11.4, -3.6, any(r), 0.7],
      ['harvest_wagon', 2.4, -14.6, E + j(r, 0.1)], ['barrels', -1.4, -8.4], ['bench', 5.6, 3.4, W + j(r, 0.2)], ['campfire', 6.6, 8.6],
    ] },
    /** Long low banks somebody has heaped up so that rabbits have it dry; he lives beside them, counts them and has a net for every hole. */
    warren: { want: ['open'], crew: [[2, 6]], worn: [[0, 3, 4.6], [-8, 2, 3], [8, 1, 3], [0, 12, 2.6]], gates: [[0, 16]], pieces: (r): Piece[] => [
      ...[[-14, -7, 0.4], [-6.4, -12, 1.2], [3.4, -13.4, 1.9], [12.4, -9.4, 2.6]].map(([x, z, t]): Piece => ['burrow_hut', x!, z!, t! + j(r, 0.2), 0.86]), ['shed', 11.6, 3.4, W + 0.2], ['net_rack', 6.8, 6.8, 0.4], ['net_rack', -10.8, 4.2, -0.5], ['pelt_rack', 14.4, 7.4, W], ['basket_heap', 8.6, -1.8, any(r), 0.7],
      ...line('wattle', -20, 9, -4, 11, r, 0.14), ...line('wattle', 4, 11, 19, 9, r, 0.14), ...line('wattle', -20, 9, -22, -12, r, 0.2), ...line('wattle', 19, 9, 20, -12, r, 0.2), ['chop_block', 8.8, 3.2], ['bone_pile', 16, 1.4, any(r), 0.55],
    ] },
    /** Whose cow stands in whose corn: in here until somebody pays. */
    pinfold: { want: ['road', 'flat'], crew: [[6, 8]], worn: [[0, 0, 5.4], [0, 9, 3]], gates: [[0, 13]], pieces: (r): Piece[] => [
      ...arc('fold_wall', 0, 0, 6.6, 8, 0.44, Math.PI * 2 - 0.44, 1.06), ['yard_gate', 0, 6.7, S], ['trough', -2.6, -3.4, 0.6], ['haystack', 3, -2.8, any(r), 0.62], ['notice_board', 5.2, 9, 0.3], ['stone_bench', 8.6, 6.6, 0.9], ['wheel_post', -5.4, 9.2, 0.4, 0.8],
    ] },
    /** Steps in the hillside, each a plough's width: made by going the same way for three hundred years. */
    lynchets: { want: ['open'], crew: [[0, 2]], worn: [[-15, 2, 2.4], [-8, 2, 2], [0, 2, 2], [8, 2, 2], [15, 2, 2.4]], gates: [[-19, 3]], pieces: (r): Piece[] => [
      ...beds('corn', 0, -15, 9, 2, 3.7, 2.5, r), ...beds('bean_row', 0, -8.4, 8, 2, 4.1, 2.3, r, 0.1), ...beds('corn', 0, 6, 9, 2, 3.7, 2.5, r), ...beds('veg_bed', 1, 12.4, 8, 2, 3.8, 2, r, 0.1),
      ...line('fold_wall', -17, -10.8, 17, -10.6, r, 0.12), ...line('fold_wall', -17, 4, 6, 4.2, r, 0.12), ['scarecrow', 4.6, 9.4, any(r)], ['hand_cart', -12.6, 1.4, 1.2], ['compost', 18.6, -4, 0.2], ['haystack', 13, 2.6, any(r), 0.42], ['haystack', 15.4, 1.4, any(r), 0.42], ['haystack', 10.8, 1.2, any(r), 0.42],
    ] },
    /** Chalk goes in at the top with wood in between, burns a week and comes out as what holds walls together. White dust on everything. */
    lime_kiln: { want: ['flat'], crew: [[-2, 5]], worn: [[0, 2, 7], [-10, 3, 5], [10, 2, 5], [0, 12, 3.6]], gates: [[0, 18]], open: 10, pieces: (r): Piece[] => [
      ['kiln_stack', -7.6, -7.4, S + j(r, 0.1)], ['kiln_stack', 2.4, -8.4, S + j(r, 0.1), 0.9], ['cut_face', 14.6, -11, W + 0.5], ['cut_face', 20.4, -4.6, W], ['cut_stones', 12.6, -2.4, any(r)], ['cut_stones', 15.6, 1.6, any(r), 0.8], ['stone_sled', 9, 4.4, 0.5],
      ['cord_wood', -15.6, -4.6, E], ['cord_wood', -17.4, -4.4, E], ['cord_wood', -15.4, 1, E + 0.1], ['coal_sacks', -3, -1.4, 0.2], ['coal_sacks', 5.8, -1.8, -0.3], ['ore_cart', 5.4, 9.4, any(r)], ['shed', -13.6, 7.6, E], ['rubble', 9.6, -13.4, any(r), 1.1], ['hand_cart', -6.4, 4.4, any(r)], ['barrels', -10.6, 7.2],
    ] },
    /** Where the clippers of the Long Hedges keep what they need, and practise. */
    clippers: { want: ['flat'], crew: [[0, 4]], worn: [[0, 0, 5.4], [-8, -2, 4], [8, -3, 4], [0, 9, 3]], gates: [[0, 14]], pieces: (r): Piece[] => [
      ['topiary', -8.6, -5.6, 0.5], ['topiary', 0.6, -8.4, j(r, 0.4)], ['topiary', 9.4, -5.8, -0.6], ['apple_ladder', -5.4, -4.8, any(r)], ['apple_ladder', 6.6, -7.8, any(r)], ['high_hedge', -15.4, -2.4, E, 0.8], ['high_hedge', 15.6, -3, E, 0.8],
      ['cord_wood', -9.8, 4.2, 0.2], ['basket_heap', 3.8, -3, any(r), 0.85], ['basket_heap', -2.6, -4.2, any(r), 0.7], ['tool_rack', 10.6, 3.2, W], ['shed', 12.4, 7, W], ['grind_stone', 8.4, 5.6, any(r)], ['hand_cart', -4.6, 6.4, any(r)], ['bench', -11.6, 8.6, 2.6],
    ] },
    /** Hazel, split and woven while it is green. Finished ones lean against each other by the dozen. */
    hurdle_makers: { want: ['flat'], crew: [[0, 2]], worn: [[0, 0, 5.6], [-7, 3, 4], [7, 3, 4], [0, 10, 3]], gates: [[0, 15]], trees: () => [['birch', -16, -8, 0.7], ['birch', -12.4, -12, 0.8], ['birch', -18.4, -2.4, 0.62]], pieces: (r): Piece[] => [
      ...[-9.4, -8, -6.6, -5.2].map((x, i): Piece => ['wind_hurdle', x, -5.6 + i * 0.2, E + 0.05, 0.94]), ...[5.6, 7, 8.4].map((x, i): Piece => ['wind_hurdle', x, -6.4 + i * 0.2, E - 0.05, 0.94]), ['wind_hurdle', 0, -2.4, j(r, 0.1), 0.9], ['cord_wood', -12.6, 0.8, E], ['cord_wood', 11.6, -1.4, E], ['log_pile', 12.4, 4.2, 0.6],
      ['shed', 0.6, -10.6, S], ['chop_block', 3, 0.6], ['chop_block', -3.4, 1], ['tool_rack', 3.6, -9.2, S], ['campfire', 5.4, 6.8], ['bench', 8.2, 7.6, W], ['cart', -8.6, 7.4, 0.9],
    ] },
    // ── At the water ──
    /** Down one lane of hurdles, through, and up the other, and nobody is in a good mood until noon. */
    sheep_wash: { want: ['shore', 'flat'], crew: [[-6, 4]], worn: [[-5, -1, 4], [5, -1, 4], [0, 6, 6], [0, 14, 3]], gates: [[0, 19]], pieces: (r): Piece[] => [
      ...line('wind_hurdle', -9, -11, -9, 5, r, 0.05), ...line('wind_hurdle', -4.4, -11, -4.4, 4, r, 0.05), ...line('wind_hurdle', 4.4, -11, 4.4, 4, r, 0.05), ...line('wind_hurdle', 9, -11, 9, 5, r, 0.05), ['duckboard', -6.7, -4, E], ['duckboard', -6.7, -8, E], ['duckboard', 6.7, -4, E], ['duckboard', 6.7, -8, E],
      ['barrels', -12, 1.4], ['barrels', 0.4, 0.8, any(r), 0.9], ['trough', 12.4, 3.4, E], ['hung_flock', 14.4, -2.6, W], ['awning', -14.6, 7, E], ['bench', -11.4, 9.4, 2.2], ['campfire', -15.8, 11.4], ['cart', 11.8, 9.4, 1.4],
    ] },
    /** What the mills have ground, and nobody has fetched since something got into the wheels. */
    meal_yard: { want: ['flat', 'shore'], crew: [[0, 4]], worn: [[0, 0, 7], [-9, 0, 5], [9, 0, 5], [0, 11, 3.6]], gates: [[0, 16]], pieces: (r, h): Piece[] => [
      [one(r, h.barn), -13.6, -5.4, E], ['tithe_scale', 3.6, -8.6, S], ['sack_heap', -4.2, -5.6, any(r), 1.2], ['sack_heap', -2.6, -6.6, any(r)], ['sack_heap', -3, -4.4, any(r)], ['sack_heap', 9.6, -6.6, any(r), 1.3], ['sack_heap', 11, -5.4, any(r)], ['sack_heap', 6.2, 3.4, any(r)], ['harvest_wagon', 13.8, 1.6, 0.1], ['hand_cart', -3.4, 2.8, any(r)], ['hand_cart', 2.4, -2.6, any(r)],
      ['mill_wheel', -1.4, -14.4, E], ['grind_stone', 8.6, -10.6, any(r)], ['grind_stone', 7.4, -11.4, any(r)], ['trough', -6.8, 7.6, 0.1], ['barrels', 9.4, 8.2], ...line('wattle', -20, 10, -5, 12, r, 0.16), ...line('wattle', 5, 12, 18, 10, r, 0.16),
    ] },
    /** Eighty paces, backwards, with the hemp round the waist. */
    ropewalk: { along: 'line', off: 5, want: ['flat'], crew: [[-20, 2.6], [12, -2.6]], worn: [[-32, 0, 3], [-26, 0, 2.2], [-20, 0, 2.2], [-14, 0, 2.2], [-8, 0, 2.2], [-2, 0, 2.2], [4, 0, 2.2], [10, 0, 2.2], [16, 0, 2.2], [22, 0, 2.2], [28, 0, 3]], gates: [[-37, 0], [34, 0]], pieces: (r): Piece[] => [
      ...[-1.5, 1.5].flatMap((z) => line('queue_rail', -26, z, 24, z, r, 0.04)), ['shed', -31.6, -4.6, S], ['wheel_post', -28.6, 0, 0, 0.9], ['wheel_post', 26.6, 0, 0, 0.9], ['basket_heap', -27.4, 5.2, any(r), 0.8], ['basket_heap', -24.4, 5.8, any(r), 0.6], ['barrels', 28.4, 4], ['barrels', 26, 5.2, any(r), 0.9], ['campfire', 30.4, 6.4], ['cart', 18, 5.2, E + j(r, 0.2)], ['tool_rack', -31.4, -2.2, S], ['bench', -10, 5, N], ['drying_sail', 6, -6.4, 0.1],
    ] },
    /** A barge comes in on one tide and leaves in planks. Ribs, tar, and iron sorted by size. */
    breakers: { want: ['shore', 'flat'], crew: [[0, 5], [-12, 2]], worn: [[0, 1, 7], [-11, 1, 5.4], [11, 1, 5.4], [0, 12, 3.6]], gates: [[0, 17]], pieces: (r): Piece[] => [
      ['f_ribs', -11.6, -6.4, 0.15, 1.15], ['f_ribs', -2.4, -8, -0.1, 1.3], ['f_ribs', 8.4, -6.8, 0.3, 1], ['tread_crane', 3.4, -5, 0.3], ['log_pile', -16.4, 2.6, E, 1.1], ['log_pile', -14.2, 3, E], ['cord_wood', 14.6, -1.6, E], ['cord_wood', 16.4, -1.4, E], ['chest_stack', 10.6, 3.6, W], ['anvil_block', 2.8, 2.6], ['tool_rack', 5, 1.6, W], ['campfire', -4.2, 3.4], ['barrels', -7, 4.4], ['barrels', 7.4, -1.6, any(r), 0.9], ['drying_sail', -20, -5.4, 1.4], ['shed', 15.4, 6.6, W], ['stone_sled', -8.8, 9.4, 0.7],
    ] },
    // ── Where the dead are, and the monks were ──
    /** He has cut every stone out there. Three are finished and wait for somebody. */
    mason_yard: { want: ['flat', 'road'], crew: [[0, 4]], worn: [[0, 0, 6], [8, 0, 4], [0, 10, 3]], gates: [[0, 14]], pieces: (r): Piece[] => [
      ['shed', -9.6, -5, E], ['awning', -1.4, -5.4, S], ['cut_stones', 5.4, -6.4, any(r)], ['cut_stones', 9.4, -3.4, any(r), 0.85], ['cut_stones', 8.4, -8.6, any(r), 1.1], ['angel_statue', -5.4, -6.6, S, 0.8], ['old_stone', 12.8, -7.4, any(r), 0.7], ...[[3.2, 2.2], [5.4, 2.8], [7.6, 2.4]].map(([x, z]): Piece => ['gravestone', x!, z!, N + j(r, 0.1), 1.05]),
      ['tool_rack', 1.4, -7, S], ['grind_stone', -3.8, -2.6, any(r)], ['stone_sled', 12.6, 3.2, 1.2], ['hand_cart', -6.6, 1.8, any(r)], ['bench', -9.4, 1.4, E], ...line('fence', -13, 9, -3.4, 10, r, 0.1), ...line('fence', 3.4, 10, 14, 9, r, 0.1),
    ] },
    /** Three ponds one below the other, for forty Fridays a year. */
    fish_ponds: { want: ['low', 'flat'], crew: [[-7, 9]], worn: [[-20, 8, 2.6], [-13, 8.6, 2.6], [-6, 9, 2.6], [1, 9, 2.6], [8, 8.6, 2.6], [15, 8, 2.6]], gates: [[0, 13]], open: 8, trees: () => [['willow', -23, -5, 0.9], ['willow', 23, -4, 0.95], ['willow', 7.4, -9.6, 0.8]], pieces: (r): Piece[] => [
      ['pond', -14, 0, j(r, 0.3), 1.35], ['pond', 0, 0.8, j(r, 0.3), 1.5], ['pond', 14.4, 0, j(r, 0.3), 1.35], ['sluice', -7, 1.4, E, 0.7], ['sluice', 7.6, 1.4, E, 0.7], ['fish_rack', -17.6, 11.6, 0.1], ['fish_rack', -13.4, 11.8, -0.1], ['net_rack', 11, 11.4, 0.1], ['barrels', -10, 11], ['stone_bench', 3.8, 11, N], ['basket_heap', 15.8, 11, any(r), 0.7], ['stone_bench', 0.4, -8.4, S],
    ] },
    /** Sage, rue, comfrey, and at the back what one had to ask the abbot for. */
    physic_garden: { want: ['flat'], crew: [[0, 0]], worn: [[0, 0, 3.4], [0, 6, 2.4], [0, 11, 2.4], [-6, 0, 2], [6, 0, 2], [0, -6, 2]], gates: [[0, 15]], pieces: (r): Piece[] => [
      ...line('fruit_wall', -11, -11, 11, -11, r, 0.06), ...line('fruit_wall', -11, -11, -11, 10.6, r, 0.1), ...line('fruit_wall', 11, -11, 11, 10.6, r, 0.1), ...line('fruit_wall', -11, 10.6, -2, 10.6, r, 0.05), ...line('fruit_wall', 2, 10.6, 11, 10.6, r, 0.05), ['rose_arch', 0, 10.6, S, 1.15], ['well', 0, 0, any(r)],
      ...([[-1, -1], [1, -1], [-1, 1], [1, 1]] as const).flatMap(([a, b], q): Piece[] => [0, 1, 2].map((i): Piece => [(['herb_patch', 'veg_bed', 'lavender', 'herb_patch'] as const)[q]!, a * 6, b * (3 + i * 2), 0, q === 2 ? 0.62 : 1])), ['skep', -9.4, -8.8, 0.5], ['skep', -8.2, -9.4, 0.3], ['skep', -7, -9.5, 0], ['stone_bench', 8.6, 0, W], ['hand_cart', 3.2, -8.6, any(r)],
    ] },
    // ── In the vale: farms that are rich, and a feast ──
    /** The abbey's own farm, or a lord's: one barn for the tenth sheaf of everybody. */
    grange: { want: ['flat', 'open'], crew: [[0, 5], [8, -2]], worn: [[0, 1, 8.4], [-9, 3, 5], [10, 2, 5], [0, 13, 4]], gates: [[0, 19]], pieces: (r): Piece[] => [
      ['tithe_barn', -2, -12.6, S], ['byre', 15.6, -3, W], ['byre', 15.4, 4.4, W], ['shed', -14.4, -2.4, E], ['dovecote', 5.4, 3.4, any(r)], ['dung_heap', 10.4, -7.6, any(r)], ['pig_sty', -13.8, 4.6, E], ['trough', 10.6, 1.4, E], ['harvest_wagon', -8.4, -4.4, 0.3], ['haystack', 6.4, -6, any(r), 0.85], ['hen_house', -10.4, 9.4, 1], ['sack_heap', -3.4, -5.6, any(r)], ['sack_heap', 0.6, -5.8, any(r)],
      ...line('wattle', -18, 13, -4, 14.6, r, 0.08), ...line('wattle', 4, 14.6, 18.6, 13, r, 0.08), ...line('wattle', -18, 13, -18.6, -8, r, 0.12), ...line('wattle', 18.6, 13, 20, -9, r, 0.12), ['gate_post', -3.4, 14.8, 0], ['gate_post', 3.4, 14.8, 0], ['bread_oven', -13.4, -9.4, 0.7],
    ] },
    /** Ricks on staddles in a ring, and in the middle the floor where it is beaten out all winter. */
    rick_yard: { want: ['flat', 'open'], crew: [[0, 2]], worn: [[0, 0, 7.4], [0, 10, 4]], gates: [[0, 16]], pieces: (r): Piece[] => [
      ...arc('haystack', 0, 0, 12.6, 6, 1.1, 5.2, 1.12, r, 0.08), ['hay_cover', -15.4, 5.4, 0.3], ['hay_cover', 15.6, 5, -0.3, 0.92], ['harvest_wagon', 5.8, -3.4, 0.7], ['sack_heap', -5.4, -4.6, any(r), 1.1], ['sack_heap', -4, -5.6, any(r)], ['haystack', -2.4, 1.4, any(r), 0.42], ['haystack', 0.4, 2.6, any(r), 0.42], ['haystack', 2, -0.4, any(r), 0.42], ['tool_rack', -8.4, -1.4, E], ['grind_stone', -7.4, 2.6, any(r)], ['barrels', 9, 7.4],
    ] },
    /** Barrels on trestles, a pole with a bush on it, and an argument about a heifer. */
    ale_tents: { want: ['flat', 'open'], crew: [[0, 5], [8, -3]], worn: [[0, 0, 7], [-9, 0, 5], [9, 0, 5], [0, 11, 3.4]], gates: [[0, 16]], pieces: (r): Piece[] => [
      ['awning', -8.4, -6, S], ['awning', -3.8, -6.4, S], ['awning', 8.6, -6.2, S], ['ale_pole', -5.6, -3.8, 0.2], ['barrels', -9.8, -8.6], ['barrels', -6.2, -8.8], ['barrels', -2.8, -8.8], ['long_table', -6, 0.4, j(r, 0.12)], ['tavern_table', 2.2, 0.6, any(r)], ['tavern_table', 6, 2.6, any(r)], ['tavern_table', 3, 5, any(r)], ['bread_oven', 13.4, -3.4, W], ['market', 8.6, -10.4, S], ['campfire', 12, 3.6], ['bench', -11.4, 3, E], ['lamp_post', 0.4, -5.6], ['produce', 5.4, -5.4, S],
    ] },
    /** Horns to the rail, ribbons on two of them so far. */
    cattle_lines: { want: ['flat', 'open'], crew: [[0, 6]], worn: [[-8, 0, 5], [0, 0, 5], [8, 0, 5], [0, 10, 3.4]], gates: [[0, 15]], pieces: (r): Piece[] => [
      ...[-10.4, -4.8, 0.8, 6.4, 12].flatMap((x): Piece[] => [['horse_line', x, -5.4, j(r, 0.03)], ...(r() < 0.85 ? [['horse_line', x, 1.6, j(r, 0.03)] as Piece] : [])]), ['trough', -14.6, -5.4, E], ['trough', -14.6, 1.6, E], ['trough', 16.4, -2, E], ['pig_sty', -12, -11.4, S], ['pig_sty', -7.6, -11.6, S], ['hen_house', -3.4, -11.4, S], ['hen_house', -1, -11.6, S], ['tent', 7.4, -12, S], ['rosette_post', 0, 7, 0, 0.8], ['notice_board', 6, 8, 0.2], ['haystack', 13.6, -11, any(r), 0.8], ['dung_heap', 17.6, 4.4, any(r)],
    ] },
    /** Forty hives against the wind, and lavender so that they need not go far. */
    bee_garth: { want: ['open', 'flat'], crew: [[0, 5]], worn: [[0, 1, 4.6], [0, 9, 2.6]], gates: [[0, 13]], pieces: (r): Piece[] => [
      ...[-10.6, -5.2, 0.2, 5.6, 11].map((x): Piece => ['bee_bole', x, -7.6, S + j(r, 0.03)]), ...[-9, -5.4, -1.8, 1.8, 5.4, 9].map((x): Piece => ['skep', x, -4.4 + j(r, 0.3), j(r, 0.4)]), ['lavender', -7.4, -1, 0, 0.8], ['lavender', 7.4, -1, 0, 0.8], ['lavender', -7.4, 3, 0, 0.8], ['lavender', 7.4, 3, 0, 0.8], ['shed', 13.6, 5, W], ['stone_bench', 0, -2.4, S], ...line('wattle', -15, 8, -2.6, 9.4, r, 0.06), ...line('wattle', 2.6, 9.4, 15, 8, r, 0.06), ...line('wattle', -15, 8, -15.4, -8, r, 0.1), ...line('wattle', 15, 8, 15.4, -8, r, 0.1),
    ] },
  } as const satisfies Record<string, Ground>;
};
