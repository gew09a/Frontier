import * as THREE from 'three';
import type { EnvironmentView } from '../../../contracts.ts';
import { worldUniforms } from '../../materials/index.ts';
import { dayClock, hourAt, newHour, type Hour } from './day.ts';
import { lightUniforms } from './light.ts';
import { createMoodMix, type MoodMix } from './moods.ts';
import { createContinentSky } from './sky.ts';
import { smoothstep } from '../noise.ts';

/**
 * Country and hour together make the light: sun, sky, haze and the colours of the land. Everything
 * else reads it from here.
 */
export interface Atmosphere {
  readonly object: THREE.Group;
  readonly sky: THREE.Mesh;
  readonly sun: THREE.DirectionalLight;
  readonly mood: EnvironmentView['mood'];
  readonly mix: MoodMix;
  readonly hour: Hour;
  /** Clouds in the light and in their own shade, as they are now. */
  readonly cloud: THREE.Color; readonly under: THREE.Color;
  /** `ground`: height of the land under the player. */
  update(dt: number, focus: THREE.Vector3, eye: THREE.Vector3, ground: number): void;
  dispose(): void;
}

/** How far from the player shadows reach, metres. */
const HALF = 34, SHADOW = 2048;
/** A night one can fight in: blue and full of moon, never black. */
const NIGHT = { haze: new THREE.Color('#263653'), mid: new THREE.Color('#213055'), high: new THREE.Color('#0f1733'), cloud: new THREE.Color('#33405c'), under: new THREE.Color('#141b2e'), moon: new THREE.Color('#a9bfee'), sky: new THREE.Color('#8ba3d6'), soil: new THREE.Color('#4d5774') };
const DAWN = new THREE.Color('#ff9152'), DAWN_HAZE = new THREE.Color('#e3a27c'), LOW_SUN = new THREE.Color('#ff9d5c');

