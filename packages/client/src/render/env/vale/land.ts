import * as THREE from 'three';
import { brookAt, dressSteps, FOOTPRINTS, KEEP, TOWN, VALE_BOUNDS as B, VALE_CELL, VALE_FIELD, VALE_ROADS, VALE_STRUCTURES, WATER_Y, lakeAt, plotAt, reachOf, roomOf, townDistance, valeGround, valeHeight, valeLanes, valeRoadDistance, scatterSteps, valeScatter, valeSlope, type ScatterKind, type StructureKind, type ValeGround } from '@frontier/shared';
import { landTone, tone as hex } from '../../materials/index.ts';
import { PLAIN } from '../../graphics.ts';
import { PAINTED as LUSH } from '../../materials/look.ts';
import type { Steps } from '../../../steps.ts';
import { feetTexture, footOf, trunkOf } from '../feet.ts';
import type { GroundData } from '../frontier/ground.ts';
import type { Land } from '../frontier/groundMesh.ts';
import { byteTexture, heightTexture, MASK_CELL, stampRoads } from '../frontier/groundTextures.ts';
import { SUN_DIR } from '../lights.ts';
import { fbm, noise2, smoothstep } from '../noise.ts';
import { valeLamps } from './lanterns.ts';
import { COBBLES, SQUARE, YARDS, squareDistance, yardDistance } from './underfoot.ts';

/**
 * What the ground of Briarvale looks like, everywhere. valeGround() says what it is made of; it is
 * asked once per grid corner and read back from tables from then on, by the mesh, the grass, the
 * light and the drifting things alike.
 */
type Kind = Exclude<keyof ValeGround, 'town' | 'road'>;
const KINDS: readonly Kind[] = ['farm', 'forest', 'web', 'stone', 'shore', 'grave', 'blight', 'pine', 'heath'];
const N = KINDS.length, FARM = 0, FOREST = 1, WEB = 2, STONE = 3, SHORE = 4, GRAVE = 5, BLIGHT = 6, PINE = 7, HEATH = 8;
const COLS = Math.round((B.maxX - B.minX) / VALE_CELL) + 1, ROWS = Math.round((B.maxZ - B.minZ) / VALE_CELL) + 1;

export interface ValeCover {
  readonly uniforms: GroundData['uniforms'] & { uCoverA: { value: THREE.DataTexture }; uCoverB: { value: THREE.DataTexture }; uCoverC: { value: THREE.DataTexture }; uDim: { value: THREE.Vector2 }; /** Where things meet the ground (feet.ts). */ uFeet: { value: THREE.DataTexture } };
  readonly land: Land;
  /** Shares of everything in SHARE at a point, into `out`. Cheap enough for every frame. */
  shares(x: number, z: number, out: Float32Array): void;
  /** How much of the sky the crowns above a point take away, 0..1. */
  roof(x: number, z: number): number;
  dispose(): void;
}
export const SHARES = N;
export const SHARE = { farm: FARM, forest: FOREST, web: WEB, stone: STONE, shore: SHORE, grave: GRAVE, blight: BLIGHT, pine: PINE, heath: HEATH } as const;

/** Half as wide as a crown is, for its height. Who is not in here keeps no sun off. */
const CROWNS: Readonly<Partial<Record<ScatterKind, number>>> = { oak: 0.42, mossoak: 0.4, beech: 0.31, chestnut: 0.3, fieldelm: 0.32, willow: 0.38, fir: 0.2, spruce: 0.19, larch: 0.2, webtree: 0.2, birch: 0.18, poplar: 0.1, rowan: 0.3, appletree: 0.42 };

/** Six in ten fields still stand; the others are stubble, or never dug. */
export const RIPE = 0.62, STUBBLE = 0.82;

/** Where coal has been made, drawn, loaded and dropped: ground that will be black for a hundred years. */
const SOOT: Readonly<Partial<Record<StructureKind, number>>> = { clamp: 13.5, drawn_clamp: 11, coal_sacks: 6, burnt_house: 11, burnt_frame: 9, burnt_barn: 13, chimney_stack: 6 };
const COALED = VALE_STRUCTURES.filter((s) => s.kind in SOOT).map((s) => ({ x: s.x, z: s.z, r: SOOT[s.kind]! * s.s })).concat([{ x: 240, z: 188, r: 18 }, { x: 253, z: 201, r: 13 }]);
/** How strong the light of all fires and lamps is somewhere: the nearest counts. */
const lampAt = (lamps: readonly { x: number; z: number; r: number }[], x: number, z: number): number => { let best = 0; for (const l of lamps) { const d = Math.hypot(x - l.x, z - l.z) / l.r; if (d < 1) best = Math.max(best, (1 - d) * (1 - d * 0.4)); } return best; };

