import { atan2, cos, hypot, sin } from '../exact.ts';
import type { RegionId } from '../continent/api.ts';
import type { ScatterKind, StructureKind } from '../frontier/layout.ts';
import type { Rng } from '../rng.ts';
import { sizeOf } from './boxes.ts';
import type { Piece, Want } from './draft.ts';
import { crownGrounds } from './grounds/crown.ts';
import { downsGrounds } from './grounds/downs.ts';
import { fensGrounds } from './grounds/fens.ts';
import { oldwoodGrounds } from './grounds/oldwood.ts';

/**
 * Ground that belongs together: a yard with its fields, a lane between hedges, a burial ground with a gate, forty to a hundred
 * metres of it at a time. An author says which of them a place is made of (`grounds` in places.ts), as a hub says what
 * is built in it, and plan.ts looks for where each fits best. Metres right of and before the middle, like every set
 * piece. Those that follow a way (`along`) are given as metres along it and metres to its right, and bend with it.
 */
export interface Ground {
  /** `road`: along a road if one leads through the place, else along a track of its own. `line`: always a track of its own. */
  along?: 'road' | 'line'; want?: readonly Want[]; off?: number;
  /** Where people stand about in it, if the place has any who do. */
  crew?: readonly (readonly [number, number])[];
  /** Beaten earth, and where a track comes in. Along a road the road is enough. */
  worn?: readonly (readonly [x: number, z: number, r: number])[]; gates?: readonly (readonly [number, number])[];
  /** Where the hand has to reach for what there is to do here (the find of the kind `heart`), if the place has one. */
  spot?: readonly [number, number];
  /** Kept for what is as large as a house and is put up when all else stands (wonders.ts): [right, before, metres round]. The ground is looked for with it in mind, level, off the road and free, and nothing else is ever put there. */
  seat?: readonly (readonly [right: number, before: number, r: number])[];
  /** What one is to see behind it from its gate, if there is any near. */
  faces?: 'falls';
  /** Metres the wood keeps away from it, where that is not enough: a mill wants wind, and a gallows wants to be seen. */
  open?: number;
  /** Planted there by somebody: kind, place, size. What does not find room is left out. */
  trees?(r: Rng): readonly (readonly [kind: ScatterKind, x: number, z: number, s: number])[];
  pieces(r: Rng, h: Homes): readonly Piece[];
}
/** What people build with in a country. */
export interface Homes { home: readonly StructureKind[]; big: readonly StructureKind[]; barn: readonly StructureKind[]; shed: readonly StructureKind[]; wall: StructureKind; hedge: StructureKind; /** Beside a house. */ yard: readonly StructureKind[] }
const PLAIN: Homes = { home: ['cottage', 'cottage', 'cottage', 'longhouse'], big: ['longhouse'], barn: ['barn'], shed: ['storehouse', 'stables'], wall: 'low_wall', hedge: 'hedge', yard: ['garden', 'haystack', 'log_pile', 'barrels', 'garden', 'cart'] };
const HOMES: Partial<Record<RegionId, Partial<Homes>>> = {
  sallowfen: { home: ['stilt_hut', 'stilt_house', 'reed_hut', 'cottage'], big: ['stilt_house'], barn: ['storehouse'], shed: ['reed_hut', 'storehouse'], wall: 'fence', hedge: 'fence', yard: ['net_rack', 'barrels', 'crates', 'log_pile', 'net_rack'] },
  jadewater: { home: ['stilt_hut', 'stilt_house', 'reed_hut'], big: ['stilt_house', 'longhouse'], barn: ['storehouse'], shed: ['reed_hut'], wall: 'fence', hedge: 'fence', yard: ['net_rack', 'barrels', 'crates', 'garden'] },
  elderwood: { home: ['root_house', 'tree_house', 'cottage', 'lodge'], big: ['lodge', 'longhouse'], barn: ['storehouse'], shed: ['root_house', 'storehouse'], wall: 'fence', hedge: 'hedge', yard: ['log_pile', 'garden', 'log_pile', 'barrels', 'pelt_rack'] },
  skerrow: { shed: ['storehouse', 'fish_rack'], hedge: 'low_wall', yard: ['log_pile', 'barrels', 'fish_rack', 'crates', 'garden'] },
  highmarch: { home: ['hide_hut', 'cottage', 'longhouse', 'hide_hut'], big: ['mead_hall', 'longhouse'], hedge: 'low_wall', yard: ['log_pile', 'log_pile', 'haystack', 'pelt_rack', 'cart'] },
  stormcrown: { home: ['hide_hut', 'cottage', 'longhouse', 'hide_hut'], big: ['mead_hall', 'longhouse'], hedge: 'low_wall', yard: ['log_pile', 'log_pile', 'haystack', 'pelt_rack', 'cart'] },
  frostmere: { big: ['longhouse', 'mead_hall'], hedge: 'low_wall', yard: ['log_pile', 'log_pile', 'haystack', 'barrels', 'cart'] },
  amberveldt: { home: ['yurt', 'yurt', 'rider_tent', 'wagon_house'], big: ['yurt', 'longhouse'], shed: ['rider_tent', 'wagon_house'], wall: 'fence', hedge: 'fence', yard: ['horse_line', 'crates', 'haystack', 'cart', 'spirit_poles'] },
  sunscar: { home: ['mud_house', 'mud_house', 'awning'], big: ['mud_house'], barn: ['mud_house'], shed: ['awning', 'mud_house'], wall: 'low_wall', hedge: 'low_wall', yard: ['crates', 'barrels', 'cistern', 'cart'] },
};
export const homesOf = (region: RegionId): Homes => ({ ...PLAIN, ...HOMES[region] });

// ── The grammar ─────────────────────────────────────────────────────────────────

const E = Math.PI / 2, W = -Math.PI / 2, N = Math.PI, S = 0;
const j = (r: Rng, k: number): number => (r() - 0.5) * 2 * k, any = (r: Rng): number => r() * Math.PI * 2, one = <T>(r: Rng, l: readonly T[]): T => l[Math.floor(r() * l.length)]!;
/** Pieces end to end from a to b, so many of a hundred of them gone. `size`: larger pieces, and fewer. */
function line(kind: StructureKind, ax: number, az: number, bx: number, bz: number, r?: Rng, lost = 0, size = 1): Piece[] {
  const hx = sizeOf(kind, 1).hx, len = hypot(bx - ax, bz - az), n = Math.max(1, Math.round(len / (hx * 2 * size))), yaw = atan2(-(bz - az), bx - ax), out: Piece[] = [];
  for (let i = 0; i < n; i++) if (!r || r() >= lost) out.push([kind, ax + ((bx - ax) * (i + 0.5)) / n, az + ((bz - az) * (i + 0.5)) / n, yaw, len / n / (hx * 2)]);
  return out;
}
const round = (kind: StructureKind, corners: readonly (readonly [number, number])[], r?: Rng, lost = 0, size = 1): Piece[] => corners.slice(1).flatMap(([x, z], i) => line(kind, corners[i]![0], corners[i]![1], x, z, r, lost, size));
const some = (kind: StructureKind, spots: readonly (readonly [number, number, number?])[], r: Rng, size = 1, more = 0): Piece[] => spots.map(([x, z, s]): Piece => [kind, x + j(r, 0.5), z + j(r, 0.5), any(r), (s ?? 1) * size + r() * more]);

