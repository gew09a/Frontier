import { atan2, cos, hypot, sin } from '../../exact.ts';
import { contRoadDistance, theLand } from '../../continent/index.ts';
import { hashString, mulberry32 } from '../../rng.ts';
import { linksOf, pointsFrom } from '../paths.ts';
import { depthOf, homeOf, nodeOf } from '../theatre.ts';
import { isTaken } from '../taken.ts';
import type { FrontPlan, NodeId } from '../types.ts';
import { bordersOf } from './borders.ts';
import { groundOf } from './whose.ts';

/**
 * Who goes where on the ground of a place that is theirs (or ours): rounds across country, ways along the roads, places where somebody works. By rule, out of
 * the plan and the lie of the land, always the same. Whoever is on them is a number until somebody is near (server/.../line/traffic.ts).
 */
export type RoundKind = 'patrol' | 'hunters' | 'porters' | 'runner' | 'column' | 'gang' | /** Three by a fire on a rise, from which one sees far. */ 'watch';
interface Pt { readonly x: number; readonly z: number }
export interface Round {
  readonly id: string; readonly of: NodeId; readonly kind: RoundKind; readonly path: readonly Pt[]; readonly length: number; /** Round and round; else there and back again. */ readonly loop: boolean;
  /** Along a road to that place. */ readonly to?: NodeId;
}
const nine = { height: new Float32Array(9), waterLevel: new Float32Array(9) }, SPAN = 6;
/** Rise over run, and how deep it is, from the coarse land: nothing is laid out for it. */
function lie(x: number, z: number): { slope: number; deep: number } {
  const l = theLand(); if (!l.sampleGrid) return { slope: 0, deep: 0 }; l.sampleGrid(x - SPAN, z - SPAN, SPAN, 3, nine); const h = nine.height, d = nine.waterLevel[4]! - h[4]!;
  return { slope: hypot(h[5]! - h[3]!, h[7]! - h[1]!) / (2 * SPAN), deep: d > 0 ? d : 0 };
}
const heightAt = (x: number, z: number): number => { lie(x, z); return nine.height[4]!; };
/** From here to there one can walk in a straight line, near enough. */
function open(a: Pt, b: Pt): boolean { const l = hypot(b.x - a.x, b.z - a.z), n = Math.ceil(l / 9); for (let i = 1; i <= n; i++) { const q = lie(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n); if (q.slope > 0.62 || q.deep > 0.7) return false; } return true; }
const lengthOf = (p: readonly Pt[], loop: boolean): number => p.reduce((s, q, i) => s + (i ? hypot(q.x - p[i - 1]!.x, q.z - p[i - 1]!.z) : loop && p.length > 1 ? hypot(q.x - p[p.length - 1]!.x, q.z - p[p.length - 1]!.z) : 0), 0);

