import * as THREE from 'three';
import { contHeight, levelSeat } from '@frontier/shared';
import { FRONT_PLAN, GATES, GATE_FORM, GATE_REACH, gateCamp, gateLook, wildOf, type WireTrouble } from '@frontier/shared/frontline';
import { lightUniforms } from '../env/continent/light.ts';
import { structureFeed, type StructureSource } from '../env/continent/feed.ts';
import { marvels, type Marvel } from '../env/continent/marvels.ts';
import { worldUniforms } from '../materials/index.ts';
import { mouthHalf } from './wargateKit.ts';

/**
 * The war gates of the Vhar, for the picture: tusks, hides and the camp round them come out of the kit and rise while one looks (`troubleGround`
 * knows what stands where); what hangs in the way through is made here. Smoke with chalk in it, their own fires behind it, and those who are on their way.
 */
const VERT = /* glsl */`
attribute float aIn; varying vec3 vAt, vWay; varying float vIn, vFar;
void main() { vAt = position; vIn = aIn; vec4 w = modelMatrix * vec4( position, 1.0 ); vWay = ( vec4( w.xyz - cameraPosition, 0.0 ) * modelMatrix ).xyz; vFar = length( vWay ); gl_Position = projectionMatrix * viewMatrix * w; }`;
const FRAG = /* glsl */`
varying vec3 vAt, vWay; varying float vIn, vFar; uniform float uTime, uNight, uHeld, uHigh; uniform vec3 uSkyLow;
float h2( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
float n2( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( h2( i ), h2( i + vec2( 1, 0 ) ), f.x ), mix( h2( i + vec2( 0, 1 ) ), h2( i + vec2( 1, 1 ) ), f.x ), f.y ); }
float fog( vec2 p ) { return n2( p ) * 0.55 + n2( p * 2.3 + 7.0 ) * 0.3 + n2( p * 5.1 - 3.0 ) * 0.15; }
float seg( vec2 p, vec2 a, vec2 b ) { vec2 q = p - a, l = b - a; return length( q - l * clamp( dot( q, l ) / dot( l, l ), 0.0, 1.0 ) ); }
/** One of them, his feet at the origin: horns, a round shield or a spear. Below nought is inside. */
float man( vec2 p, float k, float step_ ) {
  float d = seg( p, vec2( 0.0, 0.85 ), vec2( 0.0, 1.4 ) ) - 0.27; d = min( d, length( p - vec2( 0.0, 1.76 ) ) - 0.16 );
  d = min( d, seg( p, vec2( 0.09, 0.8 ), vec2( 0.12 + 0.13 * step_, 0.05 ) ) - 0.1 ); d = min( d, seg( p, vec2( -0.09, 0.8 ), vec2( -0.12 - 0.13 * step_, 0.05 ) ) - 0.1 );
  vec2 m = vec2( abs( p.x ), p.y ); d = min( d, seg( m, vec2( 0.1, 1.86 ), vec2( 0.3, 1.98 ) ) - 0.04 ); d = min( d, seg( m, vec2( 0.3, 1.98 ), vec2( 0.32, 2.2 ) ) - 0.025 );
  if ( k > 0.4 ) d = min( d, seg( p, vec2( 0.42, 0.2 ), vec2( 0.5, 2.75 ) ) - 0.03 ); if ( k < 0.62 ) d = min( d, length( p - vec2( -0.34, 1.12 ) ) - 0.36 );
  return d; }
void main() {
  vec3 way = normalize( vWay ); float into = max( abs( way.z ), 0.06 ); vec2 slide = vec2( way.x * sign( way.z ), way.y ) / into, at = vec2( vAt.x * sign( way.z ), vAt.y );
  // The three drums beat, and the fires over there jump with them.
  float beat = exp( - fract( uTime / 1.2 ) * 5.0 ) + 0.6 * exp( - fract( uTime / 1.2 - 0.25 ) * 7.0 ), up = clamp( vAt.y / uHigh, 0.0, 1.0 );
  vec2 q = at + slide * 5.0; float s = fog( vec2( q.x * 0.55 + 0.25 * sin( uTime * 0.3 + q.y ), q.y * 0.42 - uTime * 0.42 ) ), s2 = fog( vec2( at.x * 0.9 - uTime * 0.08, at.y * 0.7 - uTime * 0.75 ) );
  vec3 col = mix( vec3( 0.98, 0.52, 0.17 ), vec3( 0.30, 0.13, 0.065 ), smoothstep( -0.1, 0.62, slide.y * 0.7 + up * 0.55 + ( s - 0.5 ) * 0.5 ) ); col *= 0.62 + 0.24 * beat + 0.3 * s;
  // Fires of a camp of theirs, a long way in.
  for ( int i = 0; i < 4; i ++ ) { float fi = float( i ), d = 34.0 + 11.0 * fi; vec2 f = at + slide * d - vec2( ( fi - 1.5 ) * 9.0 + sin( fi * 7.0 ) * 3.0, 0.9 ); f.y *= 0.62; col += vec3( 1.0, 0.62, 0.22 ) * exp( - length( f ) * 0.55 ) * ( 0.7 + 0.35 * sin( uTime * ( 6.0 + fi ) + fi * 2.0 ) * 0.5 + 0.4 * beat ); }
  // The ground they come by, trodden.
  if ( slide.y < -0.004 ) { float t = at.y / - slide.y; vec2 g = vec2( at.x + slide.x * t, t ); vec3 earth = mix( vec3( 0.17, 0.10, 0.06 ), vec3( 0.34, 0.2, 0.11 ), n2( g * vec2( 1.4, 0.8 ) ) ); col = mix( earth * ( 0.8 + 0.4 * beat ), col, 1.0 - exp( - t / 16.0 ) ); }
  // Who is on his way: rank behind rank, always coming nearer. Before they step out the smoke has them again.
  for ( int i = 0; i < 5; i ++ ) {
    float fi = float( i ), life = fract( uTime * 0.05 + fi * 0.2 ), d = mix( 30.0, 1.0, life ); vec2 p = at + slide * d; float wide = 1.55, c = floor( p.x / wide + 0.5 ), k = h2( vec2( c + fi * 13.0, fi ) );
    if ( abs( c ) < 3.5 && k > 0.2 ) { float st = sin( uTime * 4.6 + k * 6.28 ), m = man( vec2( p.x - c * wide - ( k - 0.5 ) * 0.35, p.y - 0.05 * abs( st ) ), k, st ), a = smoothstep( 0.03 + d * 0.002, -0.03, m ) * smoothstep( 0.0, 0.22, life ) * smoothstep( 1.0, 0.86, life ); col = mix( col, mix( vec3( 0.075, 0.042, 0.03 ), col, clamp( d / 40.0, 0.0, 0.8 ) ), a ); }
  }
  // Chalk in the smoke: pale rags of it, thickest where they lean on the hides, rolling out over the ground.
  float chalk = smoothstep( 0.46, 0.8, s2 + 0.34 * exp( - vIn * 1.5 ) + 0.22 * exp( - vAt.y * 1.4 ) ); col = mix( col, vec3( 0.80, 0.63, 0.42 ) * ( 0.55 + 0.35 * ( 1.0 - uNight ) + 0.16 * beat ), chalk * ( 0.62 - 0.2 * up ) );
  // Sparks go up.
  vec2 e = vec2( at.x * 2.2 + sin( at.y * 1.7 + uTime ) * 0.3, at.y * 1.3 - uTime * 1.9 ), ce = floor( e ); float spark = step( 0.86, h2( ce ) ) * smoothstep( 0.16, 0.02, length( fract( e ) - 0.5 - ( vec2( h2( ce + 3.0 ), h2( ce + 9.0 ) ) - 0.5 ) * 0.6 ) ); col += vec3( 1.0, 0.6, 0.2 ) * spark;
  // With every drum that has burst there is less of it, from the sides and from above.
  float keep = smoothstep( 0.0, 0.35, vIn - ( 1.0 - uHeld ) * ( 0.75 + 0.35 * s2 ) * 1.3 + ( s2 - 0.45 ) * 0.5 ) , a = keep * smoothstep( 1.0, 0.8, up + ( s - 0.5 ) * 0.3 );
  gl_FragColor = vec4( mix( col, uSkyLow, ( 1.0 - exp( - vFar / 3600.0 ) ) * 0.5 ), a * 0.97 );
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
function sheet(size: number): THREE.BufferGeometry {
  const { high } = GATE_FORM[GATES[size]!], ROWS = 18, N = 8, pos: number[] = [], deep: number[] = [], idx: number[] = [];
  for (let i = 0; i <= ROWS; i++) { const y = (i / ROWS) * high, a = mouthHalf(size, y) + 0.14; for (let k = 0; k <= N; k++) { const t = k / N; pos.push((t * 2 - 1) * a, y - 0.12, 0); deep.push(Math.min(t, 1 - t) * 2 * a); if (i && k) { const q = i * (N + 1) + k; idx.push(q - N - 2, q - N - 1, q, q - N - 2, q, q - 1); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aIn', new THREE.Float32BufferAttribute(deep, 1)); g.setIndex(idx); g.computeBoundingSphere(); return g;
}
/** The smoke in the gate at `place`; `held`: the share of its drums that still beat. */
export function gateSmoke(place: string, size: number, held: number): Marvel | null {
  const p = wildOf(FRONT_PLAN, place); if (!p) return null;
  const s = gateCamp(p, size)[0]!, material = new THREE.ShaderMaterial({ uniforms: { uTime: worldUniforms.uTime, uNight: lightUniforms.uNight, uSkyLow: lightUniforms.uSkyLow, uHeld: { value: held }, uHigh: { value: GATE_FORM[GATES[size]!].high } }, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, transparent: true, depthWrite: false }), object = new THREE.Mesh(sheet(size), material);
  object.name = 'wargate'; object.position.set(s.x, levelSeat(s, contHeight).y, s.z); object.rotation.y = s.yaw; object.updateMatrixWorld(true);
  return { id: `wargate:${place}`, object, dispose() { object.geometry.dispose(); material.dispose(); } };
}

export interface GateGround { watch(fn: (list: readonly WireTrouble[]) => void): void; cell(cx: number, cz: number): { structures: ReturnType<StructureSource['structures']>; clears: readonly { x: number; z: number; r: number }[] } }
/** So long after a gate has begun to rise its smoke comes, ms: not before there is something for it to hang in. */
const RISES_MS = 1500;
export function showWargates(ground: GateGround, risesMs = RISES_MS): void {
  const up = new Map<string, { look: number; held: number; soon: ReturnType<typeof setTimeout> | null }>(); let first = true;
  structureFeed.add({ id: 'war gates', reach: 900, structures: (cx, cz) => ground.cell(cx, cz).structures, clears: (cx, cz) => ground.cell(cx, cz).clears });
  ground.watch((list) => {
    const now = new Map(list.flatMap((t) => { const look = gateLook(t); return look === null ? [] : [[t.place, { look, held: t.left / t.of }] as const]; }));
    const stir = (place: string): void => { const p = wildOf(FRONT_PLAN, place); if (p) structureFeed.invalidateAround(p.x, p.z, GATE_REACH); };
    for (const [place, u] of up) if (!now.has(place)) { if (u.soon) clearTimeout(u.soon); up.delete(place); marvels.remove(`wargate:${place}`); stir(place); }
    for (const [place, { look, held }] of now) {
      const u = up.get(place); if (u && u.look === look && u.held === held) continue;
      const fresh = !u || u.look !== look; if (u?.soon) clearTimeout(u.soon);
      const show = (): void => { const m = gateSmoke(place, look, held); if (m) marvels.add(m); const h = up.get(place); if (h) h.soon = null; };
      if (fresh) { stir(place); if (u) marvels.remove(`wargate:${place}`); }
      up.set(place, { look, held, soon: fresh && !first ? setTimeout(show, risesMs) : null }); if (!fresh || first) show();
    }
    first = false;
  });
}
