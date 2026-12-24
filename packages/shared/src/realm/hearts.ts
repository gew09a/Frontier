import type { ScatterKind, StructureKind } from '../frontier/layout.ts';
import type { Rng } from '../rng.ts';
import type { Piece } from './draft.ts';
import { TOOLS, type Ground } from './grounds.ts';

/**
 * The one thing a place is known for, and nobody else has: laid by hand, eighty to a hundred metres of it, near the middle.
 * An author gives it to an area with `heart`. What the blurb on the map promises stands here.
 */
const { E, W, N, S, j, any, line, round, some, graves, plot, path } = TOOLS;
const ringOf = (kind: StructureKind, n: number, d: number, s: number, from = 0, r?: Rng, lost = 0): Piece[] => Array.from({ length: n }, (_, i): Piece => { const a = from + (i / n) * Math.PI * 2; return [kind, Math.sin(a) * d, Math.cos(a) * d, a, s]; }).filter(() => !r || r() >= lost);

type Tree = readonly [ScatterKind, number, number, number];
/** Rows of trees with a pace or two of wandering, and a few of them gone. */
const rows = (kind: ScatterKind, xs: readonly number[], zs: readonly number[], r: Rng, s = 1, lost = 0.1): Tree[] => xs.flatMap((x) => zs.map((z): Tree => [kind, x + j(r, 0.5), z + j(r, 0.5), s * (0.88 + r() * 0.24)])).filter(() => r() >= lost);

/** Hedges twice as high as a man, seven squares by seven, two ways in and one to the middle. */
const CELLS = 7, WIDE = 7;
function maze(r: Rng): Piece[] {
  const seen = new Set<number>([24]), open = new Set<string>(), stack = [24], at = (c: number): [number, number] => [c % CELLS, Math.floor(c / CELLS)], key = (a: number, b: number): string => (a < b ? `${a}|${b}` : `${b}|${a}`);
  while (stack.length) {
    const c = stack[stack.length - 1]!, [x, z] = at(c), next = [[x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]].filter(([a, b]) => a! >= 0 && b! >= 0 && a! < CELLS && b! < CELLS).map(([a, b]) => b! * CELLS + a!).filter((n) => !seen.has(n));
    if (!next.length) { stack.pop(); continue; }
    const n = next[Math.floor(r() * next.length)]!; seen.add(n); open.add(key(c, n)); stack.push(n);
  }
  // Somebody in a hurry has gone straight through here and there.
  for (let i = 0; i < 7; i++) { const c = Math.floor(r() * 48), [x] = at(c); if (x < CELLS - 1) open.add(key(c, c + 1)); if (c < 42) open.add(key(c, c + CELLS)); }
  const out: Piece[] = [], half = (CELLS * WIDE) / 2, size = WIDE / 3.2, mid = (v: number): number => -half + (v + 0.5) * WIDE;
  for (let c = 0; c < CELLS * CELLS; c++) { const [x, z] = at(c); if (x < CELLS - 1 && !open.has(key(c, c + 1))) out.push(['hedge', mid(x) + WIDE / 2, mid(z), E, size]); if (z < CELLS - 1 && !open.has(key(c, c + CELLS))) out.push(['hedge', mid(x), mid(z) + WIDE / 2, 0, size]); }
  for (let i = 0; i < CELLS; i++) { if (i !== 3) out.push(['hedge', mid(i), half, 0, size]); if (i !== 5) out.push(['hedge', mid(i), -half, 0, size]); out.push(['hedge', -half, mid(i), E, size], ['hedge', half, mid(i), E, size]); }
  return out;
}