/** How much of that shade is drawn everywhere: nothing where there are real shadows. And from how many metres on it stands in for them, where they end. */
export const DIM = { value: new THREE.Vector2(0, 48) };
/** What lamps and fires do for the ground: hardly anything by day. */
export const LAMPLIGHT = { value: 0.5 };
/** How dark it is, 0 to 1, for the stones of the villages: they are laid finer than the ground lies and have a sheet of their own for this light, a pixel every so many metres. */
export const NIGHT = { value: 0 }, SHEET_M = 0.5;

/** Chalk where the quarry was cut. */
const SOIL = /* glsl */`
  float chalk = smoothstep( 0.30, 0.62, vGround.y + ( n - 0.5 ) * 0.5 );
  if ( chalk > 0.0 ) {
    Surf cut;
    if ( bank ) cut = surfRound( SURF_STONE, vWorld, side, 1.5 ); else cut = surfFlat( SURF_STONE, wp, 1.5 );
    float k = surfEdge( s, cut, chalk, 0.2 );
    col = mix( col, mix( vec3( 0.185, 0.170, 0.142 ), vec3( 0.330, 0.308, 0.262 ), wide ), k * 0.94 ); s = surfOver( s, cut, chalk, 0.2 ); gloss = mix( gloss, 0.3, k );
  }
`;

/** Cliffs show how they were laid down: beds of paler and darker stone, each a metre or so, dipping a little, with a dark seam under every one. */
const CRAG = /* glsl */`
    float lay = vWorld.y * 0.85 + vWorld.x * 0.030 - vWorld.z * 0.018 + ( n - 0.5 ) * 0.9 + wide * 1.6, bed = fract( lay ), dice = fract( sin( floor( lay ) * 43.7 ) * 917.3 );
    rock = mix( vec3( 0.215, 0.188, 0.158 ), vec3( 0.420, 0.368, 0.292 ), dice ) * ( 0.55 + 0.45 * smoothstep( 0.0, 0.22, bed ) ) * ( 0.8 + 0.45 * n );
    // Rain has run down it since before there were people: ribs standing out, and dark clefts between them.
    // Measured along the face, whichever way it looks, and without the finest lines: those would run down a slope like hair.
    vec2 face = vec2( ( abs( side.x ) > abs( side.z ) ? vWorld.z + vWorld.x * 0.3 : vWorld.x + vWorld.z * 0.3 ) * 0.034, vWorld.y * 0.012 );
    float rib = texture( uSurfTint, vec3( face, float( SURF_EARTH ) ), 1.6 ).a * 0.6 + texture( uSurfTint, vec3( face * vec2( 3.1, 1.7 ) + 0.4, float( SURF_STONE ) ), 1.6 ).a * 0.4;
    rock *= mix( 1.0, 0.42 + 1.05 * smoothstep( 0.25, 0.75, rib ), smoothstep( 0.62, 0.35, vUp.y ) );
    // Close by it is broken stone, not a smear: chips and cracks at the size of a hand, seen from whichever side it faces.
    vec2 chip = abs( side.x ) > abs( side.z ) ? vec2( vWorld.z, vWorld.y * 1.15 ) : vec2( vWorld.x, vWorld.y * 1.15 );
    float grit = texture( uSurfTint, vec3( chip * 0.42, float( SURF_STONE ) ) ).a * 0.62 + texture( uSurfTint, vec3( chip * 1.3 + 0.31, float( SURF_EARTH ) ) ).a * 0.38;
    rock *= 0.55 + 0.9 * grit;
    // Moss on whatever leans back far enough to hold it.
    rock = mix( rock, vec3( 0.165, 0.215, 0.085 ) * ( 0.6 + 0.8 * grit ), smoothstep( 0.50, 0.76, vUp.y ) * smoothstep( 0.25, 0.60, n + ( grit - 0.5 ) * 0.5 ) * 0.85 );
    dye = 0.30;
`;

