import type { Knot3, LandDef, LandForm, Pt } from '../types.ts';

/**
 * The valley of Saint Orla: what has grown or slid. North is up the page (-z), heights are metres over the harbour quay, the river stands
 * at RIVER_M over all of it, and the mere lies at MERE_M. docs/dungeons/abbey-world.md has the map.
 */
export const RIVER_M = 56, MERE_M = -2;
/** Where the river falls through, and the small door all the lines of the dead begin over. */
export const FALL = { x: 22, z: -88 } as const, SLIP = { x: 1, z: -34 } as const;

// ── The Vines: six lines across the slope, five terraces between them, none as wide as the next ──
const X: readonly number[] = [24, 8, -8, -24, -40, -56, -72, -88, -106];
const LINES: readonly (readonly number[])[] = [
  [133, 135, 131, 130, 134, 132, 127, 122, 113], [121, 117, 119, 121, 120, 114, 115, 111, 104], [112, 108, 104, 107, 110, 105, 100, 101, 96],
  [103, 95, 94, 97, 97, 95, 90, 86, 85], [93, 84, 84, 82, 86, 85, 79, 74, 73], [84, 75, 71, 73, 75, 73, 68, 62, 60],
];
/** How far each line reaches in the east. In the west they all run into the cliff. */
const EAST: readonly number[] = [24, 28, 19, 25, 15, 20], WEST = -118;
/** A line of dry wall: along the foot of terrace `i` (1 to 5). */
export const wallLine = (i: number): Pt[] => LINES[i]!.map((z, k): Pt => [k === 0 ? EAST[i]! : k === X.length - 1 ? WEST : X[k]!, z]);
export const TERRACE_Y = [32, 27.4, 22.6, 18, 13.4] as const;
/** The highest one goes on into the rock behind it. */
const terrace = (i: number): Pt[] => [...(i ? wallLine(i) : [[24, 146], [WEST, 146]] as Pt[]), ...wallLine(i + 1).reverse()];

// ── Penny Street, and the two that run beside it ──
export const STREETS: Readonly<Record<'penny' | 'tallow' | 'low' | 'needle' | 'drip' | 'cold' | 'cat' | 'wash', { line: readonly Knot3[]; wide: number }>> = {
  penny: { wide: 7.5, line: [[-80, 48, 8], [-67, 41, 6.5], [-56, 45, 5.3], [-46, 38, 4.3], [-35, 44, 3.4], [-25, 39, 2.6], [-10, 35, 1.7], [3, 30, 1], [13, 35, 0.6], [23, 30, 0.2], [33, 37, -0.2], [44, 36, -0.6]] },
  tallow: { wide: 5, line: [[-66, 60, 7.4], [-55, 57, 6], [-43, 62, 5], [-30, 58, 3.9], [-15, 62, 2.7], [-2, 58, 1.9], [10, 63, 1.2], [22, 59, 0.7], [34, 62, 0.2], [41, 53, -0.2], [41, 40, -0.5]] },
  /** A hand's breadth to a knee under water, since the harbour came up. */
  low: { wide: 6, line: [[-78, 36, 6.4], [-67, 24, 3.8], [-54, 27, 0.8], [-43, 18, -0.9], [-29, 22, -1.05], [-15, 14, -1.05], [-1, 18, -1.05], [12, 11, -1.05], [25, 15, -1.05], [36, 9, -0.95]] },
  needle: { wide: 3, line: [[-56, 45, 5.3], [-54, 27, 0.8]] }, drip: { wide: 4, line: [[-30, 58, 3.9], [-25, 39, 2.6]] }, cold: { wide: 3.4, line: [[10, 63, 1.2], [13, 35, 0.6]] },
  cat: { wide: 3.4, line: [[25, 15, -1.05], [23, 30, 0.2]] }, wash: { wide: 3.4, line: [[-14, 30, 1.8], [-16, 14, -1.05]] },
};
export const MARKET: readonly Pt[] = [[-22, 30], [-9, 26], [4, 27], [6, 37], [-3, 46], [-17, 47], [-24, 40]];
const street = (k: keyof typeof STREETS, bank: number, paving: string): LandForm => ({ k: 'way', ...STREETS[k], bank, paving });

/** First Sight: a nose of rock, eleven metres wide where it begins and three where it ends, and 38 m of air on both sides of it. */
export const LEDGE: readonly Pt[] = [[90, 84], [90, 108], [74, 112], [60, 108], [56, 103], [47, 97], [45.8, 91.4], [48.6, 87], [47.2, 80], [44.4, 73.6], [47, 71.6], [51.8, 77], [58, 80.4], [70, 78]];
export const FOOT: readonly Pt[] = [[-62, 72], [-60, 58], [-70, 46], [-84, 42], [-104, 46], [-106, 60], [-88, 62], [-72, 68]];
export const QUAY: readonly Pt[] = [[44, 3], [37.5, 2], [25, 8], [12, 4], [-2, 10], [-15, 6], [-30, 13], [-43, 8], [-55, 15], [-69, 12], [-86, 27]];
/** The iron hatch behind the toll: a stair that goes down into the ground, under a small roof of its own. */
export const HATCH: readonly Pt[] = [[-93.3, 44.6], [-86.5, 44.6], [-86.5, 52.4], [-93.3, 52.4]];
const ramp = (line: readonly Knot3[], wide = 4.4): LandForm => ({ k: 'way', line, wide, bank: 0.9, paving: 'trodden' });

