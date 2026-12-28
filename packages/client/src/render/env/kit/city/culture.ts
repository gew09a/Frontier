import type { RegionId } from '@frontier/shared';
import { cultureOf, type CultureId } from '@frontier/shared/settlements';
import type { Surface } from '../../../materials/index.ts';
import type { Paint } from '../../../materials/geo/index.ts';
import { PLASTER, PLASTER_WARM, THATCH, THATCH_DARK } from '../carpentry.ts';
import { PAL } from '../palette.ts';
import { part, type Prop } from '../prop.ts';

/**
 * The same carpenters, other country. A style says what stands in for plaster, thatch, slate, stone and timber;
 * every model of the kit can be put into it. Where the shape itself is foreign there are models of their own.
 */
export interface Style {
  /** Light, warm and dark walls, and what they are made of. */
  wall: readonly [string, string, string]; wallSurf: Surface;
  thatch: readonly [string, string]; thatchSurf: Surface;
  /** Dark, red and brown roofs. */
  roof: readonly [string, string, string]; roofSurf: Surface;
  stone: readonly [string, string];
  timber: readonly [light: string, dark: string];
  /** What teal and crimson become. */
  cloth?: readonly [string, string];
  /** Which country it is. */
  id?: string;
}
/** What a roof is laid with there: in place of thatch, and in place of tiles. Carved parts only (kit/modelled). */
export const ROOFING: Readonly<Record<string, readonly [thatch: string, tiles: string]>> = {
  down: ['straw', 'shingle'], wood: ['turf', 'turf'], crown: ['straw', 'slate'], ice: ['turf', 'slate'], storm: ['copper', 'copper'], drake: ['scale', 'scale'], rift: ['slate', 'slate'], marsh: ['straw', 'straw'], coast: ['slate', 'slate'], highland: ['turf', 'slate'], steppe: ['straw', 'felt'], jungle: ['straw', 'straw'], desert: ['clay', 'clay'], north: ['turf', 'shingle'], gloom: ['slate', 'slate'], ash: ['slate', 'copper'],
};
const s = (wall: Style['wall'], wallSurf: Surface, thatch: Style['thatch'], thatchSurf: Surface, roof: Style['roof'], roofSurf: Surface, stone: Style['stone'], timber: Style['timber'], cloth?: Style['cloth']): Style => ({ wall, wallSurf, thatch, thatchSurf, roof, roofSurf, stone, timber, ...(cloth ? { cloth } : {}) });

