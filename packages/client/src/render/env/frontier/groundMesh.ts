import * as THREE from 'three';
import type { Steps } from '../../../steps.ts';
import { FRONTIER_BOUNDS as B, HEIGHT_CELL, ashAt, heightGrid } from '@frontier/shared';
import { createWorldMaterial } from '../../materials/index.ts';
import { dist, jitter } from '../noise.ts';
import { bare, baseTone, type GroundData } from './ground.ts';

/**
 * Terrain on the exact shared grid and diagonal, so feet never sink. Facet colour is baked per
 * vertex; roads, plazas and corruption are drawn by the shader from the live mask, in irregular
 * cells a hand's breadth to a metre across, so edges look cut rather than blurred.
 */
const FRAG_PARS = /* glsl */`
varying vec3 vWorld;
varying float vAsh;
uniform sampler2D uMask;
uniform vec4 uRect;
vec2 gHash( vec2 p ) { p = mod( p, 289.0 ); vec3 q = fract( vec3( p.xyx ) * vec3( 0.1031, 0.1030, 0.0973 ) ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.xx + q.yz ) * q.zy ); }
/** Nearest cell centre (xy) and distance to the border (z). */
vec3 cells( vec2 p, float wild ) {
  vec2 ip = floor( p ), fp = p - ip, c = vec2( 0.0 );
  float d1 = 9.0, d2 = 9.0;
  for ( int j = -1; j <= 1; j ++ ) for ( int i = -1; i <= 1; i ++ ) {
    vec2 g = vec2( float( i ), float( j ) ), o = 0.5 + ( gHash( ip + g ) - 0.5 ) * wild, r = g + o - fp;
    float d = dot( r, r );
    if ( d < d1 ) { d2 = d1; d1 = d; c = ip + g + o; } else if ( d < d2 ) d2 = d;
  }
  return vec3( c, sqrt( d2 ) - sqrt( d1 ) );
}
vec4 maskAt( vec2 p ) { return texture2D( uMask, ( p - uRect.xy ) / uRect.zw ); }
`;

const FRAG = /* glsl */`
#include <color_fragment>
{
  vec2 wp = vWorld.xz;
  float dist = vViewPosition.z, close = 1.0 - smoothstep( 55.0, 95.0, dist );
  vec3 big = close > 0.0 ? cells( wp / 1.05, 0.9 ) : vec3( wp / 1.05, 1.0 );
  vec2 at = mix( wp, big.xy * 1.05, close );
  float h = mix( 0.5, gHash( floor( big.xy * 7.0 ) + 11.0 ).x, close );
  vec4 m = maskAt( at );
  vec3 col = diffuseColor.rgb * ( 1.0 + ( h - 0.5 ) * 0.10 * close );

  // Corruption: violet-black crust with dull red veins. It never glows: glowing ground means danger.
  float rot = smoothstep( 0.30, 0.42, m.b + ( h - 0.5 ) * 0.22 );
  vec3 crust = mix( vec3( 0.066, 0.050, 0.078 ), vec3( 0.128, 0.092, 0.116 ), h );
  // Veins open only in patches; a full net of them reads as a pattern, not as rot.
  float vein = ( 1.0 - smoothstep( 0.02, 0.07, big.z + ( 1.0 - close ) ) ) * smoothstep( 0.52, 0.72, sin( wp.x * 0.21 + 1.3 ) * sin( wp.y * 0.17 ) * 0.5 + 0.5 );
  crust = mix( crust, vec3( 0.150, 0.030, 0.036 ), vein );
  col = mix( col, crust, rot * 0.92 );

  float road = ( 1.0 - m.r ) * 8.0 + ( h - 0.5 ) * 1.1;
  float onRoad = 1.0 - smoothstep( 2.35, 2.55, road ), settled = smoothstep( 0.42, 0.52, m.g + ( h - 0.5 ) * 0.3 );
  float worn = max( onRoad, settled ), grade = m.a;
  if ( worn > 0.0 ) {
    float evil = smoothstep( 0.45, 0.6, m.b );
    vec3 dirt = mix( vec3( 0.36, 0.215, 0.105 ), vec3( 0.50, 0.325, 0.165 ), h );
    dirt = mix( dirt, vec3( 0.19, 0.135, 0.125 ) * ( 0.8 + 0.5 * h ), smoothstep( 0.35, 0.8, vAsh ) );
    dirt = mix( dirt, vec3( 0.41, 0.285, 0.170 ) * ( 0.86 + 0.26 * h ), smoothstep( 0.2, 0.36, grade ) * 0.75 );
    vec3 surf = dirt;
    float fine = 1.0 - smoothstep( 16.0, 46.0, dist );
    if ( grade > 0.5 ) {
      bool slab = grade > 0.84;
      // Cobbles are loose cells; paving is the same cells almost on a grid, larger.
      vec3 k = fine > 0.0 ? cells( wp / ( slab ? 1.35 : 0.62 ), slab ? 0.34 : 0.72 ) : vec3( 0.0, 0.0, 1.0 );
      float t = fine > 0.0 ? gHash( floor( k.xy * 5.0 ) + 3.0 ).y : h;
      vec3 st = slab ? mix( vec3( 0.52, 0.43, 0.30 ), vec3( 0.66, 0.565, 0.40 ), t ) : mix( vec3( 0.36, 0.295, 0.215 ), vec3( 0.50, 0.415, 0.295 ), t );
      st = mix( st, mix( vec3( 0.060, 0.046, 0.076 ), vec3( 0.115, 0.086, 0.130 ), t ), evil );
      float joint = 1.0 - smoothstep( 0.03, slab ? 0.075 : 0.13, k.z );
      surf = mix( st, st * mix( vec3( 0.55 ), vec3( 0.95, 0.38, 0.40 ), evil * 0.7 ), joint * fine * 0.85 );
      surf = mix( dirt, surf, smoothstep( 0.5, 0.62, grade + ( h - 0.5 ) * 0.2 ) );
    }
    surf = mix( surf, crust * 1.25, evil * ( grade > 0.5 ? 0.0 : 0.85 ) );
    // Darker lip where the worn surface meets the grass.
    float lip = max( smoothstep( 2.0, 2.4, road ) * onRoad * ( 1.0 - settled ), 0.0 );
    col = mix( col, surf * ( 1.0 - lip * 0.22 ), worn );
  }
  diffuseColor.rgb = col;
}
`;

