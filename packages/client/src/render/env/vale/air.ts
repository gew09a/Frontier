import { lights } from '../kit/ways/things.ts';
import { OTHER } from '../../materials/way.ts';
import * as THREE from 'three';
import { PLAIN } from '../../graphics.ts';
import { AREAS, LAKE, VALE_BOUNDS as B, VALE_STRUCTURES, WATER_Y, lakeAt, mulberry32, valeHeight, type Rng, type StructureKind } from '@frontier/shared';
import { PAINTED, worldUniforms } from '../../materials/index.ts';
import { HOST_LIT } from '../kit/host/lit.ts';
import { SUN_DIR } from '../lights.ts';
import { hours } from './mood.ts';
import { SHARE, SHARES, type ValeCover } from './land.ts';
import { valeLanterns } from './lanterns.ts';

/**
 * What hangs in the air: pollen over the meadows, fireflies under the oaks, silk in the Webwood,
 * coals at Thornkeep; mist on the lake and between the graves; and the bloom around every light.
 * and light falling through the leaves.
 * Four draw calls, all of it moved by the graphics card.
 */
const MOTE_VERT = /* glsl */`
attribute vec4 aMote; // phase, speed, size, dice
uniform float uTime;
uniform vec3 uFocusY;
uniform vec4 uMix; // fireflies, silk, embers, chalk dust; the rest is pollen
varying vec4 vCol;
varying float vSilk;
varying float vTurn;
void main() {
  const float TILE = 56.0;
  vec3 b = position;
  b.xz += floor( ( uFocusY.xz - b.xz ) / TILE + 0.5 ) * TILE;
  vec4 at = vec4( uMix.x, uMix.x + uMix.y, uMix.x + uMix.y + uMix.z, uMix.x + uMix.y + uMix.z + uMix.w );
  float d = aMote.w, fly = step( d, at.x ), silk = step( at.x, d ) * step( d, at.y ), ember = step( at.y, d ) * step( d, at.z ), dust = step( at.z, d ) * step( d, at.w );
  float t = uTime * aMote.y + aMote.x * 40.0, life = fract( t * 0.1 + aMote.x );
  vec3 p = vec3( b.x, uFocusY.y + 0.6 + b.y + sin( t * 0.7 ) * 0.4, b.z );
  p.x += sin( t * 0.6 + aMote.x * 20.0 ) * 1.1; p.z += cos( t * 0.47 + aMote.x * 33.0 ) * 1.1;
  // Fireflies dart and hover; silk sails past on a long slant; embers rise.
  p += fly * vec3( sin( t * 1.9 ) * 0.7, sin( t * 1.3 + 2.0 ) * 0.5 - 0.3, cos( t * 1.6 ) * 0.7 );
  p += silk * vec3( ( life - 0.5 ) * 9.0, 2.4 - life * 2.2 + sin( t * 0.9 ) * 0.3, ( life - 0.5 ) * 4.0 );
  p.y = mix( p.y, uFocusY.y - 0.3 + life * 6.5, ember ); p.x += ember * life * 1.8;
  vec4 mv = viewMatrix * vec4( p, 1.0 );
  gl_Position = projectionMatrix * mv;
  float size = aMote.z * ( 1.0 + fly * 1.6 + silk * 16.0 + ember * 0.2 );
  gl_PointSize = clamp( size * projectionMatrix[1][1] * 420.0 / max( 0.5, -mv.z ), 1.0, mix( 15.0, 150.0, silk ) );
  float fade = 0.3 + 0.3 * sin( t * 1.3 );
  fade = mix( fade, pow( max( 0.0, sin( t * 2.1 + aMote.x * 9.0 ) ), 1.6 ) * 1.5, fly );
  fade = mix( fade, sin( 3.14159 * life ) * 0.6, silk );
  fade = mix( fade, sin( 3.14159 * life ) * ( 0.75 + 0.25 * sin( t * 9.0 ) ), ember );
  fade *= smoothstep( 1.0, 3.0, -mv.z ) * ( 1.0 - smoothstep( 20.0, 27.0, distance( b.xz, uFocusY.xz ) ) );
  vec3 c = mix( vec3( 1.0, 0.95, 0.68 ) * 0.5, vec3( 0.80, 1.0, 0.32 ), fly );
  c = mix( c, vec3( 0.62, 0.70, 1.0 ) * 0.55, silk ); c = mix( c, mix( vec3( 1.0, 0.66, 0.30 ), vec3( 0.90, 0.24, 0.42 ), life ), ember ); c = mix( c, vec3( 0.95, 0.85, 0.65 ) * 0.4, dust );
  vCol = vec4( c, fade );
  vSilk = silk; vTurn = aMote.x * 6.283 + t * 0.12;
}`;
const MOTE_FRAG = /* glsl */`
varying vec4 vCol;
varying float vSilk;
varying float vTurn;
void main() {
  vec2 q = gl_PointCoord - 0.5, a2 = abs( q );
  float a = ${PAINTED ? '0.6 * ( 1.0 - smoothstep( 0.05, 0.5, length( q ) ) )' : '1.0 - smoothstep( 0.32, 0.5, a2.x + a2.y )'};
  if ( vSilk > 0.5 ) {
    // One long thread, curled.
    float c = cos( vTurn ), s = sin( vTurn );
    q = mat2( c, s, -s, c ) * q;
    float bow = q.y - 0.11 * sin( q.x * 7.0 + vTurn );
    a = ( 1.0 - smoothstep( 0.006, 0.02, abs( bow ) ) ) * ( 1.0 - smoothstep( 0.25, 0.46, abs( q.x ) ) );
  }
  if ( a * vCol.a < 0.02 ) discard;
  gl_FragColor = vec4( vCol.rgb, a * vCol.a );
  #include <colorspace_fragment>
}`;