/** Countries that share their carpenters with a neighbour, and still would never be taken for each other. */
type OwnStyle = 'down' | 'wood' | 'crown' | 'ice' | 'storm' | 'drake' | 'rift';
export type StyleId = Exclude<CultureId, 'vale'> | OwnStyle;
export const STYLES: Readonly<Record<StyleId, Style>> = {
  // Chalk and flint under straw and tile: Hollowdown.
  down: s(['#b7ad98', '#a5957b', '#7d6b53'], 'plaster', ['#9b8048', '#715b33'], 'thatch', ['#6f4c36', '#7c4634', '#5f4a37'], 'slate', ['#8c897f', '#676560'], ['#6b543b', '#41301f'], ['#3d6470', '#93402f']),
  // Boards gone silver, moss on everything: Elderwood.
  wood: s(['#7b745c', '#6b6348', '#4f4936'], 'timber', ['#5a6b36', '#414f28'], 'turf', ['#4a5a34', '#5d5a34', '#47502f'], 'turf', ['#6d7362', '#4f5647'], ['#5d5038', '#383020'], ['#5a7a4a', '#a0622e']),
  // Pale stone, blue roofs and the king's colours: the Dawnreach.
  crown: s(['#bdb39d', '#ab9f87', '#8d826d'], 'plaster', ['#8a7a4e', '#665839'], 'thatch', ['#35506e', '#3f5a72', '#44546a'], 'slate', ['#a39c8b', '#7d776a'], ['#6a5442', '#3f3127'], ['#2c4a86', '#a87a2a']),
  // What the ice has left, whitewashed and roped down: the Pale Waste.
  ice: s(['#9aa3a6', '#8b9296', '#6d7478'], 'plaster', ['#a9b4b9', '#7d8a91'], 'turf', ['#56666f', '#62707a', '#4d5a62'], 'slate', ['#87919a', '#616b75'], ['#6f665b', '#433d38'], ['#3f6f8a', '#8f4550']),
  // Blue rock and copper gone green, a rod on every ridge: Stormcrown.
  storm: s(['#6c7079', '#5f626c', '#4e515b'], 'brick', ['#5d7f72', '#43605a'], 'metal', ['#4f7a6e', '#456a66', '#587468'], 'metal', ['#626874', '#484d59'], ['#52463c', '#322a26'], ['#3a5a8a', '#b08a34']),
  // Red clay and scales, bone at the gable: the Wyrmspine.
  drake: s(['#8f6a52', '#7d5a45', '#634838'], 'brick', ['#7a4a38', '#583428'], 'slate', ['#5a3038', '#7a4030', '#4e3a3e'], 'slate', ['#7b6d62', '#594e47'], ['#a29478', '#6d6048'], ['#2f5f5a', '#b06a2c']),
  // Whatever was left of six other towns: the Riven.
  rift: s(['#aca1b6', '#b6a596', '#837b96'], 'plaster', ['#837992', '#625973'], 'slate', ['#6a658c', '#905f70', '#5c6a7e'], 'slate', ['#928da4', '#6b677c'], ['#6a5a60', '#43373e'], ['#7564aa', '#bb7644']),
  marsh: s(['#77705c', '#665d4a', '#4f4a3c'], 'timber', ['#7d7450', '#5b5538'], 'thatch', ['#5d5a42', '#665b3f', '#565138'], 'thatch', ['#605b4d', '#474339'], ['#5b5140', '#3a342a'], ['#46584c', '#74583a']),
  coast: s(['#aeaa9c', '#97958a', '#7f8076'], 'plaster', ['#5b5f5c', '#444846'], 'slate', ['#3f4a50', '#4a5156', '#464b4b'], 'slate', ['#737472', '#54575a'], ['#6a6256', '#443e36'], ['#38566a', '#7c4038']),
  highland: s(['#857d6d', '#766d5e', '#665e51'], 'brick', ['#5f6238', '#474a2c'], 'turf', ['#4b4a45', '#565047', '#454340'], 'slate', ['#79715f', '#585247'], ['#574838', '#382d23'], ['#3f5a4a', '#7a3a30']),
  steppe: s(['#9b8763', '#86704e', '#6f5c42'], 'timber', ['#a08a5a', '#77643f'], 'thatch', ['#7b4632', '#8a5a34', '#6a5236'], 'cloth', ['#8a7a5e', '#685b46'], ['#7a5638', '#4d3423'], ['#2f6470', '#9a4a2c']),
  jungle: s(['#8e7e58', '#7b6b49', '#66583d'], 'timber', ['#6f6a3e', '#4f4c2d'], 'thatch', ['#5f6038', '#6b5f3a', '#55552f'], 'thatch', ['#6c7060', '#4d5447'], ['#6d5638', '#443524'], ['#2f6a5c', '#a0562e']),
  desert: s(['#b89a6e', '#a88659', '#96764e'], 'plaster', ['#a8875a', '#86683f'], 'plaster', ['#a4835a', '#9b6f4a', '#8d7049'], 'plaster', ['#ae9368', '#8a7250'], ['#74573a', '#4c3826'], ['#2c6272', '#a4482c']),
  north: s(['#75604a', '#655140', '#574635'], 'timber', ['#666a44', '#4d5034'], 'turf', ['#4c4843', '#5e443c', '#514942'], 'slate', ['#7c7a73', '#5a5956'], ['#5c4633', '#392b20'], ['#3f6370', '#8a372f']),
  gloom: s(['#8d8998', '#7e7889', '#6a6677'], 'plaster', ['#534f60', '#3f3c4a'], 'slate', ['#4a4f66', '#64495c', '#504d58'], 'slate', ['#7b7884', '#5b5964'], ['#574b48', '#393130'], ['#5a6796', '#7d4b76']),
  ash: s(['#85766d', '#927260', '#6e625d'], 'brick', ['#6f564b', '#52413a'], 'slate', ['#5a5453', '#844a3a', '#60504a'], 'metal', ['#7a7370', '#575352'], ['#675341', '#42352f'], ['#96703a', '#a0401f']),
};