/** Everything in tables. The first thing built, and the only part that asks valeGround(). */
export function* landSteps(): Steps<ValeCover> {
  for (const job = VALE_FIELD.bake(); !job.next().done;) yield 0.04;
  const { data } = VALE_FIELD.grid();
  for (const job = dressSteps(); !job.next().done;) yield 0.08;
  for (const job = scatterSteps(); !job.next().done;) yield 0.1;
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

  // Shade for cards that cannot draw any: where the crowns and the houses keep the sun off, worked out once. The sun does not move here by day.
  const shade = new Float32Array(COLS * ROWS), blot = (x: number, z: number, R: number, k: number): void => {
    for (let r = Math.max(0, Math.ceil((z - R - B.minZ) / VALE_CELL)); r <= Math.min(ROWS - 1, (z + R - B.minZ) / VALE_CELL); r++) for (let q = Math.max(0, Math.ceil((x - R - B.minX) / VALE_CELL)); q <= Math.min(COLS - 1, (x + R - B.minX) / VALE_CELL); q++) { const d = Math.hypot(B.minX + q * VALE_CELL - x, B.minZ + r * VALE_CELL - z) / R, i = r * COLS + q; if (d < 1) shade[i] = 1 - (1 - shade[i]!) * (1 - k * smoothstep(1, 0.45, d)); }
  };
  const SX = -SUN_DIR.x / SUN_DIR.y, SZ = -SUN_DIR.z / SUN_DIR.y;
  for (const t of valeScatter()) { const wide = CROWNS[t.kind]; if (wide) blot(t.x + SX * t.h * 0.62, t.z + SZ * t.h * 0.62, t.h * wide * 0.92, 0.7); if (t.h > 3) for (const k of [0.12, 0.3]) blot(t.x + SX * t.h * k, t.z + SZ * t.h * k, 2.2 + t.r, 0.45); }
  for (const st of VALE_STRUCTURES) { const f = FOOTPRINTS[st.kind]; if (f.k === 'none' || f.h * st.s < 2.4) continue; const w = (f.k === 'circle' ? f.r : Math.max(f.hx, f.hz)) * st.s, h = f.h * st.s; for (const k of [0, 0.35, 0.7]) blot(st.x + SX * h * k, st.z + SZ * h * k, Math.max(2.4, w * 1.1), 0.62); }

  // The roof of the wood: how much of the sky the crowns above a corner take away.
  const roof = new Float32Array(COLS * ROWS);
  for (const t of valeScatter()) {
    const wide = CROWNS[t.kind]; if (!wide) continue;
    const R = t.h * wide, k = t.kind === 'birch' || t.kind === 'rowan' || t.kind === 'larch' ? 0.35 : 0.62;
    for (let r = Math.max(0, Math.ceil((t.z - R - B.minZ) / VALE_CELL)); r <= Math.min(ROWS - 1, (t.z + R - B.minZ) / VALE_CELL); r++) for (let q = Math.max(0, Math.ceil((t.x - R - B.minX) / VALE_CELL)); q <= Math.min(COLS - 1, (t.x + R - B.minX) / VALE_CELL); q++) {
      const d = Math.hypot(B.minX + q * VALE_CELL - t.x, B.minZ + r * VALE_CELL - t.z) / R, i = r * COLS + q;
      if (d < 1) roof[i] = 1 - (1 - roof[i]!) * (1 - k * (1 - d * d));
    }
  }
  const roofAt = (x: number, z: number): number => {
    const gx = Math.max(0, Math.min(COLS - 1.0001, (x - B.minX) / VALE_CELL)), gz = Math.max(0, Math.min(ROWS - 1.0001, (z - B.minZ) / VALE_CELL)), c = Math.floor(gx), r = Math.floor(gz), fx = gx - c, fz = gz - r, i = r * COLS + c;
    return (roof[i]! * (1 - fx) + roof[i + 1]! * fx) * (1 - fz) + (roof[i + COLS]! * (1 - fx) + roof[i + COLS + 1]! * fx) * fz;
  };
  yield 0.53;

  const tone = (x: number, z: number, out: THREE.Color): void => {
    const n = fbm(x * 0.045 + 3, z * 0.045), n2 = noise2(x * 0.17 + 20, z * 0.17), n3 = noise2(x * 0.024 - 9, z * 0.024 + 4);
    look(x, z, at);
    // Meadow: sour grass, straw where it has died back, and bare mud showing through.
    out.copy(hex('#8a9c4e')).lerp(hex(n > 0.5 ? '#a8a25e' : '#6f8844'), Math.min(1, Math.abs(n - 0.5) * 3.4));
    out.lerp(hex('#b0a266'), smoothstep(0.58, 0.8, n3) * 0.6);
    out.lerp(hex('#7f6a4e'), smoothstep(0.68, 0.84, noise2(x * 0.06 + 70, z * 0.06 - 30)) * 0.75);
    // Under the old trees: moss and leaves of many years.
    if (at[FOREST]! > 0.01) out.lerp(hex(n > 0.58 ? '#7f9649' : n2 > 0.64 ? '#937647' : n > 0.4 ? '#6c863f' : '#5b7638'), smoothstep(0.1, 0.75, at[FOREST]! + (n2 - 0.5) * 0.3) * 0.92);
    // Under the firs nothing but needles, and moss where water stands.
    if (at[PINE]! > 0.01) out.lerp(hex(n > 0.6 ? '#758b52' : n2 > 0.55 ? '#8f7252' : n > 0.42 ? '#80694c' : '#6b624a'), smoothstep(0.1, 0.75, at[PINE]! + (n2 - 0.5) * 0.3) * 0.92);
    // The moor: heather gone to seed between bleached grass.
    if (at[HEATH]! > 0.01) out.lerp(hex(n > 0.56 ? '#b8a470' : n2 > 0.58 ? '#a08896' : n > 0.42 ? '#927788' : '#989064'), smoothstep(0.1, 0.7, at[HEATH]! + (n2 - 0.5) * 0.35) * 0.92);
    if (at[FARM]! > 0.01) {
      const p = plotAt(x, z), k = smoothstep(0.2, 0.7, at[FARM]! + (n2 - 0.5) * 0.25);
      const field = p.edge < 1.6 ? '#93954f' : p.id < RIPE ? (p.id < 0.3 ? '#caa24e' : '#ddb85c') : p.id < STUBBLE ? '#b59c62' : '#8d7150';
      out.lerp(hex(field), k * 0.92);
    }
    // Broken ground, each in a hand of three or four: what died, what grows on it, what lies over both. Drifts of ten to thirty paces, with edges.
    const m1 = noise2(x * 0.075 + 51, z * 0.075 - 17), m2 = noise2(x * 0.031 - 40, z * 0.031 + 63);
    if (at[WEB]! > 0.01) out.lerp(hex(m1 > 0.74 ? (n2 > 0.56 ? '#8f8d86' : '#6f6a62') : m2 > 0.60 ? (n2 > 0.5 ? '#5f6a42' : '#4d5a3a') : m1 < 0.36 ? (n2 > 0.55 ? '#4f3d34' : '#3f3330') : n2 > 0.62 ? '#6d5a48' : '#594c42'), smoothstep(0.15, 0.75, at[WEB]! + (n - 0.5) * 0.35) * 0.94);
    if (at[GRAVE]! > 0.01) out.lerp(hex(m1 > 0.66 ? '#7c654c' : m2 > 0.58 ? (n2 > 0.55 ? '#bba86c' : '#a99c64') : m1 < 0.36 ? '#66744a' : n > 0.55 ? '#98a07c' : n2 > 0.6 ? '#857a5e' : '#86906a'), smoothstep(0.15, 0.7, at[GRAVE]! + (n2 - 0.5) * 0.3) * 0.88);
    if (at[BLIGHT]! > 0.01) out.lerp(hex(m1 > 0.67 ? '#aea3a6' : m2 > 0.6 ? (n2 > 0.5 ? '#7d4f50' : '#6a4650') : m1 < 0.36 ? '#4a4152' : n > 0.52 ? '#8c8592' : '#706878'), smoothstep(0.1, 0.6, at[BLIGHT]! + (n - 0.5) * 0.4) * 0.92);
    if (at[STONE]! > 0.01) out.lerp(hex(n2 > 0.5 ? '#c8bea8' : '#aba08a'), smoothstep(0.2, 0.7, at[STONE]! + (n2 - 0.5) * 0.4) * 0.85);
    if (at[SHORE]! > 0.01) {
      const lark = brookAt(x, z), y = valeHeight(x, z) - (lark.d < 9 ? lark.y : 0);
      tmp2.copy(hex(n2 > 0.5 ? '#b8ad8e' : '#a49876')).lerp(hex('#7a7058'), smoothstep(0.3, 0.02, y) * 0.75);
      if (y < WATER_Y) tmp2.lerp(hex('#4a5a50'), smoothstep(0, -0.7, y)).lerp(hex('#24383c'), smoothstep(-0.6, -2.6, y));
      out.lerp(tmp2, smoothstep(0.3, 0.75, at[SHORE]! + (n2 - 0.5) * 0.35));
    }
    let soot = 0; for (const c of COALED) { const dx = x - c.x, dz = z - c.z; if (dx > -22 && dx < 22 && dz > -22 && dz < 22) soot = Math.max(soot, 1 - smoothstep(0.5, 1, (Math.hypot(dx, dz) + (n2 - 0.5) * 7) / c.r)); }
    if (soot > 0) out.lerp(hex(n2 > 0.55 ? '#4a423c' : '#352f2c'), soot * 0.88);
    out.multiplyScalar(1 - 0.2 * roofAt(x, z)); landTone(out);
  };
  const lamps = new Float32Array(COLS * ROWS);
  const all = valeLamps(); for (const l of all) for (let r = Math.floor((l.z - l.r - B.minZ) / VALE_CELL); r <= (l.z + l.r - B.minZ) / VALE_CELL; r++) for (let q = Math.floor((l.x - l.r - B.minX) / VALE_CELL); q <= (l.x + l.r - B.minX) / VALE_CELL; q++) if (r >= 0 && q >= 0 && r < ROWS && q < COLS) lamps[r * COLS + q] = lampAt(all, B.minX + q * VALE_CELL, B.minZ + r * VALE_CELL);
  const land: Land = {
    field: VALE_FIELD, tone,
    bare: (x, z, steep, out) => { look(x, z, at); out.lerp(hex(at[BLIGHT]! > 0.4 ? '#372d3a' : at[WEB]! > 0.4 ? '#3a3533' : at[STONE]! > 0.2 ? '#968c79' : at[PINE]! + at[HEATH]! > 0.5 ? '#6b6a66' : '#7a6b54'), smoothstep(0.045, 0.16, steep) * 0.75); },
    extra: (x, z, out, o) => {
      const i = Math.round((z - B.minZ) / VALE_CELL) * COLS + Math.round((x - B.minX) / VALE_CELL), k = i * N;
      out[o] = Math.max(share[k + BLIGHT]!, share[k + WEB]! * 0.8, share[k + GRAVE]! * 0.45); out[o + 1] = share[k + STONE]!; out[o + 2] = lamps[i]!;
    },
    cols: [44, 40, 44, 44, 40, 44], rows: [44, 40, 44, 44, 40, 44],
    lods: [[1, 95], [2, 230], [4, Infinity]],
    // Dry earth, trodden pale down the middle; chalk by the quarry; and hardly a puddle: it has not rained here since the graves began.
    paint: { key: 'vale', feet: true, dry: 0.86, bite: 0.62, kind: 0.8, lamps: LAMPLIGHT, dim: { map: 'uCoverC', much: DIM }, soil: SOIL, dirt: 'dirt = mix( vec3( 0.290, 0.212, 0.132 ), vec3( 0.505, 0.392, 0.255 ), clamp( n * 0.9 + wide * 0.5 - 0.2, 0.0, 1.0 ) ); dirt = mix( dirt, mix( vec3( 0.330, 0.300, 0.250 ), vec3( 0.520, 0.480, 0.400 ), n ), smoothstep( 0.2, 0.6, vGround.y ) ); dirt *= 1.0 - 0.24 * smoothstep( 1.1, 2.2, road ) * ( 1.0 - settled ); dirt = mix( dirt, col * 0.96, ( 1.0 - smoothstep( 0.10, 0.44, road ) ) * smoothstep( 0.42, 0.62, n ) * ( 1.0 - settled ) * ( 1.0 - smoothstep( 0.45, 0.6, grade ) ) * 0.8 ); dirt *= mix( 0.26, 1.0, smoothstep( 0.030, 0.085, dot( diffuseColor.rgb, vec3( 0.333 ) ) ) );', crag: CRAG, bed: [2.5, 1.35] },
  };

  // Colour and grass, per corner.
  const c = new THREE.Color(), rgba = new Uint8Array(COLS * ROWS * 4), coverA = new Uint8Array(COLS * ROWS * 4), coverB = new Uint8Array(COLS * ROWS * 4), coverC = new Uint8Array(COLS * ROWS * 4);
  for (let r = 0; r < ROWS; r++) {
    for (let q = 0; q < COLS; q++) {
      const x = B.minX + q * VALE_CELL, z = B.minZ + r * VALE_CELL, i = (r * COLS + q) * 4, o = (r * COLS + q) * N, s = (k: number) => share[o + k]!, y = data[r * COLS + q]!, p = plotAt(x, z), holds = brookAt(x, z).d < 3 ? 0 : 1 - smoothstep(0.75, 1.05, valeSlope(x, z));
      tone(x, z, c);
      c.convertLinearToSRGB();
      rgba[i] = c.r * 255; rgba[i + 1] = c.g * 255; rgba[i + 2] = c.b * 255;
      const drift = 0.3 + 0.9 * smoothstep(0.36, 0.62, fbm(x * 0.12 + 5, z * 0.12)), wheat = s(FARM) > 0.35 && p.id < RIPE ? smoothstep(1.2, 3.2, p.edge) * smoothstep(0.35, 0.6, s(FARM)) : 0;
      rgba[i + 3] = 255 * holds * Math.min(1, drift * (1 - 0.12 * s(FOREST)) * (1 - 0.62 * s(PINE)) * (1 - 0.8 * s(WEB)) * (1 - s(STONE)) * (1 - 0.85 * smoothstep(0.45, 0.9, s(SHORE))) * (1 - 0.35 * s(GRAVE)) * (1 - 0.85 * s(BLIGHT)) * (1 - wheat * 0.9)) * (y < WATER_Y + 0.12 ? 0 : 1);
      coverA[i] = 255 * wheat; coverA[i + 1] = 255 * s(FOREST) * holds * (1 - smoothstep(0.3, 0.7, s(SHORE))); coverA[i + 2] = 255 * s(WEB); coverA[i + 3] = 255 * s(SHORE);
      coverB[i] = 255 * s(GRAVE); coverB[i + 1] = 255 * s(BLIGHT); coverB[i + 2] = 255 * s(STONE);
      coverC[i] = 255 * s(PINE) * holds; coverC[i + 1] = 255 * s(HEATH) * holds; coverC[i + 2] = 255 * shade[r * COLS + q]!;
      // Flowers: meadow only, in drifts.
      coverB[i + 3] = 255 * Math.max(0, 1 - Math.max(s(FOREST) * 0.7, s(PINE), s(HEATH) * 0.75, s(WEB), s(STONE) * 1.4, smoothstep(0.3, 0.7, s(SHORE)), s(GRAVE) * 0.9, s(BLIGHT) * 1.5, wheat));
    }
    if (r % 12 === 11) yield 0.54 + (0.26 * r) / ROWS;
  }
  // Nothing grows through a floor, a table or a flight of steps, and no flowers where people walk or where the lake washes.
  for (const st of VALE_STRUCTURES) {
    const f = FOOTPRINTS[st.kind], q = reachOf(st.kind), k = f.k === 'box' ? 1 : st.s, floor = HOMES.has(st.kind) || FLOORS.test(st.kind) || roomOf(st) !== null, more = floor ? 1.1 : 0.4, c0 = Math.cos(st.yaw), n0 = Math.sin(st.yaw), rad = Math.hypot(Math.max(-q[0], q[1]) * st.s, Math.max(-q[2], q[3]) * k) + more; if (rad < 1.2 && !floor) continue;
    for (let r = Math.max(0, Math.floor((st.z - rad - B.minZ) / VALE_CELL)); r <= Math.min(ROWS - 1, (st.z + rad - B.minZ) / VALE_CELL); r++) for (let q0 = Math.max(0, Math.floor((st.x - rad - B.minX) / VALE_CELL)); q0 <= Math.min(COLS - 1, (st.x + rad - B.minX) / VALE_CELL); q0++) {
      const dx = B.minX + q0 * VALE_CELL - st.x, dz = B.minZ + r * VALE_CELL - st.z, u = dx * c0 - dz * n0, v = dx * n0 + dz * c0; if (u < q[0] * st.s - more || u > q[1] * st.s + more || v < q[2] * k - more || v > q[3] * k + more) continue;
      const o = (r * COLS + q0) * 4; coverA[o] = 0; coverB[o + 3] = 0; if (floor) { rgba[o + 3] = 0; coverA[o + 1] = 0; coverC[o] = 0; coverC[o + 1] = 0; }
    }
  }
  for (let r = 0; r < ROWS; r++) for (let q = 0; q < COLS; q++) { const o = (r * COLS + q) * 4 + 3, under = o - 2; if (coverB[o] === 0 && coverA[under] === 0) continue; const x = B.minX + q * VALE_CELL, z = B.minZ + r * VALE_CELL; if (lakeAt(x, z) < 1.06 || townDistance(x, z) < 1 || YARDS.some((y) => Math.abs(y.x - x) < y.r * 1.4 && Math.abs(y.z - z) < y.r * 1.4 && yardDistance(y, x, z) < 1)) { coverB[o] = 0; coverA[under] = 0; } }
  yield 0.82;

  // What gathers round walls and trunks is asked for by grass and by the long shader of the ground.
  const PAINTED = LUSH && !PLAIN, feet = feetTexture(PAINTED ? B : { minX: 0, maxX: 1, minZ: 0, maxZ: 1 }, PAINTED ? [...VALE_STRUCTURES.flatMap(footOf), ...valeScatter().map(trunkOf)] : []);
  yield 0.84;
  const mask = yield* maskSteps();
  const height = heightTexture(VALE_FIELD), color = byteTexture(rgba, COLS, ROWS, true), maskT = byteTexture(mask.data, mask.w, mask.h), a = byteTexture(coverA, COLS, ROWS), b = byteTexture(coverB, COLS, ROWS), third = byteTexture(coverC, COLS, ROWS);
  return {
    land, shares: look, roof: roofAt,
    uniforms: { uHeight: { value: height }, uGroundColor: { value: color }, uMask: { value: maskT }, uRect: { value: new THREE.Vector4(B.minX, B.minZ, B.maxX - B.minX, B.maxZ - B.minZ) }, uCoverA: { value: a }, uCoverB: { value: b }, uCoverC: { value: third }, uDim: DIM, uFeet: { value: feet } },
    dispose() { for (const t of [height, color, maskT, a, b, third, feet]) t.dispose(); },
  };
}
const tmp2 = new THREE.Color();

