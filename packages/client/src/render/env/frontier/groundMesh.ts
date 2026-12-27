import * as THREE from 'three';
import type { Steps } from '../../../steps.ts';
import type { Heightfield } from '@frontier/shared';
import { PLAIN } from '../../graphics.ts';
import { createWorldMaterial, inLook, PAINTED, PUDDLE_GLSL } from '../../materials/index.ts';
import { LATE } from '../../order.ts';
import { FEET_GLSL } from '../feet.ts';
import { dist, jitter } from '../noise.ts';
import type { GroundData } from './ground.ts';
import { WAY_GLSL } from './way.ts';

/** A piece of land as the mesh sees it: its shape, its soil, and how it is cut up for drawing. */
export interface Land {
  readonly field: Pick<Heightfield, 'bounds' | 'cell' | 'grid'>;
  /** Colour of the soil, linear rgb into `out`. `tmp` is scratch. */
  tone(x: number, z: number, out: THREE.Color, tmp: THREE.Color): void;
  /** What shows where it is steep: 0 flat, towards 1 upright. */
  bare(x: number, z: number, steep: number, out: THREE.Color): void;
  /** Three numbers per corner for the shader: how ashen the soil is, one for the zone's own paint, and firelight. */
  extra(x: number, z: number, out: Float32Array, at: number): void;
  /** Chunk sizes in cells, each a multiple of every step below. */
  readonly cols: readonly number[];
  readonly rows: readonly number[];
  /** Cells per triangle pair, and up to which distance from the player. Nearest first, the last one reaches everywhere. */
  readonly lods: readonly (readonly [step: number, within: number])[];
  /** GLSL of the zone's own: `soil` changes `col` before roads are laid over it, `dirt` the colour of trodden earth, `crag` that of bare `rock`. `bed`: how large its stones are, and how much wider than high. */
  readonly paint?: { key: string; soil: string; dirt: string; crag?: string; bed?: readonly [tile: number, flat: number]; /** The zone has a picture of where things meet the ground (feet.ts), as uFeet. */ feet?: boolean; /** 0 as wet as the frontier, 1 no puddle anywhere. */ dry?: number; /** How much of the pictures' own light and dark shows close by, 0..1. */ bite?: number; /** How little bare earth stands out from what grows round it, 0..1. */ kind?: number; /** Shade laid down beforehand, in the blue of one of the zone's own maps, and how much of it to show. */ dim?: { map: string; much: { value: THREE.Vector2 } }; /** How much lamps do for the ground round them. */ lamps?: { value: number } };
}

/**
 * Terrain on the exact shared grid and diagonal, so feet never sink. Colour and normals are baked per
 * corner; roads, plazas and corruption are drawn by the shader from the live mask. One ground lies over
 * another by the height of its own stones and tufts, so no border is ever a line.
 */
const FRAG_PARS = /* glsl */`
varying vec3 vWorld;
varying vec3 vUp;
varying float vAsh;
varying vec3 vGround;
uniform sampler2D uMask;
uniform vec4 uRect;
vec4 maskAt( vec2 p ) { return texture2D( uMask, ( p - uRect.xy ) / uRect.zw ); }
`;

/** Dust and tired grass along a way: a soft pace or two between what is trodden and what is not. */
const DUSTY = /* glsl */`{
    float tired = ( smoothstep( 4.6, 2.2, road + ( n - 0.5 ) * 2.0 ) + smoothstep( 0.02, 0.45, m.g ) ) * 0.5;
    col = mix( col, mix( col * vec3( 1.14, 1.04, 0.84 ), mud * 1.5, 0.30 * soil.h ), tired * 0.62 );
  }`;

