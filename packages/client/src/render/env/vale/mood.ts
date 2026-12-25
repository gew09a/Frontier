import * as THREE from 'three';
import { nightAt, areaReach, galleryDistance, quarryDistance, valeGround, type AreaId } from '@frontier/shared';
import type { EnvironmentView } from '../../../contracts.ts';
import { OTHER, PAINTED, style, worldUniforms } from '../../materials/index.ts';
import { dayClock } from '../continent/day.ts';
import type { LightRig } from '../lights.ts';
import { styled } from '../styled.ts';
import { HEAVY, type over } from '../showers.ts';
import { smoothstep } from '../noise.ts';

/**
 * Light, haze and sky of the place one is in, blended over a couple of seconds. By day the sun shines here, warm on what
 * it touches and cool where it does not, and the distance grows paler, never darker. What is wrong with this land is what
 * stands in it; one is meant to see that clearly. Every country has colours of its own, so one knows where one is before
 * reading a name.
 */
interface Mood { fog: string; mid: string; zenith: string; smoke: string; sun: string; sunI: number; sky: string; ground: string; hemiI: number; near: number; far: number; /** How much the clouds and the sun's glare give way to murk. */ gloom: number; /** How strongly lamps and candles bloom. */ lamps: number; /** How much of the sky is cloud, and what colour the sun makes it. */ cover: number; cloud: string }

const DAY: Mood = { fog: '#c6d6d4', mid: '#a4c8de', zenith: '#4c86b6', smoke: '#aebcc8', cloud: '#fffaf0', sun: '#ffe8b4', sunI: 4.3, sky: '#bdd8f0', ground: '#8f9a5c', hemiI: 2.5, near: 60, far: 940, gloom: 0, lamps: 0.7, cover: 0.42 };
const HOME: Mood = { ...DAY, fog: '#d3d4c4', sun: '#ffe2ae', ground: '#a08e68', lamps: 0.9 };
const FARM: Mood = { ...DAY, fog: '#dfd9ba', mid: '#afcdd8', sun: '#ffe09c', sunI: 4.5, ground: '#ac985c', cover: 0.3 };
const WOOD: Mood = { fog: '#aac79c', mid: '#a6c9ae', zenith: '#548a86', smoke: '#a6baa8', cloud: '#eef3d4', sun: '#ffeca0', sunI: 5.4, sky: '#c0dfb2', ground: '#8e9f52', hemiI: 2.7, near: 20, far: 300, gloom: 0, lamps: 0.9, cover: 0.45 };
const LAKE: Mood = { fog: '#cfe2e4', mid: '#a8d0e0', zenith: '#4489ba', smoke: '#abc0cc', cloud: '#ffffff', sun: '#fff0ca', sunI: 4.2, sky: '#c2dff2', ground: '#93a07c', hemiI: 2.6, near: 50, far: 760, gloom: 0, lamps: 0.8, cover: 0.36 };
const PIT: Mood = { fog: '#cfbd9c', mid: '#b4bfc2', zenith: '#6f8fa8', smoke: '#97948c', cloud: '#f6ead0', sun: '#ffdfa6', sunI: 3.1, sky: '#c2c6cc', ground: '#a08a64', hemiI: 2.7, near: 26, far: 300, gloom: 0.1, lamps: 1.1, cover: 0.5 };
const WEB: Mood = { fog: '#93a4b8', mid: '#8799b2', zenith: '#52698c', smoke: '#5f6e84', cloud: '#c3cbd8', sun: '#dde7ff', sunI: 2.9, sky: '#bcc9de', ground: '#8f9199', hemiI: 3.7, near: 16, far: 200, gloom: 0.45, lamps: 1.2, cover: 0.85 };
const BARROW: Mood = { fog: '#c5d1c6', mid: '#afbfc2', zenith: '#6f8a9c', smoke: '#87938f', cloud: '#e6e8dc', sun: '#f6f1d4', sunI: 2.9, sky: '#c0ccd2', ground: '#93987f', hemiI: 3.0, near: 22, far: 360, gloom: 0.2, lamps: 1, cover: 0.72 };
const THORN: Mood = { fog: '#aba0b4', mid: '#9896b8', zenith: '#555a8a', smoke: '#6d6884', cloud: '#e0c8c4', sun: '#ffd6ba', sunI: 3.6, sky: '#bdb9d6', ground: '#93879a', hemiI: 3.7, near: 22, far: 420, gloom: 0.35, lamps: 1.2, cover: 0.8 };
// The open country has three lights of its own: green gold under the beeches, clear cold blue under the firs, and the wide pale evening of the moor.
const OLDWOOD: Mood = { fog: '#c5d4bd', mid: '#a9cacb', zenith: '#5089ab', smoke: '#a9beb2', cloud: '#f9f7e6', sun: '#fff0c2', sunI: 4.8, sky: '#cbdfcb', ground: '#979c60', hemiI: 2.65, near: 28, far: 460, gloom: 0, lamps: 0.8, cover: 0.4 };
const FIRS: Mood = { fog: '#b7cddb', mid: '#a0c2da', zenith: '#4a7fae', smoke: '#a5b7c6', cloud: '#fbfcfa', sun: '#fff0cc', sunI: 4.4, sky: '#b8d4ec', ground: '#858f6c', hemiI: 2.7, near: 34, far: 560, gloom: 0, lamps: 0.9, cover: 0.46 };
const MOOR: Mood = { fog: '#dccfd2', mid: '#b8c4de', zenith: '#6a8cbc', smoke: '#b4acbe', cloud: '#ffeede', sun: '#ffdda6', sunI: 4.2, sky: '#cccfe8', ground: '#988470', hemiI: 2.35, near: 55, far: 900, gloom: 0, lamps: 0.8, cover: 0.48 };