const MIST_VERT = /* glsl */`
attribute vec3 aAt; // x, z of the bank, size
attribute float aSeed;
uniform float uTime, uLake;
varying vec2 vP;
varying float vA;
varying float vSeed;
void main() {
  vP = position.xy;
  float t = uTime * 0.02 + aSeed * 7.0;
  vec3 c = vec3( aAt.x + sin( t * 3.1 ) * 7.0, position.z, aAt.y + cos( t * 2.3 ) * 6.0 );
  vec4 mv = viewMatrix * vec4( c.x, instanceY, c.z, 1.0 );
  mv.xy += vec2( position.x * aAt.z, ( position.y + 0.55 ) * aAt.z * 0.2 );
  gl_Position = projectionMatrix * mv;
  float d = -mv.z;
  vA = smoothstep( 5.0, 17.0, d ) * ( 1.0 - smoothstep( 90.0, 190.0, d ) ) * ( instanceY < 0.01 ? uLake : 1.0 );
  vSeed = aSeed;
}`;
const MIST_FRAG = /* glsl */`
uniform vec3 uTint;
uniform float uTime;
varying vec2 vP;
varying float vA;
varying float vSeed;
float h2( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
float n2( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( h2( i ), h2( i + vec2( 1, 0 ) ), f.x ), mix( h2( i + vec2( 0, 1 ) ), h2( i + vec2( 1, 1 ) ), f.x ), f.y ); }
void main() {
  // Many faint sheets, each thinning out on every side and torn by slow noise: no edge is ever seen.
  vec2 q = vP * vec2( 2.4, 1.1 ) + vec2( vSeed * 37.0 + uTime * 0.035, vSeed * 11.0 );
  float n = n2( q ) * 0.6 + n2( q * 2.3 + 5.0 ) * 0.4, y = vP.y * 0.5 + 0.5, edge = 1.0 - vP.x * vP.x;
  float a = smoothstep( 0.0, 0.8, edge ) * smoothstep( 0.0, 0.3, y ) * smoothstep( 1.0, 0.2, y + ( 0.5 - n ) * 0.6 ) * ( 0.35 + 0.65 * n ) * vA * 0.42;
  if ( a < 0.004 ) discard;
  gl_FragColor = vec4( uTint, a );
  #include <colorspace_fragment>
}`;

