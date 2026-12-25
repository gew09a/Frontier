import * as THREE from 'three';
import { asked, light, LIGHTS, type LightId } from './lightSet.ts';

/**
 * Two builds of the same world, so that they can be held against each other at any time: `classic`, and the one without grain, in
 * which the ground is full and everything has grown into it. The second comes in six moods, A to F, which share every model and
 * every picture and differ only in the numbers below: they can be changed while one looks. Chosen in the settings, or with
 * `?look=a` … `?look=f` in the address (`?look=2` is F, the usual one, `?look=1` classic).
 */
export type Mood = 'a' | 'b' | 'c' | 'd' | 'e' | 'f' | /** Four ways to a world for grown-ups (way.ts). */ 'l' | 's' | 'h' | 'p';
export type Look = 'classic' | Mood;
const KEY = 'frontier.look';

export interface Style {
  name: string;
  /** How much of a surface's own drawing shows, 0..1.3; light along edges; how far light falls in two steps instead of rolling round, 0..1; how full the colours of things are. */
  paint: readonly [drawing: number, edges: number, steps: number, colour: number];
  /** The same two for whatever grows, leaves and grass alike: how much of its drawing shows, and how far light falls in two steps. */
  leaf: readonly [drawing: number, steps: number];
  /** Height, density, wind, and how pale and dry the tips are. */
  grass: readonly [height: number, density: number, wind: number, dry: number];
  /** People and beasts: a rim of light, how hard their shade is, how strong the line round them, how full their colours. */
  bodies: readonly [rim: number, hard: number, line: number, colour: number];
  /** Air: how much nearer it begins and ends, towards which colour, and how far. */
  air: readonly [near: number, far: number, colour: string, much: number];
  /** Sun and sky: strength and colour of each, and how far they go there. */
  light: readonly [sun: number, sunTo: string, sunMuch: number, sky: number, skyTo: string, skyMuch: number];
  /** The finished picture: how full, how contrasted, and how far the darks are lifted. */
  grade: readonly [full: number, contrast: number, lift: number];
  shadows: string; lights: string;
  /** Broad brush strokes over all of it (pixels at 1080 lines), ink along the edges, paper and wash, darkness at the rims. */
  brush: number; ink: number; wash: number; frame: number; /** Shade gathered in corners, light bleeding from lamps. */ shade: number; bloom: number; /** How overcast it is, 0..1, on top of the weather. */ gloom: number;
}
const A: Style = {
  name: 'Weathered', paint: [1, 1, 0, 1], leaf: [1, 0], grass: [1, 1, 1, 0], bodies: [1, 0.35, 0.8, 0.68], air: [1, 1, '#d5e0e0', 0.12], light: [1.03, '#ffffff', 0, 1.1, '#ffffff', 0],
  grade: [0.96, 0.18, 0.01], shadows: '#ffffff', lights: '#ffffff', brush: 0, ink: 0, wash: 0, frame: 0.22, shade: 0.7, bloom: 0.55, gloom: 0,
};
/** Chosen by the owner: what grows from Windswept, colour and light from Bold, everything built from Weathered. */
const F: Style = {
  ...A, name: 'Frontier', paint: [1, 1.1, 0.12, 1.12], leaf: [0.6, 0.7], grass: [1.62, 1.2, 1.8, 0.26], bodies: [1.5, 0.6, 0.9, 0.80], air: [0.85, 0.92, '#cfdfe2', 0.22],
  light: [1.17, '#ffe2b4', 0.42, 0.97, '#b9cdea', 0.5], grade: [1.03, 0.28, 0.004], shadows: '#e8f0ff', lights: '#fffaf2', frame: 0.18, shade: 0.95, bloom: 0.5,
};
/** What the game looks like if nobody has chosen. */
export const USUAL: Look = 'f';
export const STYLES: Readonly<Record<Mood, Style>> = {
  f: F, a: A,
  b: { ...A, name: 'Windswept', paint: [0.55, 0.7, 0.85, 0.96], leaf: [0.6, 0.85], grass: [1.75, 1.2, 1.9, 0.75], bodies: [2.4, 0.85, 0.35, 0.7], air: [0.35, 0.62, '#cfe3ea', 0.55], light: [1.06, '#fff4de', 0.45, 1.12, '#cbe2f6', 0.55], grade: [0.98, 0.04, 0.04], shadows: '#eaf4ff', lights: '#fdfeff', frame: 0.08, shade: 0.55, bloom: 0.7 },
  c: { ...A, name: 'Bold', paint: [0.28, 2.1, 0.35, 1.14], leaf: [0.7, 0.35], grass: [0.62, 1, 0.7, 0.1], bodies: [1.3, 0.7, 1.35, 0.82], air: [1.3, 1.2, '#cfdcd8', 0.1], light: [1.2, '#ffe2b4', 0.45, 0.95, '#b9cdea', 0.55], grade: [1.05, 0.30, 0], shadows: '#e6efff', lights: '#fffaf0', frame: 0.18, shade: 1.1, bloom: 0.45 },
  d: { ...A, name: 'Dark painting', paint: [1.15, 0.8, 0, 0.8], grass: [1.1, 1, 1, 0.35], bodies: [1.5, 0.1, 0.5, 0.58], air: [0.08, 0.34, '#98a0a3', 0.7], light: [1.08, '#f6dfbe', 0.5, 0.92, '#93a3b8', 0.6], grade: [0.76, 0.38, 0.012], shadows: '#d7e6f2', lights: '#fbf2e4', brush: 7.5, frame: 0.4, shade: 1.0, bloom: 1.5, gloom: 0.7 },
  e: { ...A, name: 'Ink and wash', paint: [0.30, 0.3, 0.5, 0.78], grass: [0.95, 0.75, 0.8, 0.45], bodies: [0.4, 0.5, 0.45, 0.6], air: [0.5, 0.6, '#ece6d6', 0.85], light: [0.96, '#fff6e2', 0.7, 1.3, '#efe9dc', 0.6], grade: [0.78, 0, 0.11], shadows: '#eef0f4', lights: '#fffaf0', brush: 2.2, ink: 1, wash: 1, frame: 0, shade: 0.45, bloom: 0.2 },
  // Light on edges almost gone, light that rolls instead of falling in steps, shade that is grey and not blue.
  l: { ...F, name: 'Only colour and light', paint: [1, 0.22, 0, 0.9], leaf: [1, 0.12], grass: [1.62, 1.25, 1.6, 0.24], bodies: [0.5, 0.2, 0.25, 0.62], air: [0.8, 0.9, '#ccd3d4', 0.35], light: [1.04, '#fff0d8', 0.6, 1.0, '#c8d0d6', 0.65], grade: [1.0, 0.26, 0.004], shadows: '#fff1dc', lights: '#fffdf8', frame: 0.16, shade: 1.0, bloom: 0.3 },
  s: { ...F, name: 'Sober', paint: [1.05, 0.14, 0, 0.97], leaf: [1, 0.05], grass: [1.6, 1.25, 1.6, 0.3], bodies: [0.4, 0.15, 0.15, 0.58], air: [0.55, 0.74, '#ccd0cd', 0.55], light: [1.06, '#fff2de', 0.7, 1.08, '#ccd1d4', 0.7], grade: [1.03, 0.26, 0.004], shadows: '#fff2de', lights: '#fffefb', frame: 0.12, shade: 1.05, bloom: 0.25 },
  h: { ...F, name: 'Harsh', paint: [1.2, 0.08, 0, 0.72], leaf: [1.1, 0], grass: [1.35, 1.1, 2.4, 0.42], bodies: [0.35, 0.1, 0.15, 0.5], air: [0.25, 0.42, '#8f979c', 0.62], light: [1.12, '#f1eadc', 0.8, 1.16, '#aeb5b8', 0.7], grade: [0.9, 0.26, 0.012], shadows: '#f1f1ee', lights: '#fbf7ef', frame: 0.24, shade: 0.95, bloom: 0.35, gloom: 0.55 },
  p: { ...F, name: 'Painted', paint: [1.05, 0.34, 0, 1.08], leaf: [1.05, 0.12], grass: [1.62, 1.25, 1.6, 0.26], bodies: [0.6, 0.2, 0.2, 0.7], air: [0.75, 0.9, '#cbd6da', 0.35], light: [1.16, '#ffe9c6', 0.6, 0.92, '#b7c4d6', 0.5], grade: [1.07, 0.34, 0.002], shadows: '#fff0e0', lights: '#fffaf0', frame: 0.2, shade: 1.05, bloom: 0.35 },
};

