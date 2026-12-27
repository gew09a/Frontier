import type { Surface } from '../../materials/surfaces.ts';

/**
 * What a room of a certain kind is made of and how much light it has by itself. Everything here is
 * colour and proportion; the building itself comes from the shared data (see shell.ts).
 */
export interface Style {
  floor: { c: readonly [string, string]; surf: Surface; /** Size of the slabs, metres. */ slab: number };
  wall: { c: readonly [string, string]; surf: Surface; /** Darker and greener up to here, metres above the floor: where the water stood. */ tide: number };
  trim: string;
  /** Half pillars along the walls every so many metres, 0 for none. */
  bays: number;
  /** Light that is simply there, linear rgb. */
  ambient: readonly [number, number, number];
  /** How the light of this room falls: the haze between the camera and the far wall. */
  haze: string; near: number; far: number;
  roof: string;
}

const base: Style = {
  floor: { c: ['#77756c', '#5d5c56'], surf: 'stone', slab: 1.25 }, wall: { c: ['#7d796c', '#646055'], surf: 'brick', tide: 1.6 }, trim: '#8c8676', bays: 6,
  ambient: [0.30, 0.36, 0.42], haze: '#1b2429', near: 14, far: 74, roof: '#5f5b52',
};
const style = (s: Partial<Style>): Style => ({ ...base, ...s });