/** What gathers where something stands: earth and small stones heaped against it, leaves and roots round a trunk, moss between the stones of a street, and less light. */
const AT_FEET = /* glsl */`
  {
    vec3 foot = feetAt( wp + ( vec2( n, drift.g ) - 0.5 ) * 0.5 ); float off = max( foot.x, 0.0 );
    if ( off < 3.4 ) {
      float tree = smoothstep( 0.55, 0.95, foot.y ), heap = ( 1.0 - smoothstep( 0.0, mix( 0.75, 1.9, tree ), off + ( soil.h - 0.5 ) * 0.5 ) ) * ( 1.0 - 0.8 * foot.z ), k = surfEdge( s, soil, heap * 0.82, 0.30 );
      vec3 heaped = mix( mix( vec3( 0.200, 0.162, 0.112 ), col * 0.8, 0.45 ), mix( vec3( 0.185, 0.128, 0.066 ), col * 0.75, 0.40 + 0.3 * n ), tree );
      // On paving only the joints fill up, and green.
      heaped = mix( heaped, mix( vec3( 0.120, 0.135, 0.058 ), col * 0.8, 0.45 ), smoothstep( 0.5, 0.65, grade ) * smoothstep( 0.4, 0.9, worn ) );
      col = mix( col, heaped, k ); s = surfOver( s, soil, heap * 0.82, 0.30 ); gloss *= 1.0 - 0.6 * k;
      col *= 1.0 - 0.40 * exp( - off * 4.2 ) - 0.20 * exp( - off * 1.1 );
    }
  }
`;

