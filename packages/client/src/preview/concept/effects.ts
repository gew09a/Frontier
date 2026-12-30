import * as THREE from 'three';
import { HAZE_GLSL, worldUniforms } from '../../render/materials/index.ts';
import { dice, fuse, many, paint, soft, solid, type P3, type Stand, type Tint } from './kit.ts';

/** What lies in the air and on the water of a concept picture: beams of sun, mist, the shine round lamps, birds, falling petals, and water that shows what stands over it. */
const shown = (c: Tint): THREE.Color => (typeof c === 'string' ? new THREE.Color(c) : c.clone()).convertLinearToSRGB();
const SQUEEZE = /* glsl */`
void squeeze( float d ) { if ( d > 300.0 ) { float z0 = ( - projectionMatrix[2][2] * 300.0 + projectionMatrix[3][2] ) / 300.0; gl_Position.z = gl_Position.w * ( z0 + ( 0.99999 - z0 ) * min( 1.0, log( d / 300.0 ) / 4.1 ) ); } }`;
const NOISE = /* glsl */`
float hash1( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
float soft1( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( hash1( i ), hash1( i + vec2( 1, 0 ) ), f.x ), mix( hash1( i + vec2( 0, 1 ) ), hash1( i + vec2( 1, 1 ) ), f.x ), f.y ); }
float cloud1( vec2 p ) { return soft1( p ) * 0.5 + soft1( p * 2.1 + 3.1 ) * 0.27 + soft1( p * 4.3 + 7.7 ) * 0.15 + soft1( p * 8.9 + 1.3 ) * 0.08; }`;
const airUniforms = { uHaze: worldUniforms.uHaze, uHazeSun: worldUniforms.uHazeSun, uHazeDir: worldUniforms.uHazeDir, uTime: worldUniforms.uTime };
const quads = (n: number, tall: number): THREE.InstancedBufferGeometry => { const g = new THREE.InstancedBufferGeometry(), pos: number[] = [], idx: number[] = []; for (let i = 0; i <= tall; i++) { pos.push(-1, i / tall, 0, 1, i / tall, 0); if (i) { const a = i * 2 - 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); } } g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.instanceCount = n; return g; };

