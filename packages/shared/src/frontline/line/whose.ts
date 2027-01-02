import { hypot } from '../../exact.ts';
import { CONTINENT_BOUNDS as B } from '../../continent/api.ts';
import { contHeight, contSites, waterAt } from '../../continent/index.ts';
import { onCoast, theCoast } from '../near/here.ts';
import { nearAt } from '../near/lands.ts';
import { linksOf } from '../paths.ts';
import { homeOf } from '../theatre.ts';
import type { FrontPlan, NodeId, Phase } from '../types.ts';
import { LINE } from './tuning.ts';

/**
 * Whose ground a spot is. Every spot of a land belongs to the place from which one gets there soonest: along roads quicker than across country, uphill
 * slower, over a cliff or through deep water only when there is nothing else. So a border runs along ridges and rivers by itself. Worked out once from the
 * plan and the land, a fifth of a second on both sides of the wire, from the land's coarse grid and with the four operations only: the answer is the same.
 */
/** Where a land can be shut (NarrowDef) nobody crosses for nothing: so two grounds meet there, to the metre. */
const NARROW_M = 14;
const fromLine = ({ a, b }: { a: { x: number; z: number }; b: { x: number; z: number } }, x: number, z: number): number => { const dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1))); return hypot(a.x + dx * t - x, a.z + dz * t - z); };
const STEP = 16, /** Metres round the outermost places that are looked at. */ MARGIN = 1100, /** Nobody owns what lies further than this from everything. */ MOST = 2600;
export interface Ground {
  readonly n: number; readonly x0: number; readonly z0: number; readonly step: number;
  /** Number of the place in the plan, -1: nobody's, or the sea. */ readonly owner: Int8Array;
}
let land: unknown = null; const known = new WeakMap<FrontPlan, Ground>();
export function groundsFor(plan: FrontPlan): Ground {
  if (land !== contSites()) land = contSites(); else { const g = known.get(plan); if (g) return g; }
  const g = onCoast(() => work(plan)); known.set(plan, g); return g;
}
function work(plan: FrontPlan): Ground {
  const xs = plan.nodes.map((n) => n.x), zs = plan.nodes.map((n) => n.z), snap = (v: number): number => Math.floor(v / STEP) * STEP;
  const x0 = snap(Math.max(B.minX, Math.min(...xs) - MARGIN)), z0 = snap(Math.max(B.minZ, Math.min(...zs) - MARGIN)), n = Math.ceil(Math.max(Math.min(B.maxX, Math.max(...xs) + MARGIN) - x0, Math.min(B.maxZ, Math.max(...zs) + MARGIN) - z0) / STEP) + 1, N = n * n;
  const height = new Float32Array(N), water = new Float32Array(N), l = theCoast(), at = (x: number, z: number): number => Math.min(n - 1, Math.max(0, Math.round((z - z0) / STEP))) * n + Math.min(n - 1, Math.max(0, Math.round((x - x0) / STEP)));
  if (l.sampleGrid) l.sampleGrid(x0, z0, STEP, n, { height, waterLevel: water });
  else for (let i = 0; i < N; i++) { const x = x0 + (i % n) * STEP, z = z0 + Math.floor(i / n) * STEP; height[i] = contHeight(x, z); water[i] = waterAt(x, z)?.level ?? NaN; }
  // Of a cell: what a metre costs there; 0: sea, or no land at all.
  const shuts = plan.lands.flatMap((q) => q.narrows ?? []), cost = new Float32Array(N), lands = plan.lands.some((q) => q.countries.length > 0);
  for (let i = 0; i < N; i++) {
    const x = x0 + (i % n) * STEP, z = z0 + Math.floor(i / n) * STEP; if (lands && l.region(x, z) === null) continue;
    const deep = water[i]! > height[i]! ? water[i]! - height[i]! : 0, road = l.road(x, z);
    cost[i] = (road < STEP * 0.6 ? 0.75 : deep > LINE.deep ? 5 : deep > 0.3 ? 1.8 : 1);
  }
  for (const q of shuts) for (let r = Math.max(0, Math.floor((Math.min(q.a.z, q.b.z) - NARROW_M - z0) / STEP)); r < n && z0 + r * STEP < Math.max(q.a.z, q.b.z) + NARROW_M; r++) for (let c = Math.max(0, Math.floor((Math.min(q.a.x, q.b.x) - NARROW_M - x0) / STEP)); c < n && x0 + c * STEP < Math.max(q.a.x, q.b.x) + NARROW_M; c++) if (fromLine(q, x0 + c * STEP, z0 + r * STEP) < NARROW_M) cost[r * n + c]! *= 60;
  const owner = new Int8Array(N).fill(-1), far = new Float32Array(N).fill(Infinity), heap = heapOf(far, N);
  plan.nodes.forEach((d, k) => { const i = at(d.x, d.z); if (cost[i] === 0) cost[i] = 1; far[i] = MOST - d.r - (d.ring === 0 ? LINE.home : 0); owner[i] = k; heap.put(i); });
  const reach = MOST * 2;
  for (let i = heap.take(); i >= 0; i = heap.take()) {
    const c = i % n, r = (i - c) / n, d = far[i]!; if (d > reach) break;
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      if ((!dr && !dc) || c + dc < 0 || c + dc >= n || r + dr < 0 || r + dr >= n) continue;
      const j = i + dr * n + dc; if (cost[j] === 0) continue;
      const m = (dr && dc ? 1.4142135623730951 : 1) * STEP, steep = Math.abs(height[j]! - height[i]!) / m, e = d + m * (cost[i]! + cost[j]!) * 0.5 * (steep > 0.72 ? 40 : 1 + 2.4 * steep);
      if (e < far[j]! - 1e-3) { far[j] = e; owner[j] = owner[i]!; heap.put(j); }
    }
  }
  return { n, x0, z0, step: STEP, owner };
}
/** Whoever is nearest comes first. A cell may lie in it twice: the later one counts, the earlier finds nothing better. */
function heapOf(key: Float32Array, size: number): { put(i: number): void; take(): number } {
  const h: number[] = [], where = new Int32Array(size).fill(-1);
  const up = (at: number): void => { const i = h[at]!; while (at > 0) { const p = (at - 1) >> 1, q = h[p]!; if (key[q]! < key[i]! || (key[q] === key[i] && q <= i)) break; h[at] = q; where[q] = at; at = p; } h[at] = i; where[i] = at; };
  const less = (a: number, b: number): boolean => key[a]! < key[b]! || (key[a] === key[b] && a < b);
  return {
    put(i) { if (where[i]! >= 0) up(where[i]!); else { h.push(i); up(h.length - 1); } },
    take() {
      const top = h[0]; if (top === undefined) return -1; const last = h.pop()!; where[top] = -1; if (h.length === 0) return top;
      let at = 0; for (;;) { let k = at * 2 + 1; if (k >= h.length) break; if (k + 1 < h.length && less(h[k + 1]!, h[k]!)) k++; if (!less(h[k]!, last)) break; h[at] = h[k]!; where[h[at]!] = at; at = k; }
      h[at] = last; where[last] = at; return top;
    },
  };
}