export const STYLES: Readonly<Record<string, Style>> = {
  church: style({ floor: { c: ['#7a786f', '#5a5a57'], surf: 'stone', slab: 1.4 }, wall: { c: ['#857f70', '#6a6558'], surf: 'brick', tide: 1.3 }, ambient: [0.30, 0.37, 0.45], haze: '#1d282f', near: 16, far: 82 }),
  house: style({ floor: { c: ['#6d6455', '#564f45'], surf: 'cobble', slab: 1 }, wall: { c: ['#857b66', '#6e6553'], surf: 'plaster', tide: 1.1 }, trim: '#4c3a2a', bays: 5, ambient: [0.34, 0.32, 0.30], haze: '#1f2020', near: 12, far: 60, roof: '#4a3a2c' }),
  cloister: style({ floor: { c: ['#6f7168', '#585b53'], surf: 'stone', slab: 1.1 }, wall: { c: ['#7b7a69', '#5f6152'], surf: 'brick', tide: 2 }, bays: 4, ambient: [0.40, 0.48, 0.53], haze: '#2a373c', near: 18, far: 80 }),
  garth: style({ floor: { c: ['#4b4a39', '#3b3c2f'], surf: 'earth', slab: 0 }, wall: { c: ['#7b7a69', '#5f6152'], surf: 'brick', tide: 1.2 }, bays: 0, ambient: [0.62, 0.72, 0.78], haze: '#34444a', near: 20, far: 90 }),
  hall: style({ floor: { c: ['#70685a', '#5a5348'], surf: 'cobble', slab: 1.3 }, wall: { c: ['#8a7f69', '#6f6653'], surf: 'brick', tide: 1 }, trim: '#7c7263', bays: 6, ambient: [0.34, 0.35, 0.36], haze: '#20262a', near: 14, far: 70, roof: '#443526' }),
  library: style({ floor: { c: ['#5c4632', '#483626'], surf: 'timber', slab: 0.42 }, wall: { c: ['#877c69', '#6c6354'], surf: 'plaster', tide: 0 }, trim: '#4a3726', bays: 5.4, ambient: [0.34, 0.33, 0.36], haze: '#22211f', near: 14, far: 60, roof: '#3e2f22' }),
  chapel: style({ floor: { c: ['#8b8470', '#6e6857'], surf: 'stone', slab: 0.9 }, wall: { c: ['#98907a', '#7a735f'], surf: 'brick', tide: 0 }, bays: 3, ambient: [0.44, 0.40, 0.32], haze: '#2a251c', near: 10, far: 40 }),
  crypt: style({ floor: { c: ['#5c5d58', '#474945'], surf: 'cobble', slab: 1 }, wall: { c: ['#64645c', '#4d4f4a'], surf: 'brick', tide: 1.4 }, trim: '#6d6c63', bays: 4.5, ambient: [0.23, 0.29, 0.32], haze: '#10181a', near: 9, far: 46, roof: '#4a4b46' }),
  cellar: style({ floor: { c: ['#54493d', '#41382f'], surf: 'cobble', slab: 1 }, wall: { c: ['#6d5f50', '#54483c'], surf: 'brick', tide: 0.8 }, trim: '#5d5042', bays: 4.4, ambient: [0.29, 0.24, 0.23], haze: '#171214', near: 9, far: 44, roof: '#4d4338' }),
  tombs: style({ floor: { c: ['#5f625f', '#494c4b'], surf: 'stone', slab: 1.6 }, wall: { c: ['#68696a', '#505254'], surf: 'brick', tide: 1.7 }, bays: 5.5, ambient: [0.25, 0.31, 0.38], haze: '#111a20', near: 10, far: 50, roof: '#4b4d4d' }),
  undercroft: style({ floor: { c: ['#50584f', '#3c443e'], surf: 'cobble', slab: 1.3 }, wall: { c: ['#5e665d', '#474f49'], surf: 'brick', tide: 7 }, bays: 0, ambient: [0.22, 0.32, 0.36], haze: '#15242a', near: 14, far: 70, roof: '#4a4b46' }),
  // Silkfall: a ravine with the rock hung white, wet at the foot and at the top, and one terrace in the sun.
  silk: style({ floor: { c: ['#8a877b', '#6f6d64'], surf: 'stone', slab: 1.5 }, wall: { c: ['#a5a294', '#87857a'], surf: 'plaster', tide: 0 }, trim: '#8f8b7c', bays: 4.8, ambient: [0.40, 0.43, 0.46], haze: '#2e3436', near: 13, far: 60, roof: '#7d7a6e' }),
  silk_wet: style({ floor: { c: ['#5d665f', '#48514b'], surf: 'cobble', slab: 1.4 }, wall: { c: ['#7f8580', '#626a66'], surf: 'brick', tide: 3 }, trim: '#77796f', bays: 6, ambient: [0.36, 0.45, 0.48], haze: '#25333a', near: 14, far: 64, roof: '#6a6f69' }),
  silk_sun: style({ floor: { c: ['#9a9466', '#827f55'], surf: 'earth', slab: 0 }, wall: { c: ['#a8a48f', '#8b8875'], surf: 'plaster', tide: 1 }, trim: '#8f8b74', bays: 6, ambient: [0.86, 0.80, 0.60], haze: '#4a4a3a', near: 20, far: 90, roof: '#7d7860' }),
  // The Sunken Mill: boards white with flour, boards black with water, and under the river stone that shines green.
  mill: style({ floor: { c: ['#8a7a62', '#6f614c'], surf: 'timber', slab: 0.46 }, wall: { c: ['#7d6a50', '#63533e'], surf: 'timber', tide: 0 }, trim: '#54402f', bays: 4.6, ambient: [0.37, 0.35, 0.32], haze: '#2a2620', near: 14, far: 64, roof: '#4e3e2e' }),
  mill_wet: style({ floor: { c: ['#4d4a3c', '#3a392f'], surf: 'timber', slab: 0.5 }, wall: { c: ['#696350', '#524d40'], surf: 'timber', tide: 2.2 }, trim: '#3b3a31', bays: 5, ambient: [0.27, 0.33, 0.33], haze: '#17201f', near: 11, far: 56, roof: '#7a7260' }),
  race: style({ floor: { c: ['#545f56', '#404942'], surf: 'cobble', slab: 1.2 }, wall: { c: ['#626b60', '#4a534b'], surf: 'brick', tide: 6 }, trim: '#6b6f60', bays: 5.2, ambient: [0.24, 0.36, 0.34], haze: '#142823', near: 11, far: 60, roof: '#6b776c' }),
  // The Stormglass Light: whitewash inside, salt outside, a warm kitchen half way up, and brass round the lamp.
  gale: style({ floor: { c: ['#7d6a54', '#665643'], surf: 'timber', slab: 1.2 }, wall: { c: ['#a9a798', '#8b8a7e'], surf: 'plaster', tide: 0 }, trim: '#847a68', bays: 5, ambient: [0.42, 0.44, 0.46], haze: '#2e3539', near: 13, far: 60, roof: '#7b7364' }),
  gale_wet: style({ floor: { c: ['#6b7274', '#545b5e'], surf: 'stone', slab: 1.5 }, wall: { c: ['#8f989a', '#737c7f'], surf: 'plaster', tide: 1.4 }, trim: '#7b8284', bays: 5, ambient: [0.40, 0.46, 0.50], haze: '#343e44', near: 9, far: 44, roof: '#6d7476' }),
  gale_warm: style({ floor: { c: ['#8a6e50', '#715940'], surf: 'timber', slab: 1.2 }, wall: { c: ['#b3a487', '#96886e'], surf: 'plaster', tide: 0 }, trim: '#8a7455', bays: 5, ambient: [0.54, 0.46, 0.36], haze: '#3a3128', near: 14, far: 60, roof: '#80694e' }),
  gale_lamp: style({ floor: { c: ['#86807a', '#6c6762'], surf: 'stone', slab: 1.4 }, wall: { c: ['#a39a86', '#857d6c'], surf: 'plaster', tide: 0 }, trim: '#9a8350', bays: 6, ambient: [0.50, 0.48, 0.42], haze: '#39372f', near: 16, far: 76, roof: '#7a725f' }),
  gale_open: style({ floor: { c: ['#77817f', '#5f6967'], surf: 'stone', slab: 1.6 }, wall: { c: ['#8f938c', '#747972'], surf: 'brick', tide: 1 }, trim: '#7d827b', bays: 6, ambient: [0.50, 0.54, 0.60], haze: '#3a444e', near: 18, far: 90, roof: '#70756e' }),
  // Wreckers' Deep: wet rock, decks with a lantern on them, the inside of a hull, one tidy office, and the dock at the bottom.
  wreck_rock: style({ floor: { c: ['#5f6463', '#484d4d'], surf: 'stone', slab: 1.7 }, wall: { c: ['#5d6464', '#444b4c'], surf: 'stone', tide: 1.5 }, trim: '#596060', bays: 0, ambient: [0.29, 0.34, 0.39], haze: '#141c20', near: 12, far: 62, roof: '#424848' }),
  wreck_deck: style({ floor: { c: ['#75614a', '#5d4c3a'], surf: 'timber', slab: 0.46 }, wall: { c: ['#5c4a3a', '#46382d'], surf: 'timber', tide: 0.9 }, trim: '#6f5a42', bays: 4.6, ambient: [0.36, 0.38, 0.40], haze: '#161e23', near: 13, far: 66, roof: '#3d4242' }),
  wreck_hold: style({ floor: { c: ['#5e4c3a', '#493b2e'], surf: 'timber', slab: 0.5 }, wall: { c: ['#54422f', '#3f3225'], surf: 'timber', tide: 1.8 }, trim: '#3f3023', bays: 3.2, ambient: [0.46, 0.42, 0.37], haze: '#1a1613', near: 10, far: 50, roof: '#3b2e22' }),
  wreck_pay: style({ floor: { c: ['#6b563c', '#54432f'], surf: 'timber', slab: 0.42 }, wall: { c: ['#6d6547', '#565037'], surf: 'timber', tide: 0 }, trim: '#8a6f3e', bays: 4, ambient: [0.38, 0.34, 0.26], haze: '#1e1a12', near: 12, far: 50, roof: '#44382a' }),
  wreck_dock: style({ floor: { c: ['#4e5a58', '#3a4544'], surf: 'cobble', slab: 1.5 }, wall: { c: ['#4f5b5a', '#394443'], surf: 'brick', tide: 6 }, trim: '#5d6764', bays: 6, ambient: [0.23, 0.32, 0.36], haze: '#0f1b20', near: 12, far: 62, roof: '#3c4443' }),
};
export const styleOf = (id: string): Style => STYLES[id] ?? base;
