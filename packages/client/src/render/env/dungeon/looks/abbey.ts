import { OUTSIDE_AT } from '../pieces/abbeyOutside.ts';
import { TERRACES_AT } from '../pieces/abbeyTerraces.ts';
import { CHURCH } from './abbeyChurch.ts';
import { CHIMNEYS, createAbbeyLife } from './abbeyLife.ts';
import { COURSE } from '../pieces/abbeyTown.ts';
import { STONES } from '../world/gothic.ts';
import { ROCK_PAINTS } from '../world/paint.ts';
import { ROCKS } from '../world/rock.ts';
import type { Look, Outline, Rgb } from './types.ts';

/** The Drowned Abbey: a valley between cliffs, with a river for a sky. Green is only in the river's own light; stone is pale and rather warm, the town brown and amber, the air grey and blue. */
const VALLEY: Outline = [[38, 136], [20, 138], [2, 136], [-20, 132], [-38, 136], [-60, 134], [-80, 129], [-97, 121], [-109, 110], [-114, 96], [-108, 84], [-113, 71], [-108, 58], [-103, 49], [-98, 43], [-86, 42], [-86.4, 27], [-69, 11.4], [-64, 3], [-67, -14], [-78, -24], [-111, -32], [-114, -50], [-110, -66], [-116, -82], [-113, -102], [-106, -116], [-107, -130], [-92, -131], [-70, -124], [-50, -130], [-24, -124], [-8, -127], [14, -120], [36, -123], [52, -116], [67, -114], [71, -98], [66, -82], [68, -66], [66, -52], [74, -42], [86, -26], [97, -16], [100, 12], [106, 28], [102, 44], [104, 60], [95, 72], [86, 78], [83, 90], [84, 102], [74, 107], [62, 104], [57, 112], [56, 121], [50, 130]];
const AMBER: Rgb = [1, 0.56, 0.2], CANDLE: Rgb = [1, 0.64, 0.3], TEAL: Rgb = [0.3, 0.95, 0.9], RIVER: Rgb = [0.62, 0.86, 0.76];
const AIR = '#42575d';

