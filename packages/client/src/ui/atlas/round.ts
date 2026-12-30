import { type BiomeId, type GroundSamples, type Land } from '@frontier/shared';
import type { Chart, ChartOrder } from '../map/land/chart.ts';

/**
 * The ground under the small round map of the second world: the same colours, fields and trees as on its large one (scripts/worldgen/atlas/zone.py), one metre to a pixel.
 * Plain pixels, no browser: a worker does it.
 */
type Ink = readonly [number, number, number];
const hex = (h: string): Ink => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as unknown as Ink;
const WASH: Readonly<Partial<Record<BiomeId, string>>> = { meadow: '#87935a', broadleaf: '#6c7c48', oldgrowth: '#5d6f42', marsh: '#6d7c56', beach: '#c9b98e', seacliff: '#90926a', heath: '#86845a', alpine: '#828a61', conifer: '#637351', scree: '#8d877c', snowpeak: '#a9a8a3' };
const OTHER = hex('#77766a'), CROPS: Readonly<Record<string, Ink>> = { grass: hex('#8d9a5d'), hay: hex('#b0a262'), corn: hex('#beab6b'), plough: hex('#928061') }, HEDGE = hex('#4f5e39');
const LEAF: readonly Ink[] = [hex('#50643a'), hex('#5a6e40'), hex('#495c36'), hex('#435a40')], SHOAL = hex('#6a928c'), SHELF = hex('#386069'), RIVER = hex('#679aa9'), BANK = hex('#2f4a50'), ROAD = hex('#dccb9b'), RIM = hex('#3a2c1c'), COAST = hex('#e0ddc6');
const FIR = /pine|fir|spruce|larch/, NO_TREE = /^(snag|log|stump|iceblock|coral|seastack)$/, ROCK = /rock|boulder|crag|^tor$|menhir/, CELL = 64;

