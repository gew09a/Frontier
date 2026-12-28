import * as THREE from 'three';
import { upsideDown } from '../../quickBatch.ts';
import { HAZE_GLSL, worldUniforms } from '../../../materials/index.ts';
import type { LightAt } from '../light.ts';
import { LAMPS, lampUniforms } from '../material.ts';
import { PLAIN } from '../../../graphics.ts';
import { KEY_GLSL, keyUniforms } from './key.ts';
import { landHeight, type Land } from './land.ts';

/**
 * Still water under a roof: one sees down into it where it is shallow, and further out it is black and holds everything that stands over it upside down.
 * The upside-down picture is drawn for real where the machine has room for it; where not, the water keeps the light that falls on it and nothing else.
 */
const VERT = /* glsl */`
attribute vec3 aLit;
attribute float aDeep;
uniform mat4 uMirrorAt;
varying vec3 vAt, vLit;
varying vec4 vMirror;
varying float vDeep;
void main() { vec4 w = modelMatrix * vec4( position, 1.0 ); vAt = w.xyz; vLit = aLit; vDeep = aDeep; vMirror = uMirrorAt * w; gl_Position = projectionMatrix * viewMatrix * w; }`;
const FRAG = /* glsl */`
varying vec3 vAt, vLit;
varying vec4 vMirror;
varying float vDeep;
uniform float uTime, uMirrored;
uniform sampler2D uMirror;
uniform vec3 uDeep, uFog;
uniform vec4 uLampAt[${LAMPS}], uLampHue[${LAMPS}];
${PLAIN ? 'uniform vec3 uKeyHue;\nfloat keyAt( vec3 p ) { return 0.8; }' : KEY_GLSL}
${HAZE_GLSL}
vec2 slope( vec2 p, float t ) {
  vec2 s = vec2( 0.0 );
  s += vec2( 0.8, 0.6 ) * cos( dot( p, vec2( 0.8, 0.6 ) ) * 0.9 + t * 0.6 ) * 0.010;
  s += vec2( -0.5, 0.86 ) * cos( dot( p, vec2( -0.5, 0.86 ) ) * 2.1 - t * 0.9 + sin( p.x * 0.7 ) ) * 0.012;
  s += vec2( 0.96, -0.28 ) * cos( dot( p, vec2( 0.96, -0.28 ) ) * 4.3 + t * 1.5 + sin( p.y * 1.3 ) * 1.4 ) * 0.011;
  s += vec2( 0.2, 0.98 ) * cos( dot( p, vec2( 0.2, 0.98 ) ) * 7.7 + t * 2.1 + sin( p.x * 2.3 ) ) * 0.007;
  return s;
}
void main() {
  vec3 way = vAt - cameraPosition; float far = length( way ); vec2 s = slope( vAt.xz, uTime ) / ( 1.0 + far * 0.012 );
  vec3 n = normalize( vec3( - s.x, 1.0, - s.y ) ), eye = - way / far; float up = max( dot( n, eye ), 0.0 ), rim = 0.16 + 0.84 * pow( 1.0 - up, 2.6 );
  // What the water itself gives back: next to nothing where it is deep.
  float through = max( vDeep, 0.0 ) / max( up, 0.18 ), body = 1.0 - exp( - through * 0.55 );
  vec3 c = uDeep * ( vLit * 1.4 + uKeyHue * keyAt( vAt ) * 0.35 ), mirror = vLit * 0.10;
  if ( uMirrored > 0.5 ) { vec2 q = vMirror.xy / vMirror.w + s * vec2( 1.6, 2.4 ) * clamp( 14.0 / far, 0.12, 1.0 ); mirror = pow( texture2D( uMirror, clamp( q, 0.002, 0.998 ) ).rgb, vec3( 2.2 ) ); }
  c = mix( c, mirror, rim * smoothstep( 0.0, 0.12, vDeep ) );
  vec3 r = reflect( - eye, n );
  for ( int i = 0; i < ${LAMPS}; i ++ ) { vec3 to = uLampAt[ i ].xyz - vAt; float d = length( to ), near = max( 1.0 - d / ( uLampAt[ i ].w * 2.2 ), 0.0 ); if ( near > 0.0 ) c += uLampHue[ i ].rgb * pow( max( dot( r, to / d ), 0.0 ), 220.0 ) * near * 0.8; }
  // A pale line where it touches stone.
  float lip = smoothstep( 0.16, 0.02, vDeep + 0.05 * sin( vAt.x * 3.0 + uTime ) * sin( vAt.z * 2.6 - uTime * 0.8 ) ) * smoothstep( -0.02, 0.02, vDeep );
  c += vLit * lip * 0.16;
  gl_FragColor = vec4( c, clamp( mix( body, 1.0, rim ), 0.0, 1.0 ) * smoothstep( -0.03, 0.03, vDeep ) );
  #include <colorspace_fragment>
  if ( uHaze.x > 0.0 ) gl_FragColor.rgb = mix( gl_FragColor.rgb, hazeColour( uFog, way ), hazeOf( way, cameraPosition.y ) );
}`;
/** Without shadows (Potato) nothing may ask for their map: a card that is given no map for it draws no water at all, and says so only in its log. */
/** What is to be seen in the water carries this layer; lights as well, or every material would have to be made a second time. */
export const IN_WATER = 5;
export interface Mere { readonly mesh: THREE.Mesh; /** From here one sees none of the water: spare the second picture. */ blind: boolean; update(fog: THREE.Color): void; dispose(): void }
/** `mirror`: how large the upside-down picture is, as a share of the real one; 0 for none. */
export function createMere(land: Land, y: number, light: LightAt, mirror: number, inside: (x: number, z: number) => boolean, cell = 3): Mere {
  const pos: number[] = [], lit: number[] = [], deep: number[] = [], idx: number[] = [], cols = Math.ceil(((land.cols - 1) * land.cell) / cell), rows = Math.ceil(((land.rows - 1) * land.cell) / cell), at = new Int32Array((cols + 1) * (rows + 1)).fill(-1), l = new Float32Array(3);
  const corner = (i: number, j: number): number => { const k = j * (cols + 1) + i; if (at[k]! >= 0) return at[k]!; const x = land.x0 + i * cell, z = land.z0 + j * cell; at[k] = pos.length / 3; pos.push(x, 0, z); light(x, y + 0.15, z, 0, 1, 0, '', l); lit.push(l[0]!, l[1]!, l[2]!); deep.push(y - landHeight(land, x, z)); return at[k]!; };
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const x = land.x0 + (i + 0.5) * cell, z = land.z0 + (j + 0.5) * cell; if (!inside(x, z)) continue; let low = Infinity; for (let e = 0; e < 4; e++) low = Math.min(low, landHeight(land, x + (e & 1 ? 0.5 : -0.5) * cell, z + (e >> 1 ? 0.5 : -0.5) * cell)); if (low > y) continue; const a = corner(i, j), b = corner(i + 1, j), c = corner(i, j + 1), d = corner(i + 1, j + 1); idx.push(a, c, b, b, c, d); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('aLit', new THREE.Float32BufferAttribute(lit, 3)); geo.setAttribute('aDeep', new THREE.Float32BufferAttribute(deep, 1)); geo.setIndex(idx); geo.computeBoundingSphere();
  const u = { uTime: worldUniforms.uTime, uHaze: worldUniforms.uHaze, uHazeSun: worldUniforms.uHazeSun, uHazeDir: worldUniforms.uHazeDir, ...keyUniforms, ...lampUniforms, uMirror: { value: null as THREE.Texture | null }, uMirrorAt: { value: new THREE.Matrix4() }, uMirrored: { value: 0 }, uDeep: { value: new THREE.Color('#0d2024') }, uFog: { value: new THREE.Color() } };
  const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, uniforms: u }), mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = y; mesh.renderOrder = 2; mesh.name = 'mere';
  // Where there is water at all, in squares: without one of them in the picture nothing has to be mirrored.
  const squares = new Map<number, THREE.Box3>(), there = new THREE.Frustum(), both = new THREE.Matrix4(), corner3 = new THREE.Vector3(); for (let k = 0; k < pos.length; k += 3) { const id = Math.floor(pos[k]! / 36) * 4096 + Math.floor(pos[k + 2]! / 36); let b = squares.get(id); if (!b) squares.set(id, (b = new THREE.Box3())); b.expandByPoint(corner3.set(pos[k]!, y, pos[k + 2]!)); }
  let target: THREE.WebGLRenderTarget | null = null, busy = false;
  const cam = new THREE.PerspectiveCamera(); cam.layers.set(IN_WATER); const size = new THREE.Vector2(), look = new THREE.Vector3(), eye = new THREE.Vector3(), plane = new THREE.Plane(), clip = new THREE.Vector4(), q = new THREE.Vector4();
  if (mirror > 0) mesh.onBeforeRender = (gl, scene, camera) => {
    if (busy || !(camera as THREE.PerspectiveCamera).isPerspectiveCamera) return;
    camera.getWorldPosition(eye); if (view.blind || eye.y < y) { u.uMirrored.value = 0; return; }
    there.setFromProjectionMatrix(both.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); let any = false; for (const b of squares.values()) if (there.intersectsBox(b)) { any = true; break; } if (!any) return;
    gl.getDrawingBufferSize(size); const w = Math.max(64, Math.round(size.x * mirror)), h = Math.max(64, Math.round(size.y * mirror));
    // As on the screen, or the air in it would have other colours.
    if (!target) { target = new THREE.WebGLRenderTarget(w, h); target.texture.colorSpace = THREE.SRGBColorSpace; (target as unknown as { isXRRenderTarget: boolean }).isXRRenderTarget = true; } else if (target.width !== w || target.height !== h) target.setSize(w, h);
    // The same eye, as far under the water as it is over it.
    const e = camera.matrixWorld.elements; cam.position.set(eye.x, 2 * y - eye.y, eye.z); cam.up.set(e[4]!, -e[5]!, e[6]!); cam.lookAt(look.set(-e[8]!, e[9]!, -e[10]!).add(cam.position)); cam.updateMatrixWorld();
    cam.projectionMatrix.copy((camera as THREE.PerspectiveCamera).projectionMatrix); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    u.uMirrorAt.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    // Nothing under the water gets into it.
    plane.set(new THREE.Vector3(0, 1, 0), -y + 0.03).applyMatrix4(cam.matrixWorldInverse); clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant); const p = cam.projectionMatrix.elements;
    q.set((Math.sign(clip.x) + p[8]!) / p[0]!, (Math.sign(clip.y) + p[9]!) / p[5]!, -1, (1 + p[10]!) / p[14]!); clip.multiplyScalar(2 / clip.dot(q)); p[2] = clip.x; p[6] = clip.y; p[10] = clip.z + 1; p[14] = clip.w; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    const was = gl.getRenderTarget(), shadows = gl.shadowMap.autoUpdate; busy = true; mesh.visible = false; gl.shadowMap.autoUpdate = false; upsideDown.on = true;
    try { gl.setRenderTarget(target); gl.clear(); gl.render(scene, cam); } finally { gl.setRenderTarget(was); gl.shadowMap.autoUpdate = shadows; mesh.visible = true; busy = false; upsideDown.on = false; }
    u.uMirror.value = target.texture; u.uMirrored.value = 1;
  };
  const view: Mere = { mesh, blind: false, update(fog) { u.uFog.value.copy(fog).convertLinearToSRGB(); }, dispose() { geo.dispose(); mat.dispose(); target?.dispose(); } };
  return view;
}