/** From First Sight down to the quay. */
export const SOUTH: LandDef = {
  room: 'town', y: 2.2, paving: 'silt', edge: 'rock',
  outline: [
    ...QUAY, [-86, 43], [-98, 43], [-103, 49], [-108, 58], [-113, 71], [-108, 84], [-114, 96], [-109, 110], [-97, 121], [-80, 129], [-60, 134], [-38, 136], [-20, 132], [2, 136], [20, 138], [38, 136],
    [50, 130], [56, 121], [57, 112], [62, 104], [74, 107], [84, 102], [83, 90], [77, 86], [66, 81], [58, 80], [52.2, 76.4], [47.4, 70.8], [44.5, 70], [44.5, 60], [44.5, 40],
  ],
  // A kerb runs along the quay, and since the harbour came up it is what holds the water in Low Street; beyond it, in the west, the bank is open as far as the headland; so is the end of every terrace to the gap under First Sight, but that is land as well.
  sides: Object.fromEntries(QUAY.slice(0, -1).map((_, i) => [i, i < 8 ? 'kerb' as const : i < 9 ? 'open' as const : 'rock' as const])),
  forms: [
    { k: 'slope', shape: [[-120, -4], [-20, -4], [-20, 90], [-120, 90]], from: [-82, 0], to: [-20, 0], y: [7.9, 2.3], bank: 0 },
    { k: 'slope', shape: [[-20, -4], [60, -4], [60, 90], [-20, 90]], from: [-20, 0], to: [38, 0], y: [2.3, -0.5], bank: 0 },
    // Low Street and the quay lie a storey deeper than the market.
    { k: 'level', shape: [[-50, 25], [-43, 23], [-29, 27], [-15, 20], [-1, 23], [12, 17], [25, 20], [46, 17], [46, -4], [-50, -4]], y: -0.75, bank: 9 },
    // Under First Sight: what has come down, and nobody has carried away.
    { k: 'slope', shape: [[21, 80], [44, 74], [60, 74], [60, 134], [21, 134]], from: [40, 72], to: [40, 130], y: [0.2, 5], bank: 5, paving: 'silt' },
    { k: 'heap', x: 47, z: 119, r: 13, h: 7, paving: 'rubble' }, { k: 'heap', x: 34, z: 104, r: 8, h: 2.4, paving: 'rubble' },
    { k: 'rough', amp: 0.16, wave: 9, seed: 3 },
    ...TERRACE_Y.map((y, i): LandForm => ({ k: 'level', shape: terrace(i), y, bank: 0, paving: 'vineyard' })),
    ...TERRACE_Y.map((_, i): LandForm => ({ k: 'rough', amp: 0.09, wave: 5, shape: terrace(i), seed: 11 + i })),
    { k: 'level', shape: FOOT, y: 8, bank: 1.6, paving: 'cobble' },
    { k: 'level', shape: LEDGE, y: 38, bank: 0, paving: 'cobble' },
    // From terrace to terrace, and in the west where the wall has come down of itself.
    ramp([[1, 123.5, 32], [-6, 120.6, 32], [-16, 113.5, 27.4], [-20, 113, 27.4]]), ramp([[-61, 111.5, 27.4], [-65.5, 106.5, 27.4], [-70, 96.5, 22.6]]), ramp([[-24, 100.5, 22.6], [-20, 98.5, 22.6], [-12.5, 89.5, 18]]), ramp([[-47, 90.5, 18], [-51.5, 87.6, 18], [-57, 78.5, 13.4]]), ramp([[-70, 73, 13.4], [-75, 69.5, 13.4], [-80.5, 60.5, 8]]),
    { k: 'way', line: [[-88, 116, 32], [-91.5, 112, 31], [-94, 105, 27.4], [-95, 100.5, 26], [-92, 94, 22.6]], wide: 5, bank: 3, paving: 'rubble' },
    street('low', 2.6, 'silt'), street('tallow', 1, 'cobble'), street('needle', 0.5, 'cobble'), street('drip', 0.5, 'cobble'), street('cold', 0.5, 'cobble'), street('cat', 0.5, 'cobble'), street('wash', 0.5, 'cobble'),
    { k: 'slope', shape: MARKET, from: [-24, 40], to: [5, 32], y: [2.4, 0.9], bank: 1.5, paving: 'cobble' }, street('penny', 1.2, 'cobble'),
    { k: 'rock', shape: HATCH, edge: 'wall' },
  ],
  places: [
    { room: 'sump', shape: [[22, 80], [44, 70], [60, 74], [60, 140], [22, 140]] }, ...TERRACE_Y.map((_, i) => ({ room: 'vines', shape: terrace(i) })), { room: 'vine_gate', shape: FOOT }, { room: 'sight', shape: LEDGE },
    { room: 'market', shape: MARKET }, { room: 'low_street', shape: [[-60, 31], [-43, 24], [-29, 28], [-15, 20], [-1, 24], [12, 17], [25, 21], [46, 16], [46, -6], [-90, -6], [-60, 20]] },
  ],
};