const LAMP_VERT = /* glsl */`
attribute vec4 aLamp; // size, flicker phase (10 more: seen from anywhere), warm 1 .. cold 0, strength
uniform float uTime, uLamps, uFar;
varying vec4 vGlow;
void main() {
  vec4 mv = viewMatrix * vec4( position, 1.0 );
  gl_Position = projectionMatrix * mv;
  float d = -mv.z, all = step( 10.0, aLamp.y ), far = max( uFar, all * 1.6 ), flick = 0.9 + 0.1 * sin( uTime * 7.0 + aLamp.y * 30.0 ) * sin( uTime * 4.3 + aLamp.y * 11.0 );
  gl_PointSize = clamp( aLamp.x * flick * projectionMatrix[1][1] * 420.0 / max( 0.5, d ), 1.0, 220.0 );
  vGlow = vec4( mix( vec3( 0.42, 0.55, 1.0 ), vec3( 1.0, 0.60, 0.20 ), aLamp.z ), aLamp.w * uLamps * smoothstep( 1.5, 6.0, d ) * ( 1.0 - smoothstep( 90.0 + 160.0 * far, 170.0 + 330.0 * far, d ) ) );
}`;
const LAMP_FRAG = /* glsl */`
varying vec4 vGlow;
void main() {
  float r = length( gl_PointCoord - 0.5 ) * 2.0;
  ${OTHER ? `// Light in damp air: brightest where the flame is, and nowhere an edge.
  float q = max( 0.0, 1.0 - r ), a = q * q * q * 0.46 + q * q * 0.06;` : `// Two soft steps, like everything lit in this world.
  float a = ( 1.0 - smoothstep( 0.86, 1.0, r ) ) * 0.16 * ( 1.0 - 0.5 * r ) + ( 1.0 - smoothstep( 0.42, 0.56, r ) ) * 0.2;`}
  if ( a * vGlow.a < 0.008 ) discard;
  gl_FragColor = vec4( vGlow.rgb, a * vGlow.a );
  #include <colorspace_fragment>
}`;

// Sunlight through holes in the roof of the wood: long thin sheets that turn towards the eye about the sun's own direction.
const SHAFT_VERT = /* glsl */`
attribute vec4 aAt; // where it meets the ground, and how long it is
attribute vec3 aLook; // width, phase, strength
uniform vec3 uSunDir;
uniform float uTime, uBeams;
varying vec2 vP;
varying float vA;
void main() {
  vP = position.xy;
  vec3 foot = aAt.xyz + uSunDir * ( position.y * aAt.w ), eye = cameraPosition - foot, side = normalize( cross( uSunDir, eye ) );
  vec4 mv = viewMatrix * vec4( foot + side * position.x * aLook.x, 1.0 );
  gl_Position = projectionMatrix * mv;
  float d = distance( cameraPosition.xz, aAt.xz );
  vA = aLook.z * uBeams * smoothstep( 5.0, 16.0, d ) * ( 1.0 - smoothstep( 62.0, 105.0, d ) ) * ( 0.72 + 0.28 * sin( uTime * 0.23 + aLook.y * 6.283 ) );
}`;
const SHAFT_FRAG = /* glsl */`
uniform vec3 uTint;
varying vec2 vP;
varying float vA;
void main() {
  float edge = 1.0 - vP.x * vP.x, a = edge * edge * smoothstep( 0.0, 0.16, vP.y ) * ( 1.0 - smoothstep( 0.45, 1.0, vP.y ) ) * vA;
  if ( a < 0.004 ) discard;
  gl_FragColor = vec4( uTint, a );
  #include <colorspace_fragment>
}`;
/** Where the wood has a hole in its roof with crowns all around it. */
function sunbeams(cover: ValeCover): THREE.InstancedBufferGeometry {
  if (PLAIN) return new THREE.InstancedBufferGeometry();
  const r = mulberry32(5521), at: number[] = [], look: number[] = [], share = new Float32Array(SHARES);
  for (let i = 0; i < 9000 && look.length < 3 * 420; i++) {
    const x = B.minX + 20 + r() * (B.maxX - B.minX - 40), z = B.minZ + 20 + r() * (B.maxZ - B.minZ - 40), size = r(), phase = r();
    cover.shares(x, z, share);
    const wood = Math.max(share[SHARE.forest]!, share[SHARE.pine]! * 0.6);
    if (wood < 0.5 || cover.roof(x, z) > 0.3) continue;
    let round = 0;
    for (let k = 0; k < 6; k++) round += cover.roof(x + Math.sin(k * 1.047) * 7, z + Math.cos(k * 1.047) * 7) / 6;
    if (round < 0.3) continue;
    at.push(x, valeHeight(x, z), z, 24 + size * 12); look.push(0.5 + size * 1.3, phase, wood * 0.15);
  }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(at), 4)); g.setAttribute('aLook', new THREE.InstancedBufferAttribute(new Float32Array(look), 3));
  g.instanceCount = look.length / 3;
  return g;
}

