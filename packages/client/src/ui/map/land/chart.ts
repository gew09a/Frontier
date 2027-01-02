import { alike } from '@frontier/shared';
import { REGION_IDS, type BiomeId, type GroundSamples, type Land } from '@frontier/shared';

/**
 * A piece of the continent as a cartographer would paint it: washes for the countries, ink where a
 * slope turns from the light, contour lines, waves drawn along the shore. Plain pixels, no browser:
 * a worker does it.
 */
export interface Chart { n: number; rgba: Uint8ClampedArray; /** Which region each pixel belongs to: index in REGION_IDS + 1, 0 none. Only for the whole land. */ region: Uint8Array | null }
export interface ChartOrder { x0: number; z0: number; /** Metres from one pixel to the next, and how many there are along a side. */ step: number; n: number; /** The map one carries, with trees and names of its own; or a close look at the ground for the small round one. */ whole: boolean }

type Ink = readonly [number, number, number];
const hex = (h: string): Ink => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as unknown as Ink;
/** Colours of the countries, all of them mixed with the paper they are painted on. */
const WASH: Readonly<Record<BiomeId, string>> = alike({
  meadow: '#a9a864', downs: '#b9ad6a', broadleaf: '#8b9258', oldgrowth: '#74834f', marsh: '#8f8d5e', mangrove: '#78835a', beach: '#d3bf90', seacliff: '#a9a77c', heath: '#a88c84',
  alpine: '#a8ab74', conifer: '#74826a', taiga: '#a6aea0', tundra: '#b0a582', glacier: '#dfe3de', scree: '#a79b86', snowpeak: '#e9e8e0', steppe: '#cfae62', scrub: '#bfa670', savanna: '#c8a35a', dunes: '#e0c081', mesa: '#c98a5e', saltflat: '#e2d8c2', oasis: '#8f9f58', jungle: '#6f8a4c',
  gloam: '#5c5f74', blight: '#7d7478', ashland: '#7b706c', lavafield: '#5a4c4a', stormrock: '#7f838a', badlands: '#b3967a', rift: '#83739a',
});
const PAPER = hex('#cdb98c'), INK = hex('#38241a'), LIGHT = hex('#f6e9c6'), SHOAL = hex('#8fa9a2'), DEEP = hex('#54757c'), LINE = hex('#34505a'), FIRE = hex('#d2622a');
const WET: readonly (Ink | null)[] = [null, null, hex('#6f9296'), hex('#6f9296'), hex('#8a9672'), FIRE];
/** What stands in for a wood: 0 nothing, 1 round crowns, 2 pointed ones, 3 bare ones. */
const TREES: Readonly<Partial<Record<BiomeId, 1 | 2 | 3>>> = { broadleaf: 1, oldgrowth: 1, mangrove: 1, jungle: 1, oasis: 1, conifer: 2, taiga: 2, gloam: 3, blight: 3 };
/** Small stamps: rows from the top, `x` ink, `o` leaf, `.` nothing. Foot in the middle of the last row. */
const STAMPS: readonly (readonly string[])[] = [[], ['..xxx..', '.xooox.', 'xooooox', 'xooooox', '.xxoxx.', '...x...'], ['...x...', '..xox..', '..xox..', '.xooox.', '.xooox.', 'xxxxxxx', '...x...'], ['.x...x.', '..x.xx.', 'x.xxx..', '.xxx...', '...x...', '...x...']];
const LEAF: readonly Ink[] = [INK, hex('#6f7c44'), hex('#55694c'), hex('#4b4b5c')];

