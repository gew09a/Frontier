import { hypot } from '../../exact.ts';
import { onCoast, theCoast } from '../near/here.ts';
import { contHeight, contRoadDistance, contSites, regionAt, theLand, waterAt } from '../../continent/index.ts';
import { CONTINENT_BOUNDS as B, type BiomeId } from '../../continent/api.ts';
import { LAID_EXITS } from '../laid.ts';
import { homeOf } from '../theatre.ts';
import type { FrontPlan } from '../types.ts';

/** The land as somebody sees it who looks for a spot to hold: squares of 16 m, once, the same on both sides of the wire (the four operations and the square root only). */
export const FIELD_M = 16;
/** Deeper than this nobody walks; steeper than this between two squares nobody does either. */
const WADE_M = 1.1, CLIMB = 0.86, /** Between the squares it is looked at more closely from this steepness on, and what stands in one's way there is this steep. */ LOOK = 0.4, WALL = 1.05, /** Metres round a gate out of the zone: behind it lies another land. */ GATE_M = 40, /** Beyond the outermost places. */ MARGIN = 2400;
const WOODS: ReadonlySet<BiomeId> = new Set<BiomeId>(['broadleaf', 'oldgrowth', 'mangrove', 'conifer', 'taiga', 'jungle', 'gloam']);
export interface Field {
  readonly n: number; readonly x0: number; readonly z0: number; readonly height: Float32Array; /** Metres of water. */ readonly deep: Float32Array; /** Metres to the edge of the nearest road, negative on it. */ readonly road: Float32Array; /** 0 to 1. */ readonly wood: Float32Array;
  /** What a metre costs there on foot; 0: nobody gets there from the portal. */ readonly cost: Float32Array;
  /** Which of the ways east, south-east, south and south-west out of a square a bank or a cliff shuts, a bit each. */ readonly shut: Uint8Array;
}
export const xOf = (f: Field, i: number): number => f.x0 + (i % f.n) * FIELD_M;
export const zOf = (f: Field, i: number): number => f.z0 + Math.floor(i / f.n) * FIELD_M;
/** The square a spot lies in; -1: outside. */
export function cellOf(f: Pick<Field, 'n' | 'x0' | 'z0'>, x: number, z: number): number { const c = Math.round((x - f.x0) / FIELD_M), r = Math.round((z - f.z0) / FIELD_M); return c < 0 || r < 0 || c >= f.n || r >= f.n ? -1 : r * f.n + c; }
/** From one square into the next, of eight; Infinity: a cliff, or too steep. */
export function stepCost(f: Pick<Field, 'n' | 'height' | 'cost' | 'shut'>, i: number, j: number): number {
  const lo = i < j ? i : j, d = (i < j ? j : i) - lo, m = d === 1 || d === f.n ? 16 : 22.627416997969522; if (f.shut[lo]! & (d === 1 ? 1 : d === f.n + 1 ? 2 : d === f.n ? 4 : 8)) return Infinity;
  return m * (f.cost[i]! + f.cost[j]!) * 0.5 * (1 + (2.4 * Math.abs(f.height[j]! - f.height[i]!)) / m);
}

const one = { height: new Float32Array(1), waterLevel: new Float32Array(1) };
/** Height of one spot and how deep the water over it is, without having a square of the land laid out for it: many are asked for, and most of them once. */
export function lieAt(x: number, z: number): { h: number; deep: number } {
  const l = theLand(); if (!l.sampleGrid) { const h = contHeight(x, z), w = waterAt(x, z); return { h, deep: w ? w.level - h : 0 }; }
  l.sampleGrid(x + 0.01, z + 0.01, 4, 1, one); const h = one.height[0]!, w = one.waterLevel[0]!; return { h, deep: w > h ? w - h : 0 };
}
/** How steep it is there, looked at `e` metres to each side. */
export const steepAt = (x: number, z: number, e: number): number => hypot(lieAt(x + e, z).h - lieAt(x - e, z).h, lieAt(x, z + e).h - lieAt(x, z - e).h) / (2 * e);

