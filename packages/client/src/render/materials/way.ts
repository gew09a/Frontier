import * as THREE from 'three';

/**
 * Four ways to a world that is not a toy, to be held against each other and against today's (`?look=l|s|h|p`): only colour and light,
 * sober, harsh, painted. A way is more than numbers for a shader: it says how things are built and what grows, so it is chosen when
 * the page is opened. To mix: `?look=s&built=p&grown=h` has the light of the one, the houses of the other, the trees of the third.
 */
export type Way = 'today' | 'light' | 'sober' | 'harsh' | 'paint';
const WAYS: Readonly<Record<string, Way>> = { l: 'light', s: 'sober', h: 'harsh', p: 'paint', f: 'today' };
const asked = (k: string): Way | null => (typeof location === 'undefined' ? null : WAYS[new URLSearchParams(location.search).get(k) ?? ''] ?? null);
/** Light, air and palette. */
export const WAY: Way = asked('look') ?? 'today';
/** How things are built, and how things grow. `light` keeps today's shapes. */
export const BUILT: Way = asked('built') ?? WAY;
export const GROWN: Way = asked('grown') ?? WAY;
export const OTHER = WAY !== 'today';
/** Shapes other than today's. */
export const BUILDS = BUILT !== 'today' && BUILT !== 'light';
export const GROWS = GROWN !== 'today' && GROWN !== 'light';
/** One of three, by the way things are built (or grown): for numbers in the kit. */
export const byBuilt = <T>(sober: T, harsh: T, paint: T): T => (BUILT === 'harsh' ? harsh : BUILT === 'paint' ? paint : sober);
export const byGrown = <T>(sober: T, harsh: T, paint: T): T => (GROWN === 'harsh' ? harsh : GROWN === 'paint' ? paint : sober);

/** Glass that is dark by day and lit by night. More than 3: a window, and behind the point its dice: not everybody has a candle. 4.5: a lamp that somebody lights at dusk. */
export const PANE = 3, LAMP = 4.5;

