import { atan2, cos, hypot, sin } from '../../exact.ts';
import { contRoadDistance } from '../../continent/index.ts';
import { inside } from '../../war/layoutGround.ts';
import { FRONT_PLAN } from '../plan.ts';
import type { Core, Lobe } from '../places/grounds.ts';
import { by, far, round, type Desk, type Pt, type Ring } from './desk.ts';

/** Where people walk in a place of theirs. Lanes come before everything else (quarters.ts): what stands there stands beside one. */
export interface Lane { readonly points: readonly Pt[]; /** Half its width; a road is drawn by the land and only named here. */ readonly half: number; readonly road?: true; /** The way to whoever commands. */ readonly last?: true }
export const TAU = 6.283185;
const STEP = 3;
/** Between two directions, the shorter way round. */
export const turned = (a: number, b: number): number => Math.abs(atan2(sin(a - b), cos(a - b)));
/** From here to there as people walk: never quite straight. */
export function bend(a: Pt, b: Pt, k: number): Pt[] {
  const L = far(a, b), n = Math.max(2, Math.round(L / STEP)), nx = (b.z - a.z) / (L || 1), nz = -(b.x - a.x) / (L || 1);
  return Array.from({ length: n + 1 }, (_, i) => { const t = i / n, q = (4 * t * (1 - t) * k + 0.18 * k * sin(t * 9.4)) * L; return { x: a.x + (b.x - a.x) * t + nx * q, z: a.z + (b.z - a.z) * t + nz * q }; });
}
/** Whose ground a spot is: that of the lobe it lies deepest in; `all`: or, between two of them, the nearest. */
export const lobeAt = (l: readonly Lobe[], x: number, z: number, all = false): number => { let best = -1, least = all ? Infinity : 1; l.forEach((o, i) => { const d = hypot(o.x - x, o.z - z) / o.r; if (d < least) { least = d; best = i; } }); return best; };
/** Metres to the line round it. */
export const toLine = (l: readonly Pt[], x: number, z: number): number => { let d = Infinity; l.forEach((a, i) => { const b = l[(i + 1) % l.length]!, dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, hypot(a.x + dx * t - x, a.z + dz * t - z)); }); return d; };

/** In a place without a core: from the middle through every quarter to its far edge, and from each quarter to the next. */
export function openLanes(s: Desk, lobes: readonly Lobe[], edge: readonly Pt[], turn: readonly { o: Lobe; a: number }[]): Lane[] {
  const lanes: Lane[] = [], add = (points: Pt[]): void => { lanes.push({ points, half: 1.6 }); };
  lobes.slice(0, -1).forEach((o, i) => { add(bend(s.node.banner, o, s.dice(-0.12, 0.12))); add(bend(o, edge[i]!, s.dice(-0.14, 0.14))); });
  turn.forEach((p, k) => { const q = turn[(k + 1) % turn.length]!; let gap = q.a - p.a; if (gap <= 0) gap += TAU; if (turn.length > 1 && gap < 2.3 && far(p.o, q.o) < (p.o.r + q.o.r) * 1.25) add(bend(p.o, q.o, -0.1 * s.dice(0.6, 1.5))); });
  return lanes;
}

