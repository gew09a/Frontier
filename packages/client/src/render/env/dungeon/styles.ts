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
  /** Where a floor breaks off deep: what the face of it is made of. Another style; left out, the oldest stones of the abbey. */
  face?: string;
  /** Out in the open and high up: past the wall there are clouds below one, and mountains. */
  vista?: true;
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
  // Under a priory. The old stone of it; what the Evening Society has had plastered and lit; the shelves, where it does not come; and the room with the table.
  priory: style({ floor: { c: ['#6f6a5f', '#575349'], surf: 'stone', slab: 1.2 }, wall: { c: ['#7b7364', '#5f594d'], surf: 'brick', tide: 0.6 }, bays: 5, ambient: [0.35, 0.36, 0.38], haze: '#1c1d20', near: 14, far: 66 }),
  priory_garth: style({ floor: { c: ['#4d4c3b', '#3c3d30'], surf: 'earth', slab: 0 }, wall: { c: ['#7b7364', '#5f594d'], surf: 'brick', tide: 0.8 }, bays: 0, ambient: [0.50, 0.55, 0.66], haze: '#272c38', near: 18, far: 80 }),
  society: style({ floor: { c: ['#7a5a40', '#5c4230'], surf: 'timber', slab: 0.3 }, wall: { c: ['#a3957e', '#857862'], surf: 'plaster', tide: 0 }, trim: '#4b2c22', bays: 5, ambient: [0.45, 0.39, 0.32], haze: '#241b17', near: 16, far: 70, roof: '#8b7f6a' }),
  shelves: style({ floor: { c: ['#4f4f50', '#3d3d3f'], surf: 'cobble', slab: 1 }, wall: { c: ['#565656', '#424244'], surf: 'brick', tide: 1 }, trim: '#5f5e5c', bays: 5.5, ambient: [0.36, 0.36, 0.39], haze: '#121316', near: 11, far: 54, roof: '#4a4a4a' }),
  boardroom: style({ floor: { c: ['#58372a', '#41271e'], surf: 'timber', slab: 0.3 }, wall: { c: ['#5b4a48', '#453736'], surf: 'plaster', tide: 0 }, trim: '#3b2119', bays: 0, ambient: [0.44, 0.37, 0.34], haze: '#1a1214', near: 13, far: 56, roof: '#4a2d22' }),
  // Number Nine: slate and new timber in lamplight; chalk, where the old men have been; and at the top snow, and no roof.
  pit: style({ floor: { c: ['#5b5148', '#474039'], surf: 'earth', slab: 0 }, wall: { c: ['#5d5f63', '#484a4f'], surf: 'stone', tide: 0.7 }, trim: '#6b5036', bays: 0, ambient: [0.40, 0.34, 0.29], haze: '#241a12', near: 13, far: 60, roof: '#4c4a4a', face: 'pit' }),
  pit_room: style({ floor: { c: ['#6b5a45', '#544635'], surf: 'timber', slab: 0.4 }, wall: { c: ['#666464', '#4f4e50'], surf: 'stone', tide: 0.3 }, trim: '#74573a', bays: 0, ambient: [0.43, 0.34, 0.26], haze: '#2a1e14', near: 14, far: 62, roof: '#6a5138', face: 'pit' }),
  pit_bank: style({ floor: { c: ['#6f5f4c', '#57493a'], surf: 'timber', slab: 0.5 }, wall: { c: ['#626469', '#4a4c52'], surf: 'stone', tide: 1.3 }, trim: '#74573a', bays: 0, ambient: [0.41, 0.34, 0.28], haze: '#261d15', near: 16, far: 74, roof: '#5f4a35', face: 'pit' }),
  pit_stope: style({ floor: { c: ['#54555a', '#414348'], surf: 'earth', slab: 0 }, wall: { c: ['#5a5f68', '#434851'], surf: 'stone', tide: 0 }, trim: '#6b5036', bays: 0, ambient: [0.45, 0.41, 0.38], haze: '#25201d', near: 16, far: 72, roof: '#4e4a48', face: 'pit' }),
  old_pit: style({ floor: { c: ['#8a8475', '#6f6a5e'], surf: 'earth', slab: 0 }, wall: { c: ['#9f9a8b', '#7f7b6e'], surf: 'stone', tide: 0 }, trim: '#8a8272', bays: 0, ambient: [0.38, 0.39, 0.40], haze: '#2b2c2c', near: 14, far: 64, roof: '#8d887a', face: 'old_pit' }),
  old_pit_hall: style({ floor: { c: ['#8f8979', '#746f62'], surf: 'earth', slab: 0 }, wall: { c: ['#a7a292', '#858073'], surf: 'stone', tide: 0 }, trim: '#8a8272', bays: 0, ambient: [0.42, 0.44, 0.46], haze: '#34373a', near: 18, far: 84, roof: '#8d887a', face: 'old_pit' }),
  chalk: style({ floor: { c: ['#a9a698', '#8b887c'], surf: 'stone', slab: 0 }, wall: { c: ['#b9b5a6', '#96938a'], surf: 'stone', tide: 0 }, trim: '#a5a294', bays: 0, ambient: [0.55, 0.60, 0.66], haze: '#7f8c98', near: 16, far: 70, roof: '#a19d90', face: 'old_pit' }),
  rookery: style({ floor: { c: ['#c3c8cb', '#a4aab0'], surf: 'stone', slab: 0 }, wall: { c: ['#a3a39a', '#84857e'], surf: 'stone', tide: 0 }, trim: '#b4b4aa', bays: 0, ambient: [0.80, 0.88, 0.97], haze: '#b4c3d0', near: 26, far: 120, face: 'chalk', vista: true }),
  // Inside a tree. The Company has sawn and boarded what it uses, honey-coloured and new; above that it is as it grew, and at the top nothing is left to see by.
  tree_bark: style({ floor: { c: ['#6b5638', '#54432c'], surf: 'earth', slab: 0 }, wall: { c: ['#6b553c', '#4e3d2b'], surf: 'bark', tide: 0.5 }, trim: '#6a543a', bays: 0, ambient: [0.50, 0.47, 0.40], haze: '#211b13', near: 14, far: 60, roof: '#3f3122' }),
  tree_sawn: style({ floor: { c: ['#9a7646', '#7a5b34'], surf: 'timber', slab: 0.46 }, wall: { c: ['#a27c49', '#7d5d36'], surf: 'timber', tide: 0 }, trim: '#6b4d2c', bays: 0, ambient: [0.42, 0.33, 0.22], haze: '#241a0e', near: 14, far: 64, roof: '#7a5a34' }),
  tree_honey: style({ floor: { c: ['#8a6539', '#6b4b28'], surf: 'timber', slab: 0.46 }, wall: { c: ['#8f6430', '#694520'], surf: 'bark', tide: 1.4 }, trim: '#7a5226', bays: 0, ambient: [0.46, 0.33, 0.17], haze: '#2a1a08', near: 16, far: 74, roof: '#5f3f1e' }),
  tree_heartwood: style({ floor: { c: ['#614428', '#48321e'], surf: 'timber', slab: 0.7 }, wall: { c: ['#5f4329', '#46301d'], surf: 'bark', tide: 0 }, trim: '#6b4a2b', bays: 0, ambient: [0.29, 0.23, 0.18], haze: '#170f09', near: 12, far: 60, roof: '#3a2818' }),
  tree_amber: style({ floor: { c: ['#6e4a26', '#50341a'], surf: 'timber', slab: 0.7 }, wall: { c: ['#8a5a24', '#633d17'], surf: 'bark', tide: 0 }, trim: '#8a5c28', bays: 0, ambient: [0.40, 0.27, 0.12], haze: '#241405', near: 10, far: 46, roof: '#56371a' }),
  tree_dark: style({ floor: { c: ['#5a493b', '#443629'], surf: 'timber', slab: 0.7 }, wall: { c: ['#5c4b3d', '#46382d'], surf: 'bark', tide: 0 }, trim: '#66534a', bays: 0, ambient: [0.32, 0.28, 0.27], haze: '#0f0c0b', near: 10, far: 48, roof: '#6a584a' }),
  tree_black: style({ floor: { c: ['#443d3f', '#332e31'], surf: 'timber', slab: 0.7 }, wall: { c: ['#4c4346', '#383134'], surf: 'bark', tide: 0 }, trim: '#61575a', bays: 0, ambient: [0.34, 0.32, 0.41], haze: '#07070a', near: 10, far: 44, roof: '#443b3e' }),
  undercroft: style({ floor: { c: ['#50584f', '#3c443e'], surf: 'cobble', slab: 1.3 }, wall: { c: ['#5e665d', '#474f49'], surf: 'brick', tide: 7 }, bays: 0, ambient: [0.22, 0.32, 0.36], haze: '#15242a', near: 14, far: 70, roof: '#4a4b46' }),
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
};
export const styleOf = (id: string): Style => STYLES[id] ?? base;
