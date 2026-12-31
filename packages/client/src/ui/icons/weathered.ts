import { AT_HOME } from '@frontier/shared';
import { INK } from './draw.ts';

/**
 * The same drawings, as things of The Crossing: worn, dark, lit from one side. Works on the finished drawing, so every icon there is gets it and none
 * of them has to know: thick ink becomes a thin dark edge, candy colours become iron, leather, bone, brass and dried blood, every piece gets a
 * light and a dark side, a hammered surface and a shadow, and the bright triangles behind it become one dark, stained ground.
 * `?icons=old` shows them as they were. The first world keeps its own.
 */
const asked = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('icons');
export const WEATHERED = asked === 'old' ? false : asked === 'new' || !AT_HOME;

type Lch = [l: number, c: number, h: number];
const lin = (v: number): number => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), gam = (v: number): number => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
/** OKLCH: there "half as colourful" looks half as colourful, whatever the colour. */
function lchOf(hex: string): Lch {
  const [r, g, b] = [1, 3, 5].map((i) => lin(parseInt(hex.slice(i, i + 2), 16) / 255)) as [number, number, number];
  const l = Math.cbrt(0.4122 * r + 0.5363 * g + 0.0515 * b), m = Math.cbrt(0.2119 * r + 0.6807 * g + 0.1074 * b), s = Math.cbrt(0.0883 * r + 0.2817 * g + 0.63 * b);
  const a = 1.978 * l - 2.4286 * m + 0.4506 * s, e = 0.026 * l + 0.7828 * m - 0.8087 * s;
  return [0.2105 * l + 0.7936 * m - 0.0041 * s, Math.hypot(a, e), ((Math.atan2(e, a) * 180) / Math.PI + 360) % 360];
}
function hexOf([L, C, H]: Lch): string {
  const a = C * Math.cos((H * Math.PI) / 180), b = C * Math.sin((H * Math.PI) / 180);
  const l = (L + 0.3963 * a + 0.2158 * b) ** 3, m = (L - 0.1056 * a - 0.0639 * b) ** 3, s = (L - 0.0895 * a - 1.2915 * b) ** 3;
  return `#${[4.0767 * l - 3.3077 * m + 0.231 * s, -1.2685 * l + 2.6098 * m - 0.3413 * s, -0.0042 * l - 0.7034 * m + 1.7076 * s].map((v) => Math.round(Math.min(1, Math.max(0, gam(Math.max(0, v)))) * 255).toString(16).padStart(2, '0')).join('')}`;
}
const hexes = /#[0-9a-f]{6}\b/gi;
/** Fire, and light that is made: these keep their strength. */
const burns = ([l, c, h]: Lch): boolean => (c > 0.135 && l > 0.6 && h > 28 && h < 106) || (c > 0.1 && l > 0.55 && h > 285 && h < 335);
const pale = ([l, c]: Lch): boolean => l > 0.93 && c < 0.09;

/** What a colour of the old drawings is made of now. */
function worn([l, c, h]: Lch): Lch {
  if (l < 0.3) return [l * 0.8, c * 0.5, h];
  if (c < 0.035 && !(h > 60 && h < 112)) return [l * 0.7, Math.min(c, 0.014), 235]; // Steel, and stone.
  if (h > 60 && h < 112) return [l * (l > 0.93 ? 0.84 : 0.79), c * 0.6, 74 + (h - 86) * 0.3]; // Gold and cream: brass and bone.
  if (h >= 112 && h < 165) return [l * 0.7, c * 0.52, 122]; // Green: moss.
  if (h < 45 || h > 345) return [l * 0.78, c * 0.72, 27]; // Red: dried blood.
  return [l * 0.82, c * 0.58, h];
}
const glowing = ([l, c, h]: Lch): Lch => [l * 0.95, c * 0.92, h > 60 && h < 106 ? h - 8 : h];
const shade = ([l, c, h]: Lch, k: number): Lch => [Math.min(0.97, l * k), c * (k > 1 ? 0.9 : 1.05), h];

/** The pieces of a drawing that lie on the top, in their order. */
function pieces(art: string): string[] {
  const out: string[] = [], tag = /<(\/?)([a-zA-Z]+)[^>]*?(\/?)>/g;
  let depth = 0, from = 0;
  for (let m = tag.exec(art); m; m = tag.exec(art)) {
    if (m[1]) depth--; else if (!m[3]) depth++;
    if (depth === 0) { out.push(art.slice(from, tag.lastIndex)); from = tag.lastIndex; }
  }
  return out;
}
const OUTLINE = `<g fill="${INK}" stroke="${INK}" stroke-width="`;
/** Ink of so much, all told: just enough to part two things that lie on each other. */
const EDGE = 1.9;
const GROUND = /^<path fill="(#[0-9a-f]{6})" d="M0 0h64v64H0z"\/><path fill="#[0-9a-f]{6}" d="M0 0h50L0 34z"\/><path fill="#[0-9a-f]{6}" d="M64 18v46H22z"\/>/i;
/** Every outline in it, whatever lies inside of one, made anew. */
function outlines(s: string, anew: (inner: string) => string): string {
  let out = '', at = 0;
  for (let i = s.indexOf(OUTLINE); i >= 0; i = s.indexOf(OUTLINE, at)) {
    const open = s.indexOf('>', i) + 1, tag = /<\/?g\b[^>]*>/g; tag.lastIndex = open;
    let depth = 1, end = open, m: RegExpExecArray | null = null;
    while (depth > 0 && (m = tag.exec(s))) { depth += m[0][1] === '/' ? -1 : 1; end = m.index; }
    out += s.slice(at, i) + anew(s.slice(open, end)); at = end + 4;
  }
  return out + s.slice(at);
}
const thinner = (s: string): string => outlines(s, (inner) => `<g fill="#0c0a0b" stroke="#0c0a0b" stroke-width="${EDGE}" stroke-linejoin="round" stroke-linecap="round">${inner.replace(/ stroke-width="([\d.]+)"/g, (_m, v: string) => ` stroke-width="${Math.max(0.5, Number(v) - 6 + EDGE).toFixed(1)}"`)}</g>`);

