import * as THREE from 'three';
import { worldUniforms } from '../../../materials/index.ts';
import type { V3 } from './field.ts';
import { KEY_GLSL, keyUniforms } from './key.ts';

/**
 * Light one sees in the air. Each point of the picture walks a few steps through the beam and asks at each whether the light gets there: so whatever
 * stands in it cuts its own shape out of it, and the edge of the hole is drawn in the dust all the way down.
 */
const VERT = 'varying vec3 vAt;\nvoid main() { vec4 w = modelMatrix * vec4( position, 1.0 ); vAt = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
const FRAG = /* glsl */`
varying vec3 vAt;
uniform float uTime, uThick;
uniform vec3 uFrom, uAlong, uHue;
uniform vec2 uSize;
${KEY_GLSL}
void main() {
  vec3 way = normalize( vAt - cameraPosition ), o = cameraPosition - uFrom;
  // Where the ray goes into the cylinder round the beam and where it comes out.
  vec3 d = way - uAlong * dot( way, uAlong ), m = o - uAlong * dot( o, uAlong );
  float a = dot( d, d ), b = dot( d, m ), c = dot( m, m ) - uSize.x * uSize.x, disc = b * b - a * c;
  if ( disc <= 0.0 || a < 1e-5 ) discard;
  float r = sqrt( disc ), t0 = max( ( - b - r ) / a, 0.2 ), t1 = ( - b + r ) / a, u = dot( o, uAlong ), v = dot( way, uAlong );
  if ( abs( v ) > 1e-4 ) { float p = - u / v, q = ( uSize.y - u ) / v; t0 = max( t0, min( p, q ) ); t1 = min( t1, max( p, q ) ); }
  if ( t1 <= t0 ) discard;
  float sum = 0.0, dither = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ), len = ( t1 - t0 ) / float( STEPS );
  for ( int i = 0; i < STEPS; i ++ ) {
    vec3 p = cameraPosition + way * ( t0 + len * ( float( i ) + dither ) );
    float dust = 0.75 + 0.25 * sin( p.x * 0.5 + p.y * 0.21 + uTime * 0.16 ) * sin( p.z * 0.6 - p.y * 0.17 + uTime * 0.11 );
    sum += keyAt( p ) * dust * ( 0.35 + 0.65 * smoothstep( uSize.y, 0.0, dot( p - uFrom, uAlong ) ) );
  }
  gl_FragColor = vec4( uHue * ( 1.0 - exp( - sum * len * uThick ) ) * exp( - t0 * 0.004 ), 1.0 );
}`;
export interface Shaft { readonly mesh: THREE.Mesh; look(eye: THREE.Vector3): void; dispose(): void }
export function createShaft(from: V3, to: V3, radius: number, hue: readonly [number, number, number], steps = 14, thick = 0.05): Shaft {
  const a = new THREE.Vector3(...from), dir = new THREE.Vector3(...to).sub(a), long = dir.length(); dir.normalize();
  const geo = new THREE.CylinderGeometry(radius * 1.05, radius * 1.05, long, 20, 1).translate(0, long / 2, 0), mat = new THREE.ShaderMaterial({ defines: { STEPS: steps }, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: worldUniforms.uTime, ...keyUniforms, uFrom: { value: a }, uAlong: { value: dir }, uSize: { value: new THREE.Vector2(radius, long) }, uHue: { value: new THREE.Vector3(...hue) }, uThick: { value: thick } } });
  const mesh = new THREE.Mesh(geo, mat); mesh.position.copy(a); mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); mesh.renderOrder = 5; mesh.name = 'shaft';
  const o = new THREE.Vector3();
  return { mesh, look(eye) { o.subVectors(eye, a); const u = o.dot(dir), inside = u > -2 && u < long + 2 && o.addScaledVector(dir, -u).length() < radius * 1.08 + 0.5; if (mat.side !== (inside ? THREE.BackSide : THREE.FrontSide)) { mat.side = inside ? THREE.BackSide : THREE.FrontSide; mat.depthTest = !inside; mat.needsUpdate = true; } }, dispose() { geo.dispose(); mat.dispose(); } };
}