/** The place whose ground this is; null: nobody's, or the sea. Never changes while a land is what it is. */
export function groundOf(plan: FrontPlan, x: number, z: number): NodeId | null {
  if (nearAt(x, z)) return null;
  const g = groundsFor(plan), c = Math.round((x - g.x0) / g.step), r = Math.round((z - g.z0) / g.step); if (c < 0 || r < 0 || c >= g.n || r >= g.n) return null;
  const k = g.owner[r * g.n + c]!; return k < 0 ? null : plan.nodes[k]!.id;
}
/** All that is asked of the war here: the server has it, and the page has it off the wire. */
export type Phases = (id: NodeId) => { readonly phase: Phase; readonly keeping?: boolean; /** Our siege camp before it (war/yards.ts). */ readonly before?: unknown } | undefined;
/** For the line a place is ours as soon as wagons are on their way to it; while a banner is fought for the old line still stands. */
export const holds = (p: { readonly phase: Phase; readonly keeping?: boolean } | undefined): boolean => p !== undefined && (p.phase === 'staging' || p.phase === 'front' || p.phase === 'pacified' || (p.phase === 'contested' && p.keeping === true));
type WarLike = { readonly nodes: Readonly<Record<NodeId, { readonly phase: Phase; readonly contest?: { readonly why: 'taking' | 'keeping' } | null; readonly before?: unknown }>> };
export const phasesOf = (w: WarLike): Phases => (id) => { const n = w.nodes[id]; return n && { phase: n.phase, keeping: n.contest?.why === 'keeping', before: n.before }; };
export const whoseIs = (plan: FrontPlan, of: Phases, x: number, z: number): 'ours' | 'theirs' | 'nobody' => { const id = groundOf(plan, x, z); return id === null ? 'nobody' : holds(of(id)) ? 'ours' : 'theirs'; };
/** With the new front the outposts say whose ground is whose, and who is cut off (outposts/war.ts, which puts itself in here: it needs this file, and not the other way round). */
export const BY_OUTPOSTS: { whose: ((plan: FrontPlan, w: object, x: number, z: number) => 'ours' | 'theirs' | 'nobody' | null) | null; cutOff: ((plan: FrontPlan, w: object, x: number, z: number) => boolean | null) | null } = { whose: null, cutOff: null };
export const whose = (plan: FrontPlan, w: WarLike, x: number, z: number): 'ours' | 'theirs' | 'nobody' => nearAt(x, z) ? 'theirs' : BY_OUTPOSTS.whose?.(plan, w, x, z) ?? whoseIs(plan, phasesOf(w), x, z);
/** One of the exceptions: a siege camp of ours. */
export const inFoothold = (plan: FrontPlan, of: Phases, x: number, z: number): boolean => FOOTHOLDS.some((f) => { for (const q of f(plan, of)) if (hypot(q.x - x, q.z - z) < q.r) return true; return false; });
/**
 * What lies before their line: all that is ours, and the places next to the portal whoever has them. Those stand in the open, and people come to them out of
 * the wild country; the first line of the Vhar runs behind them (the maker of the land, 29 December: "theirs begin one narrow further in").
 */