type Stuff = 'timber' | 'bark' | 'plaster' | 'slate' | 'thatch' | 'stone' | 'cloth' | 'leaf' | 'earth' | 'metal' | 'rest';
/** Towards which colour, how far, how full it stays, how light it stays. */
type Drift = readonly [to: string, much: number, full: number, light: number];
const TONES: Readonly<Record<Exclude<Way, 'today'>, Readonly<Record<Stuff, Drift>>>> = {
  light: { timber: ['#5f5447', 0.34, 0.72, 1], bark: ['#5b5348', 0.25, 0.75, 1], plaster: ['#aaa292', 0.35, 0.66, 1], slate: ['#524f4a', 0.34, 0.6, 0.94], thatch: ['#736957', 0.35, 0.7, 0.96], stone: ['#7d786c', 0.35, 0.65, 1], cloth: ['#857d6b', 0.25, 0.62, 0.95], leaf: ['#525d3a', 0.32, 0.74, 0.9], earth: ['#5f5546', 0.25, 0.75, 0.95], metal: ['#55534f', 0.3, 0.6, 0.92], rest: ['#8a8170', 0.22, 0.68, 0.95] },
  sober: { timber: ['#73695a', 0.46, 0.55, 1.02], bark: ['#5f594e', 0.4, 0.55, 1], plaster: ['#b5ae9f', 0.5, 0.5, 1.03], slate: ['#5a5750', 0.5, 0.45, 0.98], thatch: ['#746c5d', 0.55, 0.55, 0.95], stone: ['#7e7a6f', 0.45, 0.55, 1], cloth: ['#8b8472', 0.38, 0.48, 0.94], leaf: ['#4f5a39', 0.42, 0.66, 0.86], earth: ['#5a5143', 0.35, 0.65, 0.92], metal: ['#4f4d49', 0.4, 0.45, 0.88], rest: ['#867e6e', 0.32, 0.55, 0.92] },
  harsh: { timber: ['#3f3932', 0.5, 0.45, 0.88], bark: ['#38332d', 0.5, 0.45, 0.8], plaster: ['#85806f', 0.55, 0.4, 0.8], slate: ['#33363a', 0.62, 0.32, 0.8], thatch: ['#4e4a3f', 0.6, 0.45, 0.8], stone: ['#5f5d58', 0.55, 0.32, 0.82], cloth: ['#575248', 0.45, 0.42, 0.72], leaf: ['#3a4030', 0.55, 0.45, 0.7], earth: ['#3d362d', 0.45, 0.55, 0.78], metal: ['#383736', 0.45, 0.35, 0.78], rest: ['#5c564c', 0.38, 0.45, 0.78] },
  paint: { timber: ['#574330', 0.36, 0.86, 1], bark: ['#54463a', 0.3, 0.8, 0.95], plaster: ['#c0b092', 0.45, 0.85, 1.05], slate: ['#55504c', 0.22, 0.84, 1.06], thatch: ['#8c7750', 0.35, 0.9, 1.02], stone: ['#8c8574', 0.35, 0.82, 1.02], cloth: ['#8a7a60', 0.12, 0.82, 0.98], leaf: ['#4a5c33', 0.34, 0.86, 0.88], earth: ['#63523d', 0.25, 0.85, 0.95], metal: ['#57534e', 0.25, 0.7, 0.95], rest: ['#8f826c', 0.18, 0.8, 0.97] },
};
const STUFF: Readonly<Record<string, Stuff>> = { timber: 'timber', bark: 'bark', plaster: 'plaster', slate: 'slate', thatch: 'thatch', stone: 'stone', brick: 'stone', redrock: 'stone', scree: 'stone', cobble: 'stone', cloth: 'cloth', leaf: 'leaf', turf: 'leaf', moss: 'leaf', earth: 'earth', mud: 'earth', metal: 'metal' };
const to = new THREE.Color(), hsl = { h: 0, s: 0, l: 0 };
/** What a way makes of a colour, by what it is painted on. Changes `c`. */
export function drifted(c: THREE.Color, surf: string): THREE.Color {
  // White is painted by whoever plants it (env/kit/sward.ts).
  if (!OTHER || c.r + c.g + c.b > 2.2) return c;
  const stuff = STUFF[surf] ?? 'rest', way: Way = stuff === 'leaf' || stuff === 'bark' ? (GROWN === 'today' ? WAY : GROWN) : BUILT === 'today' ? WAY : BUILT, [hex, much, full, light] = TONES[way === 'today' ? 'light' : way][stuff];
  c.getHSL(hsl, THREE.SRGBColorSpace);
  c.setHSL(hsl.h, hsl.s * full, Math.min(0.97, hsl.l * light), THREE.SRGBColorSpace);
  // Greys and browns run together; what was very pale or very dark keeps some of that.
  return c.lerp(to.set(hex), much);
}
/** The ground, corner by corner: towards, how far, how full, how light. */
const LAND: Readonly<Record<Exclude<Way, 'today'>, Drift>> = { light: ['#75704f', 0.2, 0.72, 0.9], sober: ['#6c6950', 0.3, 0.62, 0.84], harsh: ['#4d4a3b', 0.42, 0.45, 0.66], paint: ['#6b6b42', 0.24, 0.86, 0.88] };
export function landTone(c: THREE.Color): THREE.Color {
  if (!OTHER) return c;
  const [hex, much, full, light] = LAND[GROWN === 'today' ? (WAY as Exclude<Way, 'today'>) : GROWN];
  c.getHSL(hsl, THREE.SRGBColorSpace);
  return c.setHSL(hsl.h, hsl.s * full, hsl.l * light, THREE.SRGBColorSpace).lerp(to.set(hex), much);
}
/** How many of today's flowers are left, and how broad a blade of grass is. */
export const FLOWERS = { today: 1, light: 0.6, sober: 0.35, harsh: 0.06, paint: 0.5 }[GROWN], BLADE = { today: 1, light: 1, sober: 0.62, harsh: 0.6, paint: 0.85 }[GROWN];