/** A field with its hay, 14.8 by 12.2 metres. */
const plot = (r: Rng, x: number, z: number, more: 'scarecrow' | 'haystack' | null = null): Piece[] => [['field', x, z, j(r, 0.05), 1.35], ...(more ? [[more, x + j(r, 4), z + j(r, 3), any(r)] as Piece] : [])];
/** Open field: long strips side by side, each somebody's, with a balk of grass between them that nobody ploughs. `n` fields end to end, `rows` strips; the middle of the first one's near edge at x, z. */
const strips = (r: Rng, x: number, z: number, n: number, rows: number, more: readonly ('scarecrow' | 'haystack' | null)[] = []): Piece[] => Array.from({ length: rows }, (_, k): Piece[] => { const slip = j(r, 3.4), tilt = j(r, 0.02); return [...Array.from({ length: n }, (_, i): Piece => ['field', x + slip + (i - (n - 1) / 2) * 11, z + k * 9.7 + 4.5, tilt, 1]).filter(() => r() > 0.06), ...(more[k] ? [[more[k]!, x + slip + j(r, n * 4), z + k * 9.7 + 4.5 + j(r, 2), any(r)] as Piece] : [])]; }).flat();
/** Rows of graves, five feet apart, and not every one of them upright. */
const graves = (r: Rng, x: number, z: number, cols: number, rows: number, dx = 2.3, dz = 3.4, lost = 0.14): Piece[] => Array.from({ length: cols * rows }, (_, i): Piece => ['gravestone', x + ((i % cols) - (cols - 1) / 2) * dx + j(r, 0.25), z + (Math.floor(i / cols) - (rows - 1) / 2) * dz + j(r, 0.3), j(r, 0.22), 0.85 + r() * 0.45]).filter(() => r() >= lost);

/** Beaten along the middle of what goes along something. */
const path = (half: number, r = 2.6): [number, number, number][] => Array.from({ length: Math.round(half / 2.4) + 1 }, (_, i): [number, number, number] => [-half + (i * half * 2) / Math.round(half / 2.4), 0, r]);
const YARD: Pick<Ground, 'worn' | 'gates'> = { worn: [[0, 0, 7.5], [-7, 4, 5], [8, -3, 5], [0, 9, 4.6], [0, 16, 3.4]], gates: [[0, 19]] };

/** A yard with a house at its back, a barn to the left, a shed to the right, open to the front, and its fields before it. */
function yard(r: Rng, h: Homes, burnt: boolean): Piece[] {
  const lost = burnt ? 0.42 : 0.1, wall = h.wall, side = r() < 0.5 ? 1 : -1;
  return [
    [burnt ? 'burnt_house' : one(r, h.big), -2, -13.5, S], [burnt ? 'burnt_barn' : one(r, h.barn), -15.5, -1.5, E], [burnt && r() < 0.6 ? 'ruin_house' : one(r, h.shed), 14.5, -4, W],
    ['well', 2.6, -1.6, any(r)], ['cart', 7.8, 6.4 + j(r, 1), any(r)], ['log_pile', 8.6, -14.6, 0.2], ['barrels', 5.6, -10.2], ['crates', 11, 3.4, any(r)], [burnt ? 'rubble' : 'garden', 13.4, -14.4, 0.1],
    ...some('haystack', burnt ? [[-15, 10.4]] : [[-15, 10.4], [-18.4, 12.6, 0.8], [-11.8, 12.8, 0.85]], r),
    ...round(wall, [[-5, 16.5], [-23, 16.5], [-23, -20], [20.5, -20], [20.5, 16.5], [5, 16.5]], r, lost, 1.5),
    ...strips(r, 0, 20, 4, 3, burnt ? [null, 'scarecrow'] : ['haystack', 'scarecrow', 'haystack']), ...line(h.hedge, -25, 20.4, -25, 49, r, lost + 0.15, 1.5), ...line(h.hedge, -22, 50.6, 20, 51.4, r, lost + 0.25, 1.5),
    ...(burnt ? some('crow_tree', [[25, -24], [-29, 8]], r) : [['bench', 1.4, -9.6, S] as Piece, ['lamp_post', -4.4, 17.4] as Piece]),
  ];
}

/** Where they stand round the green: metres along the way and beside it, and which way the door looks. No two in line, some with the gable to the road, as each built where his father had. */
const ROUND_THE_GREEN: readonly (readonly [x: number, z: number, turn: number, what?: 'barn' | 'shed'])[] = [[-31, 8.8, N + 0.24], [-20.4, 15.4, E + 0.18], [-11.6, 26.4, N - 0.16], [2.4, 24.6, N + 0.1, 'barn'], [16.6, 16.6, W - 0.2], [26.4, 8.6, N - 0.18], [-25.6, -9.8, S + 0.16], [-12.4, -13.4, S - 0.3], [2.6, -9.2, S + 0.12], [14.4, -15.6, W + 0.3, 'shed'], [27.4, -10.4, S - 0.14]];
/** A hamlet: a green with the well on it, dwellings round it as they came, the barn they all have a share in, and the strips behind. `gone`: how many of a hundred of the houses nobody can live in any more. */
function houses(r: Rng, h: Homes, gone: number): Piece[] {
  const out: Piece[] = [], flip = r() < 0.5 ? -1 : 1;
  for (const [ax, az, at, what] of ROUND_THE_GREEN) {
    if (!what && r() < 0.12) continue;
    // Seen in a mirror every other time: the way has two sides.
    const x = flip * ax + j(r, 1.2), z = az + j(r, 1), turn = flip * at + j(r, 0.12), dead = r() < gone, kind = dead ? (what === 'barn' ? 'burnt_barn' : one(r, ['burnt_house', 'ruin_house', 'burnt_house'] as const)) : one(r, what === 'barn' ? h.barn : what === 'shed' ? h.shed : h.home), s = sin(turn), c = cos(turn), back = (u: number, v: number): [number, number] => [x + u * c - v * s, z - u * s - v * c];
    out.push([kind, x, z, turn]);
    const [bx, bz] = back(j(r, 1.8), 6.8 + r() * 1.6); out.push(dead ? [one(r, ['rubble', 'crow_tree', 'rubble', 'log_pile'] as const), bx, bz, any(r)] : [one(r, h.yard), bx, bz, turn + j(r, 0.4)]);
    // What keeps the neighbour's pig out of the beans, on one side, and across the back where somebody had the time.
    const u = r() < 0.5 ? 6.2 : -6.2, [ex, ez] = back(u, -1), [fx, fz] = back(u + j(r, 1), 11), [gx, gz] = back(-u * 0.6, 11.6); out.push(...line('fence', ex, ez, fx, fz, r, dead ? 0.5 : 0.16)); if (r() < 0.55) out.push(...line('fence', fx, fz, gx, gz, r, dead ? 0.6 : 0.25));
  }
  out.push(['well', flip * -2 + j(r, 1.4), 11.4, any(r)], ['bench', flip * 2.6, 9.4, N + j(r, 0.3)], ['cart', flip * -9, 6.4, any(r)], ['log_pile', flip * 6.6, 13.6, any(r)], ['lamp_post', flip * -14.6, 5.6], ['signpost', -40, 5.4, j(r, 0.3)], ...some('haystack', [[flip * 11, 24.4], [flip * 13.4, 26.6, 0.8]], r), ...strips(r, flip * -2, 37, 4, 2, ['scarecrow', gone > 0.5 ? null : 'haystack']));
  if (gone > 0.5) out.push(['barricade', 39, 5.6, E + j(r, 0.3)], ['barricade', 39.6, -5.8, E + j(r, 0.3)], ['gibbet', -37, -6.4, any(r)]);
  return out;
}

/** Tents in two rows behind what they have piled up before them. */
const bivouac = (r: Rng, tent: StructureKind, fence: StructureKind, more: readonly Piece[]): Piece[] => [
  ...[-13, -4.5, 4.5, 13].flatMap((x, i): Piece[] => [[tent, x + j(r, 0.8), -9 + j(r, 0.8), j(r, 0.3)], ...(i % 3 ? [[tent, x + j(r, 1), -18 + j(r, 0.8), j(r, 0.4)] as Piece] : [])]),
  ['campfire', -6, 0], ['campfire', 8, 1.5], ['weapon_rack', 1, -4.4, S], ['crates', -12, -2.8, any(r)], ['barrels', 14, -3.2], ['log_pile', -1.6, 3.6, any(r)], ['cart', 19, -13, any(r)],
  ...line(fence, -24, 12, -6, 15, r, 0.12), ...line(fence, 3, 15, 22, 11.5, r, 0.12), ...line(fence, -24, 12, -26, -6, r, 0.3), ...more,
];

/** For whoever lays other grounds with the same hands (hearts.ts). */
export const TOOLS = { E, W, N, S, j, any, one, line, round, some, graves, plot, path };

