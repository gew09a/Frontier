import * as THREE from 'three';
import { areaReach, quarryDistance, valeGround, type AreaId } from '@frontier/shared';
import type { EnvironmentView } from '../../../contracts.ts';
import { worldUniforms } from '../../materials/index.ts';
import type { LightRig } from '../lights.ts';
import { smoothstep } from '../noise.ts';

/**
 * Light, haze and sky of the place one is in, blended over a couple of seconds. It is a grey land
 * under low cloud; every danger has a light of its own, so one knows where one is before reading a name.
 */
interface Mood { fog: string; mid: string; zenith: string; smoke: string; sun: string; sunI: number; sky: string; ground: string; hemiI: number; near: number; far: number; /** How much the clouds and the sun's glare give way to murk. */ gloom: number; /** How strongly lamps and candles bloom. */ lamps: number }

// No fair weather anywhere: colour is kept for fire, and for places that are wrong.
const DAY: Mood = { fog: '#8f9893', mid: '#8a969a', zenith: '#5c6973', smoke: '#495058', sun: '#e2ded0', sunI: 2.10, sky: '#a2b0bc', ground: '#5e5a48', hemiI: 2.69, near: 26, far: 330, gloom: 0.1, lamps: 0.9 };
const HOME: Mood = { ...DAY, fog: '#969588', near: 30, sun: '#ecdfc4', ground: '#675c48', lamps: 1 };
const FARM: Mood = { ...DAY, fog: '#9c9880', mid: '#93998f', sun: '#e8dcb8', sunI: 2.22, ground: '#6b5f42' };
const WOOD: Mood = { fog: '#6f8470', mid: '#7c9180', zenith: '#526760', smoke: '#435149', sun: '#f2e8b8', sunI: 3.1, sky: '#aac4a6', ground: '#75844f', hemiI: 4.0, near: 9, far: 150, gloom: 0.3, lamps: 1 };
const LAKE: Mood = { fog: '#a3b4b8', mid: '#9bb0b8', zenith: '#6c8696', smoke: '#5a6973', sun: '#f3e9d0', sunI: 2.7, sky: '#b2c6d2', ground: '#6c7362', hemiI: 3.2, near: 22, far: 270, gloom: 0.1, lamps: 0.9 };
const PIT: Mood = { fog: '#7f766a', mid: '#7d7d7c', zenith: '#505a64', smoke: '#44413f', sun: '#d8c4a0', sunI: 1.56, sky: '#8c8c9c', ground: '#6b573e', hemiI: 2.23, near: 16, far: 170, gloom: 0.45, lamps: 1.2 };
const WEB: Mood = { fog: '#4a5562', mid: '#4d5966', zenith: '#2c3645', smoke: '#343d4a', sun: '#b9c6da', sunI: 2.3, sky: '#a9b4c2', ground: '#767a80', hemiI: 4.4, near: 10, far: 112, gloom: 0.8, lamps: 1.2 };
const BARROW: Mood = { fog: '#929b96', mid: '#87928f', zenith: '#5d6972', smoke: '#51585f', sun: '#dcdfd2', sunI: 2.0, sky: '#a2afba', ground: '#777b6d', hemiI: 3.1, near: 12, far: 155, gloom: 0.55, lamps: 1 };
const THORN: Mood = { fog: '#5b5a68', mid: '#626372', zenith: '#3b3c50', smoke: '#42414f', sun: '#c9cfe6', sunI: 2.2, sky: '#9a9db4', ground: '#67606c', hemiI: 2.9, near: 12, far: 165, gloom: 0.75, lamps: 1.2 };
// The open country has three lights of its own: green gold under the beeches, cold blue under the firs, and the wide pale evening of the moor.
const OLDWOOD: Mood = { fog: '#7f9179', mid: '#8a9a88', zenith: '#5d7069', smoke: '#4a5650', sun: '#f6e9b4', sunI: 3.2, sky: '#b0c8a6', ground: '#7a8850', hemiI: 3.7, near: 12, far: 185, gloom: 0.18, lamps: 0.95 };
const FIRS: Mood = { fog: '#73858d', mid: '#7a8b94', zenith: '#4c5e6a', smoke: '#414d56', sun: '#dde3dc', sunI: 2.6, sky: '#a2b8c4', ground: '#6b6d5c', hemiI: 3.8, near: 12, far: 190, gloom: 0.4, lamps: 1 };
const MOOR: Mood = { fog: '#9d97a0', mid: '#98969f', zenith: '#646a7a', smoke: '#54525e', sun: '#efd9bd', sunI: 2.3, sky: '#b0b2c4', ground: '#70625f', hemiI: 2.7, near: 24, far: 300, gloom: 0.2, lamps: 0.95 };