export function outside(plan: FrontPlan, of: Phases): (id: NodeId) => boolean { const home = homeOf(plan).id, first = new Set(linksOf(plan, home).map((l) => l.to)); return (id) => id === home || first.has(id) || holds(of(id)); }
/** Where we have a foot on their ground all the same, and for how many metres round it: a siege camp. Whoever builds such a thing says where (war/yards.ts). */
export const FOOTHOLDS: ((plan: FrontPlan, of: Phases) => Iterable<{ readonly x: number; readonly z: number; readonly r: number }>)[] = [];
/** Behind their line: nobody of ours wakes up there, no wagon comes, no horn is heard. */
export const cutOffBy = (plan: FrontPlan, of: Phases, x: number, z: number): boolean => { const id = groundOf(plan, x, z); if (id === null || outside(plan, of)(id)) return false; for (const f of FOOTHOLDS) for (const q of f(plan, of)) if (hypot(q.x - x, q.z - z) < q.r) return false; return true; };
/** Beyond the coast's border everything is theirs, far behind their lines, however the war stands (near/lands.ts). */
export const cutOff = (plan: FrontPlan, w: WarLike, x: number, z: number): boolean => { if (nearAt(x, z)) return true; const o = BY_OUTPOSTS.cutOff?.(plan, w, x, z) ?? null; return o === null ? cutOffBy(plan, phasesOf(w), x, z) : o && !inFoothold(plan, phasesOf(w), x, z); };
export const distance = (a: { x: number; z: number }, b: { x: number; z: number }): number => hypot(a.x - b.x, a.z - b.z);
