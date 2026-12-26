import * as THREE from 'three';
import { PLAIN } from '../graphics.ts';

/**
 * Four ways to a world that is not a toy, to be held against each other and against today's (`?look=l|s|h|p`): only colour and light,
 * sober, harsh, painted. A way is more than numbers for a shader: it says how things are built and what grows, so it is chosen when
 * the page is opened. To mix: `?look=s&built=p&grown=h` has the light of the one, the houses of the other, the trees of the third.
 */
export type Way = 'today' | 'light' | 'sober' | 'harsh' | 'paint';
const WAYS: Readonly<Record<string, Way>> = { l: 'light', s: 'sober', h: 'harsh', p: 'paint', f: 'today' };
/**
 * Which of the two worlds somebody has chosen in the settings: the one as it was, or the rich one, painted by hand. Kept in the browser.
 * Models, surfaces and shaders are made for the one or for the other, so a change takes a new page (game/looks.ts). An address with
 * `look` in it wins over both, whatever it says.
 */
export type World = 'classic' | 'rich';
const KEY = 'frontier.world', ask = (k: string): string | null => (typeof location === 'undefined' ? null : new URLSearchParams(location.search).get(k));
export function chooseWorld(v: World): boolean { try { localStorage.setItem(KEY, v); return true; } catch { return false; } }
/** For very weak machines there is one look, the cheapest. */
const kept = (): Way => { if (PLAIN) return 'today'; try { return typeof localStorage !== 'undefined' && localStorage.getItem(KEY) === 'rich' ? 'paint' : 'today'; } catch { return 'today'; } };
/** A helper thread cannot see how the page was opened: whoever hires it gives it a name that says so (env/continent/foundry.ts). */
const told = typeof document === 'undefined' && typeof self !== 'undefined' ? / way=(\w+),(\w+),(\w+)/.exec(self.name ?? '') : null;
const asked = (k: string): Way | null => WAYS[ask(k) ?? ''] ?? null;
/** Light, air and palette. */
export const WAY: Way = told ? (told[1] as Way) : ask('look') !== null ? asked('look') ?? 'today' : kept();
/** How things are built, and how things grow. `light` keeps today's shapes. */
export const BUILT: Way = told ? (told[2] as Way) : asked('built') ?? WAY;
export const GROWN: Way = told ? (told[3] as Way) : asked('grown') ?? WAY;
/** What a helper thread has to be told, as part of its name. */
export const WAY_NAME = ` way=${WAY},${BUILT},${GROWN}`;
/** Which of the two this page shows; one of the others only by its address. */
export const WORLD: World = WAY === 'today' ? 'classic' : 'rich';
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
  sober: { timber: ['#786c5b', 0.34, 0.80, 1.04], bark: ['#625a4d', 0.3, 0.78, 1.02], plaster: ['#c4b698', 0.36, 0.84, 1.06], slate: ['#625a4e', 0.3, 0.80, 1.05], thatch: ['#85775a', 0.4, 0.84, 1.02], stone: ['#8a806c', 0.32, 0.82, 1.04], cloth: ['#8f866f', 0.22, 0.76, 1], leaf: ['#616a44', 0.34, 0.72, 0.98], earth: ['#665840', 0.24, 0.86, 0.97], metal: ['#4f4d49', 0.34, 0.6, 0.92], rest: ['#8a806c', 0.2, 0.78, 0.97] },
  harsh: { timber: ['#5c5347', 0.5, 0.5, 1.08], bark: ['#544d44', 0.5, 0.5, 1.02], plaster: ['#9f9783', 0.5, 0.48, 1], slate: ['#4d4f50', 0.56, 0.42, 1.04], thatch: ['#6c6552', 0.56, 0.52, 1], stone: ['#7a766d', 0.5, 0.42, 1.04], cloth: ['#726a59', 0.4, 0.52, 0.94], leaf: ['#565c42', 0.5, 0.52, 0.98], earth: ['#554b3e', 0.4, 0.6, 0.96], metal: ['#474543', 0.45, 0.4, 0.92], rest: ['#756d5e', 0.34, 0.54, 0.95] },
  paint: { timber: ['#6a4c34', 0.24, 1.0, 1.08], bark: ['#5c4a3a', 0.2, 0.92, 1.02], plaster: ['#d2bd94', 0.1, 1.0, 1.06], slate: ['#5c5854', 0.05, 1.04, 1.08], thatch: ['#a48c5c', 0.36, 0.9, 1.05], stone: ['#978b72', 0.22, 1.0, 1.07], cloth: ['#8a7a60', 0.03, 0.95, 1.02], leaf: ['#4a6c2a', 0.12, 1.08, 1.0], earth: ['#6e5a3e', 0.18, 1.0, 1.0], metal: ['#57534e', 0.2, 0.8, 0.98], rest: ['#8f826c', 0.08, 0.95, 1.0] },
};
const STUFF: Readonly<Record<string, Stuff>> = { timber: 'timber', bark: 'bark', plaster: 'plaster', slate: 'slate', thatch: 'thatch', stone: 'stone', brick: 'stone', redrock: 'stone', scree: 'stone', cobble: 'stone', cloth: 'cloth', leaf: 'leaf', turf: 'leaf', moss: 'leaf', earth: 'earth', mud: 'earth', metal: 'metal' };
const to = new THREE.Color(), hsl = { h: 0, s: 0, l: 0 };
/** What a way makes of a colour, by what it is painted on. Changes `c`. */
export function drifted(c: THREE.Color, surf: string): THREE.Color {
  // White is painted by whoever plants it (env/kit/sward.ts).
  if (!OTHER || c.r + c.g + c.b > 2.2) return c;
  // Nor the colour that only says "petals": a shader looks for it and puts the country's own there (env/continent/cover.ts).
  if (c.r > 0.55 && c.g < 0.12 && c.b > 0.55) return c;
  const stuff = STUFF[surf] ?? 'rest', way: Way = stuff === 'leaf' || stuff === 'bark' ? (GROWN === 'today' ? WAY : GROWN) : BUILT === 'today' ? WAY : BUILT, [hex, much, full, light] = TONES[way === 'today' ? 'light' : way][stuff];
  c.getHSL(hsl, THREE.SRGBColorSpace);
  c.setHSL(hsl.h, hsl.s * full, Math.min(0.97, hsl.l * light), THREE.SRGBColorSpace);
  // Greys and browns run together; what was very pale or very dark keeps some of that.
  return c.lerp(to.set(hex), much);
}
/** The ground, corner by corner: towards, how far, how full, how light. */
const LAND: Readonly<Record<Exclude<Way, 'today'>, Drift>> = { light: ['#75704f', 0.16, 0.8, 0.94], sober: ['#74724c', 0.24, 0.8, 0.97], harsh: ['#66614c', 0.38, 0.56, 0.9], paint: ['#5c6a34', 0.10, 1.06, 0.96] };
export function landTone(c: THREE.Color): THREE.Color {
  if (!OTHER) return c;
  // Snow stays snow (as in LAND_GLSL).
  if (c.r * 0.3 + c.g * 0.56 + c.b * 0.14 > 0.36 && Math.min(c.r, c.g, c.b) > 0.74 * Math.max(c.r, c.g, c.b)) return c;
  const [hex, much, full, light] = LAND[GROWN === 'today' ? (WAY as Exclude<Way, 'today'>) : GROWN];
  c.getHSL(hsl, THREE.SRGBColorSpace);
  return c.setHSL(hsl.h, hsl.s * full, hsl.l * light, THREE.SRGBColorSpace).lerp(to.set(hex), much);
}
const landed = (): Drift | null => (OTHER ? LAND[GROWN === 'today' ? (WAY as Exclude<Way, 'today'>) : GROWN] : null);
/** The same for a land that is painted corner by corner somewhere else and only seen by a shader: colours of light. */
export const LAND_GLSL = ((): string => {
  const q = landed(); if (!q) return '#define wayLand( c ) ( c )';
  const [hex, much, full, light] = q, c = new THREE.Color(hex), f = (n: number): string => n.toFixed(4);
  // Snow is left as it is: the ground's shader knows it by how pale and colourless it is.
  return `vec3 wayLand( vec3 c ) {
  float grey = dot( c, vec3( 0.30, 0.56, 0.14 ) ), snow = smoothstep( 0.26, 0.42, grey ) * smoothstep( 0.64, 0.80, min( c.r, min( c.g, c.b ) ) / max( c.r, max( c.g, max( c.b, 0.01 ) ) ) );
  return mix( mix( mix( vec3( grey ), c, ${f(full)} ) * ${f(light ** 2.2)}, vec3( ${f(c.r)}, ${f(c.g)}, ${f(c.b)} ), ${f(much)} ), c, snow );
}`;
})();
/** How many of today's flowers are left, and how broad a blade of grass is. */
export const FLOWERS = { today: 1, light: 0.6, sober: 0.4, harsh: 0.06, paint: 0.7 }[GROWN], BLADE = { today: 1, light: 1, sober: 0.74, harsh: 0.7, paint: 1 }[GROWN];
/** How far a way takes the blue and green out of the sky, and how much paler it makes it. */
export const SKY_FADE = { today: [0, 0], light: [0.3, 0.1], sober: [0.3, 0.12], harsh: [0.75, 0.05], paint: [0.08, 0] }[WAY] as unknown as readonly [number, number];