const PLACES: readonly { area: AreaId; mood: Mood; /** Full inside this share of the way to the area's edge, gone at the second. */ full: number; gone: number }[] = [
  { area: 'larkwell', mood: HOME, full: 0.7, gone: 1.3 }, { area: 'goldmeadow', mood: FARM, full: 0.6, gone: 1.2 }, { area: 'southwood', mood: WOOD, full: 0.62, gone: 1.12 }, { area: 'stillmere', mood: LAKE, full: 0.7, gone: 1.2 },
  { area: 'webwood', mood: WEB, full: 0.62, gone: 1.02 }, { area: 'barrowfield', mood: BARROW, full: 0.6, gone: 1.15 }, { area: 'thornkeep', mood: THORN, full: 0.62, gone: 1.3 },
];
/** Shares: open country first, then PLACES, then the pit, then the woods, the firs and the moor. */
const COUNT = PLACES.length + 5, MOODS = [DAY, ...PLACES.map((p) => p.mood), PIT, OLDWOOD, FIRS, MOOR], PIT_AT = PLACES.length + 1;

const KEYS = ['fog', 'mid', 'zenith', 'smoke', 'sun', 'sky', 'ground'] as const, NUMS = ['sunI', 'hemiI', 'near', 'far', 'gloom', 'lamps'] as const;
type Live = Record<(typeof KEYS)[number], THREE.Color> & Record<(typeof NUMS)[number], number>;
const bake = (m: Mood): Live => ({ ...Object.fromEntries(KEYS.map((k) => [k, new THREE.Color(m[k])])), ...Object.fromEntries(NUMS.map((k) => [k, m[k]])) }) as Live;

/** How much of each mood belongs to a point; sums to 1. */
export function moodShares(x: number, z: number, out: Float32Array): void {
  let rest = 1;
  // The pit is a room of its own: its light ends at the rim.
  const pit = 1 - smoothstep(-10, 14, quarryDistance(x, z));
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

export interface ValeMood {
  update(dt: number, x: number, z: number): void;
  /** 0..1, for whatever shines. */
  readonly lamps: number;
}

export function createValeMood(sky: THREE.Mesh, lights: LightRig, mood: EnvironmentView['mood'], mirror: THREE.Color): ValeMood {
  const live = MOODS.map(bake), want = new Float32Array(COUNT), now = new Float32Array(COUNT), u = (sky.material as THREE.ShaderMaterial).uniforms;
  let started = false, lamps = 0, askedX = Infinity, askedZ = Infinity;
  const color = (key: (typeof KEYS)[number], out: THREE.Color): THREE.Color => {
    out.setRGB(0, 0, 0);
    for (let i = 0; i < COUNT; i++) { const c = live[i]![key], k = now[i]!; out.r += c.r * k; out.g += c.g * k; out.b += c.b * k; }
    return out;
  };
  const num = (key: (typeof NUMS)[number]): number => { let v = 0; for (let i = 0; i < COUNT; i++) v += live[i]![key] * now[i]!; return v; };
  return {
    get lamps() { return lamps; },
    update(dt, x, z) {
      if (Math.abs(x - askedX) + Math.abs(z - askedZ) > 1.5) { askedX = x; askedZ = z; moodShares(x, z, want); }
      const k = started ? 1 - Math.exp(-dt * 1.1) : 1;
      started = true;
      for (let i = 0; i < COUNT; i++) now[i]! += (want[i]! - now[i]!) * k;
      color('fog', mood.fog); color('mid', mood.sky);
      mood.fogNear = num('near'); mood.fogFar = num('far');
      u.uHorizon!.value.copy(mood.fog); u.uMid!.value.copy(mood.sky); color('zenith', u.uZenith!.value); color('smoke', u.uSmoke!.value);
      color('sun', lights.sun.color); lights.sun.intensity = num('sunI');
      color('sky', lights.hemi.color); color('ground', lights.hemi.groundColor); lights.hemi.intensity = num('hemiI');
      // No enemy horizon here: that belongs to the frontier.
      u.uFoe!.value = 0; u.uGloom!.value = num('gloom');
      worldUniforms.uFogNorth.value.w = 0;
      mirror.copy(mood.sky).lerp(mood.fog, 0.5);
      lamps = num('lamps');
    },
  };
}