const made = new WeakMap<FrontPlan, Map<NodeId, readonly Round[]>>();
/** Those that belong to one place. Some milliseconds the first time. */
export function roundsOf(plan: FrontPlan, id: NodeId): readonly Round[] { let m = made.get(plan); if (!m) made.set(plan, m = new Map()); let l = m.get(id); if (!l) m.set(id, l = work(plan, id)); return l; }
function work(plan: FrontPlan, id: NodeId): Round[] {
  const d = nodeOf(plan, id), rng = mulberry32(hashString(`rounds ${d.seed}`)), out: Round[] = [], add = (kind: RoundKind, n: number, path: readonly Pt[], loop: boolean, to?: NodeId): void => { if (path.length > 1) out.push({ id: `${id}/${kind}${n}`, of: id, kind, path, length: lengthOf(path, loop), loop, ...(to ? { to } : {}) }); };
  const walls = bordersOf(plan).filter((b) => b.a === id || b.b === id).flatMap((b) => b.stretches.flatMap((s) => s.points.filter((_, i) => i % 6 === 0)));
  /** On his own ground, not in the place itself, not in the line, nor among those who are out there already, and where one can stand. */
  const good = (p: Pt): boolean => { if (groundOf(plan, p.x, p.z) !== id || hypot(p.x - d.x, p.z - d.z) < d.r + 26 || walls.some((w) => hypot(w.x - p.x, w.z - p.z) < 55) || isTaken(plan, p.x, p.z, 16)) return false; const q = lie(p.x, p.z); return q.slope < 0.45 && q.deep < 0.3; };
  /** A round about the place, so far out; where a corner of it cannot be reached it is cut. */
  const ring = (from: number, to: number, turn: number, sweep: number, n: number): Pt[] => {
    const p: Pt[] = []; for (let i = 0; i < n; i++) { const a = turn + (sweep * i) / n; for (let k = 0; k < 7; k++) { const r = d.r + from + (to - from) * rng(), b = a + (rng() - 0.5) * 0.35, q = { x: Math.round(d.x + sin(b) * r), z: Math.round(d.z + cos(b) * r) }; if (good(q) && (!p.length || open(p[p.length - 1]!, q))) { p.push(q); break; } } } return p;
  };
  const turn = rng() * 6.28;
  // The deeper in their country, the more of them; two rounds are enough that one looks over one's shoulder, and leave time to sit down after a fight.
  for (const [n, from, to] of [[0, 60, 190], [1, 230, 460], [2, 330, 560]] as const) { if (n === 2 && d.ring < 4) continue; const p = ring(from, to, turn + n * 2.1, 6.28, 13), loop = p.length > 4 && open(p[p.length - 1]!, p[0]!); if (p.length >= 4) add('patrol', n, p, loop); }
  for (const n of d.ring >= 3 ? [0, 1] : [0]) { const p = ring(120, 480, turn + 1 + n * 3.1, 3.4, 8); if (p.length >= 3) add('hunters', n, p, false); }
  // Along the roads, a patrol up to the border and back on one, porters on the next, nobody on the third. One column a place, on the road that leads deepest into their country.
  const roads = linksOf(plan, id).filter((l) => l.to !== homeOf(plan).id), deep = [...roads].sort((a, b) => depthOf(plan, b.to) - depthOf(plan, a.to) || a.length - b.length)[0];
  roads.forEach((l, i) => {
    const all = pointsFrom(plan, l.way, id).map(([x, z]) => ({ x, z })).filter((_, k, q) => k % 2 === 0 || k === q.length - 1), mine = all.filter((p) => hypot(p.x - d.x, p.z - d.z) > d.r * 0.55);
    if (i % 3 === 0) add('patrol', 10 + i, mine.filter((p) => groundOf(plan, p.x, p.z) === id && !walls.some((w) => hypot(w.x - p.x, w.z - p.z) < 30)), false); else if (i % 3 === 1) add('porters', i, mine, false, l.to);
    if (id < l.to && i % 2 === 0) add('runner', i, mine, false, l.to); if (l === deep && d.ring >= 2) add('column', i, mine, false, l.to);
  });
  // Where timber stands, or simply where there is room: felling, digging, carrying.
  for (let n = 0, k = 0; n < 3 && k < 90; k++) { const a = rng() * 6.28, r = d.r + 60 + rng() * 420, p = { x: Math.round(d.x + sin(a) * r), z: Math.round(d.z + cos(a) * r) }; if (!good(p) || contRoadDistance(p.x, p.z) < 14 || out.some((q) => q.kind === 'gang' && hypot(q.path[0]!.x - p.x, q.path[0]!.z - p.z) < 170)) continue; const b = rng() * 6.28, q = { x: p.x + sin(b) * 26, z: p.z + cos(b) * 26 }; if (!open(p, q)) continue; add('gang', n++, [p, q], false); }
  // Two rises from which one looks over the country, well apart: the highest of what lies round about.
  const rises: Pt[] = []; for (let n = 0; n < 2; n++) {
    let best: Pt | null = null, high = -Infinity; for (let k = 0; k < 60; k++) { const a = rng() * 6.28, r = d.r + 110 + rng() * 420, p = { x: Math.round(d.x + sin(a) * r), z: Math.round(d.z + cos(a) * r) }; if (!good(p) || contRoadDistance(p.x, p.z) < 30 || rises.some((q) => hypot(q.x - p.x, q.z - p.z) < 320) || out.some((q) => q.kind === 'gang' && hypot(q.path[0]!.x - p.x, q.path[0]!.z - p.z) < 70)) continue; const h = heightAt(p.x, p.z); if (h > high) { high = h; best = p; } }
    if (best) { rises.push(best); add('watch', n, [best, { x: best.x + 3, z: best.z }], false); }
  }
  return out;
}
/** Where one is after so many metres on it, and which point comes next. `there and back` counts on after the end. */
export function onRound(r: Round, at: number, out: { x: number; z: number; yaw: number; next: number; back: boolean } = { x: 0, z: 0, yaw: 0, next: 1, back: false }): typeof out {
  const p = r.path, n = p.length, whole = r.loop ? r.length : r.length * 2; let m = ((at % whole) + whole) % whole; out.back = !r.loop && m > r.length; if (out.back) m = r.length * 2 - m;
  for (let i = 1; i <= n; i++) { const a = p[i - 1]!, b = p[i % n]!; if (i === n && !r.loop) break; const l = hypot(b.x - a.x, b.z - a.z); if (m <= l || (i === n - 1 && !r.loop) || i === n) { const k = l ? Math.min(1, m / l) : 0, s = out.back ? -1 : 1; out.x = a.x + (b.x - a.x) * k; out.z = a.z + (b.z - a.z) * k; out.yaw = atan2((b.x - a.x) * s, (b.z - a.z) * s); out.next = out.back ? i - 1 : i % n; return out; } m -= l; }
  return out;
}
