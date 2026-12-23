import type { CultureId } from '@frontier/shared/settlements';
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
}
const s = (wall: Style['wall'], wallSurf: Surface, thatch: Style['thatch'], thatchSurf: Surface, roof: Style['roof'], roofSurf: Surface, stone: Style['stone'], timber: Style['timber'], cloth?: Style['cloth']): Style => ({ wall, wallSurf, thatch, thatchSurf, roof, roofSurf, stone, timber, ...(cloth ? { cloth } : {}) });

export const STYLES: Readonly<Record<Exclude<CultureId, 'vale'>, Style>> = {
  marsh: s(['#77705c', '#665d4a', '#4f4a3c'], 'timber', ['#7d7450', '#5b5538'], 'thatch', ['#5d5a42', '#665b3f', '#565138'], 'thatch', ['#605b4d', '#474339'], ['#5b5140', '#3a342a'], ['#46584c', '#74583a']),
  coast: s(['#aeaa9c', '#97958a', '#7f8076'], 'plaster', ['#5b5f5c', '#444846'], 'slate', ['#3f4a50', '#4a5156', '#464b4b'], 'slate', ['#737472', '#54575a'], ['#6a6256', '#443e36'], ['#38566a', '#7c4038']),
  highland: s(['#857d6d', '#766d5e', '#665e51'], 'brick', ['#5f6238', '#474a2c'], 'turf', ['#4b4a45', '#565047', '#454340'], 'slate', ['#79715f', '#585247'], ['#574838', '#382d23'], ['#3f5a4a', '#7a3a30']),
  steppe: s(['#9b8763', '#86704e', '#6f5c42'], 'timber', ['#a08a5a', '#77643f'], 'thatch', ['#7b4632', '#8a5a34', '#6a5236'], 'cloth', ['#8a7a5e', '#685b46'], ['#7a5638', '#4d3423'], ['#2f6470', '#9a4a2c']),
  jungle: s(['#8e7e58', '#7b6b49', '#66583d'], 'timber', ['#6f6a3e', '#4f4c2d'], 'thatch', ['#5f6038', '#6b5f3a', '#55552f'], 'thatch', ['#6c7060', '#4d5447'], ['#6d5638', '#443524'], ['#2f6a5c', '#a0562e']),
  desert: s(['#b89a6e', '#a88659', '#96764e'], 'plaster', ['#a8875a', '#86683f'], 'plaster', ['#a4835a', '#9b6f4a', '#8d7049'], 'plaster', ['#ae9368', '#8a7250'], ['#74573a', '#4c3826'], ['#2c6272', '#a4482c']),
  north: s(['#5c4937', '#4e3e30', '#433529'], 'timber', ['#5a5e3a', '#43462c'], 'turf', ['#3d3a36', '#4a3630', '#403a33'], 'slate', ['#6e6c66', '#4e4d4a'], ['#4d3a2a', '#30241b'], ['#33505c', '#7a2f2a']),
  gloom: s(['#5d5a5c', '#524e50', '#454246'], 'plaster', ['#38363c', '#28272c'], 'slate', ['#2c2f38', '#3b2d38', '#2f2d30'], 'slate', ['#58565a', '#3f3e43'], ['#3c3432', '#25201f'], ['#3f4a6a', '#5a3352']),
  ash: s(['#4e4744', '#5b4a42', '#3f3a39'], 'brick', ['#4a3a34', '#352b28'], 'slate', ['#332f31', '#54332a', '#3a3230'], 'metal', ['#4b4648', '#343135'], ['#4a3b33', '#2c2422'], ['#7a5a2c', '#8a3018']),
};

/** Colours of the kit by what they stand for. */
const WALLS: Readonly<Record<string, 0 | 1 | 2>> = { [PLASTER]: 0, '#a89b80': 0, '#97947a': 0, '#90926f': 0, [PLASTER_WARM]: 1, '#8e7d62': 1, '#715d46': 2, '#655745': 2, '#6b5a46': 2, '#5d4c3a': 2, '#4a463e': 2 };
const ROOFS: Readonly<Record<string, 0 | 1 | 2>> = { '#33474b': 0, '#3e4146': 0, '#3c4a48': 0, '#583a37': 1, '#593933': 1, '#533235': 1, '#583f30': 2, '#4a4138': 2, '#3f3a36': 0 };
const STONES: Readonly<Record<string, 0 | 1>> = { [PAL.stone]: 0, [PAL.stoneShade]: 1, '#80786a': 0, '#615a4e': 1, '#857c6b': 0, '#645c50': 1, '#877e6d': 0, '#655e51': 1, '#7b7363': 0, '#5b554a': 1, '#746c5c': 0, '#565046': 1, '#807767': 0, '#7d7566': 0, '#5e574c': 1, '#7a7364': 0, '#5d574c': 1, '#7d7666': 0, '#5c564b': 1, '#8a8272': 0, '#6c6558': 1, '#857d6d': 0, '#665f53': 1 };
const WOODS: Readonly<Record<string, 0 | 1>> = { [PAL.wood]: 0, [PAL.woodDark]: 1 };

export function restyle(prop: Prop, st: Style): Prop {
  const swap = (hex: string): string => {
    const w = WALLS[hex], r = ROOFS[hex], q = STONES[hex], t = WOODS[hex];
    if (w !== undefined) return st.wall[w];
    if (hex === THATCH) return st.thatch[0];
    if (hex === THATCH_DARK) return st.thatch[1];
    if (r !== undefined) return st.roof[r];
    if (q !== undefined) return st.stone[q];
    if (t !== undefined) return st.timber[t];
    if (st.cloth) { if (hex === PAL.teal || hex === PAL.tealDark) return st.cloth[0]; if (hex === PAL.crimson || hex === PAL.crimsonDark) return st.cloth[1]; }
    return hex;
  };
  return prop.map(({ poly, paint }) => {
    const { c, surf } = paint, next: Paint = { ...paint, c: typeof c === 'string' ? swap(c) : (f) => swap(c(f)) };
    if (surf === 'plaster') next.surf = st.wallSurf; else if (surf === 'thatch') next.surf = st.thatchSurf; else if (surf === 'slate') next.surf = st.roofSurf;
    return part(poly, next);
  });
}