/** Colours of the kit by what they stand for. */
const WALLS: Readonly<Record<string, 0 | 1 | 2>> = { [PLASTER]: 0, '#a89b80': 0, '#97947a': 0, '#90926f': 0, [PLASTER_WARM]: 1, '#8e7d62': 1, '#715d46': 2, '#655745': 2, '#6b5a46': 2, '#8b8271': 0, '#5d4c3a': 2, '#4a463e': 2,
  // The houses of towns and villages (kit/town).
  '#978c74': 0, '#a0957d': 0, '#a59a86': 0, '#8f8069': 0, '#8d826b': 0, '#8b7a62': 1, '#877a62': 1, '#948567': 1, '#8a7d66': 1, '#7f735c': 1, '#7c725e': 1, '#80745c': 2 };
const ROOFS: Readonly<Record<string, 0 | 1 | 2>> = { '#33474b': 0, '#3e4146': 0, '#3c4a48': 0, '#583a37': 1, '#593933': 1, '#533235': 1, '#583f30': 2, '#4a4138': 2, '#3f3a36': 0, '#383a52': 0, '#3f454b': 0, '#5c3733': 1, '#8a4636': 1, '#4f4034': 2, '#574c3e': 2, '#6b5f4c': 2, '#4d463c': 2, '#4f3a2e': 0, '#4a4540': 0, '#5a4030': 1, '#463a33': 2, '#4c443d': 0, '#54443a': 1 };
const STONES: Readonly<Record<string, 0 | 1>> = { [PAL.stone]: 0, [PAL.stoneShade]: 1, '#80786a': 0, '#615a4e': 1, '#857c6b': 0, '#645c50': 1, '#877e6d': 0, '#655e51': 1, '#7b7363': 0, '#5b554a': 1, '#746c5c': 0, '#565046': 1, '#807767': 0, '#7d7566': 0, '#5e574c': 1, '#7a7364': 0, '#5d574c': 1, '#7d7666': 0, '#5c564b': 1, '#8a8272': 0, '#6c6558': 1, '#857d6d': 0, '#665f53': 1, '#544e45': 1, '#5a544a': 1, '#6d6658': 0, '#776f61': 0, '#777062': 0, '#524e50': 1, '#6f6a66': 0, '#7f786a': 0, '#686153': 1, '#8b8373': 0, '#787060': 1, '#8b8475': 0, '#7f7869': 0, '#696253': 1, '#6f685b': 0 };
const WOODS: Readonly<Record<string, 0 | 1>> = { [PAL.wood]: 0, [PAL.woodDark]: 1, '#7e6546': 0, '#5a4c3c': 0, '#8a7354': 0, '#7d6748': 0, '#48372a': 1, '#4a3d30': 1, '#30241e': 1, '#3d3027': 1, '#47362b': 1, '#4e4433': 1, '#503e30': 1, '#544029': 1 };

/** What a colour of the kit becomes there. */
export const dyed = (st: Style) => (hex: string): string => {
    const w = WALLS[hex], r = ROOFS[hex], q = STONES[hex], t = WOODS[hex];
    if (w !== undefined) return st.wall[w];
    if (hex === THATCH || hex === '#8a7446') return st.thatch[0];
    if (hex === THATCH_DARK) return st.thatch[1];
    if (r !== undefined) return st.roof[r];
    if (q !== undefined) return st.stone[q];
    if (t !== undefined) return st.timber[t];
    if (st.cloth) { if (hex === PAL.teal || hex === PAL.tealDark) return st.cloth[0]; if (hex === PAL.crimson || hex === PAL.crimsonDark) return st.cloth[1]; }
    return hex;
  };
export function restyle(prop: Prop, st: Style): Prop {
  const swap = dyed(st), roofs = ROOFING[st.id ?? ''];
  return prop.map(({ poly, paint }) => {
    const { c, surf } = paint, next: Paint = { ...paint, people: st, c: typeof c === 'string' ? swap(c) : (f) => swap(c(f)) };
    if (surf === 'plaster') next.surf = st.wallSurf; else if (surf === 'thatch') { next.surf = st.thatchSurf; next.laid = roofs?.[0]; } else if (surf === 'slate') { next.surf = st.roofSurf; next.laid = roofs?.[1]; }
    return part(poly, next);
  });
}

const OWN: Readonly<Partial<Record<RegionId, StyleId>>> = { hollowdown: 'down', elderwood: 'wood', dawnreach: 'crown', palewaste: 'ice', stormcrown: 'storm', wyrmspine: 'drake', riven: 'rift' };
/** How the towns of this country look. */
export const styleOf = (r: RegionId): StyleId => { const own = OWN[r], c = cultureOf(r).id; return own ?? (c === 'vale' ? 'down' : c); };
