import * as THREE from 'three';
import { inLook } from '../materials/look.ts';

export interface LightRig { sun: THREE.DirectionalLight; hemi: THREE.HemisphereLight; group: THREE.Group; follow(focus: THREE.Vector3): void; dispose(): void }

/** Late afternoon, sun low in the south-west: enemies facing the players catch the key light. */
export const SUN_DIR = new THREE.Vector3(-0.62, 0.72, 0.5).normalize();

const SHADOW_SIZE = 2048;

/**
 * Warm key against a cool violet-blue fill. The toon ramp turns that contrast into the shadow tint.
 * `half`: how far from the player shadows reach. A wood needs more than a field, or its roof would end in the air.
 */
export function createLightRig(half = 21): LightRig {
  const group = new THREE.Group();
  const sun = new THREE.DirectionalLight('#ffe7c4', 2.6);
  sun.position.copy(SUN_DIR).multiplyScalar(60);
  sun.castShadow = true;
  sun.shadow.mapSize.set(SHADOW_SIZE, SHADOW_SIZE);
  const c = sun.shadow.camera;
  c.left = c.bottom = -half; c.right = c.top = half; c.near = 5; c.far = 130;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.035; sun.shadow.radius = inLook(3.6, 1.6); sun.shadow.intensity = 0.85;
  const hemi = new THREE.HemisphereLight('#b3bde2', '#a07f6c', 1.7);
  group.add(sun, sun.target, hemi);

  const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), SUN_DIR).normalize(), up = new THREE.Vector3().crossVectors(SUN_DIR, right);
  const texel = (half * 2) / SHADOW_SIZE;
  return {
    sun, hemi, group,
    follow(focus) {
      // Snap to whole shadow texels, otherwise edges crawl as the player moves.
      const u = Math.round(focus.dot(right) / texel) * texel, v = Math.round(focus.dot(up) / texel) * texel, w = focus.dot(SUN_DIR);
      sun.target.position.set(0, 0, 0).addScaledVector(right, u).addScaledVector(up, v).addScaledVector(SUN_DIR, w);
      sun.position.copy(sun.target.position).addScaledVector(SUN_DIR, 60);
    },
    dispose() { sun.shadow.map?.dispose(); sun.dispose(); hemi.dispose(); group.removeFromParent(); },
  };
}