export interface Beam { /** Where it meets the ground. */ at: P3; r: number; long: number; much?: number }
/** Light one can see: `sun` as in sunAt. */
export function beams(list: readonly Beam[], sun: THREE.Vector3, c: Tint = '#fff0b8', much = 0.3): THREE.Mesh {
  const g = quads(list.length, 8); g.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap((b) => [...b.at, b.r])), 4)); g.setAttribute('aHow', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap((b, i) => [b.long, b.much ?? 1, i * 1.37, 0])), 4));
  const m = new THREE.ShaderMaterial({ uniforms: { ...airUniforms, uSun: { value: sun.clone().normalize() }, uColour: { value: shown(c) }, uMuch: { value: much } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false, vertexShader: /* glsl */`
attribute vec4 aAt, aHow; uniform vec3 uSun; varying vec4 vP; ${SQUEEZE}
void main() { float t = position.y; vec3 low = ( modelMatrix * vec4( aAt.xyz, 1.0 ) ).xyz, dir = normalize( mat3( modelMatrix ) * uSun ), c = low + dir * aHow.x * t, way = cameraPosition - c, side = normalize( cross( dir, way ) );
  c += side * position.x * aAt.w * mix( 1.3, 0.62, t ); vP = vec4( position.x, t, aHow.y * smoothstep( aAt.w * 0.6, aAt.w * 2.4, length( cross( way, dir ) ) ), aHow.z ); vec4 mv = viewMatrix * vec4( c, 1.0 ); gl_Position = projectionMatrix * mv; squeeze( - mv.z ); }`, fragmentShader: /* glsl */`
varying vec4 vP; uniform vec3 uColour; uniform float uMuch; ${NOISE}
void main() { float x = vP.x, e = 1.0 - x * x, bands = 0.45 + 0.75 * soft1( vec2( x * 3.2 + vP.w * 9.0, vP.y * 0.7 + vP.w ) ) * ( 0.6 + 0.8 * soft1( vec2( x * 9.0 - vP.w * 5.0, vP.y * 0.4 ) ) );
  float a = e * e * bands * smoothstep( 0.0, 0.22, vP.y ) * smoothstep( 1.0, 0.45, vP.y ) * vP.z * uMuch; if ( a < 0.003 ) discard; gl_FragColor = vec4( uColour * a, 1.0 ); }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 8; return o;
}
export interface Bank { at: P3; /** Half as wide, and how high, metres. */ wide: number; high: number; much?: number }
/** Mist, spray, smoke, low cloud: soft pictures that face the lens. */
export function mist(list: readonly Bank[], c: Tint, much = 0.5, o: { size?: number } = {}): THREE.Mesh {
  const g = quads(list.length, 1); g.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap((b) => [...b.at, b.wide])), 4)); g.setAttribute('aHow', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap((b, i) => [b.high, b.much ?? 1, i * 3.71, 0])), 4));
  const m = new THREE.ShaderMaterial({ uniforms: { ...airUniforms, fogColor: { value: new THREE.Color() }, fogNear: { value: 1 }, fogFar: { value: 2 }, uColour: { value: shown(c) }, uMuch: { value: much }, uSize: { value: o.size ?? 1 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true, vertexShader: /* glsl */`
attribute vec4 aAt, aHow; varying vec4 vP; varying vec3 vWay; ${SQUEEZE}
void main() { vec3 c = ( modelMatrix * vec4( aAt.xyz, 1.0 ) ).xyz, way = c - cameraPosition, side = normalize( vec3( - way.z, 0.0, way.x ) ), up = normalize( mix( vec3( 0, 1, 0 ), cross( side, normalize( way ) ), 0.5 ) ); c += side * position.x * aAt.w + up * ( position.y - 0.35 ) * aHow.x;
  vP = vec4( position.x, position.y * 2.0 - 1.0, aHow.y * smoothstep( aAt.w * 0.15, aAt.w * 0.9, length( way ) ), aHow.z ); vWay = c - cameraPosition; vec4 mv = viewMatrix * vec4( c, 1.0 ); gl_Position = projectionMatrix * mv; squeeze( - mv.z ); }`, fragmentShader: /* glsl */`
varying vec4 vP; varying vec3 vWay; uniform vec3 uColour, fogColor; uniform float uMuch, uSize; ${HAZE_GLSL} ${NOISE}
void main() { float d = 1.0 - smoothstep( 0.1, 1.0, length( vP.xy ) ), n = cloud1( vP.xy * vec2( 2.6, 1.3 ) * uSize + vP.w ), a = d * smoothstep( 0.18, 0.72, n + d * 0.25 ) * vP.z * uMuch; if ( a < 0.004 ) discard;
  gl_FragColor = vec4( mix( uColour, hazeColour( fogColor, vWay ), hazeOf( vWay, cameraPosition.y ) * 0.7 ), a ); }` });
  const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.renderOrder = 7; return q;
}
export interface Shine { at: P3; r?: number; tint?: Tint; much?: number }
/** What one sees round a lamp in the air: by day as well, if `much` says so. `r` in metres. */
export function halos(list: readonly Shine[], c: Tint = '#ffb14a', r = 2, much = 0.8): THREE.Mesh {
  const g = quads(list.length, 1), k = new THREE.Color(); g.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap((b) => [...b.at, b.r ?? r])), 4)); g.setAttribute('aTint', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap((b) => { k.copy(shown(b.tint ?? c)); return [k.r, k.g, k.b, b.much ?? 1]; })), 4));
  const m = new THREE.ShaderMaterial({ uniforms: { ...airUniforms, uMuch: { value: much } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, vertexShader: /* glsl */`
attribute vec4 aAt, aTint; varying vec2 vP; varying vec4 vTint; ${HAZE_GLSL} ${SQUEEZE}
void main() { vec4 mv = viewMatrix * modelMatrix * vec4( aAt.xyz, 1.0 ); float d = - mv.z, r = max( aAt.w, d * 0.0024 ); vP = vec2( position.x, position.y * 2.0 - 1.0 ); mv.xy += vP * r; mv.xyz *= 1.0 - min( 0.3, aAt.w * 0.6 / max( d, 1.0 ) ); vTint = vec4( aTint.rgb, aTint.a * ( 1.0 - 0.8 * hazeOf( ( modelMatrix * vec4( aAt.xyz, 1.0 ) ).xyz - cameraPosition, cameraPosition.y ) ) ); gl_Position = projectionMatrix * mv; squeeze( d ); }`, fragmentShader: /* glsl */`
varying vec2 vP; varying vec4 vTint; uniform float uMuch;
void main() { float r = length( vP ), o = max( 0.0, 1.0 - r ), core = 1.0 - smoothstep( 0.05, 0.22, r ), a = ( core + pow( o, 4.0 ) * 0.75 + o * o * 0.18 ) * vTint.a * uMuch; if ( a < 0.004 ) discard; gl_FragColor = vec4( mix( vTint.rgb, vec3( 1.0, 0.95, 0.82 ), core * 0.8 ) * a, 1.0 ); }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 9; return o;
}
/** Birds on the wing, in three positions of it. `at` where, yaw where to. A body of one metre from wing to wing at s 1. */
export function birds(list: readonly Stand[], white: Tint = '#f2efe6', dark: Tint = '#8a8a90'): THREE.Group {
  const g = new THREE.Group(), pose = (up: number): THREE.Mesh => { const pos: number[] = [], tri = (...p: number[]): void => { pos.push(...p); }; for (const s of [-1, 1]) { tri(0, 0, 0.13, s * 0.24, up * 0.12, 0.10, 0, 0, -0.10); tri(s * 0.24, up * 0.12, 0.10, s * 0.24, up * 0.12, -0.07, 0, 0, -0.10); tri(s * 0.24, up * 0.12, 0.10, s * 0.52, up * 0.05, -0.08, s * 0.24, up * 0.12, -0.07); } tri(0, 0.02, 0.26, 0.05, 0, 0.05, -0.05, 0, 0.05); tri(0.05, 0, 0.05, 0, 0, -0.24, -0.05, 0, 0.05); tri(0, 0, -0.16, 0.06, 0, -0.3, -0.06, 0, -0.3); const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); return solid(b, (p, _n, out) => { out.set(white).lerp(new THREE.Color(dark), Math.abs(p.x) > 0.4 ? 0.9 : 0.1); }, { both: true, glow: 0.6 }); };
  for (const [i, up] of [1.6, 0.4, -0.9].entries()) { const l = list.filter((_, k) => k % 3 === i); if (l.length) { const o = many(pose(up), l); o.castShadow = false; g.add(o); } } return g;
}
/** Leaves or petals in the air, in a box round a place. */
export function falling(n: number, box: readonly [P3, P3], tints: readonly string[], s = 0.14, seed = 3): THREE.InstancedMesh {
  const r = dice(seed), b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -1, 0.55, 0.12, 0, -0.55, 0.12, 0, 0.55, 0.12, 0, 0, 0, 1, -0.55, 0.12, 0], 3));
  const o = many(solid(b, paint('#ffffff'), { both: true }), Array.from({ length: n }, () => ({ at: [box[0][0] + (box[1][0] - box[0][0]) * r(), box[0][1] + (box[1][1] - box[0][1]) * r(), box[0][2] + (box[1][2] - box[0][2]) * r()] as P3, yaw: r() * 6.28, tilt: [r() * 6.28, r() * 6.28] as const, s: s * (0.6 + 0.8 * r()), tint: tints[Math.floor(r() * tints.length)]! }))); o.castShadow = false; return o;
}

