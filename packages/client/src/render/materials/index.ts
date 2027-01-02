import * as THREE from 'three';

export { PAL, SCHOOL_GLOW, tone, mixTone } from './palette.ts';
export { createWorldMaterial, GAPS_MOST, giantShade, HAZE_GLSL, SPIN_ORBIT, structureDepthMaterial, toonBatchMaterial, toonCharacterMaterial, toonSoughtMaterial, toonStructureMaterial, toonWorldMaterial, viewFocus, worldUniforms, type WorldVariant } from './toon.ts';
export { chooseLook, inLook, LOOK, PAINTED, setStyle, style, STYLES, styleUniforms, type Look, type Style } from './look.ts';
export { outlineMaterial } from './outline.ts';
export { bePainted, loadSurfaces, PUDDLE_GLSL, SURFACES, surfaceUniforms, thrift, type Surface } from './surfaces.ts';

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
export { BUILDS, BUILT, byBuilt, byGrown, FLOWERS, GROWN, GROWS, LAND_GLSL, landTone, OTHER, SKY_FADE, WAY, type Way } from './way.ts';
export { DEAD_GLSL, USED, ZONED, zoneHour, zoneUniforms, type ZoneLook } from './used.ts';