const PLACES: readonly { area: AreaId; mood: Mood; /** Full inside this share of the way to the area's edge, gone at the second. */ full: number; gone: number }[] = [
  { area: 'larkwell', mood: HOME, full: 0.7, gone: 1.3 }, { area: 'goldmeadow', mood: FARM, full: 0.6, gone: 1.2 }, { area: 'southwood', mood: WOOD, full: 0.62, gone: 1.12 }, { area: 'stillmere', mood: LAKE, full: 0.7, gone: 1.2 },
  { area: 'webwood', mood: WEB, full: 0.62, gone: 1.02 }, { area: 'barrowfield', mood: BARROW, full: 0.6, gone: 1.15 }, { area: 'thornkeep', mood: THORN, full: 0.62, gone: 1.3 },
];
/** Shares: open country first, then PLACES, then the pit, then the woods, the firs and the moor. */
const COUNT = PLACES.length + 5, MOODS = [DAY, ...PLACES.map((p) => p.mood), PIT, OLDWOOD, FIRS, MOOR], PIT_AT = PLACES.length + 1;

const KEYS = ['fog', 'mid', 'zenith', 'smoke', 'sun', 'sky', 'ground', 'cloud'] as const, NUMS = ['sunI', 'hemiI', 'near', 'far', 'gloom', 'lamps', 'cover'] as const;
type Live = Record<(typeof KEYS)[number], THREE.Color> & Record<(typeof NUMS)[number], number>;
const bake = (m: Mood): Live => ({ ...Object.fromEntries(KEYS.map((k) => [k, new THREE.Color(m[k])])), ...Object.fromEntries(NUMS.map((k) => [k, m[k]])) }) as Live;