export function createGroundMaterial(g: GroundData): THREE.MeshToonMaterial {
  return createWorldMaterial({
    key: 'ground',
    patch: (s) => {
      s.uniforms.uMask = g.uniforms.uMask; s.uniforms.uRect = g.uniforms.uRect;
      // aFx.y carries ash here, not sway: read it, then blank the wind code's input.
      s.vertexShader = s.vertexShader.replace('attribute vec3 aFx;', 'attribute vec3 aGround;\nvarying vec3 vWorld;\nvarying float vAsh;\nconst vec3 aFx = vec3( 0.0 );').replace('#include <project_vertex>', '#include <project_vertex>\nvWorld = position; vAsh = aGround.x;');
      s.fragmentShader = s.fragmentShader.replace('void main() {', `${FRAG_PARS}\nvoid main() {`).replace('#include <color_fragment>', FRAG);
    },
  });
}

const COLS = [40, 40, 40, 44], ROWS = [40, 40, 40, 40, 40, 40];
/** How much of a facet's colour is its own; the rest it shares with its neighbours at the corners. */
const OWN = 0.22;

/** Base tone at every corner of the height grid, linear rgb. Worked out once, both levels of detail read it. */
let shared: Float32Array | null = null;
function cornerTones(): Float32Array {
  if (shared) return shared;
  const { cols, rows } = heightGrid(), c = new THREE.Color(), t = new THREE.Color(), out = new Float32Array(cols * rows * 3);
  for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) { baseTone(B.minX + q * HEIGHT_CELL, B.minZ + r * HEIGHT_CELL, 0, c, t); c.toArray(out, (r * cols + q) * 3); }
  return (shared = out);
}
const corner = (x: number, z: number): number => Math.round((z - B.minZ) / HEIGHT_CELL) * heightGrid().cols + Math.round((x - B.minX) / HEIGHT_CELL);
/** Beyond this distance from the player a chunk switches to 5 m cells. */
const LOD_DIST = 105;