/** What else has boards or slabs under it. */
const FLOORS = /table|tree_ring|market|well|fountain|step|dock|boardwalk|bridge|tent|roof|sail|cover|stair|wallow|dug_pit|host_|duckboard|statue|shrine|garden|bench|hut/;
/** Houses people live in, or did. */
const HOMES: ReadonlySet<StructureKind> = new Set(['cottage', 'longhouse', 'storehouse', 'chapel', 'barn', 'lodge', 'stables', 'warehouse', 'watch_house', 'harbour_house', 'smithy', 'townhouse', 'inn', 'windmill', 'fine_house']);
/** Roads, yards and blight for the ground shader: red road, green settled, blue rot, alpha how finished the surface is. */
function* maskSteps(): Steps<{ data: Uint8Array; w: number; h: number }> {
  const w = Math.round((B.maxX - B.minX) / MASK_CELL), h = Math.round((B.maxZ - B.minZ) / MASK_CELL), m = new Uint8Array(w * h * 4);
  const lanes = valeLanes(), near = lanes.map((l) => ({ ...l, x: l.points.reduce((a, p) => a + p.x / l.points.length, 0), z: l.points.reduce((a, p) => a + p.z / l.points.length, 0), long: l.points.length * 0.8 + 6 }));
  /** Metres to the edge of the nearest way people walk on, be it a road of the land or a lane behind the houses. */
  const wayTo = (x: number, z: number): number => { let d = valeRoadDistance(x, z); for (const l of near) if (Math.abs(x - l.x) < l.long && Math.abs(z - l.z) < l.long) for (const p of l.points) d = Math.min(d, Math.hypot(p.x - x, p.z - z) - l.half); return d; };
  stampRoads(m, w, h, B, VALE_ROADS);
  yield 0.86;
  const each = (cx: number, cz: number, reach: number, write: (x: number, z: number, d: number, i: number) => void): void => {
    const c0 = Math.max(0, Math.floor((cx - reach - B.minX) / MASK_CELL)), c1 = Math.min(w - 1, Math.ceil((cx + reach - B.minX) / MASK_CELL)), r0 = Math.max(0, Math.floor((cz - reach - B.minZ) / MASK_CELL)), r1 = Math.min(h - 1, Math.ceil((cz + reach - B.minZ) / MASK_CELL));
    for (let r = r0; r <= r1; r++) for (let q = c0; q <= c1; q++) { const x = B.minX + (q + 0.5) * MASK_CELL, z = B.minZ + (r + 0.5) * MASK_CELL, d = Math.hypot(x - cx, z - cz); if (d < reach) write(x, z, d, (r * w + q) * 4); }
  };
  const ragged = (x: number, z: number) => (noise2(x * 0.16, z * 0.16) - 0.5) * 5 + (noise2(x * 0.45, z * 0.45) - 0.5) * 2;
  for (const y of YARDS) {
    each(y.x, y.z, y.r * 1.3 + 14, (x, z, _d, i) => {
      const out = yardDistance(y, x, z); if (lakeAt(x, z) < 0.94) return;
      // Nobody walks everywhere. Grass comes back where the ways do not go, and here and there somebody once laid stones.
      const way = wayTo(x, z), green = y.r < 8 ? 0 : smoothstep(0.50, 0.62, noise2(x * 0.17 + 11, z * 0.17 + 5) * 0.75 + noise2(x * 0.5, z * 0.5) * 0.25) * smoothstep(1.2, 3.6, way), laid = y.r < 8 ? 0 : smoothstep(0.55, 0.64, noise2(x * 0.13 - 23, z * 0.13 + 31) * 0.8 + noise2(x * 0.6, z * 0.6) * 0.2);
      m[i + 1] = Math.max(m[i + 1]!, 255 * smoothstep(3, -2.5, out + ragged(x, z) * Math.min(1, y.r / 11)) * (1 - 0.92 * green));
      if (out < 4) m[i + 3] = Math.max(m[i + 3]!, 255 * (y.grade + (0.72 - y.grade) * laid * (y.grade < 0.72 && y.grade > 0.05 ? 1 : 0)));
    });
    yield 0.88;
  }
  each(TOWN.x, TOWN.z, TOWN.wall + 44, (x, z, _d, i) => {
    const street = wayTo(x, z), wild = ragged(x, z), out = townDistance(x, z);
    // Gardens and verges behind the houses, never on a street or the square.
    const square = squareDistance(x, z), garden = smoothstep(0.5, 0.62, noise2(x * 0.11 + 40, z * 0.11 - 7)) * smoothstep(23, 30, square) * smoothstep(1.5, 4, street);
    m[i + 1] = 255 * smoothstep(-1, -7, out + wild * 0.8) * (1 - garden);
    const finish = square < SQUARE + wild * 0.15 ? 1 : street < 0.4 || square < COBBLES + wild ? 0.7 : 0.34;
    m[i + 3] = 255 * (out < 3 ? finish : 0.7 * (1 - smoothstep(6, 32, out)));
  });
  // A strip of stones along every wall somebody lives behind, so that no house stands in the grass like a box that fell off a cart.
  for (const h of VALE_STRUCTURES) {
    const f = FOOTPRINTS[h.kind]; if (!HOMES.has(h.kind) || f.k !== 'box') continue;
    const c = Math.cos(h.yaw), n = Math.sin(h.yaw), hx = f.hx * h.s, hz = f.hz * h.s;
    each(h.x, h.z, Math.hypot(hx, hz) + 5, (x, z, _d, i) => {
      const dx = x - h.x, dz = z - h.z, u = dx * c - dz * n, v = dx * n + dz * c, out = Math.max(Math.abs(u) - hx, Math.abs(v) - hz) - (v > hz ? 0.9 : 0), k = smoothstep(1.7, 0.5, out + (noise2(x * 0.7, z * 0.7) - 0.5) * 1.1);
      if (k <= 0) return; m[i + 1] = Math.max(m[i + 1]!, 255 * k); if (k > 0.4) m[i + 3] = Math.max(m[i + 3]!, 255 * 0.7);
    });
  }
  yield 0.94;
  // The castle's rot: tongues that creep down the hill, further along the road.
  each(KEEP.x, KEEP.z, 82, (x, z, d, i) => {
    const tongue = noise2(x * 0.06 + 30, z * 0.06) * 0.65 + noise2(x * 0.19, z * 0.19 + 8) * 0.35;
    m[i + 2] = 255 * 0.92 * smoothstep(1, 0.5, d / 62 + (tongue - 0.5) * 0.95 - (m[i]! / 255) * 0.12);
  });
  yield 1;
  return { data: m, w, h };
}
/** Only for tests: is there water at a point? */
export const isLake = (x: number, z: number): boolean => lakeAt(x, z) < 1.05 && valeHeight(x, z) < WATER_Y;
/** The same light once more as a sheet of its own over one square of land, for the stones that lie there. */
export function* lampSheet(x0: number, z0: number, size: number): Steps<THREE.DataTexture> {
  const n = Math.round(size / SHEET_M), at = new Uint8Array(n * n), near = valeLamps().filter((l) => l.x + l.r > x0 && l.x - l.r < x0 + size && l.z + l.r > z0 && l.z - l.r < z0 + size);
  for (const l of near) { for (let k = Math.max(0, Math.floor((l.z - l.r - z0) / SHEET_M)); k <= Math.min(n - 1, (l.z + l.r - z0) / SHEET_M); k++) for (let i = Math.max(0, Math.floor((l.x - l.r - x0) / SHEET_M)); i <= Math.min(n - 1, (l.x + l.r - x0) / SHEET_M); i++) { const d = Math.hypot(x0 + (i + 0.5) * SHEET_M - l.x, z0 + (k + 0.5) * SHEET_M - l.z) / l.r; if (d < 1) at[k * n + i] = Math.max(at[k * n + i]!, 255 * (1 - d) * (1 - d * 0.4)); } }
  yield 1; const t = new THREE.DataTexture(at, n, n, THREE.RedFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