export function* roundSteps(land: Land, o: ChartOrder): Generator<number, Chart, void> {
  const { n, step } = o, N = n + 2, rgba = new Uint8ClampedArray(n * n * 4), names = land.biomeNames, wash = (names ?? []).map((b) => (WASH[b] ? hex(WASH[b]) : OTHER));
  if (!land.sampleGrid || !names) { rgba.fill(120); return { n, rgba, region: null }; }
  const H = new Float32Array(N * N), W = new Uint8Array(N * N), col = new Float32Array(n * n * 3), way = new Float32Array(n * n), B = 32;
  const strip: Required<Pick<GroundSamples, 'height' | 'waterKind' | 'biomeIds' | 'biomeWeights' | 'road'>> = { height: new Float32Array(B * B), waterKind: new Uint8Array(B * B), biomeIds: new Uint8Array(B * B * 3), biomeWeights: new Float32Array(B * B * 3), road: new Float32Array(B * B) };
  for (let bj = 0; bj < N; bj += B) for (let bi = 0; bi < N; bi += B) {
    land.sampleGrid(o.x0 + (bi - 1) * step, o.z0 + (bj - 1) * step, step, B, strip);
    for (let j = 0; j < B && bj + j < N; j++) for (let i = 0; i < B && bi + i < N; i++) {
      const s = j * B + i, q = (bj + j) * N + bi + i, x = bi + i - 1, y = bj + j - 1; H[q] = strip.height[s]!; W[q] = strip.waterKind[s]!; if (x < 0 || y < 0 || x >= n || y >= n) continue;
      const p = y * n + x; way[p] = strip.road[s]!; for (let k = 0; k < 3; k++) { const c = wash[strip.biomeIds[s * 3 + k]!]!, w = strip.biomeWeights[s * 3 + k]!; for (let a = 0; a < 3; a++) col[p * 3 + a]! += c[a]! * w; }
    }
    yield 0.5 * (bj / N);
  }
  const put = (p: number, c: Ink, k: number): void => { for (let a = 0; a < 3; a++) col[p * 3 + a]! += (c[a]! - col[p * 3 + a]!) * k; }, times = (p: number, k: number): void => { for (let a = 0; a < 3; a++) col[p * 3 + a]! *= k; };
  // Fields, asked for every other metre: hedges are two wide.
  if (land.field) for (let y = 0; y < n; y += 2) { for (let x = 0; x < n; x += 2) { const f = land.field(o.x0 + x * step, o.z0 + y * step); if (!f) continue; const c = CROPS[f.crop]!, k = f.edge < 1.6 ? 0.75 : 0; for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) if (x + i < n && y + j < n) { const p = (y + j) * n + x + i; put(p, c, 0.78); times(p, 0.95 + 0.1 * f.dice); if (k) put(p, HEDGE, k); } } if (y % 32 === 0) yield 0.5 + 0.2 * (y / n); }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const p = y * n + x, q = (y + 1) * N + x + 1, w = W[q]!;
    if (w) { const shore = !W[q - 1] || !W[q + 1] || !W[q - N] || !W[q + N], c = w === 1 ? SHOAL : RIVER; for (let a = 0; a < 3; a++) col[p * 3 + a] = c[a]!; if (w === 1) put(p, SHELF, Math.min(1, Math.max(0, -H[q]! / 7))); if (shore) put(p, w === 1 ? COAST : BANK, 0.7); continue; }
    const gx = (H[q + 1]! - H[q - 1]!) / (2 * step), gz = (H[q + N]! - H[q - N]!) / (2 * step), lit = ((gx * 0.5 + gz * 0.5 + 0.72) / Math.sqrt(1 + gx * gx + gz * gz)) / 0.72; times(p, Math.max(0.62, Math.min(1.24, 1 + (lit - 1) * 0.8)));
    if (W[q - 1] || W[q + 1] || W[q - N] || W[q + N]) put(p, BANK, 0.55);
    // A pixel on the edge is as much road as lies in it: no steps.
    const w_ = way[p]!; if (w_ < 1.9) { put(p, RIM, 0.62 * Math.min(1, 1.9 - w_)); if (w_ < 0.5) put(p, ROAD, 0.92 * Math.min(1, 0.5 - w_)); }
  }
  yield 0.8;
  // Every tree and rock there is, from the back to the front, each with its shadow.
  const cells: ReturnType<Land['scatter']>[number][] = []; for (let cz = Math.floor((o.z0 - 8) / CELL); cz * CELL < o.z0 + n * step + 8; cz++) for (let cx = Math.floor((o.x0 - 8) / CELL); cx * CELL < o.x0 + n * step + 8; cx++) { cells.push(...land.scatter(cx, cz)); yield 0.85; }
  const disc = (cx: number, cy: number, r: number, f: (p: number, dx: number, dy: number, d: number) => void): void => { for (let y = Math.max(0, Math.ceil(cy - r)); y <= Math.min(n - 1, cy + r); y++) for (let x = Math.max(0, Math.ceil(cx - r)); x <= Math.min(n - 1, cx + r); x++) { const d = Math.hypot(x - cx, y - cy) / r; if (d <= 1) f(y * n + x, (x - cx) / r, (y - cy) / r, d); } };
  for (const t of cells.sort((a, b) => a.z - b.z)) {
    if (NO_TREE.test(t.kind)) continue; const x = (t.x - o.x0) / step, y = (t.z - o.z0) / step, fir = FIR.test(t.kind), rock = ROCK.test(t.kind), r = (rock ? Math.min(4, Math.max(0.8, t.s)) : Math.min(5.2, Math.max(1.9, t.h * (fir ? 0.2 : 0.3)))) / step, leaf = rock ? OTHER : LEAF[fir ? 3 : Math.abs(t.seed) % 3]!;
    disc(x + 1.4, y + 1.4, r, (p) => { times(p, 0.74); }); disc(x, y, r, (p, dx, dy, d) => { put(p, leaf, 0.94); times(p, 1.06 - (dx + dy) * 0.24 - (d > 0.8 ? 0.1 : 0)); });
  }
  for (let p = 0; p < n * n; p++) { rgba[p * 4] = col[p * 3]!; rgba[p * 4 + 1] = col[p * 3 + 1]!; rgba[p * 4 + 2] = col[p * 3 + 2]!; rgba[p * 4 + 3] = 255; }
  return { n, rgba, region: null };
}
