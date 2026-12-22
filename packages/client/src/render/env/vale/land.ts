import * as THREE from 'three';
import { FOOTPRINTS, TOWN, VALE_BOUNDS as B, VALE_CELL, VALE_FIELD, VALE_ROADS, VALE_STRUCTURES, WATER_Y, lakeAt, valeGround, valeHeight, valeRoadDistance, type StructureKind, type ValeGround } from '@frontier/shared';
import { tone as hex } from '../../materials/index.ts';
import type { Steps } from '../../../steps.ts';
import type { GroundData } from '../frontier/ground.ts';
import type { Land } from '../frontier/groundMesh.ts';
import { byteTexture, heightTexture, MASK_CELL, stampRoads } from '../frontier/groundTextures.ts';
import { fbm, noise2, smoothstep } from '../noise.ts';
import { COBBLES, SQUARE, YARDS } from './underfoot.ts';

/**
 * What the ground of Briarvale looks like, everywhere. valeGround() says what it is made of; it is
 * asked once per grid corner and read back from tables from then on, by the mesh, the grass, the
 * light and the drifting things alike.
 */
type Kind = Exclude<keyof ValeGround, 'town' | 'road'>;
const KINDS: readonly Kind[] = ['farm', 'forest', 'web', 'stone', 'shore', 'grave', 'blight'];
const N = KINDS.length, FARM = 0, FOREST = 1, WEB = 2, STONE = 3, SHORE = 4, GRAVE = 5, BLIGHT = 6;
const COLS = Math.round((B.maxX - B.minX) / VALE_CELL) + 1, ROWS = Math.round((B.maxZ - B.minZ) / VALE_CELL) + 1;

export interface ValeCover {
  readonly uniforms: GroundData['uniforms'] & { uCoverA: { value: THREE.DataTexture }; uCoverB: { value: THREE.DataTexture } };
  readonly land: Land;
  /** Shares of farm, forest, web, stone, shore, grave and blight at a point, into `out`. Cheap enough for every frame. */
  shares(x: number, z: number, out: Float32Array): void;
  dispose(): void;
}
export const SHARES = N;
export const SHARE = { farm: FARM, forest: FOREST, web: WEB, stone: STONE, shore: SHORE, grave: GRAVE, blight: BLIGHT } as const;

/** Fields lie at an angle to the map, about 30 by 22 metres each. */
const TILT = 0.35, CT = Math.cos(TILT), ST = Math.sin(TILT);
const plotHash = (a: number, b: number): number => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
/** Which field a point lies in, and how far from its edge. */
function plot(x: number, z: number): { id: number; edge: number } {
  const u = (x * CT - z * ST) / 30, v = (x * ST + z * CT) / 22, a = Math.floor(u), b = Math.floor(v);
  return { id: plotHash(a, b), edge: Math.min((u - a) * 30, (a + 1 - u) * 30, (v - b) * 22, (b + 1 - v) * 22) };
}
/** Six in ten fields still stand; the others are stubble, or never dug. */
const RIPE = 0.62, STUBBLE = 0.82;

/** Fires and lamps that light the ground, and how far. */
const GLOW: Readonly<Partial<Record<StructureKind, number>>> = { candle_cluster: 7.5, campfire: 7, ember_brazier: 6.5, lamp_post: 6.5, burrow_hut: 4 };
const LAMPS = VALE_STRUCTURES.filter((s) => s.kind in GLOW).map((s) => ({ x: s.x, z: s.z, r: GLOW[s.kind]! }));
const lampAt = (x: number, z: number): number => { let best = 0; for (const l of LAMPS) { const d = Math.hypot(x - l.x, z - l.z) / l.r; if (d < 1) best = Math.max(best, (1 - d) * (1 - d * 0.4)); } return best; };

/** Chalk where the quarry was cut. */
const SOIL = /* glsl */`
  float chalk = smoothstep( 0.30, 0.62, vGround.y + ( n - 0.5 ) * 0.5 );
  if ( chalk > 0.0 ) {
    Surf cut = surfFlat( SURF_STONE, wp, 1.5 );
    float k = surfEdge( s, cut, chalk, 0.2 );
    col = mix( col, mix( vec3( 0.185, 0.170, 0.142 ), vec3( 0.330, 0.308, 0.262 ), wide ), k * 0.94 ); s = surfOver( s, cut, chalk, 0.2 ); gloss = mix( gloss, 0.3, k );
  }
`;