const hash = (x: number, y: number): number => { let h = Math.imul(x | 0, 0x1f1f1f1f) ^ Math.imul(y | 0, 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 15), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const soft = (a: number, b: number, v: number): number => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

export function* chartSteps(land: Land, o: ChartOrder): Generator<number, Chart, void> {
  const { n, step } = o, N = n + 2, names = land.biomeNames, wash = (names ?? []).map((b) => hex(WASH[b]));
  // One more all around, for the light. In strips, so that whoever has no worker still gets a picture now and then.
  const H = new Float32Array(N * N), W = new Uint8Array(N * N), ids = new Uint8Array(n * n), rgba = new Uint8ClampedArray(n * n * 4), col = new Float32Array(n * n * 3), way = new Float32Array(n * n).fill(40);
  const B = 32, strip: Required<Pick<GroundSamples, 'height' | 'waterKind' | 'biomeIds' | 'biomeWeights' | 'road'>> = { height: new Float32Array(B * B), waterKind: new Uint8Array(B * B), biomeIds: new Uint8Array(B * B * 3), biomeWeights: new Float32Array(B * B * 3), road: new Float32Array(B * B) };
  if (!land.sampleGrid || !names) { rgba.fill(200); return { n, rgba, region: null }; }
  for (let bj = 0; bj < N; bj += B) for (let bi = 0; bi < N; bi += B) {
    land.sampleGrid(o.x0 + (bi - 1) * step, o.z0 + (bj - 1) * step, step, B, o.whole ? { height: strip.height, waterKind: strip.waterKind, biomeIds: strip.biomeIds, biomeWeights: strip.biomeWeights } : strip);
    for (let j = 0; j < B && bj + j < N; j++) for (let i = 0; i < B && bi + i < N; i++) {
      const s = j * B + i, q = (bj + j) * N + bi + i, x = bi + i - 1, y = bj + j - 1;
      H[q] = strip.height[s]!; W[q] = strip.waterKind[s]!;
      if (x < 0 || y < 0 || x >= n || y >= n) continue;
      const p = y * n + x;
      ids[p] = strip.biomeIds[s * 3]!; way[p] = o.whole ? 40 : strip.road[s]!;
      for (let k = 0; k < 3; k++) { const c = wash[strip.biomeIds[s * 3 + k]!]!, w = strip.biomeWeights[s * 3 + k]!; for (let a = 0; a < 3; a++) col[p * 3 + a]! += c[a]! * w; }
    }
    yield 0.7 * (bj / N);
  }

  // How far every pixel of water is from land: that is where a cartographer draws his waves.
  const far = new Float32Array(N * N);
  for (let q = 0; q < far.length; q++) far[q] = W[q] ? 1e4 : 0;
  const relax = (q: number, a: number, w: number): void => { const v = far[a]! + w; if (v < far[q]!) far[q] = v; };
  for (let y = 1; y < N; y++) for (let x = 1; x < N - 1; x++) { const q = y * N + x; relax(q, q - 1, 1); relax(q, q - N, 1); relax(q, q - N - 1, 1.414); relax(q, q - N + 1, 1.414); }
  for (let y = N - 2; y >= 0; y--) for (let x = N - 2; x > 0; x--) { const q = y * N + x; relax(q, q + 1, 1); relax(q, q + N, 1); relax(q, q + N + 1, 1.414); relax(q, q + N - 1, 1.414); }
  yield 0.75;

  const put = (p: number, c: Ink, k: number): void => { for (let a = 0; a < 3; a++) col[p * 3 + a]! += (c[a]! - col[p * 3 + a]!) * k; };
  const lines = o.whole ? 50 : 10;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const p = y * n + x, q = (y + 1) * N + x + 1, h = H[q]!, w = W[q]!, grain = hash(x, y) - 0.5, blot = hash(x >> 3, y >> 3) - 0.5;
      if (w) {
        const d = far[q]!, c = WET[w];
        if (c) { col[p * 3] = c[0]; col[p * 3 + 1] = c[1]; col[p * 3 + 2] = c[2]; if (w !== 5) put(p, LINE, 0.18 * soft(1, 8, d)); }
        else {
          // The sea: pale at the shore, and lines that follow it out, each fainter than the last.
          col[p * 3] = SHOAL[0]; col[p * 3 + 1] = SHOAL[1]; col[p * 3 + 2] = SHOAL[2];
          put(p, DEEP, soft(4, 46, d) * 0.9);
          if (o.whole) for (const [at, k] of [[4.5, 0.42], [9.5, 0.30], [16, 0.20], [24, 0.12]] as const) put(p, LINE, k * Math.max(0, 1 - Math.abs(d - at) / 0.9));
        }
        if (d < 1.6) put(p, INK, 0.75);
      } else {
        put(p, PAPER, 0.30 + blot * 0.1);
        const gx = (H[q + 1]! - H[q - 1]!) / (2 * step), gz = (H[q + N]! - H[q - N]!) / (2 * step), up = 1 / Math.sqrt(1 + gx * gx + gz * gz), light = (gx * 0.62 + gz * 0.62 + 0.48) * up / 0.48;
        // Light from the upper left. Slopes that turn away are inked, the others keep the paper's own light.
        put(p, INK, Math.min(0.72, soft(1.0, -0.6, light) * 0.8)); put(p, LIGHT, soft(1.12, 2.2, light) * 0.5);
        const here = Math.floor(h / lines);
        if (h > lines && (here !== Math.floor(H[q + 1]! / lines) || here !== Math.floor(H[q + N]! / lines))) put(p, INK, 0.20);
        // A narrow dark lip all along the water.
        if (W[q - 1] || W[q + 1] || W[q - N] || W[q + N]) put(p, INK, 0.72);
        if (way[p]! < 0.6) put(p, way[p]! < -0.6 ? hex('#d8c49a') : INK, 0.85);
      }
      const o4 = p * 4, g = grain * 7 + blot * 7;
      rgba[o4] = col[p * 3]! + g; rgba[o4 + 1] = col[p * 3 + 1]! + g; rgba[o4 + 2] = col[p * 3 + 2]! + g; rgba[o4 + 3] = 255;
    }
    if (y % 24 === 0) yield 0.75 + 0.15 * (y / n);
  }

  if (o.whole) {
    // Woods, dotted in from the back to the front so that nearer trees stand before farther ones.
    const D = 7;
    for (let y = 4; y < n - 2; y += 5) for (let x = 4; x < n - 4; x += D) {
      const px = Math.round(x + (y % 10 ? 0 : D / 2) + (hash(x, y) - 0.5) * 4), py = Math.round(y + (hash(y, x) - 0.5) * 3);
      if (px < 4 || px >= n - 4 || py < 7 || py >= n) continue;
      const p = py * n + px, kind = TREES[names[ids[p]!]!];
      if (!kind || W[(py + 1) * N + px + 1] || hash(px * 3, py * 7) > 0.86) continue;
      const stamp = STAMPS[kind]!, leaf = LEAF[kind]!, dye = 0.8 + 0.4 * hash(px, py);
      stamp.forEach((row, r) => { for (let i = 0; i < 7; i++) { const c = row[i]!; if (c === '.') continue; const o4 = ((py - stamp.length + 1 + r) * n + px - 3 + i) * 4; if (o4 < 0) continue; const k = c === 'x' ? 0.62 : 0.85, t = c === 'x' ? INK : leaf; for (let a = 0; a < 3; a++) rgba[o4 + a] = rgba[o4 + a]! + (t[a]! * (c === 'x' ? 1 : dye) - rgba[o4 + a]!) * k; } });
      if (px < 14) yield 0.9 + 0.1 * (y / n);
    }
  }

  let region: Uint8Array | null = null;
  if (o.whole) {
    region = new Uint8Array(REGION_N * REGION_N);
    const m = (step * (n - 1)) / (REGION_N - 1);
    for (let y = 0; y < REGION_N; y++) { for (let x = 0; x < REGION_N; x++) { const r = land.region(o.x0 + x * m, o.z0 + y * m); region[y * REGION_N + x] = r ? REGION_IDS.indexOf(r) + 1 : 0; } if (y % 16 === 0) yield 0.99; }
  }
  return { n, rgba, region };
}
/** Side of the picture that says which region lies where. */
export const REGION_N = 257;