export const HEARTS = {
  /** The Long Hedges. One pays at the gate, and again in the middle. */
  hedge_maze: { spot: [-1.6, 1.8], trees: (r) => rows('hawthorn', [-33, 33], [-22, -8, 8, 22], r, 1, 0.15), crew: [[0, 2], [-14, 14], [14, -14]], gates: [[0, 31]], worn: [[0, 30, 4], [0, 24, 3], [0, 0, 3.4], [10, -27, 3.4]], pieces: (r) => [...maze(r), ['statue', 0, 0, S], ['loot_pile', 1.6, 1.8, any(r)], ['barricade', -4.4, 28.4, 0.5], ['barricade', 4.6, 28, -0.4], ['signpost', 5.4, 32, 0.2], ['watchtower', -30.5, 6, E, 1.15], ['bandit_tent', -9.6, 32, 2.6], ['bandit_tent', 11.4, 33, 3.8], ['campfire', -4.6, 34], ['barrels', 8, 30], ['lamp_post', -3.4, 25.6], ['lamp_post', 3.4, 25.6], ['weapon_rack', -7, 28.6, S]] },
  /** The Sheepwalks. One round fold in the middle and long walls that lead the flock to it from every side. */
  star_fold: { spot: [0, 2.6], trees: (r) => [['fieldelm', 33, -4, 1.2], ['hawthorn', -31, -8, 1], ['hawthorn', 6, -34, 1.1]], want: ['open'], crew: [[0, 14], [-17, -8]], gates: [[0, 19]], worn: [[0, 0, 7], [0, 11, 3], [0, 17, 3]], pieces: (r) => [
    ...ringOf('low_wall', 14, 11.5, 1.32, 0.224).slice(0, 13), ...[0.62, 1.88, 3.14, 4.4, 5.66].flatMap((a) => line('low_wall', Math.sin(a) * 13, Math.cos(a) * 13, Math.sin(a + 0.12) * 40, Math.cos(a + 0.12) * 40, r, 0.12, 1.5)), ['well', 0, -3, any(r)], ...some('haystack', [[-4.6, 2], [5, 1, 0.85], [23, 9, 1.2], [26, 11.4]], r), ['stables', -24, 17, 2.2], ['wagon_house', 17, -19, 0.7], ['campfire', 14, -15], ['bench', 11.6, -14.4, E], ['log_pile', 20, -14.4, 0.6], ['cart', -17, 22, any(r)], ['pelt_rack', -19.6, 11, 0.4], ...line('fence', -31, 22, -17, 27, r, 0.1), ['carved_post', -3, 18.4, 0], ['carved_post', 3, 18.4, 0],
  ] },
  /** The White Ewe lies on the hill above (figures.ts). Down here somebody leaves things for her, and nobody has seen who. */
  offerings: { spot: [0, -2.4], want: ['open'], crew: [[-12, 8]], gates: [[0, 16]], worn: [[0, 0, 5], [0, 9, 3], [-9, 5, 3]], pieces: (r) => [['altar_stone', 0, -5, S], ...some('candle_cluster', [[-1.6, -4], [1.7, -4.2], [0, -7]], r), ...some('flower_bed', [[-4, -5], [4, -5.4], [-2.6, -8.6], [3, -8.4]], r), ...ringOf('gravestone', 9, 12, 1.5, 0.5, r, 0.1), ['bench', -3, 5, N], ['bench', 3, 5, N], ['signpost', 5.4, 11, 0.3], ...some('haystack', [[-13, 3, 0.8], [-15, 5.6, 0.7]], r), ['cart', -10, 10.6, any(r)], ['campfire', -9, 6]] },
  /** The Nine Aunts, by name. The others that stand about here are cousins. */
  nine_stones: { open: 24, spot: [0, 3.4], trees: (r) => [
    ...Array.from({ length: 9 }, (_, i): Tree => { const a = 0.35 + (i / 9) * Math.PI * 2, d = 20 + j(r, 1.6); return ['menhir', Math.sin(a) * d, Math.cos(a) * d * 0.88, 1.5 + r() * 0.5]; }), ...[-1, 1].flatMap((s) => [27, 34, 41, 48].map((z): Tree => ['menhir', s * 5.6 + j(r, 0.5), z, 0.7 + r() * 0.3])), ['hawthorn', -33, 14, 1.2],
  ], want: ['open', 'high'], crew: [[0, 8], [-24, 6]], gates: [[0, 48]], worn: [[0, 0, 8], [0, 12, 3], [0, 20, 3], [0, 28, 3], [0, 36, 3], [0, 44, 3]], pieces: (r) => [
    ['altar_stone', 0, -2, S, 1.4], ...some('candle_cluster', [[-2, 0], [2.2, -0.6], [0, -5]], r), ...ringOf('rubble', 11, 27, 0.9, 0.2, r, 0.3), ...some('bone_pile', [[-7, 5], [8, -6], [-10, -9]], r, 1, 0.4), ...some('crow_tree', [[-31, -9], [30, 11]], r), ['cage', 11, 6, any(r)],
  ] },
  /** Wether Tor. What they have eaten lies at the foot of it, sorted. */
  great_tor: { open: 18, spot: [4.6, 21.6], want: ['high'], crew: [[0, 21], [-19, 17], [20, 14]], gates: [[0, 34]], worn: [[0, 20, 8], [-10, 19, 5], [11, 18, 5], [0, 30, 4]], pieces: (r) => [
    ...some('cliff', [[0, -2, 3], [-11, 1, 2.3], [10, -5, 2.5], [-5, -14, 2.1], [6, -16, 1.8], [18, 3, 1.5], [-20, -7, 1.6], [16, -16, 1.2], [-13, 11, 1.1], [22, -7, 1]], r, 1, 0.15), ...some('rubble', [[-8, 10, 1.5], [9, 8, 1.8], [2, 11, 1], [-20, 8, 1.3], [24, 9, 1.4]], r), ['campfire', 0, 20], ['campfire', -3, 21.4], ...some('bone_pile', [[-7, 23, 1.8], [-10, 20, 1.5], [6, 25, 1.6], [13, 22], [-15, 25]], r, 1, 0.3),
    ['cage', 10, 26, any(r)], ['cage', 13, 25, any(r)], ...round('spike_wall', [[-30, 14], [-30, 28], [-17, 31]], r, 0.15, 1.3), ...round('spike_wall', [[17, 32], [30, 28], [31, 13]], r, 0.15, 1.3), ['cart', -22, 25, any(r)], ['cart', 21, 24, any(r)], ['haystack', -25, 20, any(r), 1.2], ['log_pile', 5, 17, any(r), 1.4], ['bone_totem', -5, 30, any(r)], ['bone_totem', 5, 30.6, any(r)],
  ] },
  /** The Millrace: three mills on one ditch, and none of them grinds. */
  three_mills: { open: 34, spot: [-14, 13], trees: (r) => rows('poplar', [-44, -33, -11, 11, 22, 33, 44], [24], r, 0.9, 0.1), want: ['flat', 'shore'], crew: [[-13, 18], [13, 18], [0, 6]], gates: [[-46, 20], [46, 20]], worn: [...[-42, -36, -30, -24, -18, -12, -6, 0, 6, 12, 18, 24, 30, 36, 42].map((x): [number, number, number] => [x, 20, 2.8]), [-28, 3, 5], [0, 0, 5], [28, 2, 5]], pieces: (r, h) => [
    ['windmill', -28, -3, 0.4, 2], ['windmill', 0, -7, 0, 2.3], ['windmill', 28, -4, -0.4, 1.9], ...line('low_wall', -46, 11, 46, 11, r, 0.1, 1.5), ...line('low_wall', -46, 15, 46, 15, r, 0.14, 1.5).filter(([, x]) => Math.abs(Math.abs(x) - 14) > 3.4), ['storehouse', -15, 0, 0.2], ['storehouse', 14, -2, -0.2], ['burnt_house', -40, 0, 0.6], [h.home[0]!, 41, 1, -0.7], ['cart', -20, 6, any(r)], ['cart', 8, 5, any(r)], ['cart', 21, 25, E], ...some('crates', [[-23, 6], [5, 3], [34, 5]], r), ...some('barrels', [[-9, 4], [20, 4]], r), ...some('haystack', [[-35, 6], [35, -9, 1.2], [-33, 7.6, 0.8]], r),
    ...plot(r, -30, 29, 'scarecrow'), ...plot(r, -13, 30), ...plot(r, 4, 29.4, 'haystack'), ...plot(r, 31, 31, 'scarecrow'), ...line('hedge', -40, 38, 41, 39, r, 0.25, 1.7), ['lamp_post', -14, 17.6], ['lamp_post', 14, 17.6], ['signpost', 0, 23, 0],
  ] },
  /** The Osiers. Baskets were made here for the whole country, and the last ones are still full. */
  basket_yard: { spot: [2.4, 1], trees: (r) => [...rows('willow', [-35, 35], [-16, 0, 16], r, 0.9), ['willow', -18, -31, 1], ['willow', 9, -33, 0.95]], want: ['low', 'shore'], crew: [[0, 3], [-20, 12], [21, -8]], gates: [[0, 28]], worn: [[0, 0, 7], [-9, 2, 5], [9, 2, 5], [0, 11, 4], [0, 20, 3]], pieces: (r) => [
    ...([[-22, -9, 1], [-12, -17, 0.4], [1, -20, 0], [14, -17, -0.4], [24, -8, -1]] as const).map(([x, z, t], i): Piece => [i % 2 ? 'reed_hut' : 'stilt_hut', x, z, t]), ...[-24, -18, 18, 24].flatMap((x) => [4, 10, 16, 22].map((z): Piece => ['net_rack', x + j(r, 0.4), z + j(r, 0.5), E, 1.4])), ...some('log_pile', [[-9, -9], [-5, -10.4, 1.2], [9, -9.6, 1.1], [12.6, -8.4], [-12, 10], [-12.6, 13.6, 1.2], [12, 11, 1.1], [12.4, 14.8]], r), ...some('crates', [[-4, 2], [-6, 4.6], [4.6, 3], [6, 5.4], [3, -5]], r), ...some('barrels', [[-2, -6], [7, 0]], r),
    ['well', 0, -3, any(r)], ['campfire', -1, 7], ['bench', 1.6, 8, W], ['cart', 9, 21, any(r)], ['rowboat', -8, 24, 0.8], ['rowboat', -13, 27, 1.1], ...some('marsh_lantern', [[-3.4, 14], [3.4, 14], [-3.4, 22], [3.4, 22]], r), ...round('fence', [[-29, 26], [-30, -14], [-14, -26], [16, -26], [31, -13], [30, 26]], r, 0.2, 1.25),
  ] },
  /** Gallows Rise. There are benches. It was that kind of a town. */
  great_gallows: { open: 28, spot: [0, 10.4], trees: (r) => rows('deadtree', [-34, 34], [-12, 6], r, 1.4, 0.2), want: ['high', 'open'], crew: [[0, 9], [-16, -4], [16, 2]], gates: [[0, 40]], worn: [[0, 0, 8], ...[12, 18, 24, 30, 36].map((z): [number, number, number] => [0, z, 2.8])], pieces: (r) => [
    ['host_scaffold', -3.4, -2, 0, 1.3], ['host_scaffold', 3.4, -2, 0, 1.3], ['host_scaffold', 0, -5.4, 0, 1.3], ['gibbet', -5, 2, 0.4, 1.7], ['gibbet', 5, 2, -0.4, 1.7], ['gibbet', 0, -9, N, 1.9], ...ringOf('crow_tree', 9, 24, 1.15, 0.36, r, 0.1), ...Array.from({ length: 16 }, (_, i): Piece => ['bench', (i % 4 < 2 ? -9 : 4) + (i % 2) * 3.6, 9 + Math.floor(i / 4) * 3.4, N + j(r, 0.12)]).filter(() => r() > 0.12), ...[14, 24, 34].flatMap((z): Piece[] => [['lamp_post', -3, z], ['lamp_post', 3, z]]),
    ...graves(r, -19, -14, 6, 3), ...graves(r, 19, -14, 6, 3), ['cart', -7, 28, 0.2], ['cart', 6.6, 33, N], ['cage', -11, 0, any(r)], ['cage', 11, -1, any(r)], ['signpost', 4.4, 41, 0.1], ...round('low_wall', [[-30, 20], [-31, -18], [-10, -28], [12, -28], [31, -17], [30, 20]], r, 0.3, 1.5),
  ] },
  /** The Barge Graves. Forty years of boats, and those who have an eye on the lamps. */
  barge_yard: { open: 20, spot: [3, -9.6], want: ['shore', 'flat'], crew: [[-14, 1], [10, 2], [0, -14], [25, -8]], gates: [[-4, -27]], worn: [[-14, 0, 7], [8, 0, 7], [0, -9, 5], [-3, -18, 3.4], [22, -6, 5]], pieces: (r) => [
    ...([[-38, 9, 0.3], [-26, 13, -0.2], [-13, 11, 0.5], [2, 14, 0.1], [16, 11, -0.5], [30, 14, 0.2], [41, 7, 0.7], [-34, -9, 1.2], [36, -11, 1.9]] as const).map(([x, z, t]): Piece => ['rowboat', x, z, t + j(r, 0.15), 2.2 + r() * 0.8]), ['watchtower', -24, -3, 0.3, 1.2], ['host_beacon_cold', 14, -17, any(r)], ...([[-19, -11, 0.4], [-11, -14, 0.1], [12, -8, -0.6], [21, -14, -0.3], [28, -5, -1]] as const).map(([x, z, t]): Piece => ['bandit_tent', x, z, t]), ['campfire', -14, -3], ['campfire', 8, -1], ['campfire', 23, -9],
    ...some('loot_pile', [[-8, -5], [3, -4], [17, -4]], r), ...some('crates', [[-29, 3], [-6, 4], [5, 6], [20, 3], [31, 2]], r), ...some('barrels', [[-18, 4], [12, 5], [27, 1]], r), ...some('log_pile', [[-32, 1, 1.3], [-2, 6, 1.4], [35, 0, 1.2]], r), ['crane', -3, 4, 0.2], ['cage', 0, -13, any(r)], ['net_rack', -23, 6, 0.3, 1.4], ['net_rack', 10, 6.6, -0.2, 1.4], ...some('lamp_post', [[-41, 2], [42, 0]], r), ...line('barricade', -20, -22, -7, -24, r, 0.1), ...line('barricade', 0, -24, 16, -23, r, 0.15),
  ] },
  /** Pennyfield: in blocks, by the year. The avenue was paid for by somebody who wanted to be seen paying. */
  potters_field: { spot: [0, -19], trees: (r) => rows('poplar', [-6.4, 6.4], [-27, -17, -7, 3, 13, 23, 41, 52], r, 0.95, 0.08), want: ['flat'], crew: [[0, 12], [-16, -10], [17, 4]], gates: [[0, 40]], worn: path(30, 2.6).map(([a, , w]): [number, number, number] => [0, a + 4, w]), pieces: (r) => [
    ...[-1, 1].flatMap((s) => [-19, -6, 7, 20].flatMap((z) => graves(r, s * 14, z, 6, 3, 2.5, 3.3, 0.16))), ['chapel', 0, -33, S], ['crypt', -15, -33, 0.3], ['crypt', 15, -33, -0.3], ['abbey_arch', 0, 33, S], ...[-24, -12, 0, 12, 24].flatMap((z): Piece[] => [['lamp_post', -3.6, z], ['lamp_post', 3.6, z + 6]]), ['angel_statue', -4.4, -23, 0.2], ['angel_statue', 4.4, -23, -0.2], ...some('crow_tree', [[-27, -24], [28, -20], [-27, 26]], r), ['cart', 7, 36, any(r)], ['cart', -7, 38, any(r)], ...some('rubble', [[-5.4, 13, 1.1], [5.6, -12, 1.2], [-24, 13, 0.9]], r), ['log_pile', 11, 34, any(r)],
    ...round('iron_fence', [[-4, 33], [-31, 32], [-32, -39], [-22, -41]], r, 0.1, 1.6), ...round('iron_fence', [[4, 33], [31, 32], [32, -39], [22, -41]], r, 0.12, 1.6),
  ] },
  /** The Old Bed: a harbour, complete, without the river. */
  dry_quay: { open: 18, spot: [2, -11.2], trees: (r) => [['snag', -43, 3, 0.7], ['snag', 30, -2, 0.6], ['willow', 47, 17, 0.85], ['willow', -20, 20, 0.9]], want: ['low', 'flat'], crew: [[-20, 0], [6, 1], [28, -16]], gates: [[-50, -14], [50, -14]], worn: [...[-46, -38, -30, -22, -14, -6, 2, 10, 18, 26, 34, 42].map((x): [number, number, number] => [x, -14, 3]), [-20, 0, 4], [8, 0, 4], [30, 0, 4]], pieces: (r) => [
    ...line('stone_wall', -48, -8.5, 48, -8.5, r, 0.12), ...line('stone_wall', -48, 9, 48, 9, r, 0.24), ...([[-36, -3], [-22, 3], [-7, -3], [8, 3.4], [23, -3], [37, 3]] as const).map(([x, z]): Piece => ['rowboat', x + j(r, 1), z, E + j(r, 0.16), 1.7 + r() * 0.6]), ['crane', -14, -13, 0], ['crane', 20, -13, 0], ['warehouse', -28, -23, S], ['harbour_house', 3, -23, S], ['ruin_house', 17, -22, 0.1], ['burnt_house', 34, -22, -0.1], ...[-42, -30, -18, -6, 6, 18, 30, 42].flatMap((x, i): Piece[] => [['lamp_post', x, i % 2 ? -11 : 11.4]]),
    ...some('crates', [[-24, -15], [-6, -12], [11, -16], [27, -12]], r), ...some('barrels', [[-35, -14], [13, -12], [38, -15]], r), ['net_rack', -4, 13, 0.1, 1.3], ['net_rack', 14, 13.6, -0.1, 1.3], ['fish_rack', 28, 13, 0.1], ...some('log_pile', [[-40, 13], [-2, -18]], r), ['cart', -13, -18, any(r)], ['bench', 6, -11.4, S], ...some('bone_pile', [[-13, 1], [15, 0], [30, 2]], r), ['signpost', -46, -11, 0.2], ['fallen_bell', 0, 4, 0.5],
  ] },
  /** Saint Orla's, what stands above the water. Nave, tower, and the square where they walked in the rain without getting wet. */
  great_abbey: { open: 16, spot: [13, 10.6], trees: (r) => [['oak', 40, 10, 0.95], ['beech', -44, -16, 0.9], ...rows('hawthorn', [27], [-18, -9], r, 0.9, 0)], want: ['flat'], crew: [[0, 10], [0, -14], [-22, 0], [21, 4]], gates: [[0, 40]], worn: [[0, 34, 4], [0, 26, 3], [0, 18, 3], [0, 8, 3], [0, -4, 3], [0, -14, 4], [-22, 0, 6]], pieces: (r) => [
    ['abbey_front', 0, 29, S], ...line('abbey_wall', -8, 28, -8, -24, r, 0.2), ...line('abbey_wall', 8, 28, 8, -24, r, 0.3), ...line('abbey_wall', -8, -24.4, 8, -24.4, r, 0.1), ['abbey_arch', 0, 6, S], ['abbey_arch', 0, -9, S], ...[-4.4, 4.4].flatMap((x) => [23, 16, 11, 0, -4, -15].map((z): Piece => ['abbey_pillar', x, z])).filter(() => r() > 0.2), ['abbey_tomb', 0, -19, S], ['abbey_tomb', -5, -20, 0.2], ['abbey_saint', 5, -20, S], ['altar_stone', 0, -14.6, S], ...some('candle_cluster', [[-1.6, -13], [1.8, -13.2], [0, -22]], r),
    ['abbey_tower', 13.6, 24, S], ['fallen_bell', 13, 14, 0.7, 1.2], ...round('abbey_wall', [[-13, 13], [-32, 13], [-32, -13], [-13, -13]], r, 0.3), ...ringOf('abbey_pillar', 8, 6.4, 1, 0.4, r, 0.15).map(([k, x, z, y]): Piece => [k, x - 22, z, y]), ['well', -22, 0, any(r)], ...graves(r, 22, 2, 5, 5), ...some('rubble', [[11, 4, 1.4], [-10, 21, 1.2], [3, 13], [12, -10, 1.3], [-20, 9]], r), ['angel_statue', 17, -12, 0], ...some('crow_tree', [[30, -14], [-34, 20]], r), ...round('low_wall', [[-37, 34], [-38, -31], [32, -31], [33, 30], [6, 37]], r, 0.32, 1.5),
  ] },
  /** The Home Farms. The big house, all shut at noon, and everything put away as it should be. */
  great_farm: { open: 18, spot: [5.4, -6], trees: (r) => [...rows('appletree', [46, 53, 60], [-22, -14, -6, 2, 10], r, 1, 0.08), ...rows('poplar', [-12, 12], [58, 68, 78], r, 0.9, 0.1), ['fieldelm', -40, -8, 1.2]], want: ['flat', 'open'], crew: [[0, 4], [-13, 8], [24, 32], [-24, 33]], gates: [[0, 27]], worn: [[0, 0, 9], [-10, 3, 6], [10, 3, 6], [0, 12, 5], [0, 21, 3.4]], pieces: (r, h) => [
    [h.big[0]!, 0, -17, S], [h.big[0]!, -14, -16, 0.1], ['barn', -24, -3, E], ['barn', 24, -5, W], ['barn', 14, -18, 0], ['stables', -23, 12, E], ['storehouse', 23, 9, W], ['round_tower', 30, -20, 0, 0.7], ['well', 0, -1, any(r)], ['cart', -8, 6, 0.4], ['cart', 9, 9, any(r)], ['cart', 13, -5, 1.2], ...some('haystack', [[-15, -6], [-13, -2.6, 0.8], [15, 4, 1.2], [-30, 10], [30, 3]], r), ...some('log_pile', [[6.6, -13.6], [-6.8, -13], [17, 14]], r), ...some('barrels', [[-17.4, 5], [7, -10.6]], r), ...some('crates', [[17, 0], [-9, -10]], r), ['bench', 2.4, -12.6, S], ['garden', -14, -24, 0], ['garden', -6, -24, 0], ['horse_line', -14, 15, 0.1],
    ...round('low_wall', [[-5, 20], [-33, 20], [-34, -28], [36, -28], [35, 20], [5, 20]], r, 0.08, 1.5), ['lamp_post', -4, 21], ['lamp_post', 4, 21], ...[-32, -16, 16, 32].flatMap((x, i): Piece[] => [...plot(r, x, 29, i % 2 ? 'scarecrow' : 'haystack'), ...plot(r, x, 43, i % 2 ? 'haystack' : null)]), ...round('hedge', [[-42, 22], [-42, 51], [42, 51], [42, 22]], r, 0.14, 1.7), ['scarecrow', 0, 36, S], ...line('hedge', -7, 23, -7, 50, r, 0.2, 1.7), ...line('hedge', 7, 23, 7, 50, r, 0.2, 1.7),
  ] },
  /** The Prize Field. A ring, two stands, a row of stalls, and the judges' table under its awning. It is all still up. */
  show_ring: { open: 24, spot: [0, -9.4], trees: (r) => rows('chestnut', [-12, 12], [22, 31, 40, 49], r, 0.85, 0.1), want: ['flat', 'open'], crew: [[0, 2], [-23, -15], [24, 17]], gates: [[0, 52]], worn: [[0, 0, 11], [0, -13, 5], [0, 14, 4], ...[20, 26, 32, 38, 44].map((z): [number, number, number] => [0, z, 4])], pieces: (r) => [
    ...ringOf('fence', 22, 12.4, 1.08, 0).slice(1), ['awning', 0, -16.4, S, 1.2], ['bench', -4, -14.6, S], ['bench', 4, -14.6, S], ...some('barrels', [[-6.4, -16], [6.6, -16.4]], r), ...[-1, 1].flatMap((s) => [0, 1, 2].flatMap((k) => [-6.8, -3.4, 0, 3.4, 6.8].map((z): Piece => ['bench', s * (15.6 + k * 1.9), z, s < 0 ? E : W]))).filter(() => r() > 0.08),
    ['watchtower', -15, -17, 0.6, 1.1], ...[-1, 1].flatMap((s) => [21, 27.6, 34.2, 40.8].map((z): Piece => ['market', s * 7, z, s < 0 ? E : W])).filter(() => r() > 0.12), ...[17, 30.8, 44].flatMap((z): Piece[] => [['lamp_post', -3.6, z], ['lamp_post', 3.6, z]]), ['carved_post', -4.6, 50, 0], ['carved_post', 4.6, 50, 0], ['signpost', 6.4, 51, 0.2],
    ...([[-25, -17], [25, -17], [-26, 17], [26, 17]] as const).flatMap(([x, z]): Piece[] => [...round('fence', [[x - 4.6, z + 3.8], [x - 4.6, z - 3.8], [x + 4.6, z - 3.8], [x + 4.6, z + 3.8]], r, 0.12, 1.2), ['haystack', x + 1.6, z - 1.4, any(r), 0.75]]), ['tent', -20, 30, 1.2], ['tent', -21, 37, 1.6], ['tent', 20, 29, -1.1], ['tent', 21, 36.4, -1.7], ['campfire', -15.6, 33.4], ['campfire', 15.8, 33], ['cart', -17, 45, any(r)], ['cart', 17.4, 44, any(r)], ['wagon_house', 28, 30, W], ...some('crates', [[-10.6, 24.6], [10.8, 37.6], [10.4, 25]], r), ...some('barrels', [[-10.4, 38], [16.8, 38.6]], r),
  ] },
} satisfies Record<string, Ground>;
export type HeartName = keyof typeof HEARTS;