/** How much of each mood belongs to a point; sums to 1. */
export function moodShares(x: number, z: number, out: Float32Array): void {
  let rest = 1;
  // The pit is a room of its own: its light ends at the rim.
  const pit = Math.max(1 - smoothstep(-10, 14, quarryDistance(x, z)), 1 - smoothstep(-1, 5, galleryDistance(x, z)));
  out[PIT_AT] = pit; rest -= pit;
  for (let i = 0; i < PLACES.length; i++) {
    const p = PLACES[i]!, k = rest * (1 - smoothstep(p.full, p.gone, areaReach(p.area, x, z)));
    out[i + 1] = k; rest -= k;
  }
  const g = valeGround(x, z), sum = Math.max(1, g.forest + g.pine + g.heath), wild = 1 - Math.min(1, g.farm);
  for (const [i, k] of [g.forest, g.pine, g.heath].entries()) { const v = (rest * wild * k) / sum; out[PIT_AT + 1 + i] = v; }
  out[0] = rest - out[PIT_AT + 1]! - out[PIT_AT + 2]! - out[PIT_AT + 3]!;
}
export const MOOD_COUNT = COUNT;

// ── The hour ────────────────────────────────────────────────────────────────────
/** What the low sun and the moon make of a country's own colour: towards what, and how far. Something of the country always stays. */
const HOURS: Readonly<Record<(typeof KEYS)[number], readonly [gold: string, much: number, night: string, all: number]>> = {
  fog: ['#efbd8c', 0.62, '#36476e', 0.86], mid: ['#e6b296', 0.6, '#2a3a63', 0.92], zenith: ['#6f7dac', 0.55, '#101b3c', 0.95], smoke: ['#a8848c', 0.6, '#1f2a49', 0.92], cloud: ['#ffc690', 0.8, '#4a5885', 0.94], sun: ['#ffb266', 0.75, '#b4caff', 0.95], sky: ['#d3b2c0', 0.45, '#6f8ccc', 0.85], ground: ['#a07a5a', 0.4, '#3c4a62', 0.75],
};
const TINTS = Object.fromEntries(KEYS.map((k) => { const [g, a, n, z] = HOURS[k]; return [k, { gold: new THREE.Color(g), much: a, night: new THREE.Color(n), all: z }]; })) as Record<(typeof KEYS)[number], { gold: THREE.Color; much: number; night: THREE.Color; all: number }>;
/** How low the sun stands, 0..1: a few golden minutes before dusk, and again after dawn. */
const goldAt = (share: number): number => Math.max(Math.exp(-(((share - 0.795) / 0.05) ** 2)), 0.8 * Math.exp(-(((share - 0.215) / 0.045) ** 2)));
export interface Hours { night: number; gold: number }
/** What time it is for the eye. */
export const hours: Hours = { night: 0, gold: 0 };

export interface ValeMood {
  /** `w`: the weather over the vale. */
  update(dt: number, x: number, z: number, w?: typeof over): void;
  /** 0..1, for whatever shines. */
  readonly lamps: number;
}