let land: unknown = null; const known = new WeakMap<FrontPlan, Field>();
export function fieldOf(plan: FrontPlan): Field {
  if (land !== contSites()) land = contSites(); else { const g = known.get(plan); if (g) return g; }
  const g = onCoast(() => work(plan)); known.set(plan, g); return g;
}
function work(plan: FrontPlan): Field {
  const xs = plan.nodes.map((n) => n.x), zs = plan.nodes.map((n) => n.z), snap = (v: number): number => Math.floor(v / FIELD_M) * FIELD_M;
  const x0 = snap(Math.max(B.minX, Math.min(...xs) - MARGIN)), z0 = snap(Math.max(B.minZ, Math.min(...zs) - MARGIN)), n = Math.ceil(Math.max(Math.min(B.maxX, Math.max(...xs) + MARGIN) - x0, Math.min(B.maxZ, Math.max(...zs) + MARGIN) - z0) / FIELD_M) + 1, N = n * n, l = theCoast();
  const height = new Float32Array(N), water = new Float32Array(N), road = new Float32Array(N), wood = new Float32Array(N), deep = new Float32Array(N), cost = new Float32Array(N), shut = new Uint8Array(N), ids = new Uint8Array(3 * N), parts = new Float32Array(3 * N);
  if (l.sampleGrid && l.biomeNames) { l.sampleGrid(x0, z0, FIELD_M, n, { height, waterLevel: water, road, biomeIds: ids, biomeWeights: parts }); const is = l.biomeNames.map((b) => (WOODS.has(b) ? 1 : 0)); for (let i = 0; i < N; i++) wood[i] = is[ids[3 * i]!]! * parts[3 * i]! + is[ids[3 * i + 1]!]! * parts[3 * i + 1]! + is[ids[3 * i + 2]!]! * parts[3 * i + 2]!; }
  else for (let i = 0; i < N; i++) { const x = x0 + (i % n) * FIELD_M, z = z0 + Math.floor(i / n) * FIELD_M; height[i] = l.height(x, z); water[i] = l.water(x, z)?.level ?? NaN; road[i] = l.road(x, z); wood[i] = WOODS.has(l.biome(x, z)) ? 1 : 0; }
  const open = new Float32Array(N), countries = plan.lands.some((q) => q.countries.length > 0);
  for (let i = 0; i < N; i++) { deep[i] = water[i]! > height[i]! ? water[i]! - height[i]! : 0; const on = road[i]! < FIELD_M * 0.6; open[i] = on ? 0.75 : deep[i]! > WADE_M ? 0 : deep[i]! > 0.3 ? 1.8 : 1; if (open[i]! > 0 && countries && l.region(x0 + (i % n) * FIELD_M, z0 + Math.floor(i / n) * FIELD_M) === null) open[i] = 0; }
  if (countries) for (const e of LAID_EXITS) for (let i = cellOf({ n, x0, z0 }, e.x - GATE_M, e.z - GATE_M), k = 0; k < 36 && i >= 0; k++) { const j = i + Math.floor(k / 6) * n + (k % 6); if (j < N) open[j] = 0; }
  // A cliff between two squares is not seen from their middles: where it goes up at all it is looked at every four metres. A road has been made to be walked.
  for (let r = 0; r < n - 1; r++) for (let c = 1; c < n - 1; c++) {
    const i = r * n + c; if (open[i] === 0) continue;
    for (const [bit, dc, dr, m] of [[1, 1, 0, 16], [2, 1, 1, 22.627416997969522], [4, 0, 1, 16], [8, -1, 1, 22.627416997969522]] as const) {
      const j = i + dr * n + dc; if (open[j] === 0) continue; const steep = Math.abs(height[j]! - height[i]!) / m; if (steep < LOOK || (open[i] === 0.75 && open[j] === 0.75)) continue;
      let bad = steep > CLIMB, was = height[i]!; for (let k = 1; k <= 4 && !bad; k++) { const h = k === 4 ? height[j]! : lieAt(x0 + c * FIELD_M + (dc * FIELD_M * k) / 4, z0 + r * FIELD_M + (dr * FIELD_M * k) / 4).h; bad = Math.abs(h - was) > (WALL * m) / 4; was = h; } if (bad) shut[i]! |= bit;
    }
  }
  shutRivers({ n, x0, z0 }, shut);
  // Only what one gets to from the portal.
  const f: Field = { n, x0, z0, height, deep, road, wood, shut, cost: open }, home = homeOf(plan), from = cellOf(f, home.x, home.z), list = new Int32Array(N); let put = 0; if (open[from] === 0) open[from] = 1;
  cost[from] = open[from]!; list[put++] = from;
  for (let k = 0; k < put; k++) { const i = list[k]!, c = i % n, r = (i - c) / n; for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { if ((!dr && !dc) || c + dc < 1 || c + dc >= n - 1 || r + dr < 1 || r + dr >= n - 1) continue; const j = i + dr * n + dc; if (open[j] === 0 || cost[j] !== 0 || stepCost(f, i, j) === Infinity) continue; cost[j] = open[j]!; list[put++] = j; } }
  return { ...f, cost };
}
/** A river narrower than a square is seen in none of them: where it is too deep to wade nobody steps over its middle, but on a road. */
function shutRivers(f: Pick<Field, 'n' | 'x0' | 'z0'>, shut: Uint8Array): void {
  for (const r of theLand().rivers) for (let i = 1; i < r.points.length; i++) {
    const p = r.points[i - 1]!, q = r.points[i]!, px = (p.x - f.x0) / FIELD_M, pz = (p.z - f.z0) / FIELD_M, qx = (q.x - f.x0) / FIELD_M, qz = (q.z - f.z0) / FIELD_M; if (Math.max(p.deep, q.deep) <= WADE_M) continue;
    for (let row = Math.max(0, Math.floor(Math.min(pz, qz)) - 1); row <= Math.min(f.n - 2, Math.ceil(Math.max(pz, qz))); row++) for (let col = Math.max(1, Math.floor(Math.min(px, qx)) - 1); col <= Math.min(f.n - 2, Math.ceil(Math.max(px, qx)) + 1); col++) for (const [bit, dc, dr] of [[1, 1, 0], [2, 1, 1], [4, 0, 1], [8, -1, 1]] as const) {
      // Where the step and the river cross, if they do.
      const sx = qx - px, sz = qz - pz, d = dc * sz - dr * sx; if (d === 0) continue; const t = ((px - col) * sz - (pz - row) * sx) / d, u = ((px - col) * dr - (pz - row) * dc) / d; if (t < 0 || t > 1 || u < 0 || u > 1) continue;
      const x = f.x0 + (col + dc * t) * FIELD_M, z = f.z0 + (row + dr * t) * FIELD_M; if (contRoadDistance(x, z) > 2 && (waterAt(x, z)?.depth ?? 0) > WADE_M) shut[row * f.n + col]! |= bit;
    }
  }
}
