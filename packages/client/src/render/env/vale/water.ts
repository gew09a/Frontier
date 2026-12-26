import * as THREE from 'three';
import { BROOK, LAKE, WATER_Y, lakeAt, mulberry32 } from '@frontier/shared';
import { join, loft, xf, type Poly } from '../../materials/geo/index.ts';
import { PLAIN } from '../../graphics.ts';
import { createWorldMaterial, PAINTED } from '../../materials/index.ts';
import { part, propGeometry } from '../kit/prop.ts';
import type { ValeCover } from './land.ts';

/**
 * Stillmere. A sheet cut to the lake's own outline, so nothing else that lies deep (the quarry) can
 * ever fill up. Depth comes from the same height grid the ground is drawn from: colour bands follow
 * the bottom and the foam sits exactly where the land comes up through the surface.
 */
/** Outline of the sheet as a value of lakeAt(). The land passes through the surface well inside it. */
export const SHEET = 1.04;
const SPOKES = 96, RINGS = 9;

export function waterGeometry(): THREE.BufferGeometry {
  const pos: number[] = [LAKE.x, WATER_Y, LAKE.z], idx: number[] = [];
  for (let j = 1; j <= RINGS; j++) for (let i = 0; i < SPOKES; i++) {
    const a = (i / SPOKES) * Math.PI * 2, sx = Math.sin(a), sz = Math.cos(a), far = (SHEET / lakeAt(LAKE.x + sx, LAKE.z + sz)) * Math.sqrt(j / RINGS);
    pos.push(LAKE.x + sx * far, WATER_Y, LAKE.z + sz * far);
  }
  const at = (j: number, i: number) => (j === 0 ? 0 : 1 + (j - 1) * SPOKES + (i % SPOKES));
  for (let i = 0; i < SPOKES; i++) idx.push(0, at(1, i), at(1, i + 1));
  for (let j = 1; j < RINGS; j++) for (let i = 0; i < SPOKES; i++) idx.push(at(j, i), at(j + 1, i), at(j + 1, i + 1), at(j, i), at(j + 1, i + 1), at(j, i + 1));
  const g = new THREE.BufferGeometry(), n = pos.length / 3, up = new Float32Array(n * 3), white = new Float32Array(n * 3).fill(1);
  for (let i = 0; i < n; i++) up[i * 3 + 1] = 1;
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(up, 3)); g.setAttribute('color', new THREE.BufferAttribute(white, 3)); g.setAttribute('aFx', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('aFlow', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setIndex(idx);
  g.computeBoundingSphere();
  return g;
}
/** The Lark: a ribbon along its bed, wider than the water, so that the banks cut its edge and not a ruler. aFlow: metres along it, metres across, how steep it runs. */
export function brookGeometry(): THREE.BufferGeometry {
  const pos: number[] = [], flow: number[] = [], idx: number[] = [], cols = [-4.7, -2.4, 0, 2.4, 4.7]; let s = 0;
  BROOK.forEach((p, i) => {
    const a = BROOK[Math.max(0, i - 1)]!, b = BROOK[Math.min(BROOK.length - 1, i + 1)]!, l = Math.hypot(b.x - a.x, b.z - a.z) || 1, dx = (b.x - a.x) / l, dz = (b.z - a.z) / l; if (i) s += Math.hypot(p.x - BROOK[i - 1]!.x, p.z - BROOK[i - 1]!.z);
    for (const c of cols) { pos.push(p.x - dz * c, p.y, p.z + dx * c); flow.push(s, c, 0.02 + Math.max(0, (a.y - b.y) / l)); }
    if (i) for (let k = 0; k + 1 < cols.length; k++) { const q = (i - 1) * cols.length + k, e = q + cols.length; idx.push(q, q + 1, e, q + 1, e + 1, e); }
  });
  const g = new THREE.BufferGeometry(), n = pos.length / 3, up = new Float32Array(n * 3); for (let i = 0; i < n; i++) up[i * 3 + 1] = 1;
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(up, 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); g.setAttribute('aFx', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aFlow', new THREE.Float32BufferAttribute(flow, 3));
  g.setIndex(idx); g.computeBoundingSphere(); return g;
}

const PARS = /* glsl */`
varying vec3 vWater;
varying vec3 vFlow;
uniform float uTime;
uniform sampler2D uHeight;
uniform vec4 uRect;
uniform vec3 uSkyTint;
float hgt( vec2 p ) {
  vec2 g = clamp( ( p - uRect.xy ) / 2.5, vec2( 0.0 ), vec2( textureSize( uHeight, 0 ) ) - 1.0001 ), c = floor( g ), f = g - c;
  ivec2 i = ivec2( c );
  float a = texelFetch( uHeight, i, 0 ).r, b = texelFetch( uHeight, i + ivec2( 1, 0 ), 0 ).r, d = texelFetch( uHeight, i + ivec2( 0, 1 ), 0 ).r, e = texelFetch( uHeight, i + ivec2( 1, 1 ), 0 ).r;
  return f.x >= f.y ? a + ( b - a ) * f.x + ( e - b ) * f.y : a + ( e - d ) * f.x + ( d - a ) * f.y;
}
float wHash( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
float wave( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( wHash( i ), wHash( i + vec2( 1, 0 ) ), f.x ), mix( wHash( i + vec2( 0, 1 ) ), wHash( i + vec2( 1, 1 ) ), f.x ), f.y ); }
`;

const PAINT = /* glsl */`
#include <color_fragment>
{
  vec2 p = vWater.xz;
  float dist = vViewPosition.z, depth = vWater.y - hgt( p );
  // Bands follow the bottom, with an edge that wanders a little.
  float wob = sin( p.x * 0.55 + uTime * 0.35 ) * sin( p.y * 0.47 - uTime * 0.27 ) * 0.16, d = depth + wob;
  vec3 col = mix( vec3( 0.110, 0.150, 0.125 ), vec3( 0.050, 0.090, 0.090 ), smoothstep( 0.42, 0.52, d ) );
  col = mix( col, vec3( 0.026, 0.056, 0.064 ), smoothstep( 1.15, 1.32, d ) );
  col = mix( col, vec3( 0.014, 0.034, 0.044 ), smoothstep( 2.35, 2.6, d ) );
  float close = 1.0 - smoothstep( 30.0, 75.0, dist );
  // Wind on it: long low ripples, stretched across, sliding over one another.
  vec2 w1 = vec2( p.x * 0.55 + uTime * 0.16, p.y * 2.1 - uTime * 0.10 ), w2 = vec2( p.x * 0.9 - uTime * 0.12, p.y * 3.3 + uTime * 0.18 );
  // The Lark runs: long streaks that go down it, faster where it is steep.
  bool runs = vFlow.z > 0.0;
  if ( runs ) { float pace = 0.55 + 9.0 * vFlow.z; w1 = vec2( vFlow.x * 0.95 - uTime * pace, vFlow.y * 2.2 ); w2 = vec2( vFlow.x * 2.1 - uTime * pace * 1.6, vFlow.y * 3.7 + 4.0 ); }
  float ripple = wave( w1 ) * 0.6 + wave( w2 ) * 0.4, gust = wave( p * 0.07 + uTime * 0.03 );
  float crest = smoothstep( 0.60, 0.74, ripple ) * ( runs ? 0.7 : smoothstep( 0.35, 0.7, gust ) ) * close;
  col = mix( col, uSkyTint * 0.62, crest * 0.34 );
  // The sky lies on it the flatter one looks.
  vec3 toEye = normalize( vViewPosition );
  float graze = 1.0 - clamp( dot( toEye, normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz ) ), 0.0, 1.0 );
  float sky = smoothstep( 0.45, 0.95, graze + ( ripple - 0.5 ) * 0.16 ) * ( runs ? 0.8 - 3.0 * min( vFlow.z, 0.12 ) : 0.8 );
  col = mix( col, uSkyTint, sky * 0.86 );
  // Foam: how far it is to dry land, in metres, not how deep it is; on a flat shore an ankle's depth would be a white sheet.
  float lap = 0.5 + 0.5 * sin( uTime * 0.8 + p.x * 0.21 + p.y * 0.17 ), shore = 9.0, foam = 0.0;
  if ( depth < 0.8 ) {
    vec2 rise = vec2( hgt( p + vec2( 1.25, 0.0 ) ) - hgt( p - vec2( 1.25, 0.0 ) ), hgt( p + vec2( 0.0, 1.25 ) ) - hgt( p - vec2( 0.0, 1.25 ) ) ) / 2.5;
    shore = depth / max( length( rise ), 0.05 );
    float lace = wave( p * 3.1 + uTime * 0.10 ) * 0.6 + wave( p * 7.3 - uTime * 0.13 ) * 0.4, run = 0.75 + 0.55 * lap;
    // A thin lip that is torn, and a second line that comes in, thins out and is gone.
    ${PAINTED ? `// Laid on with a brush: a clean edge that breathes, as on the waters outside the vale.
    float brim = 0.14 + 0.24 * lap, aa = clamp( fwidth( shore ), 0.035, 0.6 ), bend = wave( p * 0.8 + uTime * 0.04 ) * 0.75 + wave( p * 2.1 - uTime * 0.06 ) * 0.25;
    float lip = 1.0 - smoothstep( brim - aa, brim + aa, shore + ( bend - 0.5 ) * 0.62 );
    float second = ( 1.0 - smoothstep( 0.0, aa + 0.03, abs( shore + ( bend - 0.5 ) * 0.8 - run ) - 0.05 ) ) * smoothstep( 0.42, 0.50, lace ) * ( 0.8 - lap * 0.5 ) * close;` : `float lip = ( 1.0 - smoothstep( 0.05, 0.34 + 0.1 * lap, shore + ( lace - 0.5 ) * 0.5 ) ) * ( 0.45 + 0.55 * smoothstep( 0.34, 0.56, lace ) );
    float second = ( 1.0 - smoothstep( 0.05, 0.17, abs( shore + ( lace - 0.5 ) * 0.7 - run ) ) ) * smoothstep( 0.40, 0.58, lace ) * ( 1.0 - lap * 0.7 ) * close;`}
    foam = max( lip, second );
  }
  // White over the stones wherever it drops.
  if ( runs ) foam = max( foam, 0.8 * smoothstep( 0.72 - 1.1 * vFlow.z, 0.84 - 0.8 * vFlow.z, ripple ) * smoothstep( 0.04, 0.12, vFlow.z ) );
  col = mix( col, ${PAINTED ? 'vec3( 0.62, 0.66, 0.63 ), foam * 0.8' : 'vec3( 0.50, 0.53, 0.50 ), foam * 0.6'} );
  diffuseColor.rgb = col;
  // An ankle deep one sees the bottom, and hardly any sky.
  float shallow = smoothstep( 0.0, 0.34, depth );
  diffuseColor.a = max( mix( mix( 0.18, 0.62, shallow ), mix( 0.86, 0.97, smoothstep( 1.0, 2.2, depth ) ), smoothstep( 0.3, 1.0, depth ) ), foam * 0.85 );
  diffuseColor.a = max( diffuseColor.a, sky * mix( 0.2, 1.0, shallow ) );
}
`;

/** The same for very weak machines: bands of depth, one ripple, the sky, a pale edge. */
const PLAIN_PAINT = /* glsl */`
#include <color_fragment>
{
  vec2 p = vWater.xz; float depth = vWater.y - hgt( p ); bool runs = vFlow.z > 0.0;
  float ripple = runs ? wave( vec2( vFlow.x * 0.95 - uTime * ( 0.55 + 9.0 * vFlow.z ), vFlow.y * 2.2 ) ) : wave( vec2( p.x * 0.55 + uTime * 0.16, p.y * 2.1 - uTime * 0.10 ) );
  vec3 col = mix( mix( vec3( 0.110, 0.150, 0.125 ), vec3( 0.038, 0.073, 0.077 ), smoothstep( 0.3, 1.0, depth ) ), vec3( 0.014, 0.034, 0.044 ), smoothstep( 1.0, 2.6, depth ) );
  float graze = 1.0 - clamp( dot( normalize( vViewPosition ), ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz ), 0.0, 1.0 ), sky = 0.75 * smoothstep( 0.45, 0.95, graze + ( ripple - 0.5 ) * 0.2 );
  col = mix( col, uSkyTint, sky * 0.86 );
  float foam = max( 1.0 - smoothstep( 0.03, 0.13, depth + ( ripple - 0.5 ) * 0.06 ), runs ? 0.8 * smoothstep( 0.72 - 1.1 * vFlow.z, 0.84 - 0.8 * vFlow.z, ripple ) * smoothstep( 0.04, 0.12, vFlow.z ) : 0.0 );
  diffuseColor.rgb = mix( col, vec3( 0.62, 0.66, 0.63 ), foam * 0.7 );
  float shallow = smoothstep( 0.0, 0.34, depth );
  diffuseColor.a = max( max( mix( 0.18, 0.95, smoothstep( 0.0, 1.6, depth ) ), foam * 0.85 ), sky * mix( 0.2, 1.0, shallow ) );
}
`;

export interface Water { readonly object: THREE.Group; /** Colour the surface mirrors. */ readonly sky: THREE.Color; dispose(): void }

export function createWater(cover: ValeCover): Water {
  const object = new THREE.Group(), sky = new THREE.Color('#a9d0d6');
  object.name = 'water';
  const mat = createWorldMaterial({
    key: 'water', surfaced: false,
    patch: (s) => {
      s.uniforms.uHeight = cover.uniforms.uHeight; s.uniforms.uRect = cover.uniforms.uRect; s.uniforms.uSkyTint = { value: sky };
      s.vertexShader = s.vertexShader.replace('void main() {', 'attribute vec3 aFlow;\nvarying vec3 vFlow;\nvarying vec3 vWater;\nvoid main() {').replace('#include <project_vertex>', 'transformed.y += 0.035 * sin( uTime * 0.7 + position.x * 0.16 ) * sin( uTime * 0.53 + position.z * 0.19 );\n#include <project_vertex>\nvWater = position; vFlow = aFlow;');
      s.fragmentShader = s.fragmentShader.replace('void main() {', `${PARS}\nvoid main() {`).replace('#include <color_fragment>', PLAIN ? PLAIN_PAINT : PAINT);
    },
  });
  mat.transparent = true;
  mat.depthWrite = false;
  const sheet = new THREE.Mesh(waterGeometry(), mat);
  sheet.name = 'water'; sheet.receiveShadow = true; sheet.matrixAutoUpdate = false;
  // Before smoke and mist, which hang over it.
  sheet.renderOrder = -1;
  const lark = new THREE.Mesh(brookGeometry(), mat); lark.name = 'lark'; lark.receiveShadow = true; lark.matrixAutoUpdate = false; lark.renderOrder = -1;
  object.add(sheet, lark);

  const pads = lilyPads();
  object.add(pads);
  return { object, sky, dispose() { sheet.geometry.dispose(); lark.geometry.dispose(); mat.dispose(); pads.geometry.dispose(); (pads.material as THREE.Material).dispose(); pads.dispose(); } };
}

/** Rafts of lily pads in the shallows, one in four in flower. The common material, but one of their own: shared with the hills it was made ready for many and for one by turns, in every frame. */
function lilyPads(): THREE.InstancedMesh {
  const pad = (r: number, x: number, z: number, turn: number): Poly => {
    const n = 9, p: number[] = [x, 0.045, z], f: number[] = [], g: number[] = [];
    // A slice is missing: that is what makes it a lily pad.
    for (let i = 0; i <= n; i++) { const a = turn + 0.28 + (i / n) * 5.72; p.push(x + Math.sin(a) * r, 0.06 + (i % 3 === 0 ? 0.012 : 0), z + Math.cos(a) * r); }
    for (let i = 1; i <= n; i++) { f.push(0, i, i + 1); g.push(i % 3); }
    return { p, f, g };
  };
  const petals = (n: number, r: number, h: number, w: number): Poly => join(...Array.from({ length: n }, (_, i) => xf(loft([{ y: 0, r: 0.02 }, { y: h * 0.5, rx: w, rz: 0.018 }, { y: h, r: 0.004 }], { n: 4, capTop: false, capBot: false }), { r: [r, (i / n) * 6.283, 0], p: [0, 0.07, 0] })));
  const prop = [part(join(pad(0.52, 0, 0, 0.4), pad(0.36, 0.72, 0.3, 2.6), pad(0.42, -0.25, 0.8, 4.4)), { c: (f) => (f.g % 3 ? '#3f5236' : '#55613c'), v: 0.07, top: 0.1 }), part(petals(6, 0.95, 0.27, 0.07), { c: '#c9b3b0', v: 0.04 }), part(petals(5, 0.45, 0.24, 0.06), { c: '#d8cfc4', v: 0.03 })];
  const r = mulberry32(441), COUNT = 90, mesh = new THREE.InstancedMesh(propGeometry(prop), createWorldMaterial({ key: 'world' }), COUNT), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), pos = new THREE.Vector3(), s = new THREE.Vector3();
  let n = 0;
  for (let i = 0; i < 6000 && n < COUNT; i++) {
    const x = LAKE.x + (r() - 0.5) * 130, z = LAKE.z + (r() - 0.5) * 140, l = lakeAt(x, z), k = 0.75 + r() * 0.75;
    // In rafts, not everywhere.
    if (l < 0.6 || l > 0.83 || Math.sin(x * 0.11 + 1) * Math.cos(z * 0.09 + 2) < 0.28) continue;
    mesh.setMatrixAt(n++, m.compose(pos.set(x, WATER_Y, z), q.setFromAxisAngle(up, r() * 6.283), s.set(k, 1, k)));
  }
  mesh.count = n;
  mesh.name = 'lilies'; mesh.receiveShadow = true;
  mesh.computeBoundingSphere();
  return mesh;
}