const FRAG = /* glsl */`
#include <color_fragment>
{
  vec2 wp = vWorld.xz;
  float dist = vViewPosition.z;
  // The same pictures many times larger: slow drifts of tone, so that no meadow is a carpet.
  vec4 drift = texture( uSurfTint, vec3( wp / 29.0, float( SURF_EARTH ) ) );
  float n = drift.a, wide = texture( uSurfTint, vec3( wp.yx / 87.0 + 0.37, float( SURF_STONE ) ) ).a;
  // Every border wanders a little: nobody ever laid one with a ruler.
  vec4 m = maskAt( wp + ( vec2( n, drift.g ) - 0.5 ) * 2.2 );
  // Seen from above a picture of grass is right for a meadow. Down a bank it would run like paint, so there it is laid on from the side.
  // From which side: that is for the triangle to say. The rounded normal of a cliff two cells wide looks somewhere else, and the picture would be drawn out into hair.
  vec3 side = normalize( cross( dFdx( vWorld ), dFdy( vWorld ) ) ); side = side.y < 0.0 ? -side : side;
  bool bank = min( vUp.y, side.y ) < ${inLook('0.76', '0.86')};
  Surf turf, soil, s;
  if ( bank ) { turf = surfRound( SURF_TURF, vWorld, side, 1.0 ); soil = surfRound( SURF_EARTH, vWorld, side, 1.2 ); }
  else { turf = surfFlat( SURF_TURF, wp, 1.0 ); soil = surfFlat( SURF_EARTH, wp, 1.2 ); }
  vec3 col = diffuseColor.rgb * ( 0.72 + 0.56 * wide ), mud = mix( vec3( 0.108, 0.082, 0.060 ), col * 0.62, 0.45 ) ; mud = mix( mud, col * vec3( 0.86, 0.80, 0.74 ), KIND );
  float gloss = 0.08, bare = smoothstep( 0.86, 1.22, n + wide * 0.75 );
  bare = surfEdge( turf, soil, bare, 0.16 ); s = surfOver( turf, soil, smoothstep( 0.86, 1.22, n + wide * 0.75 ), 0.16 );
  col = mix( col, mud, bare ); gloss = mix( gloss, 0.45, bare );

  // Corruption: violet-black crust with dull red veins. It never glows: glowing ground means danger.
  float rot = smoothstep( 0.24, 0.50, m.b + ( soil.h - 0.5 ) * 0.34 );
  if ( rot > 0.0 ) {
    vec3 crust = mix( vec3( 0.076, 0.070, 0.080 ), vec3( 0.118, 0.108, 0.120 ), soil.h );
    // Veins open only in patches, along the cracks of the soil.
    float vein = 0.7 * smoothstep( 0.24, 0.10, soil.h ) * smoothstep( 0.52, 0.72, sin( wp.x * 0.21 + 1.3 ) * sin( wp.y * 0.17 ) * 0.5 + 0.5 );
    col = mix( col, mix( crust, vec3( 0.170, 0.026, 0.032 ), vein ), rot * 0.94 );
    s = surfOver( s, soil, rot, 0.2 ); gloss = mix( gloss, 0.5, rot );
  }
  // SOIL

  float road = ( 1.0 - m.r ) * 8.0, way = ${inLook('wayShare( road, n )', '1.0 - smoothstep( 1.75, 3.15, road )')}, settled = smoothstep( ${inLook('0.12, 0.78', '0.22, 0.72')}, m.g ), grade = m.a;
  ${PAINTED ? DUSTY : ''}
  float worn = max( way, settled );
  if ( worn > 0.0 ) {
    float evil = smoothstep( 0.45, 0.6, m.b );
    vec3 dirt = mix( vec3( 0.135, 0.096, 0.066 ), vec3( 0.228, 0.168, 0.118 ), clamp( n * 0.8 + wide * 0.4 - 0.1, 0.0, 1.0 ) );
    dirt = mix( dirt, vec3( 0.110, 0.088, 0.086 ), smoothstep( 0.35, 0.8, vAsh ) * 0.8 );
    // DIRT
    dirt = mix( dirt, vec3( 0.070, 0.050, 0.068 ), evil * 0.85 );
    // Wheels have been here: two ruts, darker and always wet.
    float rut = ( 1.0 - smoothstep( ${inLook('0.04, 0.50', '0.10, 0.42')}, abs( road - 0.92 - ( n - 0.5 ) * 0.5 ) ) ) * ( 1.0 - settled ) * ( 1.0 - smoothstep( 18.0, 50.0, dist ) );
    dirt *= 1.0 - ${inLook('0.20', '0.34')} * rut;
    float t = surfEdge( s, soil, worn, ${inLook('0.34', '0.22')} );
    Surf under = soil;
    float wet = 0.62 + 0.3 * rut;
    if ( grade > ${inLook('0.36', '0.5')} ) {
      // Paving is the same stones, larger and better kept; soil swallows them where nobody sweeps.
      Surf stones = surfFlat( SURF_COBBLE, wp, grade > 0.84 ? ${inLook('1.25', '1.7')} : 1.0 );
      vec3 st = mix( vec3( 0.178, 0.160, 0.136 ), vec3( 0.262, 0.238, 0.203 ), smoothstep( 0.6, 1.0, grade ) ) * ( 0.84 + 0.32 * wide );
      st = mix( st, st * vec3( 0.66, 0.62, 0.74 ), evil );
      float laid = smoothstep( ${inLook('0.42, 0.66', '0.5, 0.62')}, grade + ${inLook('( n - 0.5 ) * 0.16', '0.0')} ) * ( 1.0 - ${inLook('0.5', '0.8')} * smoothstep( 0.62, 0.86, n ) ), up = surfEdge( soil, stones, ${inLook('0.06 + 0.86', '0.30 + 0.62')} * laid, ${inLook('0.36', '0.10')} );
      dirt = mix( dirt * ${inLook('mix( 1.0, 0.86, smoothstep( 0.36, 0.60, grade ) )', '0.8')}, st, up ); under = surfOver( soil, stones, ${inLook('0.06 + 0.86', '0.30 + 0.62')} * laid, ${inLook('0.36', '0.10')} ); wet = mix( wet, 0.5, up );
    }
    col = mix( col, dirt, t ); s = surfOver( s, under, worn, ${inLook('0.34', '0.22')} ); gloss = mix( gloss, wet, t );
    // Rain stands where the ground is low.
    float low = ( 0.5 - under.h ) * mix( 0.16, 0.6, smoothstep( 0.5, 0.62, grade ) );
    float pool = smoothstep( 0.625, 0.685, 1.0 - n + low + rut * 0.10 - ( 1.0 - vUp.y ) * 6.0 ) * smoothstep( 0.6, 1.0, worn ) * ( 1.0 - evil ) * WETNESS;
    if ( pool > 0.0 ) {
      vec3 eye = normalize( vViewPosition );
      float graze = pow( 1.0 - clamp( dot( eye, normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz ) ), 0.0, 1.0 ), 2.2 );
      col = mix( col, mix( col * 0.34, vec3( 0.200, 0.225, 0.240 ), graze ), pool );
      s.tint = mix( s.tint, vec3( 1.0 ), pool ); s.open = mix( s.open, 1.0, pool ); s.slope *= 1.0 - pool; gloss = mix( gloss, 1.0, pool );
    }
  }
  // Rock wherever it is too steep for anything to hold on.
  float steep = smoothstep( 0.80, 0.66, vUp.y + ( n - 0.5 ) * 0.12 );
  if ( steep > 0.0 ) {
    Surf crag = surfRound( SURF_STONE, vWorld * CRAG_AS, side, CRAG_TILE );
    float k = surfEdge( s, crag, steep, 0.2 );
    vec3 rock = vec3( 0.150, 0.138, 0.120 );
    float dye = 0.35;
    // CRAG
    col = mix( col, mix( rock, col, dye ), k ); s = surfOver( s, crag, steep, 0.2 ); gloss = mix( gloss, 0.4, k );
  }
  // FEET
  // Lamps, candles and fires: vGround.z says how near the closest one is.
  col += col * vec3( 2.6, 1.15, 0.24 ) * vGround.z * vGround.z * LAMPS;
  // LAMPWARM
  // Pictures blur into their average far away; the bumps would only shimmer.
  float near_ = 1.0 - smoothstep( 40.0, 110.0, dist );
  diffuseColor.rgb = col * mix( vec3( 1.0 ), s.tint * s.open, ( 0.45 + 0.55 * near_ ) * BITE );
  ${PAINTED ? '\n  #ifndef THRIFTY\n  if ( uRained.x > 0.01 ) sPuddle = puddleAt( wp, max( way, settled ), vUp.y, dist );\n  #endif' : ''}
  sPos = vWorld; sSlope = s.slope * near_; sGloss = gloss;
}
`;

