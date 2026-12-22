import * as THREE from 'three';
import { ashAt } from '@frontier/shared';
import type { EnvironmentView } from '../../../contracts.ts';
import { worldUniforms } from '../../materials/index.ts';
import type { LightRig } from '../lights.ts';
import { smoothstep } from '../noise.ts';

/**
 * Light, haze and sky follow the player across the map: honey-coloured afternoon in the south, a
 * washed-out belt in the middle, then ember light under smoke. Blended over a couple of seconds so
 * a teleport reads as a scene change and a walk is never noticed.
 */
interface Mood { fog: string; mid: string; zenith: string; smoke: string; furnace: string; sun: string; sunI: number; sky: string; ground: string; hemiI: number; near: number; far: number }

const SOUTH: Mood = { fog: '#dcc094', mid: '#a8c4c2', zenith: '#5389b0', smoke: '#6b5563', furnace: '#e07a48', sun: '#ffe6bf', sunI: 2.65, sky: '#b3c6e4', ground: '#a58a5e', hemiI: 1.65, near: 70, far: 345 };
const MIDDLE: Mood = { fog: '#c9a68a', mid: '#a09a9f', zenith: '#6a7b93', smoke: '#5d4a5c', furnace: '#e0683c', sun: '#ffd9ac', sunI: 2.5, sky: '#b0b2d2', ground: '#9f7f68', hemiI: 1.65, near: 62, far: 320 };
const NORTH: Mood = { fog: '#7d5a5c', mid: '#665463', zenith: '#39324a', smoke: '#3f3242', furnace: '#e85a2c', sun: '#ffb98c', sunI: 2.05, sky: '#8d84b0', ground: '#b0553a', hemiI: 1.75, near: 48, far: 285 };

const KEYS = ['fog', 'mid', 'zenith', 'smoke', 'furnace', 'sun', 'sky', 'ground'] as const, NUMS = ['sunI', 'hemiI', 'near', 'far'] as const;
type Live = Record<(typeof KEYS)[number], THREE.Color> & Record<(typeof NUMS)[number], number>;
const bake = (m: Mood): Live => ({ ...Object.fromEntries(KEYS.map((k) => [k, new THREE.Color(m[k])])), ...Object.fromEntries(NUMS.map((k) => [k, m[k]])) }) as Live;

export function createMood(sky: THREE.Mesh, lights: LightRig, mood: EnvironmentView['mood']): { update(dt: number, x: number, z: number, siege: number): void } {
  const south = bake(SOUTH), middle = bake(MIDDLE), north = bake(NORTH), u = (sky.material as THREE.ShaderMaterial).uniforms, c = new THREE.Color();
  // Colours of a town on fire. Everything slides toward them with the siege level around the player.
  const RED = { fog: new THREE.Color('#5a2f2a'), sky: new THREE.Color('#4a3038'), smoke: new THREE.Color('#2f2028'), zenith: new THREE.Color('#33262f'), sun: new THREE.Color('#ff8a4e'), hemi: new THREE.Color('#8d6f7e'), under: new THREE.Color('#c04e2a') };
  let at = -1, war = -1;
  const mix = (key: (typeof KEYS)[number], t: number, out: THREE.Color): THREE.Color => (t < 0.5 ? out.copy(south[key]).lerp(middle[key], t * 2) : out.copy(middle[key]).lerp(north[key], t * 2 - 1));
  const num = (key: (typeof NUMS)[number], t: number): number => (t < 0.5 ? south[key] + (middle[key] - south[key]) * t * 2 : middle[key] + (north[key] - middle[key]) * (t * 2 - 1));
  return {
    update(dt, x, z, siege) {
      war = war < 0 ? siege : war + (siege - war) * (1 - Math.exp(-dt * 0.8));
      const want = 0.5 * ashAt(x, z) + 0.12 * smoothstep(120, 20, z) * (1 - ashAt(x, z)) + 0.5 * smoothstep(-70, -215, z);
      at = at < 0 ? want : at + (want - at) * (1 - Math.exp(-dt * 0.9));
      const t = Math.min(1, at);
      mix('fog', t, mood.fog); mix('mid', t, mood.sky);
      mood.fogNear = num('near', t); mood.fogFar = num('far', t);
      u.uHorizon!.value.copy(mood.fog); u.uMid!.value.copy(mood.sky); mix('zenith', t, u.uZenith!.value); mix('smoke', t, u.uSmoke!.value); mix('furnace', t, u.uFurnace!.value);
      mix('sun', t, lights.sun.color); lights.sun.intensity = num('sunI', t);
      mix('sky', t, lights.hemi.color); mix('ground', t, lights.hemi.groundColor); lights.hemi.intensity = num('hemiI', t);
      if (war > 0.003) {
        const w = Math.min(1, war);
        mood.fog.lerp(RED.fog, w * 0.8); mood.sky.lerp(RED.sky, w * 0.85); mood.fogNear *= 1 - 0.62 * w; mood.fogFar *= 1 - 0.3 * w;
        u.uHorizon!.value.copy(mood.fog); u.uMid!.value.copy(mood.sky); u.uZenith!.value.lerp(RED.zenith, w * 0.85); u.uSmoke!.value.lerp(RED.smoke, w * 0.8);
        lights.sun.color.lerp(RED.sun, w * 0.8); lights.sun.intensity *= 1 - 0.3 * w;
        lights.hemi.color.lerp(RED.hemi, w * 0.7); lights.hemi.groundColor.lerp(RED.under, w * 0.75);
      }
      // The same mix the sky shader makes at its northern horizon, so land and sky meet in one colour.
      c.copy(mood.fog); c.r *= 0.936; c.g *= 0.776; c.b *= 0.76; c.lerp(u.uFurnace!.value, 0.30);
      // three.js blends fog after output encoding, so this has to be in display space like fogColor is.
      c.convertLinearToSRGB();
      u.uFoe!.value = 0.55 + 0.45 * t;
      u.uGloom!.value = Math.max(smoothstep(0.45, 0.95, t), Math.min(1, war * 1.1));
      worldUniforms.uFogNorth.value.set(c.r, c.g, c.b, u.uFoe!.value);
    },
  };
}
