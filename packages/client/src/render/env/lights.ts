import * as THREE from 'three';

export interface LightRig { sun: THREE.DirectionalLight; hemi: THREE.HemisphereLight; group: THREE.Group; /** `from`: where the light comes from, if not from where it always does. */ follow(focus: THREE.Vector3, from?: THREE.Vector3): void; /** How far shadows reach now, metres to each side. */ reach(half: number, size?: number): void; dispose(): void }

/** Late afternoon, sun low in the south-west: enemies facing the players catch the key light. For whatever stands outside of the hours; under the open sky see continent/day.ts. */
export const SUN_DIR = new THREE.Vector3(-0.62, 0.72, 0.5).normalize();

const SHADOW_SIZE = 2048;
/** With a card that draws the whole finish they reach so far, on a map as fine as that. Where they end they fade out (materials/share.ts). */
export const WIDE_M = 52, WIDE_SIZE = 4096;

/** Another size of the field; the renderer makes the new map by itself. */
export function shadowField(sun: THREE.DirectionalLight, half: number, size: number): void {
  const c = sun.shadow.camera; if (c.right === half && sun.shadow.mapSize.x === size) return;
  c.left = c.bottom = -half; c.right = c.top = half; c.updateProjectionMatrix(); sun.shadow.mapSize.set(size, size); sun.shadow.map?.dispose(); sun.shadow.map = null;
}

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
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.035; sun.shadow.radius = 1.6; sun.shadow.intensity = 0.85;
  const hemi = new THREE.HemisphereLight('#b3bde2', '#a07f6c', 1.7);
  group.add(sun, sun.target, hemi);

  const UP = new THREE.Vector3(0, 1, 0), right = new THREE.Vector3(), up = new THREE.Vector3();
  let texel = (half * 2) / SHADOW_SIZE;
  return {
    sun, hemi, group,
    reach(wide, size = SHADOW_SIZE) { shadowField(sun, wide, size); texel = (wide * 2) / size; },
    follow(focus, from = SUN_DIR) {
      right.crossVectors(UP, from).normalize(); up.crossVectors(from, right);
      // Snap to whole shadow texels, otherwise edges crawl as the player moves.
      const u = Math.round(focus.dot(right) / texel) * texel, v = Math.round(focus.dot(up) / texel) * texel, w = focus.dot(from);
      sun.target.position.set(0, 0, 0).addScaledVector(right, u).addScaledVector(up, v).addScaledVector(from, w);
      sun.position.copy(sun.target.position).addScaledVector(from, 60);
    },
    dispose() { sun.shadow.map?.dispose(); sun.dispose(); hemi.dispose(); group.removeFromParent(); },
  };
}