/** Everything in tables. The first thing built, and the only part that asks valeGround(). */
export function* landSteps(): Steps<ValeCover> {
  const { data } = VALE_FIELD.grid();
  yield 0.12;
  const share = new Float32Array(COLS * ROWS * N);
  for (let r = 0; r < ROWS; r++) {
    for (let q = 0; q < COLS; q++) { const g = valeGround(B.minX + q * VALE_CELL, B.minZ + r * VALE_CELL), o = (r * COLS + q) * N; for (let k = 0; k < N; k++) share[o + k] = g[KINDS[k]!]; }
    if (r % 6 === 5) yield 0.12 + (0.4 * r) / ROWS;
  }
  /** Shares at any point: the corner values, blended. One buffer, overwritten by every call. */
  const at = new Float32Array(N);
  const look = (x: number, z: number, out: Float32Array): void => {
    const gx = Math.max(0, Math.min(COLS - 1.0001, (x - B.minX) / VALE_CELL)), gz = Math.max(0, Math.min(ROWS - 1.0001, (z - B.minZ) / VALE_CELL)), c = Math.floor(gx), r = Math.floor(gz), fx = gx - c, fz = gz - r, o = (r * COLS + c) * N, w = COLS * N;
    for (let k = 0; k < N; k++) { const a = share[o + k]!, b = share[o + N + k]!, d = share[o + w + k]!, e = share[o + w + N + k]!; out[k] = (a + (b - a) * fx) * (1 - fz) + (d + (e - d) * fx) * fz; }
  };

  const tone = (x: number, z: number, out: THREE.Color): void => {
    const n = fbm(x * 0.045 + 3, z * 0.045), n2 = noise2(x * 0.17 + 20, z * 0.17), n3 = noise2(x * 0.024 - 9, z * 0.024 + 4);
    look(x, z, at);
    // Meadow: sour grass, straw where it has died back, and bare mud showing through.
    out.copy(hex('#616b3e')).lerp(hex(n > 0.5 ? '#79774a' : '#4a5835'), Math.min(1, Math.abs(n - 0.5) * 3.4));
    out.lerp(hex('#827a52'), smoothstep(0.58, 0.8, n3) * 0.6);
    out.lerp(hex('#574838'), smoothstep(0.68, 0.84, noise2(x * 0.06 + 70, z * 0.06 - 30)) * 0.75);
    if (at[FOREST]! > 0.01) out.lerp(hex(n > 0.58 ? '#4d5a33' : n2 > 0.66 ? '#5a4a30' : n > 0.4 ? '#3b482d' : '#2f3a29'), smoothstep(0.1, 0.75, at[FOREST]! + (n2 - 0.5) * 0.3) * 0.92);
    if (at[FARM]! > 0.01) {
      const p = plot(x, z), k = smoothstep(0.2, 0.7, at[FARM]! + (n2 - 0.5) * 0.25);
      const field = p.edge < 1.6 ? '#6b6a42' : p.id < RIPE ? (p.id < 0.3 ? '#8a713e' : '#98804a') : p.id < STUBBLE ? '#7c6847' : '#5f4d38';
      out.lerp(hex(field), k * 0.92);
    }
    if (at[WEB]! > 0.01) out.lerp(hex(n > 0.55 ? '#757a78' : n2 > 0.6 ? '#6b6e73' : '#626a70'), smoothstep(0.15, 0.75, at[WEB]! + (n - 0.5) * 0.35) * 0.94);
    if (at[GRAVE]! > 0.01) out.lerp(hex(n > 0.55 ? '#7d806f' : n2 > 0.6 ? '#646052' : '#6d725f'), smoothstep(0.15, 0.7, at[GRAVE]! + (n2 - 0.5) * 0.3) * 0.88);
    if (at[BLIGHT]! > 0.01) out.lerp(hex(n > 0.52 ? '#66616b' : '#4e4852'), smoothstep(0.1, 0.6, at[BLIGHT]! + (n - 0.5) * 0.4) * 0.92);
    if (at[STONE]! > 0.01) out.lerp(hex(n2 > 0.5 ? '#a89e8a' : '#877d6c'), smoothstep(0.2, 0.7, at[STONE]! + (n2 - 0.5) * 0.4) * 0.85);
    if (at[SHORE]! > 0.01) {
      const y = valeHeight(x, z);
      tmp2.copy(hex(n2 > 0.5 ? '#8f856c' : '#7d7259')).lerp(hex('#57503f'), smoothstep(0.3, 0.02, y) * 0.75);
      if (y < WATER_Y) tmp2.lerp(hex('#4a5a50'), smoothstep(0, -0.7, y)).lerp(hex('#24383c'), smoothstep(-0.6, -2.6, y));
      out.lerp(tmp2, smoothstep(0.3, 0.75, at[SHORE]! + (n2 - 0.5) * 0.35));
    }
  };
  const lamps = new Float32Array(COLS * ROWS);
  for (const l of LAMPS) for (let r = Math.floor((l.z - 8 - B.minZ) / VALE_CELL); r <= (l.z + 8 - B.minZ) / VALE_CELL; r++) for (let q = Math.floor((l.x - 8 - B.minX) / VALE_CELL); q <= (l.x + 8 - B.minX) / VALE_CELL; q++) lamps[r * COLS + q] = lampAt(B.minX + q * VALE_CELL, B.minZ + r * VALE_CELL);
  const land: Land = {
    field: VALE_FIELD, tone,
    bare: (x, z, steep, out) => { look(x, z, at); out.lerp(hex(at[BLIGHT]! > 0.4 ? '#372d3a' : at[WEB]! > 0.4 ? '#30313f' : at[STONE]! > 0.2 ? '#968c79' : '#5f574a'), smoothstep(0.045, 0.16, steep) * 0.75); },
    extra: (x, z, out, o) => {
      const i = Math.round((z - B.minZ) / VALE_CELL) * COLS + Math.round((x - B.minX) / VALE_CELL), k = i * N;
      out[o] = Math.max(share[k + BLIGHT]!, share[k + WEB]! * 0.8, share[k + GRAVE]! * 0.45); out[o + 1] = share[k + STONE]!; out[o + 2] = lamps[i]!;
    },
    cols: [44, 40, 44, 44, 40, 44], rows: [44, 40, 44, 44, 40, 44],
    lods: [[1, 95], [2, 230], [4, Infinity]],
    paint: { key: 'vale', soil: SOIL, dirt: 'dirt = mix( dirt, mix( vec3( 0.185, 0.168, 0.140 ), vec3( 0.300, 0.276, 0.232 ), n ), smoothstep( 0.2, 0.6, vGround.y ) );' },
  };

  // Colour and grass, per corner.
  const c = new THREE.Color(), rgba = new Uint8Array(COLS * ROWS * 4), coverA = new Uint8Array(COLS * ROWS * 4), coverB = new Uint8Array(COLS * ROWS * 4);
  for (let r = 0; r < ROWS; r++) {
    for (let q = 0; q < COLS; q++) {
      const x = B.minX + q * VALE_CELL, z = B.minZ + r * VALE_CELL, i = (r * COLS + q) * 4, o = (r * COLS + q) * N, s = (k: number) => share[o + k]!, y = data[r * COLS + q]!, p = plot(x, z);
      tone(x, z, c);
      c.convertLinearToSRGB();
      rgba[i] = c.r * 255; rgba[i + 1] = c.g * 255; rgba[i + 2] = c.b * 255;
      const drift = 0.3 + 0.9 * smoothstep(0.36, 0.62, fbm(x * 0.12 + 5, z * 0.12)), wheat = s(FARM) > 0.35 && p.id < RIPE ? smoothstep(1.2, 3.2, p.edge) * smoothstep(0.35, 0.6, s(FARM)) : 0;
      rgba[i + 3] = 255 * Math.min(1, drift * (1 - 0.35 * s(FOREST)) * (1 - 0.8 * s(WEB)) * (1 - s(STONE)) * (1 - 0.85 * smoothstep(0.45, 0.9, s(SHORE))) * (1 - 0.35 * s(GRAVE)) * (1 - 0.85 * s(BLIGHT)) * (1 - wheat * 0.9)) * (y < WATER_Y + 0.12 ? 0 : 1);
      coverA[i] = 255 * wheat; coverA[i + 1] = 255 * s(FOREST); coverA[i + 2] = 255 * s(WEB); coverA[i + 3] = 255 * s(SHORE);
      coverB[i] = 255 * s(GRAVE); coverB[i + 1] = 255 * s(BLIGHT); coverB[i + 2] = 255 * s(STONE);
      // Flowers: meadow only, in drifts.
      coverB[i + 3] = 255 * Math.max(0, 1 - Math.max(s(FOREST) * 0.8, s(WEB), s(STONE) * 1.4, smoothstep(0.3, 0.7, s(SHORE)), s(GRAVE) * 0.9, s(BLIGHT) * 1.5, wheat));
    }
    if (r % 12 === 11) yield 0.52 + (0.28 * r) / ROWS;
  }
  // Nothing tall grows through a floor.
  for (const st of VALE_STRUCTURES) {
    const f = FOOTPRINTS[st.kind], rad = (f.k === 'circle' ? f.r : f.k === 'none' ? (st.kind === 'field' ? 4.6 : 0) : Math.hypot(f.hx, f.hz)) * st.s + 1.5;
    if (rad < 1.6) continue;
    for (let r = Math.floor((st.z - rad - B.minZ) / VALE_CELL); r <= (st.z + rad - B.minZ) / VALE_CELL; r++) for (let q = Math.floor((st.x - rad - B.minX) / VALE_CELL); q <= (st.x + rad - B.minX) / VALE_CELL; q++) {
      if (q >= 0 && r >= 0 && q < COLS && r < ROWS && Math.hypot(B.minX + q * VALE_CELL - st.x, B.minZ + r * VALE_CELL - st.z) < rad) coverA[(r * COLS + q) * 4] = 0;
    }
  }
  yield 0.82;

  const mask = yield* maskSteps();
  const height = heightTexture(VALE_FIELD), color = byteTexture(rgba, COLS, ROWS, true), maskT = byteTexture(mask.data, mask.w, mask.h), a = byteTexture(coverA, COLS, ROWS), b = byteTexture(coverB, COLS, ROWS);
  return {
    land, shares: look,
    uniforms: { uHeight: { value: height }, uGroundColor: { value: color }, uMask: { value: maskT }, uRect: { value: new THREE.Vector4(B.minX, B.minZ, B.maxX - B.minX, B.maxZ - B.minZ) }, uCoverA: { value: a }, uCoverB: { value: b } },
    dispose() { for (const t of [height, color, maskT, a, b]) t.dispose(); },
  };
}
const tmp2 = new THREE.Color();