const F = 'x="-.3" y="-.3" width="1.6" height="1.6" color-interpolation-filters="sRGB"', MOVED = 'xChannelSelector="R" yChannelSelector="G" result="g"';
const shadow = '<feGaussianBlur in="g" stdDeviation="2.2"/><feOffset dx="1.8" dy="2.6"/><feColorMatrix values="0 0 0 0 .02 0 0 0 0 .015 0 0 0 0 .015 0 0 0 .95 0" result="d"/><feMerge><feMergeNode in="d"/><feMergeNode in="c"/></feMerge>';
/** `solid`: leather, wood, bone, cloth, with dirt in it. `steel`: smoother, harder, streaked, with a little rust. `ice`: steel that does not rust. `fire`: light that is made, no surface, but torn, and it shines on what is behind it. `haze`: dust, smoke, the wake of a blow. `sign`: what has to be seen at once, on a map or over a head: clean and bright. */
export type Stuff = 'solid' | 'steel' | 'ice' | 'fire' | 'haze' | 'sign';
const surface = (seed: number, id: string, grain: string, torn: number, rough: number, deep: number, sun: string, gloss: string, dirt?: string): string => `<filter id="${id}" ${F}><feTurbulence type="fractalNoise" baseFrequency="${grain}" numOctaves="3" seed="${seed}" result="n"/>`
  + `<feDisplacementMap in="SourceGraphic" in2="n" scale="${torn}" ${MOVED}/><feGaussianBlur in="g" stdDeviation="1.3" result="b"/><feComposite in="b" in2="n" operator="arithmetic" k2="1" k3="${rough}" result="h"/>`
  + `<feDiffuseLighting in="h" surfaceScale="${deep}" diffuseConstant="1.2" lighting-color="${sun}" result="l"><feDistantLight azimuth="232" elevation="52"/></feDiffuseLighting><feComposite in="g" in2="l" operator="arithmetic" k1="1.3" k2=".07" result="c"/>${gloss}`
  + (dirt ? `<feTurbulence type="fractalNoise" baseFrequency=".075 .1" numOctaves="4" seed="${seed + 7}"/><feColorMatrix values="${dirt} 0 1.8 0 0 -.9" result="t"/><feMerge result="c"><feMergeNode in="c"/><feMergeNode in="t"/></feMerge>` : '') + `<feComposite in="c" in2="g" operator="in" result="c"/>${shadow}</filter>`;
const gleam = (k: number): string => `<feSpecularLighting in="h" surfaceScale="4" specularConstant=".5" specularExponent="16" lighting-color="#dfe8ee" result="p"><feDistantLight azimuth="232" elevation="46"/></feSpecularLighting><feComposite in="c" in2="p" operator="arithmetic" k2="1" k3="${k}" result="c"/>`;
const FILTERS: Readonly<Record<Stuff, (seed: number) => string>> = {
  solid: (n) => surface(n, 'solid', '.16 .24', 1.1, 0.5, 3.8, '#fff0da', '', '0 0 0 0 .1 0 0 0 0 .065 0 0 0 0 .04'),
  steel: (n) => surface(n, 'steel', '.05 .42', 0.6, 0.34, 4.4, '#f3f4f2', gleam(0.32), '0 0 0 0 .2 0 0 0 0 .115 0 0 0 0 .065'),
  ice: (n) => surface(n, 'ice', '.09 .16', 0.8, 0.5, 4.4, '#eaf4fa', gleam(0.5)),
  sign: (n) => surface(n, 'sign', '.16 .24', 0.4, 0.3, 3.2, '#fff8ea', ''),
  fire: (n) => `<filter id="fire" ${F}><feTurbulence type="fractalNoise" baseFrequency=".07" numOctaves="3" seed="${n}" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="7" ${MOVED}/><feGaussianBlur in="g" stdDeviation=".7" result="c"/><feGaussianBlur in="g" stdDeviation="4" result="o"/><feMerge><feMergeNode in="o"/><feMergeNode in="c"/></feMerge></filter>`,
  haze: (n) => `<filter id="haze" ${F}><feTurbulence type="fractalNoise" baseFrequency=".09 .13" numOctaves="4" seed="${n}" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="9" ${MOVED}/><feGaussianBlur in="g" stdDeviation="1" result="c"/><feColorMatrix in="n" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 2.6 0 0 -.5" result="m"/><feComposite in="c" in2="m" operator="in"/></filter>`,
};

