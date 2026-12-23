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

/** A palette named after a metal is one tone all over, and somebody dressed in one tone is a lump. Its second cloth is the one thing that is not. */
const SPICE: Readonly<Record<string, Partial<Palette>>> = {
  rust: { main: '#7d5a41', alt: '#93886a', fur: '#8a7658' }, iron: { main: '#5b5a5c', alt: '#7b4a37' }, steel: { main: '#44597c', alt: '#b3a78d', metal: '#8b939d', metalDark: '#4d5460', trim: '#d5dbe0', trimDark: '#8d97a3' }, bronze: { main: '#7a4a32', alt: '#3d5f58' }, blackiron: { main: '#37343f', alt: '#7a2f36' },
  silver: { main: '#48598a', alt: '#c9c0aa', metal: '#97a2b6', metalDark: '#555f75', trim: '#eef2f8', trimDark: '#a3aec2' }, gold: { main: '#7a2d38', alt: '#e4d3a8', metal: '#a87832', metalDark: '#61421f', trim: '#f3cf72', trimDark: '#b98a3a' }, verdigris: { alt: '#8a6a45' }, dawn: { alt: '#8b4650', metal: '#c2a870', metalDark: '#7b6442' }, soot: { alt: '#74493a' }, walnut: { alt: '#8f8464' }, slate: { alt: '#7d5a45' },
};
const cache = new Map<string, Palette>();
/** The studio light is strong: anything much brighter than old steel burns out and loses its facets. */
const tame = (hex: string, most: number): string => { const n = parseInt(hex.slice(1), 16), l = (0.3 * (n >> 16) + 0.55 * ((n >> 8) & 255) + 0.15 * (n & 255)) / 255; return l > most ? mixTone(hex, '#3b3742', Math.min(0.6, (l - most) / l * 1.25)) : hex; };
/** `fallback` has to be a known one. */
export function paletteOf(name: string, fallback = 'undyed'): Palette {
  let p = cache.get(name);
  if (p) return p;
  if (Object.hasOwn(HEROES, name)) p = { name, ...HEROES[name]! };
  else if (Object.hasOwn(PALETTES, name)) {
    const { second, trim, metal, glow } = PALETTES[name]!, spice = SPICE[name], main = spice?.main ?? PALETTES[name]!.main;
    p = {
      name, main, dark: mixTone(main, NIGHT, 0.36), alt: second, altDark: mixTone(second, NIGHT, 0.32), metal: tame(metal, 0.62), metalDark: mixTone(tame(metal, 0.62), '#241f2c', 0.5), trim, trimDark: mixTone(trim, '#3a2418', 0.42),
      hide: mixTone(HIDE, second, 0.42), hideDark: mixTone(HIDE_DARK, second, 0.34), pale: mixTone(trim, PAL.cream, 0.62), fur: mixTone(mixTone(main, second, 0.5), '#a38d72', 0.46), gem: glow ?? mixTone(trim, '#ffffff', 0.18), lit: glow !== undefined,
      ...spice, ...(spice?.alt ? { altDark: mixTone(spice.alt, NIGHT, 0.34) } : {}),
    };
  } else return paletteOf(fallback);
  cache.set(name, p);
  return p;
}

/** How far each colour of a piece leans toward the chest's. Trim and light stay what they are: by them one knows the piece. */
const LEAN: Readonly<Partial<Record<keyof Palette, number>>> = { main: 0.36, dark: 0.36, alt: 0.3, altDark: 0.3, metal: 0.42, metalDark: 0.42, hide: 0.5, hideDark: 0.5, fur: 0.3, trim: 0.15, trimDark: 0.15 };
/** Things found one by one never match. Worn together they are toned toward the biggest of them, so that somebody looks dressed and not like a flag. */
export function beside(own: Palette, lead: Palette): Palette {
  if (own.name === lead.name) return own;
  const name = `${own.name}~${lead.name}`;
  let p = cache.get(name);
  if (!p) {
    p = { ...own, name };
    for (const [k, by] of Object.entries(LEAN) as [Exclude<keyof Palette, 'name' | 'lit'>, number][]) p[k] = mixTone(own[k], lead[k], by);
    cache.set(name, p);
  }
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