export const GROUNDS = {
  // ── What belongs to one country ──
  ...downsGrounds(TOOLS),
  ...fensGrounds(TOOLS),
  ...oldwoodGrounds(TOOLS),
  ...crownGrounds(TOOLS),
  // ── Where people live, or did ──
  farm: { ...YARD, want: ['flat', 'open'], crew: [[0, 5], [1, 33]], pieces: (r, h) => yard(r, h, false) },
  burnt_farm: { ...YARD, want: ['flat', 'open'], crew: [[0, 5], [1, 33]], pieces: (r, h) => yard(r, h, true) },
  hamlet: { worn: [...path(38, 3.4), [0, 10, 4.6], [-5, 13, 3.6], [5, 13, 3.4]], gates: [[-42, 0], [42, 0]], along: 'road', crew: [[-6, 7.5], [22, -4.5]], pieces: (r, h) => houses(r, h, 0.22) },
  burnt_hamlet: { worn: [...path(38, 3.4), [0, 10, 4.6], [-5, 13, 3.6], [5, 13, 3.4]], gates: [[-42, 0], [42, 0]], along: 'road', crew: [[-6, 7.5], [22, -4.5]], pieces: (r, h) => houses(r, h, 0.85) },
  /** The open field of a village: two furlongs of strips with the cart track between them, a hedge only against the wind. */
  fields: { worn: [[-32, 0, 2.6], [-26, 0, 2.6], [-20, 0, 2.4], [-13, 0, 2.2], [-6, 0, 2], [1, 0, 2], [8, 0, 1.9]], gates: [[-36, 0]], want: ['flat', 'open'], crew: [[0, 0]], pieces: (r, h) => [
    ...strips(r, 0, 2.8, 5, 2, ['haystack', 'scarecrow']), ...strips(r, 3, -22.4, 5, 2, ['scarecrow', null]), ...line(h.hedge, -28, -24.6, 31, -25.4, r, 0.2, 1.5), ...line(h.hedge, 32.6, -20, 32.4, 6, r, 0.35, 1.5),
    ['cart', -23, 0.4, E + j(r, 0.3)], ...some('haystack', [[35, 10], [37.6, 12.6, 0.8]], r), ['signpost', -34.5, 3.4, E],
  ] },
  /** Deep lanes: one sees the sky, and whoever stands at the end. */
  hedge_lane: { worn: path(46), gates: [[-49, 0], [49, 0]], along: 'line', off: 7, crew: [[0, 0], [34, 0]], pieces: (r, h) => [
    ...line(h.hedge, -46, -3.9, 46, -3.9, r, 0.13, 1.7), ...line(h.hedge, -46, 3.9, 46, 3.9, r, 0.13, 1.7), ...line(h.hedge, -16, 5.4, -16, 27, r, 0.12, 1.7), ...line(h.hedge, 20, -5.4, 20, -28, r, 0.12, 1.7), ...line(h.hedge, -8, -5.4, -8, -24, r, 0.2, 1.7),
    ...plot(r, -26, 13, 'haystack'), ...plot(r, 6.5, -14, 'scarecrow'), ...plot(r, -4.6, 13.4), ...plot(r, 30.5, -13), ['barricade', 45, -1.4, E + 0.2], ['barricade', 46.4, 1.8, E - 0.3], ['cart', 27, 7.4, any(r)], ['signpost', -48.5, 3, W], ['log_pile', 13, 7, 0.1],
  ] },
  mill: { worn: [[0, 6, 6], [3, 13, 4], [0, 19, 3]], gates: [[-1, 21]], want: ['high', 'open'], crew: [[2, 9]], pieces: (r, h) => [
    ['windmill', 0, 0, 0.5 + j(r, 0.6), 1.9], [r() < 0.5 ? 'burnt_house' : one(r, h.home), -13.4, 5.6, E - 0.5], ['storehouse', 12.6, 6.6, W + 0.4], ['cart', 5, 8.6, any(r)], ['crates', 8, -2.6, any(r)], ['barrels', -7.4, -1.4], ['well', -3.6, 14.4, any(r)],
    ...some('haystack', [[17, -4], [19.6, -1, 0.8]], r), ...round(h.wall, [[-21, 1], [-20, 15], [-6, 20]], r, 0.2, 1.5), ...round(h.wall, [[4, 20], [18, 17], [22, 2], [18, -9]], r, 0.25, 1.5), ...plot(r, -9, 28, 'scarecrow'), ...plot(r, 7.6, 29),
  ] },

  // ── Up on the grass ──
  /** Four pens and a shed. */
  sheepfold: { worn: [[0, 13, 4], [0, 6, 3], [0, -2, 3], [0, 17, 3]], gates: [[0, 19]], want: ['open'], crew: [[0, 2]], pieces: (r, h) => [
    ...round(h.wall, [[-3.4, 13], [-20, 13], [-20, -13], [20, -13], [20, 13], [3.4, 13]], r, 0.1, 1.5), ...line('fence', -3.4, 12, -3.4, -12, r, 0.2), ...line('fence', 3.4, 12, 3.4, -12, r, 0.2), ...line('fence', -19, 0.6, -4, 0.6, r, 0.2), ...line('fence', 4, 0.6, 19, 0.6, r, 0.25),
    ['stables', 25.6, -4, W], ...some('haystack', [[-12, -8], [-15, -6.6, 0.8], [12, 7.6], [27, 4.4]], r), ['barrels', 8, -9.4], ['log_pile', 24, 8.6, 0.6], ['cart', -7, 17, any(r)],
  ] },
  /** A dry wall over the hill, a long way, with a corner where beasts can stand out of the wind. */
  wall_run: { gates: [[-10, 9], [14, -7]], along: 'line', off: 5, crew: [[-14, 6]], pieces: (r, h) => [
    ...round(h.wall, [[-62, 5], [-34, -1.5], [-6, 1.5], [24, -2.5], [60, 4]], r, 0.17, 1.5), ...line(h.wall, -6, 1.5, -9, 19, r, 0.15, 1.5), ...line(h.wall, 24, -2.5, 28, -22, r, 0.2, 1.5), ...line(h.wall, -40, 14, -26, 14, r, 0, 1.5), ...line(h.wall, -33, 7.4, -33, 20.6, r, 0, 1.5),
    ...some('rubble', [[-20, 2.6, 0.8], [38, 3.4], [8, -4, 0.7]], r), ['haystack', -30, 17, any(r)], ['bench', 12, 1.8, S],
  ] },
  /** Rocks that lie on each other, and what somebody has eaten between them. */
  tor: { worn: [[0, 2, 5], [1, 9, 3]], gates: [[0, 14]], want: ['high'], crew: [[0, 3]], pieces: (r) => [
    ...some('cliff', [[-11, -8, 1.5], [-4, -13, 1.1], [6, -12, 1.6], [13, -5, 0.9], [-14, 2, 0.8], [15, 6, 1.2], [-18, -13, 0.7]], r, 0.85, 0.35), ...some('rubble', [[-6, -4, 1.4], [8, -4, 1.2], [-10, 9], [11, 13, 1.3], [2, -7]], r),
    ['campfire', 0, 1], ...some('bone_pile', [[-4.4, 4.6], [4.8, 5.4], [7, -0.6]], r), ['cage', -7.4, 6.6, any(r)], ['cart', 5, 14, any(r)], ['log_pile', -2, 11, any(r)],
  ] },
  /** Two rows of standing stones, and a ring at the end of them. */
  stone_row: { worn: path(30, 2.4), gates: [[-48, 0]], along: 'line', off: 8, want: ['open'], crew: [[34, 0]], pieces: (r) => [
    ...[-1, 1].flatMap((s) => Array.from({ length: 8 }, (_, i): Piece => ['gravestone', -44 + i * 8.4 + j(r, 0.6), s * (4.6 + j(r, 0.4)), E + j(r, 0.2), 2.3 + r() * 0.9])).filter(() => r() > 0.16),
    ...Array.from({ length: 9 }, (_, i): Piece => { const a = 0.35 + (i / 9) * Math.PI * 2; return ['gravestone', 34 + sin(a) * 10.5, cos(a) * 10.5, a + N, 2.8 + r()]; }), ['altar_stone', 34, 0, E], ...some('candle_cluster', [[32, 2.4], [36, -2.2]], r), ...some('rubble', [[-20, 7.4], [6, -7.6, 0.8]], r),
  ] },

  // ── Where people are buried ──
  burial: { worn: [[0, 14, 3], [0, 8, 2.6], [0, 2, 2.6], [0, -4, 2.6], [0, -10, 3.4]], gates: [[0, 19]], want: ['flat'], crew: [[0, 4]], pieces: (r) => [
    ['crypt', 0, -17, S], ['angel_statue', -4.6, -12, 0.2], ['angel_statue', 4.6, -12, -0.2], ...[-1, 1].flatMap((s) => [...graves(r, s * 8, -4.5, 5, 3), ...graves(r, s * 8, 9, 5, 3), ...graves(r, s * 17.4, 2.6, 2, 6, 2.4, 3.7)]),
    ...round('iron_fence', [[-3.4, 17], [-22, 17], [-22, -21], [22, -21], [22, 17], [3.4, 17]], r, 0.16, 1.2), ['lamp_post', -3.4, 18], ['lamp_post', 3.4, 18], ['crow_tree', -18, -16.4], ['bench', 3.4, 1.6, W], ...some('rubble', [[11, 2.2, 0.7], [-10, 2.6, 0.6]], r), ['candle_cluster', 1.4, -12.6], ['cart', 7, 21.4, any(r)],
  ] },
  /** Those nobody paid for: long rows, small stones, no fence. */
  paupers: { worn: [[17, 2, 4], [15, -5, 3]], gates: [[21, 1]], crew: [[0, 0]], pieces: (r) => [...graves(r, -1, -9, 12, 2, 2.5, 3.2, 0.2), ...graves(r, 2, 0.4, 11, 2, 2.5, 3.2, 0.25), ...graves(r, -3, 9.6, 10, 2, 2.5, 3.2, 0.3), ['cart', 17.5, 4, any(r)], ['rubble', 14.4, 9.6, any(r), 0.8], ['rubble', -17.6, 8.4, any(r), 0.9], ['crow_tree', -18, -6], ['lamp_post', 16.6, -5.4], ['log_pile', 18.4, -0.6, 0.3], ['fallen_bell', -19, 2.6, 0.4, 0.7]] },
  gallows_row: { worn: path(38, 3), gates: [[-42, 0], [42, 0]], along: 'road', crew: [[0, 5.5], [-26, -5]], pieces: (r) => [...[-32, -19, -6, 8, 21, 34].map((x, i): Piece => ['gibbet', x + j(r, 1.5), (i % 2 ? 1 : -1) * (6 + r()), (i % 2 ? N : S) + j(r, 0.3)]), ...some('crow_tree', [[-14, 13], [14, -14], [30, 15]], r), ...graves(r, -24, 13.6, 5, 2), ...graves(r, 10, 13.4, 4, 2), ['barricade', 41, 5.4, E], ['barricade', 41.6, -5.8, E + 0.3], ['signpost', -38, 5.6, 0.2], ['cage', 25.6, 7.8, any(r)], ['cart', 3, -9.4, any(r)]] },
  /** A nave without a roof, its tower fallen into the yard. */
  chapel_ruin: { worn: [[0, 20, 3.4], [0, 11, 3], [0, 3, 3]], gates: [[1, 23]], want: ['flat'], crew: [[0, 4], [15, 8]], pieces: (r) => [
    ['abbey_front', 0, 15, S], ...line('abbey_wall', -6.6, 14, -6.6, -14, r, 0.2), ...line('abbey_wall', 6.6, 14, 6.6, -14, r, 0.35), ...line('abbey_wall', -6, -14.4, 6, -14.4), ['abbey_arch', 0, -5, S], ...[-3.6, 3.6].flatMap((x) => [9, 2.5, -9].map((z): Piece => ['abbey_pillar', x, z])).filter(() => r() > 0.25), ['abbey_tomb', 0, -10.6, S], ['candle_cluster', 1.8, -9],
    ...some('rubble', [[9.6, -4, 1.3], [11, 1, 0.9], [-1.6, 6, 0.8], [8.6, 5]], r), ['fallen_bell', 12, -8, 0.6], ...graves(r, 17, 9, 4, 4), ...graves(r, -14, 0, 3, 6, 2.5, 3.6), ...round('low_wall', [[-20, 21], [-21, -18], [22, -18], [24, 19], [5, 22]], r, 0.25, 1.5), ['crow_tree', 19, -13],
  ] },

  // ── By the water, or where it was ──
  boats: { worn: [[0, 0, 5], [-10, 2, 5], [10, 2, 5], [0, -5, 3]], gates: [[-4, -15], [8, -15]], want: ['shore', 'flat'], crew: [[0, 0]], pieces: (r, h) => [
    ...[-22, -14.5, -6, 3, 12, 21].map((x, i): Piece => ['rowboat', x + j(r, 1), 7 + (i % 2) * 3 + j(r, 1), j(r, 0.5), 1 + r() * 0.3]), ...[-16, -11.4, 6, 10.6].map((x): Piece => [h.home.includes('stilt_hut') ? 'net_rack' : 'fish_rack', x, -1.4 + j(r, 0.6), j(r, 0.15)]),
    [one(r, h.home), -10, -11, S], ['storehouse', 2, -12, S], [r() < 0.5 ? 'ruin_house' : one(r, h.home), 14, -11, S], ['campfire', 0, 0], ['crates', -4.6, -6, any(r)], ['barrels', 6.6, -7], ['log_pile', 18.6, -3.4, any(r)], ['barrels', -20.6, 1], ['cart', 22, -9, any(r)], ...some('lamp_post', [[-25, 4], [25, 3]], r),
  ] },
  /** Boats still moored in a river that has gone elsewhere. */
  wreck_line: { gates: [[-46, 0], [46, 0]], along: 'line', off: 8, want: ['low'], crew: [[-8, 5], [26, -5]], pieces: (r) => [
    ...Array.from({ length: 8 }, (_, i): Piece => ['rowboat', -42 + i * 12 + j(r, 2), (i % 2 ? 1 : -1) * (2.6 + r() * 3), E + j(r, 0.5), 1.1 + r() * 0.7]), ...[-34, -10, 14, 38].flatMap((x): Piece[] => [['log_pile', x, 8 + j(r, 1), j(r, 0.6)], ['lamp_post', x + 5, -8.6]]), ...some('crates', [[-24, 7.6], [2, -7.8], [28, 7]], r), ...some('barrels', [[-20, -7.4], [18, -6.6]], r),
    ...some('rubble', [[-28, -9, 0.8], [8, 9.4]], r), ...line('fence', -46, 12, -20, 13.5, r, 0.35), ...line('fence', 10, -13, 40, -12, r, 0.35), ['bone_pile', 22, 5, any(r)], ['cart', 34, -8, any(r)],
  ] },
  /** Willow, cut and put up to dry in rows. */
  withies: { worn: [[0, -12, 3.4], [-15, 0, 3]], gates: [[-3, -19]], want: ['low', 'shore'], crew: [[0, 1]], pieces: (r, h) => [
    ...[-12, -4, 4, 12].flatMap((x) => [-8, 0, 8].map((z): Piece => ['net_rack', x + j(r, 0.6), z + j(r, 0.6), E + j(r, 0.1), 1.3])).filter(() => r() > 0.15), ...some('log_pile', [[-19, -7], [-19.6, -2.4], [-18.6, 3, 1.1], [19, 6]], r), [one(r, h.shed), 1, -16.5, S], ['haystack', 19, -5, any(r)], ['haystack', 21.6, -1.6, any(r), 0.8], ['rowboat', -8, 15.6, 0.7], ['rowboat', 5, 17, 1.2], ['barrels', 8, -14], ['cart', -10, -14.6, any(r)], ...line('fence', -24, 12.6, -24, -12, r, 0.3), ...line('fence', 25, 11, 25, -11, r, 0.3),
  ] },

  // ── Where somebody lies in wait ──
  toll: { worn: path(20, 3), gates: [[-24, 0], [24, 0]], along: 'road', crew: [[4, 7], [-6, -7]], pieces: (r) => [['barricade', -2, 5.4, 0.9], ['barricade', 2.6, -5.6, -0.8], ['barricade', 9, 5.8, 1.2], ['barricade', -9.6, -6, -1.3], ['watchtower', -7, 11, N], ['bandit_tent', 4, 13, N + 0.2], ['bandit_tent', 12.6, 12.6, N - 0.4], ['campfire', 5.6, 8], ['loot_pile', 14.6, 7.6], ['bandit_tent', -4, -13, 0.2], ['bandit_tent', -13, -12, 0.5], ['campfire', -7.4, -8.4], ['crates', 1.8, -9.6, any(r)], ['signpost', -13, 5.4, 0.2], ['gibbet', 17, -7, any(r)], ['cart', -20, 7.6, 0.4], ['barrels', -17, 9.6], ['horse_line', 10, -12, 0.2]] },
  robbers: { worn: [[-6, 0, 6], [8, 1, 6], [1, -8, 4], [-1, 12, 3]], gates: [[-1, 17]], want: ['flat'], crew: [[-2, 3], [10, 5]], pieces: (r) => bivouac(r, 'bandit_tent', 'barricade', [['watchtower', -18, 4, 0.4], ['loot_pile', 4, -14, any(r)], ['cage', 20, -4, any(r)], ['horse_line', 6, 8.6, 0.2]]) },
  den: { worn: [[0, 1, 5]], gates: [[3, 14]], want: ['offroad'], crew: [[0, 2]], pieces: (r) => [...some('felled', [[-9, -5], [8, -8], [11, 6], [-6, 11]], r, 1, 0.3), ...some('bone_pile', [[0, 0, 1.2], [4.2, -3], [-4, -2.4], [2, 6]], r), ...line('thorn_wall', -14, -11, -2, -14, r, 0.1), ...line('thorn_wall', 6, -14, 16, -9, r, 0.1), ...line('thorn_wall', -16, -2, -14, 9, r, 0.2), ...some('crow_tree', [[14, -1], [-12, 14]], r), ['cart', 5.6, 13, any(r)], ...some('rubble', [[-9, 4], [9, 0.6, 0.8]], r), ['log_pile', -3, -7.6, any(r)]] },
  /** Where the country made its stand, and what is left of it. */
  battle: { want: ['open'], crew: [[-8, 8], [14, 4]], pieces: (r) => [
    ...line('spike_wall', -30, 3, -6, -1, r, 0.25), ...line('spike_wall', 2, -1.4, 28, 4, r, 0.3), ...line('barricade', -22, -9, -4, -12, r, 0.3), ...line('barricade', 6, -12, 20, -8, r, 0.3), ...some('host_tent_burnt', [[-14, -19], [-4, -21], [7, -20]], r), ['host_engine_burnt', 18, -16, 2.4], ...some('weapon_rack', [[-9, -7], [10, -7]], r), ...some('banner', [[-18, -4], [0, -5]], r), ['war_banner', 12, 12, any(r)], ['war_banner', -12, 14, any(r)],
    ...graves(r, -26, -17, 4, 3), ...some('crow_tree', [[25, 14], [-26, 13]], r), ...some('rubble', [[-1, 7], [18, 9, 1.2], [-17, 8, 0.8]], r), ['cart', -20, -13, any(r)], ['bone_pile', 5, 9, any(r)], ['bone_pile', -5, 13, any(r)],
  ] },
  // ── In the marsh ──
  /** Huts on legs on both sides of a walk of planks, and the nets between them. */
  stilts: { along: 'line', off: 6, want: ['low', 'shore'], crew: [[-14, 0], [16, 1]], worn: path(34, 2.2), gates: [[-40, 0], [40, 0]], pieces: (r, h) => [
    ...[-28, -14, 0, 14, 28].flatMap((x, i): Piece[] => [-1, 1].flatMap((s): Piece[] => (r() < 0.16 ? [] : [[r() < 0.3 ? 'ruin_house' : one(r, h.home), x + s * 2 + j(r, 1), s * (8.6 + r() * 2), (s > 0 ? N : S) + j(r, 0.15)], [one(r, h.yard), x + s * 2 + j(r, 2), s * (15.4 + r()), any(r)], ...(i % 2 ? line('fence', x + 7, s * 7, x + 7, s * 16, r, 0.3) : [])]))),
    ...[-34, -20, -7, 7, 21, 34].map((x, i): Piece => ['marsh_lantern', x, i % 2 ? 3.2 : -3.2]), ['rowboat', -36, 9, 0.6], ['rowboat', 36, -8, 2], ['campfire', 6, 5], ['barrels', -7, 5.4], ['crates', 21, -4.8, any(r)],
  ] },
  /** One for each who is laid to keep. */
  posts: { want: ['open'], crew: [[0, 0]], worn: [[0, 0, 4], [0, 12, 2.6]], gates: [[0, 19]], pieces: (r) => [
    ...Array.from({ length: 40 }, (_, i): Piece => ['carved_post', -18 + (i % 8) * 5.1 + j(r, 0.7), -14 + Math.floor(i / 8) * 6.6 + j(r, 0.8), S + j(r, 0.3), 0.8 + r() * 0.5]).filter(([, x, z]) => r() > 0.13 && hypot(x, z) > 4), ...some('marsh_lantern', [[-21, 16], [21, 16], [0, -18]], r), ...some('crow_tree', [[23, -12], [-24, -2]], r), ['altar_stone', 0, -4, S], ['log_pile', 20, 10, any(r)], ...line('fence', -23, 18, -6, 18, r, 0.3), ...line('fence', 6, 18, 23, 18, r, 0.3),
  ] },
  /** Black steps going down, and what stands about while nobody is digging. */
  peat_cut: { want: ['flat', 'low'], crew: [[0, 3]], worn: [[0, 4, 6], [-12, 4, 5], [12, 4, 5]], gates: [[0, 18]], pieces: (r, h) => [
    ...[-10, -5.5, -1].flatMap((z, i) => line('low_wall', -22 + i * 3, z, 20 - i * 2, z + j(r, 1), r, 0.16, 1.4)), ...some('log_pile', [[-18, 6], [-14, 8.6, 1.1], [-9.4, 6.4], [9, 7.4], [13.6, 9, 1.1], [18, 6.6]], r), ['ore_cart', 3, 6, any(r)], ['ore_cart', -4, 10, any(r)], [one(r, h.shed), 24, -6, W], ['crates', 21, 1.6, any(r)], ...some('rubble', [[-24, -4, 0.9], [-6, -14, 1.2], [8, -14]], r), ...line('fence', -24, 14, -5, 15, r, 0.35), ...line('fence', 5, 15, 24, 13, r, 0.35), ['bone_pile', -20, 12, any(r)], ['gravestone', 15, 13.4, 0.1],
  ] },
  /** What stood in the way of the water: rows of hurdles, one behind the other. */
  hurdles: { along: 'line', want: ['low', 'shore'], crew: [[0, 0], [24, 3]], gates: [[-34, 0]], pieces: (r) => [...[-9, 0, 9].flatMap((z, i) => line('fence', -32 + i * 4, z, 32 - i * 5, z + j(r, 1.4), r, 0.22, 1.2)), ...line('host_stakes', -20, 14, 22, 15, r, 0.35), ...some('log_pile', [[-26, 5], [12, 5, 1.1], [28, -5]], r), ['rowboat', -14, -14, any(r)], ['cart', 30, 6, any(r)], ...some('bone_pile', [[4, -4.6], [-9, 4]], r), ...some('marsh_lantern', [[-36, 3], [34, -8]], r)] },
  dead_wood: { want: ['offroad'], crew: [[0, 0]], pieces: (r) => [...some('crow_tree', [[-16, -10], [-7, -15], [6, -12], [16, -6], [18, 7], [8, 14], [-6, 11], [-17, 5], [-2, -3], [25, -14], [-25, -4]], r, 0.9, 0.5), ...some('felled', [[2, 6], [-11, -2], [12, 1]], r, 1, 0.3), ...some('bone_pile', [[4, -4], [-9, 6]], r), ['cocoon', -4, -9, any(r)], ['cocoon', 10, 8, any(r)], ...some('rubble', [[-20, 12, 0.8]], r)] },

  // ── In the woods ──
  wood_yard: { want: ['flat'], crew: [[0, 3]], worn: [[0, 2, 7], [-9, 4, 5], [9, 4, 5], [0, 12, 3.4]], gates: [[0, 17]], pieces: (r, h) => [
    ...[-15, -10.4, -5.8].flatMap((x): Piece[] => [['log_pile', x, -8 + j(r, 0.4), E + j(r, 0.08), 1.25], ['log_pile', x, -4 + j(r, 0.4), E + j(r, 0.08), 1.2]]), [one(r, h.shed), 7, -10.6, S], ['scaffold', 16, -5, W], ['scaffold', 16, 0.6, W], ['cart', -4, 9, any(r)], ['cart', 10, 8, any(r)], ...some('felled', [[-18, 8], [21, 8], [-22, -3]], r, 1, 0.3), ['campfire', 2, -1], ['weapon_rack', 2.6, -8.4, S], ['crates', 13, -9, any(r)], ['barrels', 1, -11.6], ['log_pile', 20, -12, 0.4, 1.2], ...line('fence', -22, 13, -5, 14, r, 0.3), ...line('fence', 5, 14, 22, 12.6, r, 0.3),
  ] },
  /** One storm, one night, one direction. */
  windfall: { crew: [[0, 0]], pieces: (r) => { const lean = any(r); return [...[[-16, -11], [-5, -14], [7, -11], [17, -4], [-12, -1], [5, 2], [-3, 9], [14, 10], [-18, 10], [24, -13]].map(([x, z]): Piece => ['felled', x! + j(r, 1.6), z! + j(r, 1.6), lean + j(r, 0.3), 1 + r() * 0.6]), ...some('log_pile', [[0, -5], [-9, 5]], r), ...some('crow_tree', [[12, -8], [-22, 1]], r), ['cart', 1, 14, any(r)]]; } },
  /** Black rings, one beside the other: here a stack stood and burnt for a week. */
  charcoal: { want: ['flat'], crew: [[1, 2]], worn: [[-13, -7, 6], [4, -11, 6], [14, 5, 6], [-8, 9, 6], [2, 1, 4]], gates: [[2, 16]], pieces: (r, h) => [
    ...([[-13, -7], [4, -11], [14, 5], [-8, 9]] as const).flatMap(([x, z], i): Piece[] => (i % 2 ? [['host_kiln_cold', x, z, any(r), 0.9]] : [['campfire', x, z], ...[0.4, 1.9, 3.3, 4.9].map((a): Piece => ['log_pile', x + sin(a) * 4.4, z + cos(a) * 4.4, a + E, 0.9])])), [one(r, h.shed), -1, -21, S], ['cart', 2, 11, any(r)], ['barrels', 22, -3], ...some('log_pile', [[22, -9, 1.2], [-21, 0, 1.2], [-20.6, 4, 1.1]], r), ['crates', 6, 16.4, any(r)],
  ] },
  /** Arches of living wood that lead to a stone. */
  grove: { want: ['wood', 'flat'], crew: [[0, 6]], worn: [[0, 20, 2.6], [0, 14, 2.6], [0, 8, 2.6], [0, 1, 4.6]], gates: [[0, 25]], pieces: (r) => [...[21, 14, 7].map((z): Piece => ['living_arch', 0, z, S]), ['altar_stone', 0, -3, S], ...Array.from({ length: 7 }, (_, i): Piece => { const a = 1 + (i / 6) * 4.3; return ['gravestone', sin(a) * 8.6, -3 + cos(a) * 8.6, a + N, 2 + r() * 0.8]; }), ...[[-3.6, 18], [3.6, 11], [-3.6, 4], [4, -7], [-5, -8]].map(([x, z]): Piece => ['glow_post', x!, z!]), ...some('candle_cluster', [[-1.8, -1], [2, -1.6]], r), ...some('flower_bed', [[-3.4, 9], [3.4, 5]], r), ...some('log_pile', [[12, 8]], r)] },

  // ── High and stony ──
  /** A tower without a door in a ring of its own stones. */
  broch: { want: ['high', 'open'], crew: [[-8, 7]], worn: [[-3, 9, 5], [0, 17, 3]], gates: [[0, 21]], pieces: (r, h) => [['broken_tower', 0, -3, any(r), 1.15], ...Array.from({ length: 15 }, (_, i): Piece => { const a = 0.45 + (i / 15) * (Math.PI * 2 - 0.9); return [h.wall === 'fence' ? 'low_wall' : h.wall, sin(a) * 17.5, cos(a) * 17.5, a, 1.5]; }).filter(() => r() > 0.16), ...some('rubble', [[7, 3, 1.4], [9, -7, 1.1], [-8, -8, 1.2], [3, 9, 0.8], [-13, 2]], r), ['campfire', -8, 5], ['war_banner', 4, 13, any(r)], ['weapon_rack', -11, 9, 2], ['crates', -5, 10, any(r)], ['log_pile', 11, 7, any(r)], ...graves(r, 23, 4, 2, 4, 2.5, 3.6)] },
  /** Heaps of stones, one for each of them, up along the ridge. */
  cairns: { along: 'line', off: 6, want: ['high', 'open'], crew: [[6, 0]], gates: [[-34, 0]], worn: path(28, 2), pieces: (r) => [...[-27, -15, -4, 8, 19, 29].flatMap((x, i): Piece[] => { const z = (i % 2 ? 1 : -1) * (5 + r() * 3); return [['rubble', x, z, any(r), 1.7 + r() * 0.5], ['rubble', x + j(r, 1.6), z + j(r, 1.6), any(r), 1.1], ['rune_stone', x + 2.8, z - Math.sign(z) * 1.6, any(r)]]; }), ['candle_cluster', 9, 2], ['banner', 32, -3], ['banner', -31, 3], ['altar_stone', 36, 0, E]] },
  diggings: { want: ['flat'], crew: [[0, 2], [14, 8]], worn: [[0, 2, 7], [0, -5, 4], [12, 6, 5], [-10, 8, 4]], gates: [[0, 18]], pieces: (r, h) => [['mine_entrance', 0, -11, S], ['scaffold', -7, -8, 0.6], ['scaffold', 8, -9, -0.4], ...some('ore_cart', [[2.4, -4.6], [-5, 2], [9, 3], [15, 11]], r), ...some('rubble', [[-15, -4, 2], [-18, 3, 1.7], [-13, 9, 1.4], [17, -5, 2.1], [20, 2, 1.6], [12, -12, 1.5]], r), ...some('log_pile', [[-7, 12], [5, 9]], r), [one(r, h.shed), 22, 12, W], ['crates', 5, -3.6, any(r)], ['barrels', -9, 5], ['campfire', 11, 8], ['cart', -2, 14, any(r)], ...line('fence', -20, 15, -6, 17, r, 0.3), ...line('fence', 6, 17, 18, 17.4, r, 0.3)] },
  clan_camp: { want: ['flat'], crew: [[0, 3]], worn: [[0, 0, 7], [0, 10, 4]], gates: [[0, 17]], pieces: (r, h) => [[one(r, h.big), 0, -15, S], ...[[-12, -7, 1.1], [-14.6, 3, 1.5], [12, -7, -1.1], [14.6, 3, -1.5]].map(([x, z, t]): Piece => ['hide_hut', x! + j(r, 0.8), z! + j(r, 0.8), t! + j(r, 0.3)]), ['campfire', 0, 0], ...[[-4.4, 12], [4.4, 12], [-8, -12], [8, -12]].map(([x, z]): Piece => ['carved_post', x!, z!]), ['pelt_rack', -6, 4, 0.8], ['pelt_rack', 7, 4.6, -0.7], ['log_pile', -7.6, -1, any(r)], ['barrels', 5, -6], ['weapon_rack', -3, -7.4, S], ['cage', 18, 10, any(r)], ...line('fence', -19, 12, -7, 14, r, 0.15), ...line('fence', 7, 14, 19, 12, r, 0.15)] },
  /** What the Host puts up where nobody has stopped it yet. */
  war_camp: { want: ['flat'], crew: [[-2, 3], [10, 5]], worn: [[-6, 0, 6], [8, 1, 6], [0, -13, 5], [-1, 12, 3]], gates: [[-1, 17]], pieces: (r) => bivouac(r, 'war_tent', 'spike_wall', [['war_banner', -8, 9, any(r)], ['war_banner', 8, 9, any(r)], ['bone_totem', 1, -13.4, any(r)], ['cage', 21, -4, any(r)], ['cage', 21, 1, any(r)], ['ember_brazier', -2, 9]]) },

  // ── On the way ──
  /** They stopped in a row, and stayed in a row. */
  convoy: { along: 'road', off: 4, crew: [[-20, -5], [12, 5.4]], worn: path(30, 2.6), gates: [[-36, 0], [36, 0]], pieces: (r) => [...[-32, -24, -16, -8, 0, 8, 16, 24, 32].flatMap((x, i): Piece[] => [['cart', x + j(r, 0.8), 6 + j(r, 0.5), E + j(r, 0.18)], ...(i % 2 ? [[one(r, ['crates', 'barrels', 'log_pile'] as const), x + 3, 9.6 + j(r, 1), any(r)] as Piece] : [])]), ['campfire', -12, 13], ['tent', -17, 15.6, 2.4], ['tent', -7, 16.4, 3.6], ['campfire', 14, 13.6], ['tent', 19, 16.6, 3.8], ...some('bone_pile', [[4, 10], [28, 10]], r), ...graves(r, -1, -10, 6, 2), ['cart', -19, -7, any(r)], ['signpost', 37, -5.4, 0.1], ['horse_line', 27, 14, 0.2]] },
  /** Tents of people who wanted to be somewhere else by now. */
  travellers: { along: 'road', crew: [[-8, 11]], worn: [[-8, 11, 5], [12, 12, 5]], gates: [[0, 6]], pieces: (r) => [['tent', -14, 12, 1.4], ['tent', -8, 17, 2.9], ['tent', -2, 12.4, 4.6], ['campfire', -8, 11.4], ['tent', 6, 12.4, 1.4], ['tent', 12, 17.4, 3.2], ['tent', 18, 12, 4.7], ['campfire', 12, 11.6], ['cart', -19, 6.8, E], ['cart', 22, 6.6, E + 0.2], ['horse_line', 2, 20, 0.1], ['crates', -3.4, 7.4, any(r)], ['barrels', 7, 7.6], ['log_pile', 1.6, 15.4, any(r)], ['bench', -11, 8.6, 0.6], ['bench', 15, 8.4, -0.5], ['signpost', 27, 5.4, 0], ['lamp_post', -24, 5]] },
  /** Where they practised for it. */
  parade: { want: ['flat'], crew: [[-4, 2], [10, 6]], worn: [[0, 0, 9], [-12, 0, 6], [12, 0, 6], [0, 12, 3.4]], gates: [[0, 17]], pieces: (r) => [...[-16, -10, -4, 2, 8, 14].map((x): Piece => ['training_dummy', x, -8 + j(r, 0.4), S]), ...[-14, -5, 5, 14].map((x): Piece => ['archery_butt', x, -14, S]), ['weapon_rack', -18, 0, E], ['weapon_rack', 18, 0, W], ['tent', -14, 9, 2.6], ['tent', -7.6, 10.6, 2.9], ['tent', 8, 10.6, 3.4], ['tent', 14.6, 9, 3.7], ['banner', -4, 14.4], ['banner', 4, 14.4], ['campfire', 11, 5.6], ['crates', 19, 6, any(r)], ...line('low_wall', -22, -17, 22, -17, r, 0.2, 1.5), ...line('fence', -23, -15, -23, 12, r, 0.25), ...line('fence', 23, -15, 23, 12, r, 0.25)] },
  /** Somebody watched from here, and lit it when it was too late. */
  beacon: { want: ['high'], crew: [[2, 5]], worn: [[0, 3, 6], [0, 11, 3]], gates: [[0, 15]], pieces: (r, h) => [['watchtower', -5, -6, S, 1.1], ['host_beacon_cold', 6, -5, any(r)], ['log_pile', 10.6, -2, any(r), 1.2], ['log_pile', 9.6, -9, any(r)], [one(r, h.shed), -13, 1, E], ['campfire', 1, 3], ['bench', 3.6, 3, W], ['barrels', -8, -2], ...Array.from({ length: 10 }, (_, i): Piece => { const a = 0.6 + (i / 10) * (Math.PI * 2 - 1.2); return ['low_wall', sin(a) * 15, -2 + cos(a) * 15, a, 1.5]; }).filter(() => r() > 0.2), ...some('rubble', [[14, 6], [-10, -11, 1.2]], r)] },
  // ── Far from home ──
  /** Felt houses round their horses. */
  yurts: { want: ['open', 'flat'], crew: [[0, 2]], worn: [[0, 0, 8], [0, 10, 4]], gates: [[0, 17]], pieces: (r, h) => [...[-2.3, -1.5, -0.75, 0.75, 1.5, 2.3].map((a): Piece => { const d = 14 + j(r, 1.2), k = N + a; return [r() < 0.2 ? 'ruin_wall' : one(r, h.big), sin(k) * d, cos(k) * d, k + N + j(r, 0.2)]; }), ['campfire', 0, 0], ['horse_line', -6, 6, 0.4], ['horse_line', 6.6, 6.4, -0.3], ...some('spirit_poles', [[-4, -8], [4, -8], [0, 14]], r), ['haystack', -10.4, 9, any(r)], ['haystack', -13, 7, any(r), 0.8], ['cart', 11, 10, any(r)], ['crates', 4.4, -3.4, any(r)], ['wagon_house', 20, 4, 0.3], ['wagon_house', 21, -5, 0.1], ...line('fence', -22, 13, -8, 17, r, 0.25), ...line('fence', 8, 17, 22, 13, r, 0.25), ...line('fence', -22, 13, -23, -4, r, 0.35)] },
  /** Doors in the sand, and those who are meant to keep them shut. */
  tomb_row: { want: ['flat'], crew: [[0, 6], [16, 5]], worn: [[0, 5, 6], [-12, 5, 4], [12, 5, 4]], gates: [[0, 19]], pieces: (r) => [['tomb_gate', 0, -10, S], ...line('tomb_wall', -24, -9.6, -7, -10, r, 0.2), ...line('tomb_wall', 7, -10, 24, -9.6, r, 0.3), ...[-20, -13, 13, 20].flatMap((x): Piece[] => (r() < 0.2 ? [['rubble', x, 0, any(r), 1.4]] : [['tomb_column', x, -1 + j(r, 0.3)]])), ['tomb_guardian', -7.4, 3, 0.1], ['tomb_guardian', 7.4, 3, -0.1], ['obelisk', -4.4, 14, 0], ['obelisk', 4.4, 14, 0], ...some('rubble', [[-15, 6, 1.2], [17, 9], [10, -4, 0.8]], r), ['crates', 12, 6, any(r)], ['cart', -18, 11, any(r)], ['campfire', 15, 5]] },
  temple_ruin: { want: ['flat'], crew: [[0, 6], [-13, 7]], worn: [[0, 4, 6], [0, 13, 3.4]], gates: [[0, 21]], pieces: (r) => [['temple_gate', 0, 15, S], ...line('temple_wall', -20, 15, -5, 15, r, 0.3), ...line('temple_wall', 5, 15, 20, 15, r, 0.3), ...line('temple_wall', -20, 14, -20, -14, r, 0.4), ...line('temple_wall', 20, 14, 20, -14, r, 0.4), ['temple_stair', 0, -11, S], ...[[-9, -5], [9, -5], [-9, 6], [9, 6]].map(([x, z]): Piece => ['serpent_pillar', x!, z!]), ['temple_face', -14, -10, 0.5], ['altar_stone', 0, -1, S], ...some('rubble', [[13, -9, 1.5], [-13, 1], [14, 2, 0.8]], r), ['candle_cluster', 2, 0.6], ['campfire', -13, 7.6]] },
  /** Walls of ice that were the walls of something. */
  ice_ruin: { want: ['flat'], crew: [[0, 2]], worn: [[0, 0, 5]], gates: [[0, 18]], pieces: (r) => [['frozen_tower', -15, -11, 0.4], ...line('frozen_wall', -11, -13, 14, -14, r, 0.2), ...line('frozen_wall', -17, -7, -18, 12, r, 0.35), ...line('frozen_wall', 17, -11, 18, 11, r, 0.4), ...line('frozen_wall', -14, 14, -4, 15, r, 0.3), ...line('frozen_wall', 5, 15, 15, 13, r, 0.3), ['frozen_tower', 19, 14, 2, 0.8], ...[[-7, -4], [0, -7], [7, -4]].map(([x, z]): Piece => ['statue', x!, z!, j(r, 0.3)]), ...graves(r, 9, 6, 3, 2), ...some('rubble', [[-9, 7], [12, -7, 1.2]], r), ['bone_pile', -4, 4, any(r)]] },
  /** Benches in rows, all facing one way. Somebody was going to say something. */
  waiting_rows: { want: ['flat', 'open'], crew: [[0, 14]], worn: [[0, 0, 5], [0, 8, 4], [0, 14, 5]], gates: [[0, 21]], pieces: (r) => [...Array.from({ length: 32 }, (_, i): Piece => ['bench', (i % 8 < 4 ? -13 : 3.4) + (i % 4) * 3.2 + j(r, 0.25), -10 + Math.floor(i / 8) * 4.2 + j(r, 0.2), S + j(r, 0.14)]).filter(() => r() > 0.14), ['altar_stone', 0, 11, N], ...some('lamp_post', [[-17, -11], [17, -11], [-17, 7], [17, 7]], r), ['statue', 0, -17, S], ...some('candle_cluster', [[-3, 11], [3, 11]], r), ['cart', 20, 1, any(r)], ...line('low_wall', -19, -14, 19, -14, r, 0.25, 1.5)] },
  /** Forty posts along a road. It is the gaps one notices. */
  lamp_row: { along: 'road', crew: [[-14, 6], [18, -6]], worn: path(44, 2.6), gates: [[-48, 0], [48, 0]], pieces: (r) => [...[-1, 1].flatMap((s) => Array.from({ length: 11 }, (_, i): Piece => ['lamp_post', -45 + i * 9 + (s > 0 ? 4.5 : 0), s * 5, 0])).filter(() => r() > 0.22), ...some('bench', [[-26, 6.4], [7, -6.6], [31, 6.6]], r), ...some('statue', [[-36, 8.6], [-9, 8.6], [22, 8.6]], r, 0.9), ...line('low_wall', -20, 9.6, 14, 9.8, r, 0.3, 1.5), ...line('low_wall', -30, -9, 0, -9.4, r, 0.35, 1.5), ['cart', 14, -9, any(r)], ['signpost', -49, 5, 0.2]] },
  /** Slag, pots, ovens and nobody who would put them out. */
  foundry: { want: ['flat'], crew: [[0, 3], [13, 6]], worn: [[0, 2, 7], [-11, 3, 5], [11, 3, 5]], gates: [[0, 18]], pieces: (r, h) => [['host_kiln', -11, -8, 0.2], ['host_kiln_cold', 0, -11, 0], ['host_kiln', 11, -8, -0.2], ...some('host_slag', [[-19, -1, 1.2], [-17, 6], [19, -2, 1.3], [21, 5]], r), ...some('host_pots', [[-6, -3], [5, -4], [7.6, -2.6]], r), ['ore_cart', -4, 5, any(r)], ['ore_cart', 9, 4, any(r)], ['log_pile', -10, 9, any(r)], ['log_pile', 14, 10, any(r)], [one(r, h.shed), -21, -12, E], ['scaffold', 5, 9, 0.2], ['crates', -14, 12, any(r)], ...line('stone_wall', -24, 15, -6, 16, r, 0.3), ...line('stone_wall', 6, 16, 24, 14, r, 0.3)] },
  /** Of something large, and of those who came for it. */
  bone_field: { crew: [[0, 2], [15, -4]], gates: [[0, 17]], pieces: (r) => [...some('bone_pile', [[-14, -8, 2.2], [-4, -12, 1.6], [8, -9, 2.4], [17, 2, 1.7], [10, 11, 2], [-7, 9, 1.8], [-18, 5, 1.4], [1, -1, 1.2]], r, 1, 0.5), ...some('spirit_poles', [[-10, 0], [5, 4], [13, -3]], r), ['cage', -3, 5, any(r)], ['weapon_rack', 4, -5, any(r)], ...some('host_tent_burnt', [[-20, -4], [20, -9]], r), ['cart', -12, 13, any(r)], ...some('crow_tree', [[22, 10], [-22, -13]], r), ...some('rubble', [[4, 14, 1.2], [-9, -4]], r), ...line('barricade', -8, 17, 8, 17.6, r, 0.3)] },
  // ── Before the walls of a town: small, and there is always somebody's ──
  /** Hurdles for the market, and what is left of the last one. */
  pens: { pieces: (r) => [...line('fence', -11, -6, 11, -6, r, 0.05), ...line('fence', -11, 6, 11, 6, r, 0.12), ...[-11, -3.6, 3.8, 11].flatMap((x) => line('fence', x, -6, x, 6, r, 0.1)), ['haystack', -8, -2, any(r), 0.8], ['barrels', 0.4, 3.4], ['signpost', 13, 7, 0.4], ['cart', 14.5, -2, E + j(r, 0.3)]] },
  allotments: { pieces: (r) => [['garden', -5.4, -3, 0], ['garden', 1.6, -3.4, 0], ['garden', -5, 3.6, 0], ['garden', 2, 3.4, 0], ...line('fence', -9.6, -7, 6, -7, r, 0.15), ...line('fence', -9.6, -7, -9.6, 7, r, 0.2), ...line('fence', 6, -7, 6, 1, r, 0.2), ['barrels', 8, -4], ['bench', 7.6, 3, W], ['scarecrow', -1.6, 0.2, any(r)]] },
  ricks: { pieces: (r) => [...some('haystack', [[-6, -2, 1.15], [-1.4, -3.4], [3.6, -1.6, 1.2], [-3, 2.6, 0.85]], r), ['cart', 2, 4.4, any(r)], ['log_pile', 8, 1.6, any(r)], ...line('fence', -10, -6.4, 7, -7, r, 0.2), ...line('fence', -10, -6.4, -10.4, 4, r, 0.3)] },
  carters: { pieces: (r) => [['cart', -5, 0, E + j(r, 0.2)], ['cart', -4.6, 3.8, E + j(r, 0.2)], ['cart', 3, -3.4, any(r)], ['horse_line', 3.4, 3, j(r, 0.2)], ['crates', -0.6, -4.2, any(r)], ['barrels', 7.4, -1], ['campfire', 0, 0.6], ['bench', 1.8, 0.4, W], ['log_pile', -8.8, -2.4, any(r)]] },
  /** Who came too late for a house within the walls. */
  latecomers: { pieces: (r) => [['campfire', 0, 0], ['tent', -4.4, -2.6, 1], ['tent', 0.4, -5, 0.1], ['tent', 4.8, -2, -1.1], ['cart', -5.4, 3.6, any(r)], ['crates', 3.4, 3, any(r)], ['barrels', -1.8, 4.4], ['log_pile', 7.6, 2.6, any(r)]] },
} satisfies Record<string, Ground>;
export type GroundName = keyof typeof GROUNDS;
/** What an author writes: `farm*3`. */
export type GroundWish = GroundName | `${GroundName}*${number}`;
export const wished = (list: readonly GroundWish[]): GroundName[] => {
  const n = list.map((w) => { const [name, count = '1'] = w.split('*') as [GroundName, string?]; return { name, left: Number(count) }; }), out: GroundName[] = [];
  // In turns: when room gets short there is still one of each.
  for (let any = true; any;) { any = false; for (const w of n) if (w.left > 0) { w.left--; any = true; out.push(w.name); } }
  return out;
};
