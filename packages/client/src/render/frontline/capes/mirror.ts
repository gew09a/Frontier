import * as THREE from 'three';
import { createWorldMaterial } from '../../materials/index.ts';

/**
 * What stands on the sand, upside down in the pools between: every corner is turned over at the water and then laid where the eye would see it on the water itself. So it lies flat on the pools at the water's own depth: whatever stands before it
 * covers it, and where the sand is higher than the water there is none. One draw call for the whole shore, with the plainest shapes there are.
 */
const LEVEL = 0.05;
let material: THREE.MeshToonMaterial | null = null;
export function mirrorMaterial(): THREE.MeshToonMaterial {
  if (material) return material;
  material = createWorldMaterial({ key: 'cape-mirror', fogBase: 0.3, patch: (s) => {
    s.vertexShader = s.vertexShader.replace('void main() {', 'varying float vMirror;\nvoid main() {').replace('#include <project_vertex>', `{
      vec3 up_ = transformed; up_.y = max( up_.y, ${(LEVEL + 0.02).toFixed(2)} ); float high_ = up_.y, eye_ = cameraPosition.y - ${LEVEL.toFixed(2)};
      vec3 down_ = vec3( up_.x, ${(2 * LEVEL).toFixed(2)} - up_.y, up_.z ); transformed = cameraPosition + ( down_ - cameraPosition ) * ( eye_ / max( cameraPosition.y - down_.y, 0.01 ) );
      // Small waves pull it sideways, the more the higher up it stands.
      transformed.xz += vec2( sin( high_ * 1.9 + uTime * 1.3 ), cos( high_ * 1.4 + uTime * 1.1 ) ) * 0.05;
      vMirror = eye_ <= 0.0 ? 0.0 : mix( 0.62, 0.16, smoothstep( 0.03, 0.45, normalize( cameraPosition - transformed ).y ) ) * ( 1.0 - 0.55 * smoothstep( 8.0, 60.0, high_ ) );
    }\n#include <project_vertex>`);
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying float vMirror;\nvoid main() {'); const i = s.fragmentShader.lastIndexOf('}'); s.fragmentShader = `${s.fragmentShader.slice(0, i)}\n  gl_FragColor = vec4( gl_FragColor.rgb * 0.86, vMirror );\n}`;
  } });
  Object.assign(material, { transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -6, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
  return material;
}