export interface Air { readonly object: THREE.Group; /** Call every frame. */ update(x: number, z: number, lamps: number, tint: THREE.Color, night: number): void; dispose(): void }

/** Where on a structure the light sits, and how big its bloom is. */
/** Lights one steers by, day and night, from any distance: where, how high over the ground, how big, warm or cold. */
const BEACONS: readonly (readonly [x: number, z: number, up: number, size: number, warm: number])[] = [
  [265.4, 115, 11.6, 5, 1], [-1, -88, 15.4, 7, 1], [28.8, -78, 9.4, 2.6, 1],
  // In the highest window of Thornkeep. Nobody up there needs it to see by.
  [-14.6, -269.4, 24, 6.5, 0], [106, -194, 15, 4, 1],
];
const LIT: Readonly<Partial<Record<StructureKind | 'crook_light', { at: readonly [number, number, number]; size: number; warm: number; k: number }>>> = lights({
  clamp: { at: [0, 0.7, 0], size: 3.2, warm: 1, k: 0.5 }, drawn_clamp: { at: [-0.5, 0.8, 0.4], size: 1.5, warm: 1, k: 0.7 }, pay_wagon: { at: [0, 2.7, 1.4], size: 2.2, warm: 1, k: 0.8 }, name_wall: { at: [2.4, 2.5, 0.2], size: 0.9, warm: 1, k: 0.8 }, pit_gate: { at: [0, 4.2, 0.2], size: 2.4, warm: 1, k: 0.7 },
  candle_boats: { at: [0, 1.0, 0], size: 1.8, warm: 1, k: 0.8 }, hull_house: { at: [0.75, 1.35, 3.2], size: 1.1, warm: 1, k: 0.8 }, barrow_door: { at: [0, 3.9, 0], size: 1.5, warm: 0, k: 0.9 }, grave_light: { at: [0.86, 3.6, 0], size: 1.2, warm: 0, k: 0.8 }, carpet_roof: { at: [0, 2.35, 3.2], size: 2.2, warm: 1, k: 0.6 },
  lake_gate: { at: [-2.1, 2.5, 0.35], size: 1.0, warm: 1, k: 0.8 }, outlook: { at: [-2.3, 1.75, -3.4], size: 0.9, warm: 1, k: 0.8 }, war_table: { at: [0.7, 1.2, -0.6], size: 0.9, warm: 1, k: 0.8 }, watch_kettle: { at: [0, 0.4, 0], size: 1.2, warm: 1, k: 0.8 },
  ...HOST_LIT,
  crook_light: { at: [0, 1.98, 0.36], size: 0.7, warm: 1, k: 0.8 }, lamp_post: { at: [0, 2.95, 0], size: 0.85, warm: 1, k: 0.8 }, palisade_gate: { at: [0, 3.2, 0], size: 0.95, warm: 1, k: 0.85 }, stone_gate: { at: [0, 4.1, -0.45], size: 1.0, warm: 1, k: 0.85 }, candle_cluster: { at: [0, 0.75, 0], size: 1.25, warm: 1, k: 1 }, campfire: { at: [0, 0.7, 0], size: 1.15, warm: 1, k: 0.9 }, ember_brazier: { at: [0, 1.7, 0], size: 1.1, warm: 1, k: 0.9 },
  mage_tower: { at: [0.35, 10.4, 3.2], size: 2.1, warm: 0, k: 0.9 }, waystone: { at: [0, 2.4, 0], size: 1.2, warm: 0, k: 0.45 }, mine_entrance: { at: [2.1, 3.0, 1.2], size: 0.7, warm: 1, k: 1 }, burrow_hut: { at: [0, 0.9, 1.5], size: 0.9, warm: 1, k: 0.8 },
  crypt: { at: [0, 1.4, 1.2], size: 1.0, warm: 0, k: 0.7 }, stair_tower: { at: [1.5, 9.4, 1.4], size: 2.2, warm: 1, k: 1 }, tree_ring: { at: [2.6, 4.6, 1.2], size: 1.1, warm: 1, k: 0.6 }, oak_stair: { at: [-2.7, 8.2, 2.2], size: 2.4, warm: 1, k: 0.9 }, throne_ruin: { at: [0, 3.9, 0.4], size: 1.6, warm: 0, k: 0.8 },
});