/** Roads, yards and blight for the ground shader: red road, green settled, blue rot, alpha how finished the surface is. */
function* maskSteps(): Steps<{ data: Uint8Array; w: number; h: number }> {
  const w = Math.round((B.maxX - B.minX) / MASK_CELL), h = Math.round((B.maxZ - B.minZ) / MASK_CELL), m = new Uint8Array(w * h * 4);
  stampRoads(m, w, h, B, VALE_ROADS);
  yield 0.86;
  const each = (cx: number, cz: number, reach: number, write: (x: number, z: number, d: number, i: number) => void): void => {
    const c0 = Math.max(0, Math.floor((cx - reach - B.minX) / MASK_CELL)), c1 = Math.min(w - 1, Math.ceil((cx + reach - B.minX) / MASK_CELL)), r0 = Math.max(0, Math.floor((cz - reach - B.minZ) / MASK_CELL)), r1 = Math.min(h - 1, Math.ceil((cz + reach - B.minZ) / MASK_CELL));
    for (let r = r0; r <= r1; r++) for (let q = c0; q <= c1; q++) { const x = B.minX + (q + 0.5) * MASK_CELL, z = B.minZ + (r + 0.5) * MASK_CELL, d = Math.hypot(x - cx, z - cz); if (d < reach) write(x, z, d, (r * w + q) * 4); }
  };
  const ragged = (x: number, z: number) => (noise2(x * 0.16, z * 0.16) - 0.5) * 5 + (noise2(x * 0.45, z * 0.45) - 0.5) * 2;
  for (const y of YARDS) {
    each(y.x, y.z, y.r + 14, (x, z, d, i) => {
      m[i + 1] = Math.max(m[i + 1]!, 255 * smoothstep(y.r + 3, y.r - 2.5, d + ragged(x, z) * Math.min(1, y.r / 14)));
      if (d < y.r + 4) m[i + 3] = Math.max(m[i + 3]!, 255 * y.grade);
    });
    yield 0.88;
  }
  each(TOWN.x, TOWN.z, TOWN.wall + 34, (x, z, d, i) => {
    const street = valeRoadDistance(x, z), wild = ragged(x, z);
    // Gardens and verges behind the houses, never on a street or the square.
    const garden = smoothstep(0.5, 0.62, noise2(x * 0.11 + 40, z * 0.11 - 7)) * smoothstep(24, 31, d) * smoothstep(1.5, 4, street);
    m[i + 1] = 255 * smoothstep(TOWN.wall - 1, TOWN.wall - 7, d + wild * 0.8) * (1 - garden);
    const finish = d < SQUARE + wild * 0.15 ? 1 : street < 0.4 || d < COBBLES + wild ? 0.7 : 0.34;
    m[i + 3] = 255 * (d < TOWN.wall + 3 ? finish : 0.7 * (1 - smoothstep(TOWN.wall + 6, TOWN.wall + 32, d)));
  });
  yield 0.94;
  // The castle's rot: tongues that creep down the hill, further along the road.
  const keep = YARDS[YARDS.length - 1]!;
  each(keep.x, keep.z, 82, (x, z, d, i) => {
    const tongue = noise2(x * 0.06 + 30, z * 0.06) * 0.65 + noise2(x * 0.19, z * 0.19 + 8) * 0.35;
    m[i + 2] = 255 * 0.92 * smoothstep(1, 0.5, d / 62 + (tongue - 0.5) * 0.95 - (m[i]! / 255) * 0.12);
  });
  yield 1;
  return { data: m, w, h };
}
/** Only for tests: is there water at a point? */
export const isLake = (x: number, z: number): boolean => lakeAt(x, z) < 1.05 && valeHeight(x, z) < WATER_Y;
