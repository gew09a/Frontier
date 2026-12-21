import * as THREE from 'three';

export { PAL, SCHOOL_GLOW, tone, mixTone } from './palette.ts';
export { toonCharacterMaterial, toonWorldMaterial, worldUniforms } from './toon.ts';
export { outlineMaterial } from './outline.ts';

/**
 * Renderer settings the palette was graded under. Call once after creating the renderer.
 * Linear on purpose: the lights are balanced so sunlit cream lands just under 1.0. ACES greys the
 * brass, and Khronos Neutral subtracts a specular floor that pushes painted colours to neon.
 */
export function applyRendererGrade(renderer: THREE.WebGLRenderer, exposure = 1): void {
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.LinearToneMapping;
  renderer.toneMappingExposure = exposure;
  renderer.shadowMap.type = THREE.PCFShadowMap;
}
