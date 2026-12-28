import * as THREE from 'three';
import { HAZE_GLSL, worldUniforms } from '../../../materials/index.ts';
import { dice } from './dice.ts';

/** Hundreds of light things that drift over a whole valley: pages, ash, leaves. One call; where they are follows from the clock alone. */
export interface PagesPlan { x: number; z: number; /** Half the width and depth of where they are, and between which heights. */ wide: number; deep: number; low: number; high: number; many: number; size: number; hue: string }
const VERT = /* glsl */`
attribute vec4 aAt;
uniform float uTime, uMuch, uSize;
uniform vec4 uBox;
uniform vec2 uHigh;
varying vec3 vAt;
varying float vFace, vThere;
void main() {
  // Each goes its own round: it falls, is lifted, and turns over all the time.
  float t = uTime * ( 0.6 + 0.5 * aAt.w ) + aAt.w * 400.0, y = fract( aAt.y - uTime * ( 0.010 + 0.012 * aAt.w ) ); vThere = step( aAt.w, uMuch );
  vec3 p = vec3( uBox.x + ( fract( aAt.x + uTime * 0.0021 * ( 0.5 + aAt.w ) ) * 2.0 - 1.0 ) * uBox.z, mix( uHigh.x, uHigh.y, y ), uBox.y + ( fract( aAt.z - uTime * 0.0016 * ( 1.5 - aAt.w ) ) * 2.0 - 1.0 ) * uBox.w );
  p.xz += vec2( sin( t * 0.7 ), cos( t * 0.53 ) ) * 1.8; p.y += sin( t * 0.9 ) * 0.9;
  float a = t * 1.3, b = t * 0.81, ca = cos( a ), sa = sin( a ), cb = cos( b ), sb = sin( b ); vec3 q = vec3( position.x, position.y * 1.4, position.x * position.x * 0.5 ) * uSize;
  q = vec3( q.x * cb + q.z * sb, q.y, - q.x * sb + q.z * cb ); q = vec3( q.x, q.y * ca - q.z * sa, q.y * sa + q.z * ca ); vFace = abs( ca ); vAt = p + q;
  gl_Position = projectionMatrix * viewMatrix * vec4( vAt, 1.0 );
}`;
const FRAG = /* glsl */`
varying vec3 vAt;
varying float vFace, vThere;
uniform vec3 uHue, uFog;
${HAZE_GLSL}
void main() { if ( vThere < 0.5 ) discard; vec3 way = vAt - cameraPosition; gl_FragColor = vec4( mix( uHue * ( 0.62 + 0.38 * vFace ), hazeColour( uFog, way ), hazeOf( way, cameraPosition.y ) * 0.7 ), 1.0 ); }`;
export interface PagesView { readonly mesh: THREE.Mesh; /** 0 none … 1 all of them. */ much: number; update(fog: THREE.Color): void; dispose(): void }
export function createPages(p: PagesPlan): PagesView {
  const quad = new THREE.InstancedBufferGeometry(), plane = new THREE.PlaneGeometry(1, 1, 2, 1), at = Float32Array.from({ length: p.many * 4 }, (_, i) => dice(i, 5, 2)); quad.index = plane.index; quad.setAttribute('position', plane.getAttribute('position')); quad.setAttribute('aAt', new THREE.InstancedBufferAttribute(at, 4)); quad.instanceCount = p.many;
  const u = { uTime: worldUniforms.uTime, uHaze: worldUniforms.uHaze, uHazeSun: worldUniforms.uHazeSun, uHazeDir: worldUniforms.uHazeDir, uMuch: { value: 0 }, uBox: { value: new THREE.Vector4(p.x, p.z, p.wide, p.deep) }, uHigh: { value: new THREE.Vector2(p.low, p.high) }, uSize: { value: p.size }, uHue: { value: new THREE.Color().setStyle(p.hue, THREE.LinearSRGBColorSpace) }, uFog: { value: new THREE.Color() } };
  const mesh = new THREE.Mesh(quad, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, uniforms: u })); mesh.frustumCulled = false; mesh.name = 'pages'; mesh.visible = false;
  return { mesh, get much() { return u.uMuch.value; }, set much(v) { u.uMuch.value = v; mesh.visible = v > 0.001; }, update(c) { u.uFog.value.copy(c).convertLinearToSRGB(); }, dispose() { quad.dispose(); (mesh.material as THREE.Material).dispose(); mesh.removeFromParent(); } };
}