/** Between two lanes that leave the middle there has to be room for two rows of houses, back to back; so an alley begins only where there is. */
const BLOCK = 21;
/** In one that has a core: its roads, a lane round the market, one further out, alleys from the one to the edge, and the way to whoever commands. */
export function coreLanes(s: Desk, core: Core, lobes: readonly Lobe[], ring: Ring): Lane[] {
  const n = s.node, last = lobes.at(-1)!, hub = lobes.at(-2)!, lanes: Lane[] = [], R = core.R, full = R * core.rows, near = R * core.square, out = R * 0.67;
  const roads = FRONT_PLAN.ways.filter((w) => w.a === n.id || w.b === n.id).map((w) => (w.a === n.id ? w.points : [...w.points].reverse()).map(([x, z]) => ({ x, z })).filter((p) => far(p, n) < R + 12)); if (!FRONT_PLAN.nodes.some((o) => o.id === n.id)) for (const g of ring.gates) roads.push(bend(n, g, 0));
  // Points of a road lie several metres apart, and rows want them close.
  for (const l of roads) { const points: Pt[] = []; l.forEach((p, i) => { const q = l[i + 1]; if (!q) return; const k = Math.max(1, Math.round(far(p, q) / STEP)); for (let j = 0; j < k; j++) points.push({ x: p.x + ((q.x - p.x) * j) / k, z: p.z + ((q.z - p.z) * j) / k }); }); if (points.length > 3) lanes.push({ points, half: 2.7, road: true }); }
  const w1 = s.dice(0, TAU), w2 = s.dice(0, TAU), to = atan2(last.x - n.x, last.z - n.z), room = far(last, n) - last.r - 5.5;
  // A lane all the way round, so far out; before the wall of whoever commands it gives way.
  const about = (d: number, wide: number, half: number): Lane => { const m = Math.round((TAU * d) / STEP), points: Pt[] = []; for (let i = 0; i <= m; i++) { const a = (i / m) * TAU, off = turned(a, to), most = off < 1 ? room / Math.max(0.55, cos(off)) : Infinity; points.push(round(n, a, Math.min(most, d * (1 + wide * (sin(a * 2 + w1) + 0.7 * sin(a * 3 + w2)))))); } return { points, half }; };
  lanes.push(about(near, 0.05, 1.9)); if (full > R * 0.5) lanes.push(about(out, 0.04, 1.8));
  lanes.push({ points: bend(hub, by(n.captain, 0, 9), s.dice(-0.05, 0.05)), half: 2.4, last: true });
  // Alleys, where there is a block of houses too long to go round.
  const taken = roads.map((l) => { const p = l.find((q) => far(q, n) > R * 0.5) ?? l.at(-1)!; return atan2(p.x - n.x, p.z - n.z); }).concat(to);
  for (let k = 0, a = s.dice(0, 0.3); k < 31; k++, a += 0.2) {
    const least = Math.min(...taken.map((b) => turned(a, b))), from = Math.max(near, BLOCK / least); if (from > out - 6 && BLOCK / least > full - 12) continue; taken.push(a);
    const p = round(n, a, from < out - 6 ? near : out), q = round(n, a + s.dice(-0.08, 0.08), Math.min(R * 0.95, full + 4)); if (contRoadDistance(q.x, q.z) > 4 && inside(ring.line, q.x, q.z)) { const points = bend(p, q, s.dice(-0.07, 0.07)), stop = points.findIndex((o) => far(o, last) < last.r + 5), l = stop < 0 ? points : points.slice(0, stop); if (l.length > 4) lanes.push({ points: l, half: 1.4 }); }
  }
  // Behind the wall of whoever commands: round his seat.
  if (last.r > 26) lanes.push({ points: Array.from({ length: 41 }, (_, i) => round(last, (i / 40) * TAU, last.r * 0.5)), half: 1.8 });
  return lanes;
}

export type Nearest = (x: number, z: number) => { /** To its middle. */ readonly d: number; /** To the edge of whichever is nearest by that. */ readonly edge: number; readonly p: Pt };
/** The nearest lane from anywhere; none within 24 m: far. By squares of eight metres: there are thousands of points, and one asks again and again. */
export function nearest(lanes: readonly Lane[], o: Pt): Nearest {
  const cells = new Map<number, { p: Pt; half: number }[]>(), CELL = 8, at = (i: number, k: number): number => (i + 2048) * 4096 + k + 2048; for (const l of lanes) for (const p of l.points) { const k = at(Math.floor((p.x - o.x) / CELL), Math.floor((p.z - o.z) / CELL)), c = cells.get(k); if (c) c.push({ p, half: l.half }); else cells.set(k, [{ p, half: l.half }]); }
  return (x, z) => { let d = Infinity, e = Infinity, p: Pt = o; const i = Math.floor((x - o.x) / CELL), k = Math.floor((z - o.z) / CELL); for (let r = 0; r <= 3; r++) { for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue; for (const q of cells.get(at(i + a, k + b)) ?? []) { const f = hypot(q.p.x - x, q.p.z - z); if (f < d) { d = f; p = q.p; } if (f - q.half < e) e = f - q.half; } } if (d < r * CELL) break; } return { d, edge: e, p }; };
}