export const ABBEY_LOOK: Look = {
  districts: {
    vines: { above: [0.62, 0.72, 0.68], beside: [0.32, 0.38, 0.39], below: [0.20, 0.22, 0.21], haze: AIR, thick: 0.0026, mist: { thick: 0.006, top: 0, thins: 0.11 } },
    steps: { above: [0.25, 0.21, 0.16], beside: [0.21, 0.18, 0.14], below: [0.16, 0.14, 0.11], haze: '#2b2a26', thick: 0.010 },
    town: { above: [0.50, 0.58, 0.55], beside: [0.27, 0.30, 0.30], below: [0.20, 0.19, 0.17], haze: AIR, thick: 0.0028, mist: { thick: 0.008, top: 0, thins: 0.13 } },
    mere: { above: [0.52, 0.62, 0.62], beside: [0.28, 0.34, 0.37], below: [0.16, 0.20, 0.22], haze: AIR, thick: 0.0026, mist: { thick: 0.012, top: -1, thins: 0.16 } },
    abbey: { above: [0.54, 0.62, 0.60], beside: [0.30, 0.34, 0.35], below: [0.20, 0.21, 0.21], haze: AIR, thick: 0.0026, mist: { thick: 0.006, top: 1, thins: 0.12 } },
    library: { above: [0.42, 0.38, 0.29], beside: [0.31, 0.28, 0.22], below: [0.24, 0.21, 0.16], haze: '#4a4334', thick: 0.006 },
    church: { above: [0.30, 0.34, 0.38], beside: [0.21, 0.24, 0.27], below: [0.16, 0.17, 0.18], haze: '#36444d', thick: 0.0065 },
    fall: { above: [0.46, 0.58, 0.58], beside: [0.28, 0.37, 0.38], below: [0.20, 0.30, 0.30], haze: '#4a6468', thick: 0.006 },
    cellar: { above: [0.34, 0.26, 0.20], beside: [0.27, 0.21, 0.16], below: [0.20, 0.15, 0.12], haze: '#32251c', thick: 0.008 },
    rows: { above: [0.21, 0.25, 0.33], beside: [0.17, 0.20, 0.27], below: [0.13, 0.15, 0.20], haze: '#26313f', thick: 0.0055 },
    dark: { above: [0.13, 0.16, 0.22], beside: [0.10, 0.125, 0.18], below: [0.08, 0.10, 0.14], haze: '#1c2533', thick: 0.008 },
    bell: { above: [0.30, 0.38, 0.38], beside: [0.13, 0.20, 0.21], below: [0.09, 0.19, 0.20], haze: '#1f3639', thick: 0.008 },
  },
  rock: { kind: ROCKS.lime, paint: ROCK_PAINTS.lime, seed: 7, cell: 1.5 },
  hollows: [{ shape: VALLEY, floor: -12, top: 62 }],
  stands: { falls: 2.4, bed: -8 },
  flat: [{ x: 45.8, z: 72.8, r: 2.5 }],
  mere: { y: -2, mirror: 0.5 },
  sky: {
    y: 56, x0: -170, z0: -190, x1: 160, z1: 190, current: [[70, 150], [58, 88], [20, 50], [4, 4], [22, -88]], broad: 39, drain: [22, -88], deep: '#0f1d20', bright: '#5c8f87', net: '#8cbcb0', nets: 0.55, toll: { at: [22, -88], clock: { id: 'bell', phase: 'still' }, every: 90, then: { boss: 'precentor', every: 45 } }, still: 'abbot',
    // From the west over the town to the old bed, east of everything.
    opens: { clock: 'after', seams: 'seams', hail: 'hail', rise: 'rise', part: 'part', evening: 'evening', way: [1, 0.22], from: -200, to: 210, over: [-104, -128, 98, 128], zenith: '#3f5f86', mid: '#9fb0b4', low: '#e2c39a', sun: '#f6a35c', air: '#a99a86', key: [1.25, 0.98, 0.72] },
    dead: { x: 1, z: -34, rows: 10, turn: 0.135, near: 12, far: 172, gap: 4.4, tall: 3.1, taken: 0.86, /** The one word that decides what children see up there: 'wrapped' or 'shadows'. */ as: 'wrapped' },
  },
  falls: [{ x: 22, z: -88, top: 56, foot: -9, r: 3.1, pale: '#dcefe9', dark: '#6f9694', glow: '#2f8f8a', reach: 40, pool: { id: 'bell', full: 7.9, choked: -8.78 } }],
  key: { dir: [0.34, -1, -0.42], hue: [1.6, 1.78, 1.56], mid: [-6, 0, 2], half: 158 },
  works: CHURCH,
  // Every niche had a flame until there was nobody left to light one: along the south side they go out, one by one.
  niches: [{ rooms: ['rows', 'empty_rows'], rows: 4, high: 1.18, stone: STONES.blue, lit: (x, z) => (z > -150 && x > -24 ? 0 : z < -200 ? Math.max(0, Math.min(0.94, (6 - x) / 9)) : 0.94), taken: (x, z) => (z > -150 && x > -24 ? 0.12 : 0.95) }],
  // When she has fallen nobody sings any more, and the gold goes out of the church, one window after the other.
  goesOut: { boss: 'precentor', at: [-24, -88], r: 50, over: 11.2, within: 40 },
  pages: { boss: 'scrivener', x: -10, z: -10, wide: 90, deep: 110, low: 2, high: 50, many: 420, size: 0.34, hue: '#e9e2cc' },
  blind: ['slype', 'light'], lined: ['kitchen_stair', 'vintners'], capped: [{ x: -89.9, z: 48.5, r: 5, top: 11.9 }], openings: [{ x: 102.75, z: 130.2, half: 0.85, sill: 50, spring: 51.3, rise: 1.47 }],
  bare: ['washing', 'dorter', 'refectory', 'kitchen', 'library', 'gatehouse', 'nave', 'crossing', 'choir', 'door', 'gallery', 'screen', 'pit', 'loft'],
  life: createAbbeyLife,
  breath: [
    ...CHIMNEYS,
    // The wine is warm: nobody has let it stand for sixty years.
    { kind: 'steam', line: COURSE, up: 0.2, each: 1.1, high: 2.1, hue: '#b8958f', much: 0.34, wide: 0.4 },
    // What comes through the roof of the Rows, and over the lake.
    { kind: 'drops', line: [[-34, -150], [-37, -182], [-16, -203], [24, -200], [30, -170], [4, -160]], at: 7, each: 9, high: 12, hue: '#9fc4bc', much: 0.55, wide: 6 },
  ],
  lamps: [
    // What the Fall does to everything round it, and what the river lets down along its current.
    { x: 22, z: -88, at: -6, hue: TEAL, k: 1.9, reach: 26 }, { x: 22, z: -88, at: 10, hue: TEAL, k: 2.2, reach: 40 }, { x: 22, z: -88, at: 26, hue: RIVER, k: 2.2, reach: 70 }, { x: 40, z: 60, at: 48, hue: RIVER, k: 1.4, reach: 70 }, { x: 8, z: 0, at: 46, hue: RIVER, k: 1.5, reach: 80 },
    ...([[-22, 40], [-2, 45], [5, 28], [-46, 41], [-66, 44], [30, 38], [-30, 55], [10, 60], [-55, 60], [-14, 17], [-42, 21], [22, 12], [36, 60], [-80, 50]] as const).map(([x, z]) => ({ x, z, up: 2.6, hue: AMBER, k: 1.7, reach: 15, flame: 0.9 })),
    ...([[80, 8], [73, -17], [56, -21], [38, -30], [66, -16]] as const).map(([x, z]) => ({ x, z, up: 2.4, hue: AMBER, k: 1.9, reach: 15, flame: 1.1 })),
    ...([[-34.8, -94.6], [-34.8, -80.4], [-20.2, -94.6], [-20.2, -80.4], [-5.6, -94.6], [-5.6, -80.4], [50, -92], [60, -98]] as const).map(([x, z]) => ({ x, z, up: 2.2, hue: CANDLE, k: 1.6, reach: 14, flame: 0.7 })),
    // The way in: a fire, tallow in the corners of the steps, and at the second corner the river behind a pane.
    { x: 83, z: 128, up: 1, hue: AMBER, k: 2.6, reach: 10, flame: 1 }, { x: 81.6, z: 133.2, up: 1.3, hue: CANDLE, k: 1.3, reach: 8, flame: 0.6 }, { x: 101.2, z: 130.2, up: 1.9, hue: TEAL, k: 2.4, reach: 12 },
    ...([[94, 129.8], [102.6, 122], [100, 113.6], [92, 107.6], [84, 103.6]] as const).map(([x, z]) => ({ x, z, up: 0.6, hue: CANDLE, k: 1.1, reach: 8, flame: 0.6 })),
    // The Great Cellar: a candle at every pillar, and somebody has left a lamp on in the tun.
    ...([[-97.8, -4.4], [-88.2, -4.4], [-97.8, 1.8], [-88.2, 1.8], [-94, -19], [-91, 14.6], [-109, -4], [-77, -10]] as const).map(([x, z]) => ({ x, z, up: 2.1, hue: CANDLE, k: 2.1, reach: 15, flame: 0.8 })), { x: -82.6, z: -2, up: 3, hue: AMBER, k: 3, reach: 14, flame: 1 },
    // In the Washing House one lamp hangs over the work; everything else there is the river, through the small door.
    { x: 0.4, z: -47.4, up: 2.7, hue: CANDLE, k: 2.6, reach: 11, flame: 0.7 }, { x: 1, z: -31.4, at: 8, hue: [0.72, 1, 0.92], k: 2.4, reach: 18 }, { x: 0.7, z: -41.4, up: 1.5, hue: [0.72, 1, 0.92], k: 2.2, reach: 10 },
    // Three candles in each stone of the Quiet Rows, none where the beds are empty; and what comes down on Orla through the rock.
    ...([[-35, -134], [-33.0, -144.5], [-36.0, -162.6], [-38.5, -174.3], [-33.8, -190.5], [-18.7, -198.1], [-2.2, -200.3], [11.2, -199.1], [25.6, -197.0], [38, -204]] as const).map(([x, z]) => ({ x, z, up: 1.9, hue: CANDLE, k: 2.6, reach: 17, flame: 0.9 })),
    { x: 42, z: -186, at: 8, hue: RIVER, k: 2, reach: 38 }, { x: 44, z: -172, at: -5, hue: TEAL, k: 0.5, reach: 24 },
  ],
  great: [...OUTSIDE_AT, ...TERRACES_AT, { kind: 'abbey_rood', x: -0.1, z: -88, y: 9 }, { kind: 'abbey_redline', x: 0, z: 0, y: 0 }, { kind: 'abbey_harbourrope', x: 0, z: 0, y: 0 }, { kind: 'abbey_hatchroof', x: -89.9, z: 48.5, y: 8 }, { kind: 'abbey_pit', x: 0, z: 0, y: 0 }, { kind: 'abbey_rosefall', x: 10.2, z: -90.6, y: -9.6, yaw: 1.85 }, { kind: 'abbey_tun', x: -79.2, z: -2, y: -10, yaw: Math.PI }, { kind: 'abbey_lodge_top', x: 84, z: 131, y: 54 }, { kind: 'abbey_stair_vault', x: 0, z: 0, y: 0 }, { kind: 'abbey_vault_kitchen', x: 0, z: 0, y: 0 }, { kind: 'abbey_vault_toll', x: 0, z: 0, y: 0 }, { kind: 'abbey_arcade', x: 0, z: 0, y: 0 }, { kind: 'abbey_stair_window', x: 102.75, z: 130.2, y: 49.3, yaw: -Math.PI / 2 }],
};
