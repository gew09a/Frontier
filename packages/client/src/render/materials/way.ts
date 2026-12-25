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

/** Petals and berries keep a little more of themselves than leaves do, and are never pink enough for a sweet. */
type Stuff = 'timber' | 'bark' | 'plaster' | 'slate' | 'thatch' | 'stone' | 'cloth' | 'leaf' | 'earth' | 'metal' | 'rest';
/** Towards which colour, how far, how full it stays, how light it stays. */
type Drift = readonly [to: string, much: number, full: number, light: number];
const TONES: Readonly<Record<Exclude<Way, 'today'>, Readonly<Record<Stuff, Drift>>>> = {
  light: { timber: ['#64584a', 0.3, 0.78, 1.02], bark: ['#5b5348', 0.2, 0.8, 1], plaster: ['#b0a690', 0.3, 0.74, 1.02], slate: ['#574f47', 0.26, 0.72, 1], thatch: ['#7d7056', 0.25, 0.8, 1], stone: ['#827b6d', 0.3, 0.72, 1.02], cloth: ['#857d6b', 0.2, 0.7, 0.97], leaf: ['#55603a', 0.24, 0.82, 0.94], earth: ['#5f5546', 0.2, 0.8, 0.96], metal: ['#55534f', 0.3, 0.6, 0.95], rest: ['#8a8170', 0.2, 0.74, 0.96] },
  sober: { timber: ['#786c5b', 0.46, 0.62, 1.04], bark: ['#625a4d', 0.4, 0.62, 1.02], plaster: ['#beb49e', 0.5, 0.62, 1.05], slate: ['#625a4e', 0.44, 0.58, 1.04], thatch: ['#7b705a', 0.5, 0.66, 1], stone: ['#857e6f', 0.42, 0.64, 1.03], cloth: ['#8f866f', 0.35, 0.56, 0.98], leaf: ['#515e39', 0.4, 0.74, 0.92], earth: ['#5f5443', 0.32, 0.72, 0.95], metal: ['#4f4d49', 0.4, 0.45, 0.9], rest: ['#8a806c', 0.3, 0.62, 0.95] },
  harsh: { timber: ['#4a433b', 0.5, 0.5, 0.96], bark: ['#443e37', 0.5, 0.5, 0.9], plaster: ['#938c79', 0.52, 0.46, 0.92], slate: ['#3f4142', 0.58, 0.4, 0.92], thatch: ['#5b5546', 0.58, 0.5, 0.9], stone: ['#6b6861', 0.52, 0.4, 0.94], cloth: ['#625b4d', 0.42, 0.5, 0.82], leaf: ['#434a34', 0.5, 0.55, 0.82], earth: ['#463e33', 0.42, 0.6, 0.86], metal: ['#403e3c', 0.45, 0.4, 0.84], rest: ['#665f52', 0.36, 0.52, 0.86] },
  paint: { timber: ['#574330', 0.36, 0.86, 1], bark: ['#54463a', 0.3, 0.8, 0.95], plaster: ['#c4b290', 0.42, 0.88, 1.05], slate: ['#55504c', 0.18, 0.9, 1.08], thatch: ['#8f7850', 0.32, 0.92, 1.03], stone: ['#8f8672', 0.35, 0.86, 1.03], cloth: ['#8a7a60', 0.1, 0.86, 1], leaf: ['#4a5e32', 0.3, 0.9, 0.92], earth: ['#63523d', 0.22, 0.88, 0.96], metal: ['#57534e', 0.25, 0.7, 0.95], rest: ['#8f826c', 0.16, 0.84, 0.98] },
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
const LAND: Readonly<Record<Exclude<Way, 'today'>, Drift>> = { light: ['#75704f', 0.16, 0.8, 0.94], sober: ['#6c6950', 0.24, 0.72, 0.9], harsh: ['#57533f', 0.38, 0.54, 0.78], paint: ['#6b6b42', 0.2, 0.9, 0.92] };
export function landTone(c: THREE.Color): THREE.Color {
  if (!OTHER) return c;
  const [hex, much, full, light] = LAND[GROWN === 'today' ? (WAY as Exclude<Way, 'today'>) : GROWN];
  c.getHSL(hsl, THREE.SRGBColorSpace);
  return c.setHSL(hsl.h, hsl.s * full, hsl.l * light, THREE.SRGBColorSpace).lerp(to.set(hex), much);
}
const landed = (): Drift | null => (OTHER ? LAND[GROWN === 'today' ? (WAY as Exclude<Way, 'today'>) : GROWN] : null);
/** The same for a land that is painted corner by corner somewhere else and only seen by a shader: colours of light. */
export const LAND_GLSL = ((): string => { const q = landed(); if (!q) return '#define wayLand( c ) ( c )'; const [hex, much, full, light] = q, c = new THREE.Color(hex), f = (n: number): string => n.toFixed(4); return `vec3 wayLand( vec3 c ) { return mix( mix( vec3( dot( c, vec3( 0.30, 0.56, 0.14 ) ) ), c, ${f(full)} ) * ${f(light ** 2.2)}, vec3( ${f(c.r)}, ${f(c.g)}, ${f(c.b)} ), ${f(much)} ); }`; })();
/** How many of today's flowers are left, and how broad a blade of grass is. */
export const FLOWERS = { today: 1, light: 0.6, sober: 0.35, harsh: 0.06, paint: 0.5 }[GROWN], BLADE = { today: 1, light: 1, sober: 0.74, harsh: 0.7, paint: 0.9 }[GROWN];