/** Windows in which a candle may stand: across, up, out. */
const AWAKE: Readonly<Partial<Record<StructureKind, readonly (readonly [number, number, number])[]>>> = {
  cottage: [[0, 3.4, 2.75], [2.95, 1.75, 0], [-2.95, 1.75, 0]], townhouse: [[-1.2, 4.2, 2.8], [1.2, 4.2, 2.8], [0, 5.8, 2.8]], fine_house: [[-1.3, 6.4, 2.85], [1.3, 6.4, 2.85], [-1.3, 4.3, 2.85]], inn: [[2.4, 4.2, 2.5], [4.6, 4.2, 2.5], [-4.8, 4.3, 4.45]], store: [[-2.8, 4.0, 2.1], [1.9, 4.0, 2.1]], guildhall: [[-3.4, 4.4, 4.15], [1.2, 4.4, 4.15]],
  chapel: [[0, 4.6, 4.8]], longhouse: [[-3.4, 1.9, 3], [3.4, 1.9, 3]], lodge: [[1.6, 1.85, 2.5]], harbour_house: [[3.2, 4.1, 3.5], [-3.2, 4.1, 3.5]], watch_house: [[-1.4, 2.0, 2.95]], stilt_house: [[0, 3.2, 2.4]], smithy: [[1.7, 1.7, 1.2]],
};