export interface Wet { deep: Tint; shallow?: Tint; /** What lies near and overhead in the sky it shows, where it has no mirror. */ low?: Tint; high?: Tint; /** 0..1: it shows what stands over it. Costs a second picture. */ mirror?: number; /** How large the ripples are, metres, and how rough. */ ripple?: number; rough?: number; /** Which way the sun stands. */ sun?: THREE.Vector3; glitter?: number; clear?: number; foam?: Tint }
/** Water lying level. `aShore` on its corners, if there: 0 in the deep to 1 at the edge, where it is shallow and has foam. */
export function water(g: THREE.BufferGeometry, o: Wet): THREE.Mesh {
  if (!g.getAttribute('aShore')) g.setAttribute('aShore', new THREE.BufferAttribute(new Float32Array(g.getAttribute('position').count), 1));
  const rt = o.mirror ? new THREE.WebGLRenderTarget(1200, 600, { samples: 2, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }) : null;
  if (rt) { rt.texture.colorSpace = THREE.SRGBColorSpace; rt.texture.internalFormat = 'RGBA8'; (rt as THREE.WebGLRenderTarget & { isXRRenderTarget?: boolean }).isXRRenderTarget = true; }
  const u = { ...airUniforms, fogColor: { value: new THREE.Color() }, fogNear: { value: 1 }, fogFar: { value: 2 }, uDeep: { value: shown(o.deep) }, uShallow: { value: shown(o.shallow ?? o.deep) }, uLow: { value: shown(o.low ?? '#cfdde2') }, uHigh: { value: shown(o.high ?? '#6fa0c4') }, uFoam: { value: shown(o.foam ?? '#f2f6f4') }, uMirror: { value: rt?.texture ?? null }, uHow: { value: new THREE.Vector4(o.mirror ?? 0, o.ripple ?? 6, o.rough ?? 0.05, o.glitter ?? 0.6) }, uSun: { value: (o.sun ?? new THREE.Vector3(0, 1, 0)).clone().normalize() }, uClear: { value: o.clear ?? 0 }, uMat: { value: new THREE.Matrix4() } };
  const m = new THREE.ShaderMaterial({ uniforms: u, fog: true, side: THREE.DoubleSide, transparent: (o.clear ?? 0) > 0, depthWrite: true, vertexShader: /* glsl */`
attribute float aShore; varying vec3 vAt, vSunW; varying float vShore; varying vec4 vSeen; uniform mat4 uMat; uniform vec3 uSun; ${SQUEEZE}
void main() { vec4 w = modelMatrix * vec4( position, 1.0 ); vAt = w.xyz; vShore = aShore; vSunW = normalize( mat3( modelMatrix ) * uSun ); vSeen = uMat * w; vec4 mv = viewMatrix * w; gl_Position = projectionMatrix * mv; squeeze( - mv.z ); }`, fragmentShader: /* glsl */`
varying vec3 vAt, vSunW; varying float vShore; varying vec4 vSeen; uniform vec3 uDeep, uShallow, uLow, uHigh, uFoam, fogColor; uniform sampler2D uMirror; uniform vec4 uHow; uniform float uTime, uClear; ${HAZE_GLSL} ${NOISE}
float high1( vec2 p ) { return soft1( p * vec2( 1.0, 1.5 ) + uTime * 0.05 ) * 0.5 + soft1( p * 2.3 - uTime * 0.07 ) * 0.28 + soft1( p * 5.1 + 4.0 ) * 0.15 + soft1( p * 11.0 ) * 0.07; }
void main() { vec3 way = vAt - cameraPosition, V = - normalize( way ); float d = length( way ), calm = 1.0 / ( 1.0 + d / ( uHow.y * 45.0 ) ); vec2 p = vAt.xz / uHow.y; float e = 0.05, h = high1( p ), hx = high1( p + vec2( e, 0 ) ) - h, hz = high1( p + vec2( 0, e ) ) - h;
  vec3 n = normalize( vec3( - vec2( hx, hz ) / e * uHow.z * 6.0 * mix( 0.35, 1.0, calm ), 1.0 ).xzy ); float f = 0.03 + 0.97 * pow( 1.0 - max( dot( n, V ), 0.0 ), 4.0 ); vec3 R = reflect( - V, n );
  vec3 sky = mix( uLow, uHigh, sqrt( max( R.y, 0.0 ) ) ); if ( uHow.x > 0.0 ) { vec2 uv = vSeen.xy / vSeen.w * 0.5 + 0.5 + n.xz * vec2( 0.5, 0.9 ) * 0.35; sky = mix( sky, texture2D( uMirror, clamp( uv, 0.002, 0.998 ) ).rgb, uHow.x ); }
  vec3 c = mix( mix( uDeep, uShallow, smoothstep( 0.0, 0.9, vShore ) ), sky, clamp( f * 1.15 + 0.42 * uHow.x, 0.0, 1.0 ) );
  float g = pow( max( dot( R, vSunW ), 0.0 ), mix( 90.0, 900.0, calm ) ); c += vec3( 1.0, 0.90, 0.68 ) * g * uHow.w; float foam = smoothstep( 0.72, 0.98, vShore + ( cloud1( vAt.xz * 0.45 ) - 0.5 ) * 0.55 ) + 0.5 * smoothstep( 0.05, 0.0, abs( vShore - 0.62 - ( cloud1( vAt.xz * 0.2 ) - 0.5 ) * 0.3 ) ) * step( 0.3, vShore );
  c = mix( c, uFoam, clamp( foam, 0.0, 1.0 ) * 0.75 ); gl_FragColor = vec4( mix( c, hazeColour( fogColor, way ), hazeOf( way, cameraPosition.y ) ), 1.0 - uClear * smoothstep( 0.1, 0.8, vShore ) * ( 1.0 - f ) ); }` });
  const w = new THREE.Mesh(g, m); w.renderOrder = 1;
  if (rt) { let busy = false; const eye = new THREE.PerspectiveCamera(), level = new THREE.Vector3(); w.onBeforeRender = (gl, scene, camera) => {
    if (busy || !(camera instanceof THREE.PerspectiveCamera)) return; busy = true;
    // Seen from under the water, upside down: x and z stay, y is turned over.
    const y = level.setFromMatrixPosition(w.matrixWorld).y + (g.boundingBox ?? (g.computeBoundingBox(), g.boundingBox!)).max.y, look = new THREE.Vector3(), p = new THREE.Vector3(); camera.getWorldPosition(p); camera.getWorldDirection(look); eye.fov = camera.fov; eye.aspect = camera.aspect; eye.near = camera.near; eye.far = camera.far; eye.updateProjectionMatrix(); eye.position.set(p.x, 2 * y - p.y, p.z); eye.lookAt(eye.position.x + look.x, eye.position.y - look.y, eye.position.z + look.z); eye.updateMatrixWorld(true); u.uMat.value.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse);
    const size = gl.getDrawingBufferSize(new THREE.Vector2()); rt.setSize(size.x >> 1, size.y >> 1); const was = gl.getRenderTarget(), shadows = gl.shadowMap.autoUpdate, seen = w.visible; gl.shadowMap.autoUpdate = false; w.visible = false;
    // The land and the sea of the game lie between this eye and what it is to see: only the sky of it stays.
    const off: THREE.Object3D[] = []; for (const c of scene.children) if (c.name !== 'concept') c.traverse((o) => { if (o.visible && o.name !== 'sky' && ((o as THREE.Mesh).isMesh || (o as THREE.Points).isPoints)) { o.visible = false; off.push(o); } });
    gl.setRenderTarget(rt); gl.clear(); gl.render(scene, eye); for (const o of off) o.visible = true; gl.setRenderTarget(was); gl.shadowMap.autoUpdate = shadows; w.visible = seen; busy = false;
  }; }
  return w;
}
export { fuse, soft };
