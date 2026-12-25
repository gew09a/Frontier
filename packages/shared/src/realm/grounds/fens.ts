import { cos, sin } from '../../exact.ts';
import type { Rng } from '../../rng.ts';
import type { Piece } from '../draft.ts';
import type { Ground, TOOLS } from '../grounds.ts';

/**
 * What people live on in a marsh: reed, eels, salt, peat, and what the river brings. Before these, thirteen places of eighteen in the
 * Sallowfen had the same three rows of hurdles in them. In metres right of and before the middle, like all grounds.
 */
export const fensGrounds = ({ E, W, N, S, j, any, line, some }: typeof TOOLS) => {
  /** Pieces on a ring round (x, z), looking outwards, from angle a to angle b. */
  const arc = (kind: Piece[0], x: number, z: number, r: number, n: number, a: number, b: number, s: number, rng: Rng, lost: number): Piece[] => Array.from({ length: n }, (_, i): Piece => { const t = a + ((i + 0.5) / n) * (b - a); return [kind, x + sin(t) * r, z + cos(t) * r, t, s]; }).filter(() => rng() >= lost);
  return {
    /** Cut in frost, bound in sheaves and stood up to dry in lanes. The roofs of three towns begin here. */
    reed_harvest: { want: ['low', 'flat'], crew: [[0, 2], [9, 7]], worn: [[0, 0, 5], [-8, 5, 3.4], [8, 5, 3.4], [0, 11, 3]], gates: [[0, 16]], pieces: (r): Piece[] => [
      ...[-11, -5, 5, 11].flatMap((x) => [-9.4, -5.8, -2.2].map((z): Piece => ['reed_stand', x + j(r, 0.3), z, j(r, 0.07)])).filter(() => r() > 0.08), ...some('haystack', [[-15.4, 4.4, 0.62], [-13, 6.4, 0.58], [14.6, 4.6, 0.62]], r), ['reed_hut', 0, -14.6, S], ['hand_cart', -4, 5.2, any(r)], ['hand_cart', 6.4, 3.4, any(r)], ['chop_block', 3, 1.4], ['tool_rack', 3.4, -11.4, S], ['rowboat', -10.4, 11, 0.7], ['drying_sail', 15.8, -9.6, W], ['campfire', 10.4, 9.4], ['bench', 13, 10.2, W],
    ] },
    /** Two wings of wattle that come together under water, and a basket where they meet. Every eel thinks it was his own idea. */
    eel_weir: { want: ['shore', 'low'], crew: [[-6, -5], [7, -4]], worn: [[-1, -5, 5], [8, -5, 4], [-9, -4, 3.4]], gates: [[0, -13]], pieces: (r): Piece[] => [
      ...line('wattle', -15, 15, -1.6, 5, r, 0.06), ...line('wattle', 15, 15, 1.6, 5, r, 0.06), ...line('wattle', -19, 7, -6, 0.6, r, 0.14), ...line('wattle', 19, 7, 6, 0.6, r, 0.14), ['basket_heap', 0, 2.4, any(r), 0.7], ['basket_heap', -5, -8, any(r)], ['basket_heap', -2.4, -9.4, any(r), 0.75], ['net_rack', 9.4, -8.4, 0.15], ['net_rack', 13.2, -7.6, -0.2], ['barrels', 4.4, -9.4], ['barrels', 5.8, -7.8, any(r), 0.9], ['reed_hut', -12, -10.6, 0.5], ['rowboat', 11, 2.6, 0.5], ['marsh_lantern', -2.8, 0.4], ['duckboard', 0, -1.6, E], ['duckboard', 0, 0.8, E],
    ] },
    /** Low doors, and a fire that must smoke and never burn. One smells it before one sees it, and is hungry. */
    smokehouses: { want: ['flat', 'shore'], crew: [[0, 4]], worn: [[0, 0, 6.4], [-8, 1, 4], [8, 1, 4], [0, 10, 3]], gates: [[0, 15]], pieces: (r): Piece[] => [
      ...[-10.4, 0, 10.4].map((x): Piece => ['sod_hut', x, -8.6, S + j(r, 0.08), 0.94]), ...[-13, -8.8, 8.8, 13].map((x): Piece => ['fish_rack', x, -1 + j(r, 0.3), j(r, 0.06)]), ...[-13, -8.8, 8.8, 13].map((x): Piece => ['fish_rack', x, 2.6 + j(r, 0.3), j(r, 0.06)]), ['cord_wood', -5.2, -11, 0.05], ['cord_wood', 5.2, -11, -0.05], ['long_table', 0, -2.4, j(r, 0.05)], ['barrels', -4.2, 3], ['barrels', 4.6, 3.4], ['basket_heap', -5.4, 5.4, any(r), 0.7], ['grind_stone', 3.2, -4.8, any(r)], ['net_rack', 15.8, 7, 0.9], ['cart', -12.6, 8.6, 1.2],
    ] },
    /** Sea in at the top, sun, and scrape. Whoever has done it for a year has hands like a gate. */
    salt_pans: { want: ['low', 'flat'], crew: [[0, 7], [-13, 6]], worn: [[-17, 6, 2.6], [-11, 6.4, 2.6], [-5, 6.4, 2.6], [1, 6.4, 2.6], [7, 6.4, 2.6], [13, 6, 2.6], [0, 12, 3]], gates: [[0, 17]], open: 10, pieces: (r): Piece[] => [
      ...[-14.6, 0, 14.6].flatMap((x) => [-10.4, -0.6].map((z): Piece => ['pond', x, z, S, 0.98])), ...[-7.4, 7.4].flatMap((x) => line('duckboard', x, -14, x, 2.4, r, 0.06)), ['sluice', 0, -5.4, E, 0.55], ['sack_heap', -4, 8.8, any(r), 1.2], ['sack_heap', -2.4, 9.6, any(r)], ['sack_heap', 4.4, 9, any(r), 1.1], ['shed', 11.6, 10.4, N + 0.3], ['drawn_clamp', 18.6, 9.4, any(r), 0.7], ['cord_wood', 16.6, 13.4, 0.3], ['hand_cart', 7.6, 8.6, any(r)], ['tool_rack', -9.6, 9.6, N], ['bench', -13, 9.8, N],
    ] },
    /** Rows of sticks at low water, and behind every row a woman with a rake and no time to talk. */
    cockle_rows: { want: ['shore', 'flat'], crew: [[0, 2], [10, -5]], worn: [[0, -9, 4.6], [-7, -9, 3], [8, -9, 3]], gates: [[0, -17]], pieces: (r): Piece[] => [
      ...[0, 4.4, 8.8, 13.2].flatMap((z, i) => line('wattle', -16 + i, z, 16 - i, z + j(r, 0.6), r, 0.24)), ['stone_sled', -9.4, -5, 0.6, 0.8], ['stone_sled', 10, -4.4, 2.4, 0.8], ['rubble', -5, -13, any(r), 1.1], ['rubble', -2.4, -14, any(r), 0.9], ['rubble', 6.6, -13, any(r), 1.2], ['basket_heap', 2.4, -11.4, any(r), 0.8], ['basket_heap', -11.4, -10.4, any(r), 0.7], ['driftwood', 15, -9.4, 0.3], ['driftwood', -18, -4, 1.2, 0.9], ['awning', 11.6, -12.4, S], ['campfire', 0.6, -7.4],
    ] },
    /** The only dry way there is: a hundred and ten paces of boards, a light every ten, and reed on both sides. Off it one sinks. */
    causeway: { along: 'line', off: 3, want: ['low'], crew: [[-18, 4], [20, -4]], gates: [[-40, 0], [40, 0]], pieces: (r): Piece[] => [
      ...Array.from({ length: 21 }, (_, i): Piece => ['duckboard', -36 + i * 3.6, 0, j(r, 0.03)]).filter(() => r() > 0.05), ...[-31, -13, 5, 23].map((x): Piece => ['marsh_lantern', x, 1.7, S]), ...[-22, -4, 14, 32].map((x): Piece => ['marsh_lantern', x, -1.7, N]),
      ...[-34, -26, -8, 1, 18, 27].map((x): Piece => ['reed_stand', x + j(r, 1), 4.6 + r() * 1.6, j(r, 0.2)]), ...[-30, -17, -10, 9, 16, 34].map((x): Piece => ['reed_stand', x + j(r, 1), -4.6 - r() * 1.6, N + j(r, 0.2)]), ['rowboat', -19, 6, 0.6], ['bench', 1, 2.6, S], ['cart', 37, 4, 0.9],
    ] },
    /** Three boats that will not float again, with doors in them and curtains, round a fire. The fourth is still being argued about. */
    hull_row: { want: ['flat', 'shore'], crew: [[0, 3]], worn: [[0, 0, 6], [-7, -3, 3.6], [7, -3, 3.6], [0, 10, 3]], gates: [[0, 15]], pieces: (r): Piece[] => [
      ['hull_house', -10.4, -5.4, E - 0.35, 1.1], ['hull_house', 0, -10.2, S + j(r, 0.06), 1.15], ['hull_house', 10.6, -5.2, W + 0.35, 1.1], ['rowboat', 13.6, 5, 0.4, 1.3], ['campfire', 0, 0], ['driftwood', -3.4, 3.4, 2.4, 0.5], ['bench', 3.2, 2.4, N + 0.6], ['wash_line', -5.4, -9.4, 0.7], ['net_rack', 5.8, -10.6, -0.5], ['net_rack', -13.4, 3, 1.3], ['barrels', -7, -9.8], ['rain_barrel', 7.2, -7.6], ['veg_bed', -14.4, -9.8, 0.5], ['veg_bed', -15.4, -7.6, 0.5], ['fish_rack', 13.4, -10.4, -0.6], ['crates', 7.4, 1.8, any(r)],
    ] },
    /** Beds as high as a table between ditches as deep as a boy, and the best onions of the coast. */
    ditch_gardens: { want: ['low', 'flat'], crew: [[0, 4]], worn: [[-14, 7.6, 2], [-8, 8, 2], [-2, 8, 2], [4, 8, 2], [10, 8, 2], [16, 7.6, 2]], gates: [[0, 13]], pieces: (r): Piece[] => [
      ...[-14.4, -9.6, -4.8, 0, 4.8, 9.6, 14.4].flatMap((x, i): Piece[] => [-9.6, -7.7, -5.8, -2.4, -0.5, 1.4, 4.4].map((z): Piece => [i % 3 === 2 ? 'bean_row' : 'veg_bed', x, z + (i % 2) * 0.3, j(r, 0.03)])).filter(() => r() > 0.1), ['scarecrow', 2.4, -4, any(r)], ['scarecrow', -12, -4.2, any(r)], ['reed_hut', -7.4, -14.8, S], ['shed', 9.4, -14, S], ['compost', 13.4, -13, 0.1], ['pump', 0.6, 10.4, S], ['hand_cart', -11, 10, 1.6], ['rowboat', 19, 0.6, 0.1], ['basket_heap', 7.6, 10.4, any(r), 0.7],
    ] },
    /** Cut in May, turned in June, stacked in August like the walls of a house, and burnt by people who never saw the bog. */
    peat_ricks: { want: ['flat', 'low'], crew: [[0, 4], [-12, 2]], worn: [[0, 2, 6], [-10, 3, 4], [10, 3, 4], [0, 11, 3]], gates: [[0, 16]], pieces: (r): Piece[] => [
      ['peat_bank', -12, -12.4, S], ['peat_bank', -4.4, -13, S], ['peat_bank', 3.4, -13, S], ['peat_bank', 11, -12.4, S], ...[-13.4, -8.4, -3.4, 3.4, 8.4, 13.4].flatMap((x) => [-6.6, -3.4].map((z): Piece => ['cord_wood', x + j(r, 0.2), z, j(r, 0.06), 0.9])).filter(() => r() > 0.12), ['sod_hut', 15.8, 4.4, W], ['ore_cart', -5.4, 1.4, any(r)], ['hand_cart', 5, 3.6, any(r)], ['tool_rack', 12.4, 0.4, W], ...line('duckboard', 0, -10.6, 0, -1, r, 0.05), ['cart', -13, 8, 0.5], ['campfire', 7.4, 7.6], ['bench', 9.6, 9, N + 0.5],
    ] },
    /** What came ashore, by kind, by size, and with a ticket. Nobody knows who writes the tickets. */
    sorted_goods: { want: ['flat'], crew: [[0, 2]], worn: [[0, 0, 5], [0, 9, 3]], gates: [[0, 14]], pieces: (r): Piece[] => [
      ...[-9, -3, 3, 9].map((x): Piece => ['open_shelf', x, -9.4, S]), ...[-9, -3, 3, 9].map((x): Piece => ['open_shelf', x, -5.4, S]).filter(() => r() > 0.1), ...[0.5, 0.65, 0.8, 0.95, 1.1].map((s, i): Piece => ['crates', -11 + i * 1.9, -0.6, S, s]), ...[0.6, 0.75, 0.9, 1.05].map((s, i): Piece => ['barrels', 4.4 + i * 2.1, -0.6, S, s]), ...[-10.6, -8.2, -5.8].map((x): Piece => ['bench', x, 3, S]), ['door_wall', 13.4, -4, W], ['tithe_desk', 7, 5.4, 0.3], ['notice_board', -3.6, 6.8, 0.1], ['lamp_post', 3.4, 7.4], ['rowboat', -14, -4.6, S, 0.9], ['rowboat', -16, -4.6, S, 1.1],
    ] },
    /** Half of the sea is behind it. Clay, wattle, a gate for the water, and somebody who gets up at night to look at it. */
    dyke: { along: 'line', off: 7, want: ['low', 'flat'], crew: [[-10, 5], [14, 5]], worn: [[-28, 4.4, 2], [-20, 4.4, 2], [-12, 4.4, 2.4], [-4, 4.4, 2.6], [4, 4.4, 2.6], [12, 4.4, 2.4], [20, 4.4, 2], [28, 4.4, 2]], gates: [[-34, 3], [34, 3]], pieces: (r): Piece[] => [
      ...line('crib_wall', -31, 0, -4.6, 0, r, 0.05), ...line('crib_wall', 4.6, 0, 31, 0, r, 0.05), ['sluice', 0, 0, S, 1.1], ...line('wattle', -30, -4, -7, -4.6, r, 0.3), ...line('wattle', 7, -4.6, 30, -4, r, 0.3), ['sod_hut', 10.4, 10.6, N], ['lamp_post', 4.4, 7], ['cord_wood', -9, 8.4, 0.1], ['basket_heap', -14, 7.8, any(r), 0.9], ['hand_cart', -5.4, 7.4, any(r)], ['tool_rack', 14.6, 8, N], ['marsh_lantern', -30, 2.4], ['marsh_lantern', 30, 2.4], ['bollard', -3, 2.4], ['bollard', 3, 2.4],
    ] },
    /** Water shaped like a hand, reed round it, and at the end of each finger a net. The ducks come for the company. */
    decoy: { want: ['low', 'flat'], crew: [[-11, 6]], worn: [[-9, 7, 3], [-3, 9.4, 2.4], [4, 9.4, 2.4], [10, 7, 2.6]], gates: [[-13, 11]], open: 6, trees: () => [['willow', -15, -8, 0.8], ['willow', 14, -9, 0.9]], pieces: (r): Piece[] => [
      ['pond', 0, -1, any(r), 1.6], ...arc('reed_stand', 0, -1, 10.6, 11, 1.2, 5.1, 1, r, 0.08), ['net_rack', -8.8, 3.4, 0.9, 1.2], ['net_rack', 8.8, 3.4, -0.9, 1.2], ['reed_hut', -16.4, 3, E + 0.2], ['basket_heap', -12.6, 3.6, any(r), 0.8], ['skep', -13.6, 5.4], ['stone_bench', 3.6, 11.4, N], ['rowboat', 6.4, 5.4, 0.8, 0.9],
    ] },
    /** Tar in a pot as big as a bath, and round it everything that has a hole in it. */
    tar_yard: { want: ['shore', 'flat'], crew: [[0, 4], [9, 5]], worn: [[0, 0, 6.4], [-9, 1, 4.4], [9, 1, 4.4], [0, 10, 3]], gates: [[0, 15]], pieces: (r): Piece[] => [
      ['watch_kettle', -1, -2, S], ...[-13.4, -10, 9.4, 13].map((x): Piece => ['rowboat', x, -4.4 + j(r, 0.6), j(r, 0.12), 1.3]), ['barge', 15.8, 7.6, 0.4, 0.62], ...some('barrels', [[-4.4, -5], [-3, -6.6], [-5.8, -7], [4, -5.4], [5.4, -6.6]], r), ['cord_wood', 0, -8.8, 0.04], ['shed', -8.6, -11, S], ['shed', 7.6, -11.4, S], ['ale_pole', -4, 2.6, 0.8], ['log_pile', -14.6, 4, 0.9], ['tool_rack', 3.6, -9.8, S], ['drying_sail', -13.6, 8.6, 1.1], ['bench', 4.6, 3.4, W],
    ] },
    /** Benches on boards in the open marsh, a stone to look at, and room for a boat between the pews. */
    drowned_pews: { want: ['low'], crew: [[0, 4], [-5, 9]], worn: [[0, 12, 2.6]], gates: [[0, 17]], pieces: (r): Piece[] => [
      ['abbey_arch', 0, -9.6, S], ['altar_stone', 0, -5.4, S], ...line('duckboard', 0, -2.6, 0, 13, r, 0.04), ...[0, 3, 6, 9].flatMap((z) => [-6.2, -3.6, 3.6, 6.2].map((x): Piece => ['bench', x, z, N + j(r, 0.06)])).filter(() => r() > 0.14), ['abbey_pillar', -9.4, -4.4, any(r)], ['abbey_pillar', 9.4, -4.4, any(r)], ['abbey_pillar', -9.4, 6, any(r), 0.9], ['candle_cluster', -1.8, -4.4], ['candle_cluster', 1.8, -4.4], ['marsh_lantern', -1.7, 14], ['marsh_lantern', 1.7, 14], ['reed_stand', -10, 11, 0.3], ['reed_stand', 10, 10.6, -0.3], ['rowboat', 11.4, 1, 0.2],
    ] },
    /** They have put a roof on what was left, and another roof on that. One goes in through what was a window. */
    patched_houses: { want: ['low', 'flat'], crew: [[0, 2]], worn: [[-12, 0, 3], [-6, 0, 3], [0, 0, 3.6], [6, 0, 3], [12, 0, 3], [0, 8, 3]], gates: [[0, 13]], pieces: (r): Piece[] => [
      ['carpet_roof', -10.4, -7.6, S + j(r, 0.1)], ['ruin_house', 0.6, -8.6, S], ['stilt_house', 10.8, -8, S - 0.12], ['stilt_hut', 14.4, 4.4, W + 0.1], ['ruin_wall', -15.8, 1.6, E, 0.9], ['door_wall', -5, 5.6, N + 0.3], ['door_wall', -8.8, 6.8, N + 0.1], ['wash_line', 5.6, -5, 0.3], ['rain_barrel', -5.8, -6], ['veg_bed', 5.4, 5.4, 0.1], ['veg_bed', 5.6, 7.2, 0.1], ['chop_block', -2.4, -3.4], ['log_pile', 5, -11.4, 0.4], ['rubble', -14.8, -3.6, any(r), 0.9], ['marsh_lantern', 1.8, 2.6], ['hand_cart', 9.6, 1.6, 1.2],
    ] },
  } as const satisfies Record<string, Ground>;
};