function chunkGeometry(c0: number, r0: number, nc: number, nr: number, step: number): THREE.BufferGeometry {
  const { data, cols } = heightGrid(), qc = nc / step, qr = nr / step, skirt = step > 1 ? (qc + qr) * 4 : 0, tris = qc * qr * 2 + skirt;
  const pos = new Float32Array(tris * 9), nor = new Float32Array(tris * 9), col = new Float32Array(tris * 9), gr = new Float32Array(tris * 9);
  const a = new THREE.Color(), t = new THREE.Color(), s = new THREE.Color(), tones = cornerTones();
  let o = 0;
  const X = (c: number) => B.minX + c * HEIGHT_CELL, Z = (r: number) => B.minZ + r * HEIGHT_CELL, H = (c: number, r: number) => data[r * cols + c]!;
  const tri = (p: readonly number[], shade: number, flat: boolean) => {
    const ux = p[3]! - p[0]!, uy = p[4]! - p[1]!, uz = p[5]! - p[2]!, vx = p[6]! - p[0]!, vy = p[7]! - p[1]!, vz = p[8]! - p[2]!;
    let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
    if (flat) { x = 0; y = 1; z = 0; }
    const cx = (p[0]! + p[3]! + p[6]!) / 3, cz = (p[2]! + p[5]! + p[8]!) / 3;
    // The tone runs smoothly across the grid's corners and each facet only adds a little of its own.
    // One flat tone per facet would step a whole column at once wherever a gradient lies along the
    // grid, and that reads as a dead straight seam in the ground.
    baseTone(cx, cz, 0, a, t);
    const k = shade * (1 + jitter(cx, cz, 3) * 0.09), steep = 1 - y;
    for (let i = 0; i < 9; i += 3) {
      const q = corner(p[i]!, p[i + 2]!) * 3, ash = ashAt(p[i]!, p[i + 2]!);
      s.setRGB(tones[q]!, tones[q + 1]!, tones[q + 2]!).lerp(a, OWN);
      bare(ash, steep, s);
      pos[o] = p[i]!; pos[o + 1] = p[i + 1]!; pos[o + 2] = p[i + 2]!;
      nor[o] = x; nor[o + 1] = y; nor[o + 2] = z;
      col[o] = s.r * k; col[o + 1] = s.g * k; col[o + 2] = s.b * k;
      gr[o] = ash; o += 3;
    }
  };
  for (let r = r0; r < r0 + nr; r += step) for (let c = c0; c < c0 + nc; c += step) {
    const x0 = X(c), x1 = X(c + step), z0 = Z(r), z1 = Z(r + step), h00 = H(c, r), h10 = H(c + step, r), h01 = H(c, r + step), h11 = H(c + step, r + step);
    // Same split as frontierHeight(): along (0,0)-(1,1).
    tri([x0, h00, z0, x1, h11, z1, x1, h10, z0], 1, false);
    tri([x0, h00, z0, x0, h01, z1, x1, h11, z1], 1, false);
  }
  if (step > 1) {
    // Skirts hide the hairline gaps where coarse meets fine.
    const D = 2.2, drop = (ax: number, ah: number, az: number, bx: number, bh: number, bz: number) => { tri([ax, ah, az, ax, ah - D, az, bx, bh - D, bz], 0.9, true); tri([ax, ah, az, bx, bh - D, bz, bx, bh, bz], 0.9, true); };
    for (let c = c0; c < c0 + nc; c += step) { drop(X(c + step), H(c + step, r0), Z(r0), X(c), H(c, r0), Z(r0)); drop(X(c), H(c, r0 + nr), Z(r0 + nr), X(c + step), H(c + step, r0 + nr), Z(r0 + nr)); }
    for (let r = r0; r < r0 + nr; r += step) { drop(X(c0), H(c0, r), Z(r), X(c0), H(c0, r + step), Z(r + step)); drop(X(c0 + nc), H(c0 + nc, r + step), Z(r + step), X(c0 + nc), H(c0 + nc, r), Z(r)); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aGround', new THREE.BufferAttribute(gr, 3));
  g.computeBoundingSphere();
  return g;
}

export interface GroundMesh { readonly object: THREE.Group; refresh(x: number, z: number): void; dispose(): void }

export function* groundMeshSteps(g: GroundData): Steps<GroundMesh> {
  const object = new THREE.Group(), mat = createGroundMaterial(g);
  object.name = 'ground';
  const chunks: { near: THREE.Mesh; far: THREE.Mesh; x0: number; x1: number; z0: number; z1: number }[] = [];
  let r0 = 0;
  for (const nr of ROWS) {
    let c0 = 0;
    for (const nc of COLS) {
      const mk = (step: number) => { const m = new THREE.Mesh(chunkGeometry(c0, r0, nc, nr, step), mat); m.receiveShadow = true; m.matrixAutoUpdate = false; m.name = 'terrain'; object.add(m); return m; };
      chunks.push({ near: mk(1), far: mk(2), x0: B.minX + c0 * HEIGHT_CELL, x1: B.minX + (c0 + nc) * HEIGHT_CELL, z0: B.minZ + r0 * HEIGHT_CELL, z1: B.minZ + (r0 + nr) * HEIGHT_CELL });
      c0 += nc;
      yield chunks.length / (ROWS.length * COLS.length);
    }
    r0 += nr;
  }
  return {
    object,
    refresh(x, z) {
      for (const c of chunks) {
        const d = dist(Math.max(c.x0 - x, 0, x - c.x1), Math.max(c.z0 - z, 0, z - c.z1)), near = d < LOD_DIST;
        c.near.visible = near; c.far.visible = !near;
      }
    },
    dispose() { for (const c of chunks) { c.near.geometry.dispose(); c.far.geometry.dispose(); } mat.dispose(); },
  };
}
