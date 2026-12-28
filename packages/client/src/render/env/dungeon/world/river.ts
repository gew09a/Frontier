import * as THREE from 'three';
import { PLAIN } from '../../../graphics.ts';
import { HAZE_GLSL, worldUniforms } from '../../../materials/index.ts';
import { dice } from './dice.ts';

/**
 * A river for a sky, seen from below: one sheet from cliff to cliff. Daylight comes through where the water is thin, and most of it along its current,
 * which may be laid so that it points where one has to go. It shivers once when something is struck, and it can stand still.
 * All colours in here are as they appear on the screen, not light.
 */
export interface RiverSky {
  y: number; x0: number; z0: number; x1: number; z1: number;
  /** The current: where it runs, how broad the bright water is, metres to each side; and a place where all of it goes down. */
  current: readonly (readonly [number, number])[]; broad: number; drain?: readonly [x: number, z: number];
  /** Where it is deep, where the current runs, and the net of light on its underside. */
  deep: string; bright: string; net: string;
  dead?: DeadRows;
}
/** Those who hang in it, sewn into sailcloth, a plate of lead at their feet: `rows` on each side of a middle one, all beginning over one point, `turn` radians apart, a body every `gap` metres. */
export interface DeadRows { x: number; z: number; rows: number; turn: number; near: number; far: number; gap: number; tall: number; /** Share of the places that are taken. */ taken: number; /** What one sees of them: figures sewn into sailcloth, or only that something long and dark hangs there. Left out: figures. */ as?: 'wrapped' | 'shadows'; inside: (x: number, z: number) => boolean; /** Where somebody else hangs real ones. */ skip?: (x: number, z: number) => boolean }
export const riverUniforms = {
  /** Seconds since the last stroke. */ uToll: { value: 1e6 },
  /** Where it was struck (x, z), and how fast it runs out from there, metres a second. */ uTollAt: { value: new THREE.Vector4(0, 0, 0, 60) },
  /** 1: not a ripple left, and lighter by a third. */ uStill: { value: 0 }, /** 0 to 1: how many of those who stand in it have turned over and lie down, one after the other. */ uLie: { value: 0 },
  /** 1: whatever shines in windows has ducked. Whoever glows may read it. */ uDuck: { value: 0 },
  /** 1: of those who hang in it one sees a shadow each, and no shape. */ uShade: { value: 0 },
  /** When it goes away (evening.ts): which way, and how far its edge has come; how many of them have let go of their plate, seconds since the first of them went up, and how much day comes through. */
  uWay: { value: new THREE.Vector2(1, 0) }, uEdge: { value: -1e6 }, uLead: { value: 0 }, uRising: { value: -1 }, uSun: { value: 0 },
};
export const NOISE2 = /* glsl */`
float rHash( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
float rNoise( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( rHash( i ), rHash( i + vec2( 1, 0 ) ), f.x ), mix( rHash( i + vec2( 0, 1 ) ), rHash( i + vec2( 1, 1 ) ), f.x ), f.y ); }
float rFold( vec2 p ) { float s = 0.0, a = 0.5; for ( int i = 0; i < ${PLAIN ? 2 : 4}; i ++ ) { s += a * rNoise( p ); p = p * 2.03 + 17.0; a *= 0.5; } return s ${PLAIN ? '* 1.25' : ''}; }
uniform float uToll, uStill;
uniform vec4 uTollAt;
/** The ring that runs out from a stroke, and a fainter one after it: 0 but for a few metres round where it is now. */
float ringAt( vec2 p ) { float d = distance( p, uTollAt.xy ) + 3.0 * ( rNoise( p * 0.1 ) - 0.5 ) - uToll * uTollAt.w; return ( exp( - d * d / 5.0 ) + 0.6 * exp( - ( d + 9.0 ) * ( d + 9.0 ) / 4.0 ) ) * exp( - uToll * 0.28 ); }
`;
const VERT = 'attribute float aRun;\nvarying vec3 vAt;\nvarying float vRun;\nvoid main() { vec4 w = modelMatrix * vec4( position, 1.0 ); vAt = w.xyz; vRun = aRun; gl_Position = projectionMatrix * viewMatrix * w; }';
const FRAG = /* glsl */`
varying vec3 vAt;
varying float vRun;
uniform float uTime, uBroad;
uniform vec3 uDeep, uBright, uNet, uFog;
uniform vec4 uDrain;
uniform vec2 uWay;
uniform float uEdge, uSun;
${NOISE2}
${HAZE_GLSL}
void main() {
  // It draws back like a curtain: its edge hangs in folds, and is white with what it carries.
  float beyond = dot( vAt.xz, uWay ) - uEdge + 26.0 * ( rNoise( vAt.xz * 0.045 + uTime * 0.05 ) - 0.5 ) + 7.0 * ( rNoise( vAt.xz * 0.21 - uTime * 0.12 ) - 0.5 ); if ( beyond < 0.0 ) discard;
  float live = 1.0 - uStill, t = uTime * live; vec2 p = vAt.xz; vec3 way = vAt - cameraPosition; float far = length( way ), up = way.y / far;
  // Nothing in it runs straight: every pattern is drawn on water that has been stirred.
  vec2 q = p + 9.0 * vec2( rFold( p * 0.035 + t * 0.012 ), rFold( p * 0.035 + 9.0 - t * 0.010 ) );
  float off = vRun + 7.0 * ( rFold( p * 0.05 + 3.0 ) - 0.5 ), band = exp( - off * off / ( uBroad * uBroad ) ), flow = rFold( q * vec2( 0.05, 0.025 ) + vec2( 4.0, 4.0 - t * 0.09 ) );
  float net = pow( 1.0 - abs( 2.0 * rFold( q * 0.16 + t * 0.03 ) - 1.0 ), 7.0 );
  #if ${PLAIN ? 0 : 1}
  net += 0.6 * pow( 1.0 - abs( 2.0 * rFold( q * 0.37 + 5.0 - t * 0.05 ) - 1.0 ), 8.0 ) * smoothstep( 230.0, 60.0, far );
  #endif
  // The surface itself, high over it, rolls: broad patches that let more or less day through.
  float day = smoothstep( 0.25, 0.75, rFold( p * 0.018 + vec2( t * 0.02, 0.0 ) + 20.0 ) );
  vec3 c = mix( uDeep * ( 0.8 + 0.5 * day ), uBright, band * ( 0.55 + 0.7 * flow ) );
  c += uNet * net * mix( 1.0, 0.45, uStill ) * ( 0.07 + 0.10 * day + 0.83 * band ) * ( 0.6 + 0.4 * smoothstep( 0.02, 0.4, up ) );
  // Where it all goes down it is thin as glass.
  float d = distance( p, uDrain.xy ); c += uNet * uDrain.w * ( 1.2 * exp( - d * d / 420.0 ) + 0.35 * exp( - d / 40.0 ) * net );
  float ring = ringAt( p ); c += uNet * ring * 0.62; c *= 1.0 + 0.34 * uStill; c = mix( c, c * 0.92 + vec3( 0.24, 0.22, 0.15 ) * ( 0.35 + 0.65 * day ) * ( 0.5 + 0.7 * net ), uSun );
  c = c / ( 1.0 + uSun * 0.42 * max( max( c.r, c.g ), c.b ) );
  c = mix( c, vec3( 0.86, 0.92, 0.88 ), 0.85 * exp( - beyond / 2.6 ) ) + uNet * 0.22 * exp( - beyond / 11.0 );
  gl_FragColor = vec4( mix( c, hazeColour( uFog, way ), hazeOf( way, cameraPosition.y ) * 0.62 ), 1.0 );
}`;
const BODY_VERT = /* glsl */`
attribute vec4 aAt;
varying vec2 vUv;
varying vec3 vAt;
varying float vSeed;
uniform float uTime, uTall, uRising, uEdge, uLie;
uniform vec2 uWay;
${NOISE2}
void main() {
  vUv = uv; vSeed = aAt.w; vec3 at = aAt.xyz; vec2 side = normalize( vec2( viewMatrix[0][0], viewMatrix[2][0] ) );
  // Without their lead they are light: one after the other they go up, slowly at first.
  float gone = max( 0.0, uRising - 15.0 * fract( aAt.w * 7.31 ) ); at.y += gone * gone * 0.42; if ( gone > 11.0 || dot( at.xz, uWay ) < uEdge ) { gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 ); return; }
  // They lean the way the water goes, and all shiver at once.
  float sway = ( sin( uTime * 0.35 + at.x * 0.09 + at.z * 0.07 ) * 0.10 + sin( uTime * 0.8 + aAt.w * 40.0 ) * 0.03 ) * ( 1.0 - uStill ) + ringAt( at.xz ) * 0.3 * sin( uTime * 17.0 ), high = uTall * ( 0.86 + 0.28 * aAt.w ), down = ( uv.y - 1.0 ) * high;
  // Once nobody rings any more each of them lies down, head first the way the water went, its feet and its plate last.
  float lies = smoothstep( 0.0, 1.0, clamp( uLie * 3.2 - 2.2 * fract( aAt.w * 5.17 ), 0.0, 1.0 ) ), turn = 1.5 * lies, out2 = down * sin( turn ); vec2 along = normalize( vec2( 0.92 + 0.3 * sin( aAt.w * 31.0 ), 0.38 * cos( aAt.w * 17.0 ) ) );
  side = normalize( mix( side, vec2( - along.y, along.x ) * ( dot( side, vec2( - along.y, along.x ) ) < 0.0 ? -1.0 : 1.0 ), lies ) ); at.xz += along * out2; at.y -= 0.7 * lies; down *= cos( turn );
  vec3 w = vec3( at.x + side.x * position.x * high * 0.21 + sway * down, at.y + down, at.z + side.y * position.x * high * 0.21 + sway * down * 0.4 ); vAt = w; gl_Position = projectionMatrix * viewMatrix * vec4( w, 1.0 );
}`;
const BODY_FRAG = /* glsl */`
varying vec2 vUv;
varying vec3 vAt;
varying float vSeed;
uniform vec3 uFog, uCloth, uPlate;
uniform float uShade, uLead, uSun;
${HAZE_GLSL}
void main() {
  // Shoulders, a rope round the waist, the feet together, and under them the plate.
  float x = abs( vUv.x - 0.5 ) * 2.0, y = vUv.y, wide = mix( 0.30, 0.84, smoothstep( 0.12, 0.66, y ) ) * mix( 1.0, 0.40, smoothstep( 0.70, 0.84, y ) ) * ( 1.0 - 0.26 * exp( - pow( ( y - 0.44 ) * 24.0, 2.0 ) ) ), head = length( vec2( x, ( y - 0.875 ) * 4.4 ) ), body = step( x, wide ) * step( 0.11, y ) * step( y, 0.88 ) + step( head, 0.40 ), plate = step( x, 0.46 ) * step( 0.02, y ) * step( y, 0.105 ) * step( uLead, fract( vSeed * 3.17 ) + 0.001 );
  // Or no shape at all: something long that is darker than the water, and a small pale thing at its lower end.
  float soft = ( 1.0 - smoothstep( 0.35, 1.0, length( vec2( x * 1.5, ( y - 0.52 ) * 2.1 ) ) ) ) * 0.86, seen = mix( step( 0.5, body + plate ), max( soft, plate * 0.7 ), uShade );
  if ( seen < 0.02 ) discard;
  vec3 way = vAt - cameraPosition, c = mix( uCloth * ( 0.5 + 0.7 * ( 1.0 - x ) * y ) * ( 0.8 + 0.4 * vSeed ), uPlate, plate * ( 1.0 - min( body, 1.0 ) ) );
  c = mix( c, vec3( 0.86, 0.84, 0.76 ) * ( 0.45 + 0.65 * ( 1.0 - x ) ), uSun * 0.85 * min( body, 1.0 ) );
  gl_FragColor = vec4( mix( c, hazeColour( uFog, way ), hazeOf( way, cameraPosition.y ) * 0.75 ), seen );
}`;
const seen = (hex: string): THREE.Color => new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace);
export interface RiverView { readonly object: THREE.Group; readonly bodies: number; update(fog: THREE.Color): void; dispose(): void }
export function createRiver(o: RiverSky & { /** Not over the rock: a room in it may lie higher than the river does. */ over?: (x: number, z: number) => boolean }): RiverView {
  const CELL = 6, cols = Math.ceil((o.x1 - o.x0) / CELL), rows = Math.ceil((o.z1 - o.z0) / CELL), n0 = (cols + 1) * (rows + 1), pos = new Float32Array(n0 * 3), run = new Float32Array(n0), idx: number[] = [], object = new THREE.Group();
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
    const k = j * (cols + 1) + i, x = o.x0 + i * CELL, z = o.z0 + j * CELL; let best = Infinity;
    for (let q = 0; q + 1 < o.current.length; q++) { const [ax, az] = o.current[q]!, [bx, bz] = o.current[q + 1]!, dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t)); }
    pos[k * 3] = x; pos[k * 3 + 1] = o.y; pos[k * 3 + 2] = z; run[k] = best;
    if (i < cols && j < rows && (!o.over || [0, 1, 2, 3].some((c) => o.over!(x + (c & 1) * CELL, z + (c >> 1) * CELL)))) idx.push(k, k + 1, k + cols + 1, k + 1, k + cols + 2, k + cols + 1);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aRun', new THREE.BufferAttribute(run, 1)); geo.setIndex(idx); geo.computeBoundingSphere();
  const fog = { value: new THREE.Color() }, shared = { uTime: worldUniforms.uTime, uHaze: worldUniforms.uHaze, uHazeSun: worldUniforms.uHazeSun, uHazeDir: worldUniforms.uHazeDir, uFog: fog, ...riverUniforms };
  const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, uniforms: { ...shared, uBroad: { value: o.broad }, uDeep: { value: seen(o.deep) }, uBright: { value: seen(o.bright) }, uNet: { value: seen(o.net) }, uDrain: { value: new THREE.Vector4(o.drain?.[0] ?? 0, o.drain?.[1] ?? 0, 0, o.drain ? 1 : 0) } } }), sheet = new THREE.Mesh(geo, mat);
  sheet.name = 'river'; object.add(sheet);
  let hung: THREE.Mesh | null = null, n = 0;
  if (o.dead) {
    const { x, z, rows: side, turn, near, far, gap, tall, taken, skip, inside } = o.dead, at: number[] = [];
    for (let r = -side; r <= side; r++) for (let q = 0; near + q * gap < far; q++) { const a = r * turn, d = near + q * gap, px = x + Math.sin(a) * d + (dice(r, q, 2) - 0.5) * 0.8, pz = z + Math.cos(a) * d + (dice(r, q, 3) - 0.5) * 0.8; if (!inside(px, pz) || dice(r, q, 4) > taken || skip?.(px, pz)) continue; at.push(px, o.y - 0.2 - 1.3 * dice(r, q, 5), pz, dice(r, q, 6)); }
    n = at.length / 4; const quad = new THREE.InstancedBufferGeometry(), plane = new THREE.PlaneGeometry(2, 1); quad.index = plane.index; quad.setAttribute('position', plane.getAttribute('position')); quad.setAttribute('uv', plane.getAttribute('uv')); quad.setAttribute('aAt', new THREE.InstancedBufferAttribute(Float32Array.from(at), 4)); quad.instanceCount = n;
    hung = new THREE.Mesh(quad, new THREE.ShaderMaterial({ vertexShader: BODY_VERT, fragmentShader: BODY_FRAG, side: THREE.DoubleSide, transparent: true, uniforms: { ...shared, uTall: { value: tall }, uCloth: { value: seen('#1c2524') }, uPlate: { value: seen('#a9b8b2') } } })); hung.frustumCulled = false; riverUniforms.uShade.value = o.dead.as === 'shadows' ? 1 : 0; hung.name = 'hung'; object.add(hung);
  }
  return { object, bodies: n, update(c) { fog.value.copy(c).convertLinearToSRGB(); }, dispose() { geo.dispose(); mat.dispose(); if (hung) { hung.geometry.dispose(); (hung.material as THREE.Material).dispose(); } object.removeFromParent(); } };
}
