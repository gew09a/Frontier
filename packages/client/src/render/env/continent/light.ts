import * as THREE from 'three';
import { SUN_DIR } from '../lights.ts';

/** The light of the moment, for everything that is not lit by three.js itself: water, sky, haze, distant woods. Set once per frame by sky.ts. */
export const lightUniforms = {
  /** Towards the sun, or towards the moon at night. */
  uSunDir: { value: SUN_DIR.clone() },
  uSunCol: { value: new THREE.Color('#ffe7c4') },
  /** The sky just over the horizon, and overhead. */
  uSkyLow: { value: new THREE.Color('#9fb0b8') },
  uSkyHigh: { value: new THREE.Color('#5c7f9c') },
  /** 0 day … 1 deep night. */
  uNight: { value: 0 },
  /** 0..1: the air over the ground is so hot that it mirrors the sky. */
  uShimmer: { value: 0 },
};
