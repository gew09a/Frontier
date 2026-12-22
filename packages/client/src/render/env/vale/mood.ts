import * as THREE from 'three';
import { AREAS, QUARRY, type AreaId } from '@frontier/shared';
import type { EnvironmentView } from '../../../contracts.ts';
import { worldUniforms } from '../../materials/index.ts';
import type { LightRig } from '../lights.ts';
import { dist, smoothstep } from '../noise.ts';

/**
 * Light, haze and sky of the place one is in, blended over a couple of seconds. It is a grey land
 * under low cloud; every danger has a light of its own, so one knows where one is before reading a name.
 */
interface Mood { fog: string; mid: string; zenith: string; smoke: string; sun: string; sunI: number; sky: string; ground: string; hemiI: number; near: number; far: number; /** How much the clouds and the sun's glare give way to murk. */ gloom: number; /** How strongly lamps and candles bloom. */ lamps: number }

// No fair weather anywhere: colour is kept for fire, and for places that are wrong.
const DAY: Mood = { fog: '#8f9893', mid: '#8a969a', zenith: '#5c6973', smoke: '#495058', sun: '#e2ded0', sunI: 2.10, sky: '#a2b0bc', ground: '#5e5a48', hemiI: 2.69, near: 26, far: 330, gloom: 0.1, lamps: 0.9 };
const HOME: Mood = { ...DAY, fog: '#969588', near: 30, sun: '#ecdfc4', ground: '#675c48', lamps: 1 };
const FARM: Mood = { ...DAY, fog: '#9c9880', mid: '#93998f', sun: '#e8dcb8', sunI: 2.22, ground: '#6b5f42' };
const WOOD: Mood = { fog: '#64746a', mid: '#71827a', zenith: '#4d5e62', smoke: '#3e4b48', sun: '#e4e4c4', sunI: 2.2, sky: '#a3b8aa', ground: '#6c785a', hemiI: 3.6, near: 10, far: 150, gloom: 0.4, lamps: 1 };
const LAKE: Mood = { fog: '#9caaad', mid: '#93a4a9', zenith: '#667a86', smoke: '#535f68', sun: '#dfe2dc', sunI: 1.92, sky: '#a9bac6', ground: '#5f665c', hemiI: 2.76, near: 14, far: 215, gloom: 0.2, lamps: 0.9 };
const PIT: Mood = { fog: '#7f766a', mid: '#7d7d7c', zenith: '#505a64', smoke: '#44413f', sun: '#d8c4a0', sunI: 1.56, sky: '#8c8c9c', ground: '#6b573e', hemiI: 2.23, near: 16, far: 170, gloom: 0.45, lamps: 1.2 };
const WEB: Mood = { fog: '#4a5562', mid: '#4d5966', zenith: '#2c3645', smoke: '#343d4a', sun: '#b9c6da', sunI: 2.3, sky: '#a9b4c2', ground: '#767a80', hemiI: 4.4, near: 10, far: 112, gloom: 0.8, lamps: 1.2 };
const BARROW: Mood = { fog: '#929b96', mid: '#87928f', zenith: '#5d6972', smoke: '#51585f', sun: '#dcdfd2', sunI: 2.0, sky: '#a2afba', ground: '#777b6d', hemiI: 3.1, near: 12, far: 155, gloom: 0.55, lamps: 1 };
const THORN: Mood = { fog: '#5b5a68', mid: '#626372', zenith: '#3b3c50', smoke: '#42414f', sun: '#c9cfe6', sunI: 2.2, sky: '#9a9db4', ground: '#67606c', hemiI: 2.9, near: 12, far: 165, gloom: 0.75, lamps: 1.2 };

const PLACES: readonly { area: AreaId; mood: Mood; /** Full inside this share of the area's radius, gone at the second. */ full: number; gone: number }[] = [
  { area: 'larkwell', mood: HOME, full: 0.7, gone: 1.3 }, { area: 'goldmeadow', mood: FARM, full: 0.6, gone: 1.2 }, { area: 'southwood', mood: WOOD, full: 0.62, gone: 1.12 }, { area: 'stillmere', mood: LAKE, full: 0.7, gone: 1.2 },
  { area: 'webwood', mood: WEB, full: 0.62, gone: 1.02 }, { area: 'barrowfield', mood: BARROW, full: 0.6, gone: 1.15 }, { area: 'thornkeep', mood: THORN, full: 0.62, gone: 1.3 },
];
/** Shares: open country first, then PLACES, then the pit. */
const COUNT = PLACES.length + 2, MOODS = [DAY, ...PLACES.map((p) => p.mood), PIT];

const KEYS = ['fog', 'mid', 'zenith', 'smoke', 'sun', 'sky', 'ground'] as const, NUMS = ['sunI', 'hemiI', 'near', 'far', 'gloom', 'lamps'] as const;
type Live = Record<(typeof KEYS)[number], THREE.Color> & Record<(typeof NUMS)[number], number>;
const bake = (m: Mood): Live => ({ ...Object.fromEntries(KEYS.map((k) => [k, new THREE.Color(m[k])])), ...Object.fromEntries(NUMS.map((k) => [k, m[k]])) }) as Live;

/** How much of each mood belongs to a point; sums to 1. */
export function moodShares(x: number, z: number, out: Float32Array): void {
  let rest = 1;
  // The pit is a room of its own: its light ends at the rim.
  const pit = 1 - smoothstep(QUARRY.floor - 10, QUARRY.rim + 4, dist(x - QUARRY.x, z - QUARRY.z));
  out[COUNT - 1] = pit; rest -= pit;
  for (let i = 0; i < PLACES.length; i++) {
    const p = PLACES[i]!, a = AREAS[p.area], k = rest * (1 - smoothstep(a.r * p.full, a.r * p.gone, dist(x - a.x, z - a.z)));
    out[i + 1] = k; rest -= k;
  }
  out[0] = rest;
}
export const MOOD_COUNT = COUNT;

export interface ValeMood {
  update(dt: number, x: number, z: number): void;
  /** 0..1, for whatever shines. */
  readonly lamps: number;
}

export function createValeMood(sky: THREE.Mesh, lights: LightRig, mood: EnvironmentView['mood'], mirror: THREE.Color): ValeMood {
  const live = MOODS.map(bake), want = new Float32Array(COUNT), now = new Float32Array(COUNT), u = (sky.material as THREE.ShaderMaterial).uniforms;
  let started = false, lamps = 0;
  const color = (key: (typeof KEYS)[number], out: THREE.Color): THREE.Color => {
    out.setRGB(0, 0, 0);
    for (let i = 0; i < COUNT; i++) { const c = live[i]![key], k = now[i]!; out.r += c.r * k; out.g += c.g * k; out.b += c.b * k; }
    return out;
  };
  const num = (key: (typeof NUMS)[number]): number => { let v = 0; for (let i = 0; i < COUNT; i++) v += live[i]![key] * now[i]!; return v; };
  return {
    get lamps() { return lamps; },
    update(dt, x, z) {
      moodShares(x, z, want);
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