export function createAir(cover: ValeCover, rnd: Rng): Air {
  const object = new THREE.Group(), here = new Float32Array(SHARES);
  object.name = 'drift';
  const count = 250, pos = new Float32Array(count * 3), mote = new Float32Array(count * 4), focus = { value: new THREE.Vector3() }, mix = { value: new THREE.Vector4() };
  for (let i = 0; i < count; i++) {
    pos.set([(rnd() - 0.5) * 56, rnd() * 2.6, (rnd() - 0.5) * 56], i * 3);
    mote.set([rnd(), 0.6 + rnd() * 0.9, 0.032 * (0.8 + rnd() * 0.9), rnd()], i * 4);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aMote', new THREE.BufferAttribute(mote, 4));
  const motes = new THREE.Points(g, new THREE.ShaderMaterial({ name: 'vale-motes', vertexShader: MOTE_VERT, fragmentShader: MOTE_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: worldUniforms.uTime, uFocusY: focus, uMix: mix } }));

  // Mist: banks laid out once, over the water and among the graves.
  const banks: number[] = [], seeds: number[] = [], heights: number[] = [], r = mulberry32(97);
  for (let i = 0; i < 400 && seeds.length < 34; i++) { const x = LAKE.x + (r() - 0.5) * 100, z = LAKE.z + (r() - 0.5) * 120; if (lakeAt(x, z) > 0.82) continue; banks.push(x, z, 13 + r() * 12); heights.push(WATER_Y); seeds.push(r()); }
  for (let i = 0; i < 30; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * AREAS.barrowfield.r, x = AREAS.barrowfield.x + Math.sin(a) * d, z = AREAS.barrowfield.z + Math.cos(a) * d; banks.push(x, z, 10 + r() * 10); heights.push(valeHeight(x, z) - 0.2); seeds.push(r()); }
  // The Smoulder: smoke that keeps low, at noon too. It lies between the trunks at the height of a man and goes where the ground goes down.
  for (let i = 0; i < 26; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 44, x = AREAS.smoulder.x + 6 + Math.sin(a) * d, z = AREAS.smoulder.z - 8 + Math.cos(a) * d * 0.9; banks.push(x, z, 8 + r() * 9); heights.push(valeHeight(x, z) + 0.3 + r() * 1.1); seeds.push(r()); }
  const mg = new THREE.InstancedBufferGeometry();
  mg.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); mg.setIndex([0, 1, 2, 0, 2, 3]);
  mg.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(banks), 3)); mg.setAttribute('aSeed', new THREE.InstancedBufferAttribute(new Float32Array(seeds), 1)); mg.setAttribute('instanceY', new THREE.InstancedBufferAttribute(new Float32Array(heights), 1));
  mg.instanceCount = seeds.length;
  const tint = { value: new THREE.Color() }, lakeU = { value: 1 };
  const mist = new THREE.Mesh(mg, new THREE.ShaderMaterial({ name: 'vale-mist', vertexShader: `attribute float instanceY;\n${MIST_VERT}`, fragmentShader: MIST_FRAG, transparent: true, depthWrite: false, uniforms: { uTime: worldUniforms.uTime, uTint: tint, uLake: lakeU } }));

  const lp: number[] = [], ld: number[] = [];
  for (const s of [...VALE_STRUCTURES, ...valeLanterns()]) {
    const l = LIT[s.kind as 'crook_light'];
    if (!l) continue;
    const c = Math.cos(s.yaw), n = Math.sin(s.yaw);
    lp.push(s.x + l.at[0] * c + l.at[2] * n, valeHeight(s.x, s.z) + l.at[1], s.z - l.at[0] * n + l.at[2] * c);
    ld.push(l.size, (('seed' in s ? s.seed : Math.abs(Math.round(s.x * 7))) % 100) / 100, l.warm, l.k);
  }
  // Somebody is always still up: behind one window in most houses there is a candle, upstairs where there is an upstairs.
  for (const s of VALE_STRUCTURES) {
    const w = AWAKE[s.kind], dice = (s.seed >> 7) % 10; if (!w || dice < 2) continue; const [x0, y, z0] = w[dice % w.length]!, c = Math.cos(s.yaw), n = Math.sin(s.yaw);
    lp.push(s.x + x0 * c + z0 * n, valeHeight(s.x, s.z) + y, s.z - x0 * n + z0 * c); ld.push(0.95 + (dice % 3) * 0.15, dice / 10, 1, 0.62);
  }
  for (const [x, z, up, size, warm] of BEACONS) { lp.push(x, valeHeight(x, z) + up, z); ld.push(size, 10 + ((x * 0.37) % 1 + 1) % 1, warm, 1.3); }
  const lg = new THREE.BufferGeometry(), lampU = { value: 0 }, farU = { value: 0 };
  lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)); lg.setAttribute('aLamp', new THREE.Float32BufferAttribute(ld, 4));
  const lamps = new THREE.Points(lg, new THREE.ShaderMaterial({ name: 'vale-lamps', vertexShader: LAMP_VERT, fragmentShader: LAMP_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: worldUniforms.uTime, uLamps: lampU, uFar: farU } }));

  const beam = { value: new THREE.Color('#ffe9a8') }, beamU = { value: 1 };
  const beams = new THREE.Mesh(sunbeams(cover), new THREE.ShaderMaterial({ name: 'vale-beams', vertexShader: SHAFT_VERT, fragmentShader: SHAFT_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uTime: worldUniforms.uTime, uBeams: beamU, uSunDir: { value: SUN_DIR }, uTint: beam } }));

  for (const [i, m] of [mist, lamps, motes, beams].entries()) { m.frustumCulled = false; m.renderOrder = 9 + i; m.matrixAutoUpdate = false; if (!PLAIN || m === lamps) object.add(m); }
  mist.renderOrder = 8;
  return {
    object,
    update(x, z, k, fog, night) {
      cover.shares(x, z, here);
      focus.value.set(x, Math.max(WATER_Y, valeHeight(x, z)), z);
      // Shares of the motes. They add up to less than one; the rest is pollen.
      mix.value.set(Math.min(0.5, here[SHARE.forest]! * (0.1 + 0.4 * night) + 0.22 * night * (1 - here[SHARE.blight]! - here[SHARE.web]!)), here[SHARE.web]! * 0.34, here[SHARE.blight]! * 0.6, here[SHARE.stone]! * 0.5);
      lampU.value = k; farU.value = night; beamU.value = 1 - 0.85 * night;
      const lake = (x - LAKE.x) ** 2 + (z - LAKE.z) ** 2 < 190 ** 2, graves = (x - AREAS.barrowfield.x) ** 2 + (z - AREAS.barrowfield.z) ** 2 < 200 ** 2, coal = (x - AREAS.smoulder.x) ** 2 + (z - AREAS.smoulder.z) ** 2 < 150 ** 2;
      mist.visible = lake || graves || coal;
      // The lake smokes in the evening, at night and in the first hour. At noon it is water.
      lakeU.value = 0.16 + 0.84 * Math.max(night, hours.gold);
      tint.value.copy(fog).lerp(WHITE, 0.12);
    },
    dispose() { for (const m of [mist, lamps, motes, beams]) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } },
  };
}
const WHITE = new THREE.Color('#ffffff');