export function createAtmosphere(): Atmosphere {
  const object = new THREE.Group(), sky = createContinentSky(), mix = createMoodMix(), hour = newHour(), u = sky.u;
  object.name = 'air';
  const sun = new THREE.DirectionalLight('#ffe7c4', 2.6), hemi = new THREE.HemisphereLight('#b3bde2', '#a07f6c', 1.7), cam = sun.shadow.camera;
  sun.castShadow = true; sun.shadow.mapSize.set(SHADOW, SHADOW);
  cam.left = cam.bottom = -HALF; cam.right = cam.top = HALF; cam.near = 5; cam.far = 190;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04; sun.shadow.radius = 1.6; sun.shadow.intensity = 0.78;
  object.add(sky.mesh, sun, sun.target, hemi);
  const mood: EnvironmentView['mood'] = { sky: new THREE.Color(), fog: new THREE.Color(), fogNear: 60, fogFar: 2000, exposure: 1, viewFar: 14_000, viewNear: 0.2 };
  const right = new THREE.Vector3(), up = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), haze = new THREE.Color(), c = new THREE.Color(), texel = (HALF * 2) / SHADOW;
  let flash = 0, nextFlash = 6, seed = 1, base = -1e9, drift = 0;
  const dice = (): number => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

  /** Whole texels of the shadow map, or its edges crawl as the player walks. */
  const follow = (f: THREE.Vector3): void => {
    const d = hour.light;
    right.crossVectors(UP, d).normalize(); up.crossVectors(d, right);
    const a = Math.round(f.dot(right) / texel) * texel, b = Math.round(f.dot(up) / texel) * texel, w = f.dot(d);
    sun.target.position.set(0, 0, 0).addScaledVector(right, a).addScaledVector(up, b).addScaledVector(d, w);
    sun.position.copy(sun.target.position).addScaledVector(d, 95);
  };

  return {
    object, sky: sky.mesh, sun, mood, mix, hour, cloud: u.uCloud!.value as THREE.Color, under: u.uUnder!.value as THREE.Color,
    update(dt, focus, eye, ground) {
      const high = Math.max(0, eye.y - ground - 20);
      base = base < -1e3 ? ground : base + (ground - base) * (1 - Math.exp(-dt * 0.35));
      mix.update(dt, focus.x, focus.z, high);
      hourAt(dayClock.now(), hour);
      const m = mix.now, dusk = m.dusk, night = (1 - hour.day) * (1 - dusk * 0.6), glow = hour.glow * (1 - dusk) * (1 - m.cover * 0.45);
      lightUniforms.uNight.value = night;
      lightUniforms.uShimmer.value = Math.min(1, m.heat) * hour.strength * (1 - m.cover);

      // ── Sky ──
      haze.copy(m.haze).lerp(DAWN_HAZE, glow * 0.42).lerp(NIGHT.haze, night * (1 - dusk) * 0.93);
      (u.uHorizon!.value as THREE.Color).copy(haze);
      (u.uMid!.value as THREE.Color).copy(m.mid).lerp(NIGHT.mid, night * 0.95); (u.uHigh!.value as THREE.Color).copy(m.high).lerp(NIGHT.high, night * 0.95);
      (u.uCloud!.value as THREE.Color).copy(m.cloud).multiplyScalar(1 - 0.3 * glow).lerp(NIGHT.cloud, night * 0.95); (u.uUnder!.value as THREE.Color).copy(m.under).lerp(NIGHT.under, night * 0.95);
      (u.uDawn!.value as THREE.Color).copy(DAWN); u.uGlow!.value = glow; u.uCover!.value = m.cover; u.uDusk!.value = dusk; u.uEmber!.value = m.ember; u.uStorm!.value = m.storm;
      u.uAurora!.value = m.aurora; u.uWild!.value = m.wild; (u.uSun!.value as THREE.Vector3).copy(hour.sun); (u.uMoon!.value as THREE.Vector3).copy(hour.moon);

      // ── Lightning: two or three beats, then dark again. ──
      if (m.storm > 0.05) {
        nextFlash -= dt;
        if (nextFlash < 0) { flash = 1; nextFlash = (3 + dice() * 9) / m.storm; const a = dice() * 6.283; (u.uFlashDir!.value as THREE.Vector3).set(Math.sin(a) * 0.9, 0.35, Math.cos(a) * 0.9).normalize(); }
      }
      flash = Math.max(0, flash - dt * 2.2);
      const beat = flash > 0 ? flash * (0.35 + 0.65 * Math.abs(Math.sin(flash * 11))) : 0;
      u.uFlash!.value = beat * m.storm;

      // ── Sun or moon, and the light from everywhere ──
      const moonlit = hour.sun.y < -0.03;
      sun.color.copy(m.sun); if (moonlit && dusk < 0.5) sun.color.copy(NIGHT.moon); else sun.color.lerp(LOW_SUN, glow * 0.62);
      sun.intensity = m.sunI * (dusk + (1 - dusk) * hour.strength);
      hemi.color.copy(m.sky).lerp(DAWN_HAZE, glow * 0.25).lerp(NIGHT.sky, night * 0.9); hemi.groundColor.copy(m.soil).lerp(NIGHT.soil, night * 0.85);
      hemi.intensity = m.hemiI * (1 - 0.18 * night) * (1 - 0.12 * glow) + beat * m.storm * 2.6;
      follow(focus);
      lightUniforms.uSunDir.value.copy(moonlit ? hour.moon : hour.sun); lightUniforms.uSunCol.value.copy(sun.color).multiplyScalar(0.36 * sun.intensity * (1 - m.cover * 0.55));
      lightUniforms.uSkyLow.value.copy(haze); lightUniforms.uSkyHigh.value.copy(u.uHigh!.value as THREE.Color).lerp(u.uCloud!.value as THREE.Color, m.cover * 0.5);

      // Shadows of single clouds. Under a closed sky there are none, and at night nobody sees them.
      drift += dt * 9 * Math.max(0.3, m.wind);
      worldUniforms.uShade.value.set(0.66 * hour.strength * (1 - dusk) * (moonlit ? 0 : 1) * smoothstep(0.06, 0.24, m.cover) * (1 - smoothstep(0.72, 0.92, m.cover)), m.cover, drift, drift * 0.38);

      // ── Air ──
      const h = worldUniforms.uHaze.value;
      // From above one looks through less of what lies in the valleys, and further.
      h.set(m.sight / (1 + high / 700), m.mist, 1 / Math.max(4, m.mistTop), Math.max(0, base) + 1);
      c.copy(haze).lerp(sun.color, 0.55).multiplyScalar(1.05).convertLinearToSRGB();
      worldUniforms.uHazeSun.value.set(Math.min(1, c.r), Math.min(1, c.g), Math.min(1, c.b), (0.34 + 0.4 * glow) * (1 - m.cover * 0.6) * (1 - night * 0.7) * (1 - dusk));
      worldUniforms.uHazeDir.value.copy(moonlit ? hour.moon : hour.sun);
      worldUniforms.uPall.value.set(m.tint.r, m.tint.g, m.tint.b, m.keep);
      worldUniforms.uWind.value.z = m.wind * (0.7 + 0.4 * Math.sin(worldUniforms.uTime.value * 0.31) + 0.2 * Math.sin(worldUniforms.uTime.value * 0.83));
      worldUniforms.uFogLift.value = 0; worldUniforms.uFogNorth.value.w = 0;
      // People and effects still fade in the plain fog: put it where it comes out alike.
      mood.fog.copy(haze); mood.sky.copy(haze);
      const total = m.sight + m.mist * 0.8; mood.fogNear = 0.05 / total; mood.fogFar = 2.1 / total;
    },
    dispose() { sky.dispose(); sun.shadow.map?.dispose(); sun.dispose(); hemi.dispose(); object.removeFromParent(); },
  };
}