/** A drawing made for this look from the start: what it lies on, if anything, and its layers from the back to the front. Colours are taken as they are. */
export interface Made { readonly base?: string; readonly layers: readonly (readonly [Stuff, string])[] }
const wearing = (s: string, to: (c: Lch) => Lch, defs: string[], made: Map<string, string>, flat: boolean): string => s.replace(/ (fill|stroke)="(#[0-9a-f]{6})"/gi, (_m, what: string, hex: string) => {
  const c = lchOf(hex), now = to(c);
  if (what === 'stroke' || flat || c[0] < 0.25) return ` ${what}="${hexOf(now)}"`;
  let id = made.get(hex);
  if (!id) { made.set(hex, (id = `c${made.size}`)); defs.push(`<linearGradient id="${id}" x1=".1" y1="0" x2=".8" y2="1"><stop stop-color="${hexOf(shade(now, 1.14))}"/><stop offset=".55" stop-color="${hexOf(now)}"/><stop offset="1" stop-color="${hexOf(shade(now, 0.62))}"/></linearGradient>`); }
  return ` fill="url(#${id})"`;
});
export function forged({ base, layers }: Made, seed: number, to: (c: Lch, stuff: Stuff) => Lch = (c) => c): string {
  const defs: string[] = [], made = new Map<string, string>();
  let back = '';
  if (base) {
    const [, c, h] = lchOf(base), of = (l: number, k: number): string => hexOf([l, Math.min(0.1, c) * k, h]);
    defs.push(`<radialGradient id="b" cx=".42" cy=".38" r=".78"><stop stop-color="${of(0.52, 0.95)}"/><stop offset=".5" stop-color="${of(0.36, 0.85)}"/><stop offset="1" stop-color="${of(0.17, 0.55)}"/></radialGradient>`,
      `<filter id="t" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".045 .075" numOctaves="4" seed="${seed}"/><feColorMatrix values="0 0 0 0 .02 0 0 0 0 .015 0 0 0 0 .015 1.9 0 0 0 -.72"/></filter>`);
    back = '<path fill="url(#b)" d="M0 0h64v64H0z"/><path filter="url(#t)" d="M0 0h64v64H0z"/>';
  }
  const body = layers.map(([stuff, d]) => `<g filter="url(#${stuff})">${wearing(d, (c) => to(c, stuff), defs, made, stuff === 'fire' || stuff === 'haze')}</g>`).join('');
  for (const stuff of new Set(layers.map((l) => l[0]))) defs.push(FILTERS[stuff](seed));
  return `<defs>${defs.join('')}</defs>${back}${body}`;
}

/** What the layer of an old drawing is made of, by its colours. */
function stuffOf(layer: string, sign: boolean): Stuff {
  const all = (layer.match(hexes) ?? []).map((x) => x.toLowerCase()).filter((x) => x !== INK), of = all.map(lchOf);
  if (all.every((x) => x === '#fff3d2' || x === '#ffb98a')) return sign ? 'solid' : 'haze'; // The stars and streaks of a comic.
  if (of.some(burns) && of.every((c) => burns(c) || pale(c))) return sign ? 'sign' : 'fire';
  if (of.some(([l, c, h]) => c > 0.018 && l > 0.85 && h > 195 && h < 260)) return 'ice';
  return of.some(([l, c]) => c < 0.03 && l > 0.6 && l < 0.97) ? 'steel' : 'solid';
}
/** The same stains for the same picture, wherever it is shown. */
export const seedOf = (art: string): number => { let n = 7; for (let i = 0; i < art.length; i += 5) n = (n * 31 + art.charCodeAt(i)) % 9973; return (n % 89) + 1; };
/** One drawing of the old kind, weathered. `sign`: a mark and not a scene, so gold in it is no fire and a pale stroke no dust. */
export function weathered(art: string, sign = false, seed = seedOf(art)): string {
  const g = GROUND.exec(art), old: string[] = [];
  // A layer begins with everything that had an outline of its own; what is painted onto it afterwards belongs to it.
  for (const s of pieces(g ? art.slice(g[0].length) : art)) { if (old.length === 0 || (s.includes(OUTLINE) && !bare(old.at(-1)!))) old.push(s); else old[old.length - 1] += s; }
  return forged({ ...(g ? { base: g[1]! } : {}), layers: old.map((s) => { const stuff = stuffOf(s, sign); return [stuff, stuff === 'fire' || stuff === 'haze' ? outlines(s, () => '') : thinner(s)] as const; }) }, seed, (c, stuff) => (stuff === 'fire' || stuff === 'sign' ? glowing(c) : worn(c)));
}
/** The outline has been drawn, what it belongs to has not. */
const bare = (layer: string): boolean => layer.startsWith(OUTLINE) && pieces(layer).length === 1;
