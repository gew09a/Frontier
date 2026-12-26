import * as THREE from 'three';

export interface LightRig { sun: THREE.DirectionalLight; hemi: THREE.HemisphereLight; group: THREE.Group; follow(focus: THREE.Vector3): void; /** How far shadows reach now, metres to each side. */ reach(half: number, size?: number): void; dispose(): void }

/** Late afternoon, sun low in the south-west: enemies facing the players catch the key light. */
export const SUN_DIR = new THREE.Vector3(-0.62, 0.72, 0.5).normalize();

const SHADOW_SIZE = 2048;
/** With a card that draws the whole finish they reach so far, on a map as fine as that. Where they end they fade out (materials/share.ts). */
export const WIDE_M = 52, WIDE_SIZE = 4096;

/**
 * Another size of the field; the renderer makes the new map by itself. `high`: how far off the sun hangs. It has to look past the highest cliff at the
 * edge of the field, or its shadow is cut off at a stroke when one takes a step.
 */
export function shadowField(sun: THREE.DirectionalLight, half: number, size: number, high: number, below: number): void {
  const c = sun.shadow.camera; if (c.right === half && sun.shadow.mapSize.x === size) return;
  c.left = c.bottom = -half; c.right = c.top = half; c.near = 5; c.far = high + below; c.updateProjectionMatrix(); sun.shadow.bias = -0.05 / (c.far - c.near); sun.shadow.mapSize.set(size, size); sun.shadow.map?.dispose(); sun.shadow.map = null;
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

  const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), SUN_DIR).normalize(), up = new THREE.Vector3().crossVectors(SUN_DIR, right);
  let texel = (half * 2) / SHADOW_SIZE, high = 60;
  return {
    sun, hemi, group,
    reach(wide, size = SHADOW_SIZE) { high = wide > 34 ? 130 : 60; shadowField(sun, wide, size, high, wide > 34 ? 110 : 70); texel = (wide * 2) / size; },
    follow(focus) {
      // Snap to whole shadow texels, otherwise edges crawl as the player moves.
      const u = Math.round(focus.dot(right) / texel) * texel, v = Math.round(focus.dot(up) / texel) * texel, w = focus.dot(SUN_DIR);
      sun.target.position.set(0, 0, 0).addScaledVector(right, u).addScaledVector(up, v).addScaledVector(SUN_DIR, w);
      sun.position.copy(sun.target.position).addScaledVector(SUN_DIR, high);
    },
    dispose() { sun.shadow.map?.dispose(); sun.dispose(); hemi.dispose(); group.removeFromParent(); },
  };
}