/**
 * The same land for very weak machines (render/graphics.ts): the soil's own colour, one picture of turf, one of trodden earth or cobbles where
 * people walk, one of stone where it is steep. Roads and yards lie exactly where they lie for everybody else.
 */
const PLAIN_FRAG = /* glsl */`
#include <color_fragment>
{
  vec2 wp = vWorld.xz;
  float dist = vViewPosition.z;
  vec4 drift = texture( uSurfTint, vec3( wp / 29.0, float( SURF_EARTH ) ) );
  float n = drift.a, wide = texture( uSurfTint, vec3( wp.yx / 87.0 + 0.37, float( SURF_STONE ) ) ).a, gloss = 0.0;
  vec4 m = maskAt( wp + ( vec2( n, drift.g ) - 0.5 ) * 2.2 );
  vec3 side = vUp; const bool bank = false;
  Surf s = surfFlat( SURF_TURF, wp, 1.0 );
  vec3 col = diffuseColor.rgb * ( 0.72 + 0.56 * wide );
  float rot = smoothstep( 0.24, 0.50, m.b );
  col = mix( col, vec3( 0.098, 0.089, 0.102 ), rot * 0.94 );
  // SOIL
  float road = ( 1.0 - m.r ) * 8.0, settled = smoothstep( 0.12, 0.78, m.g ), grade = m.a, worn = max( ${PAINTED ? 'wayShare( road, n )' : '1.0 - smoothstep( 1.75, 3.15, road )'}, settled );
  if ( worn > 0.0 ) {
    vec3 dirt = mix( vec3( 0.135, 0.096, 0.066 ), vec3( 0.228, 0.168, 0.118 ), clamp( n * 0.8 + wide * 0.4 - 0.1, 0.0, 1.0 ) );
    // DIRT
    dirt *= 1.0 - 0.20 * ( 1.0 - smoothstep( 0.04, 0.50, abs( road - 0.92 - ( n - 0.5 ) * 0.5 ) ) ) * ( 1.0 - settled );
    float laid = smoothstep( 0.42, 0.66, grade );
    Surf under = surfFlat( laid > 0.5 ? SURF_COBBLE : SURF_EARTH, wp, laid > 0.5 ? ( grade > 0.84 ? 1.25 : 1.0 ) : 1.2 );
    dirt = mix( dirt, mix( vec3( 0.178, 0.160, 0.136 ), vec3( 0.262, 0.238, 0.203 ), smoothstep( 0.6, 1.0, grade ) ) * ( 0.84 + 0.32 * wide ), laid );
    float t = surfEdge( s, under, worn, 0.3 );
    col = mix( col, dirt, t ); s = surfOver( s, under, worn, 0.3 );
  }
  float steep = smoothstep( 0.80, 0.66, vUp.y + ( n - 0.5 ) * 0.12 );
  if ( steep > 0.0 ) {
    // Beds of paler and darker stone, dipping a little.
    float lay = vWorld.y * 0.85 + vWorld.x * 0.030 - vWorld.z * 0.018 + n * 0.9, dice = fract( sin( floor( lay ) * 43.7 ) * 917.3 );
    Surf crag = surfRound( SURF_STONE, vWorld, vUp, 2.5 );
    col = mix( col, mix( vec3( 0.150, 0.138, 0.120 ), vec3( 0.330, 0.290, 0.232 ), dice * 0.7 ) * ( 0.7 + 0.5 * n ), steep ); s = surfOver( s, crag, steep, 0.2 );
  }
  col += col * vec3( 2.6, 1.15, 0.24 ) * vGround.z * vGround.z * LAMPS;
  // LAMPWARM
  float near_ = 1.0 - smoothstep( 40.0, 110.0, dist );
  diffuseColor.rgb = col * mix( vec3( 1.0 ), s.tint, ( 0.45 + 0.55 * near_ ) * BITE );
  sPos = vWorld;
}
`;