const read = (v: string | null): Look | null => (v === null ? null : v === '1' || v === 'classic' ? 'classic' : v === '2' || v === 'painted' ? USUAL : v in STYLES ? (v as Mood) : null);
function chosen(): Look {
  if (typeof location === 'undefined') return USUAL;
  const asked = read(new URLSearchParams(location.search).get('look'));
  if (asked !== null) return asked;
  try { return read(localStorage.getItem(KEY)) ?? USUAL; } catch { return USUAL; }
}
/** What this page was opened with. Models and textures are made either for the classic world or for the other, so between those two it takes a new page. */
export const LOOK: Look = chosen();
export const PAINTED = LOOK !== 'classic';
/** The first in the painted look, the second in the classic one. */
export const inLook = <T>(painted: T, classic: T): T => (PAINTED ? painted : classic);
/** For the next time the page is opened. False if this browser keeps nothing. */
export function chooseLook(v: Look): boolean { try { localStorage.setItem(KEY, v); return true; } catch { return false; } }

/** The mood of the moment, for shaders and for whoever mixes light and air. */
export const style: Style = { ...STYLES[LOOK === 'classic' ? 'a' : LOOK] };
export const styleUniforms = { uPaint: { value: new THREE.Vector4() }, uLeaf: { value: new THREE.Vector2() }, uGrass: { value: new THREE.Vector4() }, uBodies: { value: new THREE.Vector4() }, /** How much of a line leaves and grass get where the picture is drawn in ink; kept in its alpha, which nobody else needs. */ uInkless: { value: 0 } };
let worn: Look = LOOK;
/** What a set of light takes over from the look: everything that is light, air or the finished picture. What things are made of stays. */
function relit(): void {
  const s = light.set, { paint, leaf, bodies } = style;
  Object.assign(style, {
    paint: [paint[0], paint[1] * s.paint[0], paint[2] * s.paint[1], paint[3]], leaf: [leaf[0], leaf[1] * s.paint[1]], bodies: [bodies[0] * s.paint[2], 0, bodies[2] * s.paint[3], Math.min(bodies[3], s.folk[2])],
    air: s.air, light: [s.sun[0], s.sun[1], s.sun[2], s.sky[0], s.sky[1], s.sky[2]], grade: s.grade, shadows: s.darks, lights: s.lights, frame: s.frame, shade: s.corners, bloom: s.bloom, gloom: Math.max(style.gloom, s.gloom), brush: 0, ink: 0, wash: 0,
  } satisfies Partial<Style>);
}
/** Another light on the same world, at once; null: as the look has it. `on` false: it is chosen, but not drawn just now. */
export function setLight(id: LightId | null, on = id !== null): void {
  if (light.id === id && light.on === on) return;
  light.id = id; light.on = on && PAINTED; if (id) light.set = LIGHTS[id];
  setStyle(worn);
}
/** At once, without a new page. Does nothing in the classic world. */
export function setStyle(v: Look): void {
  if (!PAINTED || v === 'classic') return;
  Object.assign(style, STYLES[v]); worn = v; if (light.on) relit();
  styleUniforms.uPaint.value.set(...style.paint); styleUniforms.uLeaf.value.set(...style.leaf); styleUniforms.uGrass.value.set(...style.grass); styleUniforms.uBodies.value.set(...style.bodies); styleUniforms.uInkless.value = style.ink;
}
setStyle(LOOK);
{ const v = asked(); if (v !== null && v !== 'off') setLight(v); }