export function createValeMood(sky: THREE.Mesh, lights: LightRig, mood: EnvironmentView['mood'], mirror: THREE.Color): ValeMood {
  const live = MOODS.map(bake), want = new Float32Array(COUNT), now = new Float32Array(COUNT), u = (sky.material as THREE.ShaderMaterial).uniforms;
  let started = false, lamps = 0, askedX = Infinity, askedZ = Infinity;
  const color = (key: (typeof KEYS)[number], out: THREE.Color): THREE.Color => {
    out.setRGB(0, 0, 0);
    for (let i = 0; i < COUNT; i++) { const c = live[i]![key], k = now[i]!; out.r += c.r * k; out.g += c.g * k; out.b += c.b * k; }
    const t = TINTS[key]; return out.lerp(t.gold, hours.gold * (1 - hours.night) * t.much).lerp(t.night, hours.night * t.all);
  };
  const num = (key: (typeof NUMS)[number]): number => { let v = 0; for (let i = 0; i < COUNT; i++) v += live[i]![key] * now[i]!; return v; };
  return {
    get lamps() { return lamps; },
    update(dt, x, z, w) {
      if (Math.abs(x - askedX) + Math.abs(z - askedZ) > 1.5) { askedX = x; askedZ = z; moodShares(x, z, want); }
      const k = started ? 1 - Math.exp(-dt * 1.1) : 1;
      started = true;
      const share = dayClock.now(), dark = hours.night = nightAt(share); hours.gold = goldAt(share);
      for (let i = 0; i < COUNT; i++) now[i]! += (want[i]! - now[i]!) * k;
      color('fog', mood.fog); color('mid', mood.sky);
      mood.fogNear = num('near') * (1 - 0.35 * dark); mood.fogFar = num('far') * (1 - 0.25 * dark);
      u.uHorizon!.value.copy(mood.fog); u.uMid!.value.copy(mood.sky); color('zenith', u.uZenith!.value); color('smoke', u.uSmoke!.value);
      color('sun', lights.sun.color); lights.sun.intensity = num('sunI') * (1 - 0.12 * hours.gold) * (1 - 0.42 * dark);
      color('sky', lights.hemi.color); color('ground', lights.hemi.groundColor); lights.hemi.intensity = num('hemiI') * (1 - 0.08 * hours.gold) * (1 - 0.44 * dark);
      const shut = w?.sky ?? 0;
      if (shut > 0) {
        // The same grey as over the continent (env/showers.ts); by night there is little left to take away. In a wood one never sees far anyway.
        const h = HEAVY[w!.kind], q = shut * 0.72 * (1 - 0.7 * dark);
        mood.fog.lerp(h.haze, q); mood.sky.lerp(h.mid, q); (u.uZenith!.value as THREE.Color).lerp(h.high, q); (u.uSmoke!.value as THREE.Color).lerp(h.under, q); (u.uHorizon!.value as THREE.Color).copy(mood.fog); (u.uMid!.value as THREE.Color).copy(mood.sky);
        lights.sun.color.lerp(h.sun, q); lights.sun.intensity *= 1 - (1 - h.sunI) * shut * (1 - 0.4 * dark); lights.hemi.intensity *= 1 - (1 - h.hemiI) * shut;
        const nearer = Math.min(mood.fogFar, Math.max(mood.fogFar * (1 - 0.3 * w!.fall), 240)); mood.fogNear *= (nearer / mood.fogFar) * (1 - 0.2 * w!.fall); mood.fogFar = nearer;
      }
      if (PAINTED) {
        styled({ fog: mood.fog, mid: mood.sky, high: u.uZenith!.value as THREE.Color }, lights.sun, lights.hemi, dark);
        mood.fogNear *= style.air[0]; mood.fogFar *= style.air[1]; (u.uHorizon!.value as THREE.Color).copy(mood.fog); (u.uMid!.value as THREE.Color).copy(mood.sky);
      }
      // No enemy horizon here: that belongs to the frontier.
      u.uFoe!.value = 0; u.uGloom!.value = Math.min(1, num('gloom') + (PAINTED ? style.gloom * 0.6 : 0)); u.uCover!.value = Math.min(1, num('cover') + Math.max(0, HEAVY[w?.kind ?? 'shower'].cover - num('cover')) * shut + (PAINTED ? style.gloom * 0.5 : 0)) * (1 - 0.45 * dark); color('cloud', u.uPale!.value); if (shut > 0) (u.uPale!.value as THREE.Color).lerp(HEAVY[w!.kind].cloud, shut * 0.6 * (1 - 0.8 * dark)); u.uFair!.value = 1; u.uNight!.value = dark;
      worldUniforms.uFogNorth.value.w = 0; worldUniforms.uDark.value = dark;
      // Water shows the sky higher up than one looks oneself, so it is bluer than the haze over it.
      mirror.copy(u.uZenith!.value as THREE.Color).lerp(mood.sky, 0.55);
      lamps = OTHER ? 0.5 * hours.gold * (1 - dark) + 1.4 * dark : num('lamps') * (1 + 0.25 * hours.gold) * (1 - dark) + 1.7 * dark;
    },
  };
}