export function createGroundMaterial(g: Pick<GroundData, 'uniforms'>, paint?: Land['paint']): THREE.MeshToonMaterial {
  return createWorldMaterial({
    key: paint ? `ground-${paint.key}` : 'ground', late: LATE.ground,
    patch: (s) => {
      if (paint?.dim) { s.uniforms.uDimMap = (g.uniforms as unknown as Record<string, THREE.IUniform>)[paint.dim.map]!; s.uniforms.uDim = paint.dim.much; }
      s.uniforms.uMask = g.uniforms.uMask; s.uniforms.uRect = g.uniforms.uRect;
      // aFx.y carries ash here, not sway: read it, then blank the wind code's input.
      s.vertexShader = s.vertexShader.replace('attribute vec3 aFx;', 'attribute vec3 aGround;\nvarying vec3 vWorld;\nvarying vec3 vUp;\nvarying float vAsh;\nvarying vec3 vGround;\nconst vec3 aFx = vec3( 0.0 );').replace('#include <project_vertex>', '#include <project_vertex>\nvWorld = position; vUp = normal; vAsh = aGround.x; vGround = aGround;');
      if (paint?.lamps) s.uniforms.uLampK = paint.lamps;
      if (PAINTED && !PLAIN && paint?.feet) s.uniforms.uFeet = (g.uniforms as unknown as Record<string, THREE.IUniform>).uFeet!;
      const frag = (PLAIN ? PLAIN_FRAG : FRAG).replace('// LAMPWARM', paint?.lamps ? 'col.gb *= 1.0 - vec2( 0.10, 0.80 ) * clamp( vGround.z * uLampK * 0.55, 0.0, 1.0 );' : '').replace('LAMPS', paint?.lamps ? 'uLampK' : '1.5').replace('KIND', (paint?.kind ?? 0).toFixed(2)).replace('BITE', (paint?.bite ?? 1).toFixed(2)).replace('WETNESS', (1 - (paint?.dry ?? 0)).toFixed(2)).replace('// SOIL', paint?.soil ?? '').replace('// FEET', PAINTED && paint?.feet ? AT_FEET : '').replace('// DIRT', paint?.dirt ?? '').replace('// CRAG', paint?.crag ?? '').replace('CRAG_AS', `vec3( 1.0, ${(paint?.bed?.[1] ?? 1).toFixed(2)}, 1.0 )`).replace('CRAG_TILE', (paint?.bed?.[0] ?? 1.6).toFixed(2));
      s.fragmentShader = s.fragmentShader.replace('void main() {', `${FRAG_PARS}\n${PLAIN ? WAY_GLSL : PAINTED ? PUDDLE_GLSL + WAY_GLSL : ''}\n${PAINTED && !PLAIN && paint?.feet ? FEET_GLSL : ''}\n${paint?.dim ? 'uniform sampler2D uDimMap;\nuniform vec2 uDim;' : ''}${paint?.lamps ? '\nuniform float uLampK;' : ''}\nvoid main() {`).replace('#include <color_fragment>', paint?.dim ? frag.replace('  sPos = vWorld;', '  float dim_ = max( uDim.x, 0.5 * smoothstep( uDim.y - 9.0, uDim.y + 7.0, distance( vWorld, cameraPosition ) ) ); if ( dim_ > 0.0 ) diffuseColor.rgb *= 1.0 - dim_ * texture2D( uDimMap, ( wp - uRect.xy ) / uRect.zw ).b * vec3( 1.0, 0.92, 0.78 );\n  sPos = vWorld;') : frag);
    },
  });
}

