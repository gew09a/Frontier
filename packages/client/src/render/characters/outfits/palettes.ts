import { mixTone, PAL } from '../../materials/palette.ts';
import type { Paint } from '../../materials/geo/index.ts';
import { PALETTES } from './contract.ts';

/**
 * An item's palette names four colours and perhaps a light (shared/src/items/looks.ts). Clothes
 * need a few more, and they have to go together: they are mixed from those here. Styles name the
 * role, never a colour.
 */
export interface Palette {
  name: string;
  /** The big cloth or hide, and its folds. */
  main: string; dark: string;
  /** The other cloth: linings, sashes, tabards. */
  alt: string; altDark: string;
  /** Plates and rings, and the same in the shade. */
  metal: string; metalDark: string;
  /** Edges, buckles, embroidery. */
  trim: string; trimDark: string;
  /** Straps, belts, soles. */
  hide: string; hideDark: string;
  /** Linen, bone, horn, feathers. */
  pale: string; fur: string;
  /** Stones and runes. `lit` ones shine by themselves. */
  gem: string; lit: boolean;
}

const NIGHT = '#1d1524', HIDE = '#7a4c30', HIDE_DARK = '#46301f';
/** What the three classes wore before there was any gear. Kept as they were: people like them. */
const HEROES: Record<string, Omit<Palette, 'name'>> = {
  hero_crimson: { main: PAL.crimson, dark: PAL.crimsonDark, alt: PAL.cream, altDark: PAL.creamShade, metal: PAL.steel, metalDark: PAL.steelDark, trim: PAL.brass, trimDark: PAL.brassDark, hide: PAL.leather, hideDark: PAL.leatherDark, pale: PAL.cream, fur: '#7c624c', gem: '#ffd98a', lit: false },
  hero_teal: { main: PAL.teal, dark: PAL.tealDark, alt: PAL.crimson, altDark: PAL.crimsonDark, metal: PAL.steel, metalDark: PAL.steelDark, trim: PAL.brass, trimDark: PAL.brassDark, hide: PAL.leather, hideDark: PAL.leatherDark, pale: PAL.cream, fur: '#a59a86', gem: '#6fe0d2', lit: false },
  hero_moss: { main: PAL.moss, dark: PAL.mossDark, alt: PAL.teal, altDark: PAL.tealDark, metal: PAL.steel, metalDark: PAL.steelDark, trim: PAL.brass, trimDark: PAL.brassDark, hide: PAL.leather, hideDark: PAL.leatherDark, pale: PAL.creamShade, fur: '#83705a', gem: '#b4e05a', lit: false },
};

const cache = new Map<string, Palette>();
/** `fallback` has to be a known one. */
export function paletteOf(name: string, fallback = 'undyed'): Palette {
  let p = cache.get(name);
  if (p) return p;
  if (Object.hasOwn(HEROES, name)) p = { name, ...HEROES[name]! };
  else if (Object.hasOwn(PALETTES, name)) {
    const { main, second, trim, metal, glow } = PALETTES[name]!;
    p = {
      name, main, dark: mixTone(main, NIGHT, 0.36), alt: second, altDark: mixTone(second, NIGHT, 0.32), metal, metalDark: mixTone(metal, '#241f2c', 0.42), trim, trimDark: mixTone(trim, '#3a2418', 0.42),
      hide: mixTone(HIDE, second, 0.42), hideDark: mixTone(HIDE_DARK, second, 0.34), pale: mixTone(trim, PAL.cream, 0.62), fur: mixTone(mixTone(main, second, 0.5), '#a38d72', 0.46), gem: glow ?? mixTone(trim, '#ffffff', 0.18), lit: glow !== undefined,
    };
  } else return paletteOf(fallback);
  cache.set(name, p);
  return p;
}

/** How each stuff takes the light. Colours vary per facet: cloth a little, hide more, polished plate hardly. */
type More = Partial<Paint>;
export const cloth_ = (c: Paint['c'], o: More = {}): Paint => ({ c, v: 0.055, ...o });
export const plate_ = (c: Paint['c'], o: More = {}): Paint => ({ c, v: 0.05, top: 0.17, ...o });
export const trim_ = (c: Paint['c'], o: More = {}): Paint => ({ c, v: 0.05, top: 0.2, ...o });
export const hide_ = (c: Paint['c'], o: More = {}): Paint => ({ c, v: 0.07, ...o });
export const fur_ = (c: Paint['c'], o: More = {}): Paint => ({ c, v: 0.12, top: 0.2, ...o });
/** Lit from within if the palette has a light in it, a cut stone if not. */
export const gem_ = (p: Palette, glow = 0.85, o: More = {}): Paint => ({ c: p.gem, glow: p.lit ? glow : 0.28, v: 0.1, line: p.lit ? 0.35 : 0.7, ...o });
/** Runes, seams, veins: nothing without a light but a stitched line. */
export const rune_ = (p: Palette, glow = 0.9): Paint => ({ c: p.lit ? p.gem : p.trim, glow: p.lit ? glow : 0, v: 0.04, line: p.lit ? 0 : 0.35, top: p.lit ? 0 : 0.15 });
export const mix = mixTone;