interface Corners { normal: Float32Array; color: Float32Array; extra: Float32Array }

/**
 * Normal, colour and extras at every corner of the height grid. Worked out once, all levels of
 * detail read it: land bends smoothly over its corners, so no triangle ever shows as one.
 */
function* cornerSteps(land: Land): Steps<Corners> {
  const { data, cols, rows } = land.field.grid(), { minX, minZ } = land.field.bounds, cell = land.field.cell, c = new THREE.Color(), t = new THREE.Color();
  const normal = new Float32Array(cols * rows * 3), color = new Float32Array(cols * rows * 3), extra = new Float32Array(cols * rows * 3);
  const H = (q: number, r: number) => data[Math.min(rows - 1, Math.max(0, r)) * cols + Math.min(cols - 1, Math.max(0, q))]!;
  for (let r = 0; r < rows; r++) {
    for (let q = 0; q < cols; q++) {
      const o = (r * cols + q) * 3, x = minX + q * cell, z = minZ + r * cell;
      const nx = H(q - 1, r) - H(q + 1, r), nz = H(q, r - 1) - H(q, r + 1), l = Math.hypot(nx, 2 * cell, nz);
      normal[o] = nx / l; normal[o + 1] = (2 * cell) / l; normal[o + 2] = nz / l;
      land.tone(x, z, c, t);
      land.bare(x, z, 1 - normal[o + 1]!, c);
      c.multiplyScalar(1 + jitter(x, z, 3) * 0.05).toArray(color, o);
      land.extra(x, z, extra, o);
    }
    if (r % 8 === 7) yield r / rows;
  }
  return { normal, color, extra };
}

function chunkGeometry(land: Land, at: Corners, c0: number, r0: number, nc: number, nr: number, step: number): THREE.BufferGeometry {
  const { data, cols } = land.field.grid(), { minX, minZ } = land.field.bounds, cell = land.field.cell, qc = nc / step, qr = nr / step, w = qc + 1, h = qr + 1;
  const rim = step > 1 ? (qc + qr) * 2 : 0, n = w * h + rim, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), gr = new Float32Array(n * 3), idx: number[] = [];
  const put = (v: number, q: number, r: number, drop: number): void => {
    const s = (r * cols + q) * 3, o = v * 3;
    pos[o] = minX + q * cell; pos[o + 1] = data[r * cols + q]! - drop; pos[o + 2] = minZ + r * cell;
    for (let k = 0; k < 3; k++) { nor[o + k] = at.normal[s + k]!; col[o + k] = at.color[s + k]!; gr[o + k] = at.extra[s + k]!; }
  };
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(j * w + i, c0 + i * step, r0 + j * step, 0);
  for (let j = 0; j < qr; j++) for (let i = 0; i < qc; i++) {
    // Same split as Heightfield.height(): along (0,0)-(1,1).
    const a = j * w + i, b = a + 1, d = a + w, e = d + 1;
    idx.push(a, e, b, a, d, e);
  }
  if (rim) {
    // Skirts hide the hairline gaps where coarse meets fine: the border once round, and a copy of it further down.
    const ring: number[] = [];
    for (let i = 0; i < qc; i++) ring.push(i);
    for (let j = 0; j < qr; j++) ring.push(j * w + qc);
    for (let i = qc; i > 0; i--) ring.push(qr * w + i);
    for (let j = qr; j > 0; j--) ring.push(j * w);
    ring.forEach((v, k) => put(w * h + k, c0 + (v % w) * step, r0 + Math.floor(v / w) * step, 2.2));
    ring.forEach((v, k) => { const next = (k + 1) % ring.length, u = ring[next]!, lv = w * h + k, lu = w * h + next; idx.push(v, u, lu, v, lu, lv); });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aGround', new THREE.BufferAttribute(gr, 3));
  g.setIndex(idx);
  g.computeBoundingSphere();
  return g;
}

export interface GroundMesh { readonly object: THREE.Group; /** `further`: so many times as far out before the ground gets coarser. */ refresh(x: number, z: number, further?: number): void; dispose(): void }

export function* groundMeshSteps(g: Pick<GroundData, 'uniforms'>, land: Land): Steps<GroundMesh> {
  const object = new THREE.Group(), mat = createGroundMaterial(g, land.paint), { minX, minZ } = land.field.bounds, cell = land.field.cell;
  object.name = 'ground';
  let corners: Corners;
  for (const work = cornerSteps(land); ;) { const s = work.next(); if (s.done) { corners = s.value; break; } yield s.value * 0.6; }
  const chunks: { levels: THREE.Mesh[]; x0: number; x1: number; z0: number; z1: number }[] = [], total = land.cols.length * land.rows.length;
  let r0 = 0;
  for (const nr of land.rows) {
    let c0 = 0;
    for (const nc of land.cols) {
      const levels: THREE.Mesh[] = [];
      for (const [i, [step]] of land.lods.entries()) {
        const m = new THREE.Mesh(chunkGeometry(land, corners, c0, r0, nc, nr, step), mat);
        m.receiveShadow = true; m.matrixAutoUpdate = false; m.name = 'terrain'; object.add(m); levels.push(m);
        yield 0.6 + (0.4 * (chunks.length + (i + 1) / land.lods.length)) / total;
      }
      chunks.push({ levels, x0: minX + c0 * cell, x1: minX + (c0 + nc) * cell, z0: minZ + r0 * cell, z1: minZ + (r0 + nr) * cell });
      c0 += nc;
    }
    r0 += nr;
  }
  return {
    object,
    refresh(x, z, further = 1) {
      for (const c of chunks) {
        const d = dist(Math.max(c.x0 - x, 0, x - c.x1), Math.max(c.z0 - z, 0, z - c.z1));
        let shown = 0;
        while (shown + 1 < land.lods.length && d >= land.lods[shown]![1] * further) shown++;
        for (let i = 0; i < c.levels.length; i++) c.levels[i]!.visible = i === shown;
      }
    },
    dispose() { for (const c of chunks) for (const m of c.levels) m.geometry.dispose(); mat.dispose(); },
  };
}
