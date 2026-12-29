import { atan2, cos, hypot, sin } from '../../exact.ts';
import { contRoadDistance } from '../../continent/index.ts';
import type { StructureKind } from '../../frontier/layout.ts';
import { beyondBox, sizeOf, touch, type Box } from '../../realm/boxes.ts';
import { depthAt, unevenness } from '../../realm/ground.ts';
import { inside } from '../../war/layoutGround.ts';
import { FRONT_PLAN } from '../plan.ts';
import { QUARTERS, THEMES, groundR, lobesOf, type Core, type GroundKind, type Lobe, type Theme } from '../places/grounds.ts';
import { PLACE_SIZE } from '../size.ts';
import { placeOf, type Home } from '../places/types.ts';
import { by, far, round, type Desk, type Pt, type Ring } from './desk.ts';

/**
 * A place of theirs as large as it is: which lanes lead through its quarters, where its squads stand beside them, and where the houses go that so many
 * live in. No circle and no grid: people have walked from the gate to the well and from the well to the beasts, and whoever came later built beside that.
 * Lanes come first, then what divides the quarters, then the grounds of the squads, then houses along the lanes: loosely in a watch, wall to wall
 * where a place has a core (places/grounds.ts). Nothing here is a structure yet, only where; layouts/natives.ts puts it up, and burns some of it.
 */
export interface Ground extends Pt { readonly yaw: number; readonly r: number; readonly kind: GroundKind; /** Which quarter, and the how manieth in it: whoever comes in at the edge meets the first one first. */ readonly quarter: number; readonly n: number }
export interface Lot { readonly h: Home; /** With the way it looks, where a row has settled that. */ readonly at: Pt & { readonly yaw?: number }; readonly near: Pt; readonly quarter: number }
export interface Lane { readonly points: readonly Pt[]; /** Half its width; a road is drawn by the land and only named here. */ readonly half: number; readonly road?: true }
export interface Border extends Pt { readonly yaw: number; readonly kind: StructureKind; readonly s: number }
export interface Quarters {
  readonly lobes: readonly Lobe[]; readonly lanes: readonly Lane[]; readonly grounds: readonly Ground[]; readonly lots: readonly Lot[];
  /** What stands between two quarters, with a way through wherever a lane or a road goes. */ readonly borders: readonly Border[]; /** Beside the ways through the wall round whoever commands. */ readonly towers: readonly (Pt & { yaw: number })[];
  readonly pens: readonly (Pt & { yaw: number })[]; readonly odds: readonly (Pt & { yaw: number; kind: StructureKind })[]; readonly fields: readonly (Pt & { yaw: number })[];
}
const STEP = 3, GOLDEN = 2.399963, TAU = 6.283185;
/** From here to there as people walk: never quite straight. */
function bend(a: Pt, b: Pt, k: number): Pt[] {
  const L = far(a, b), n = Math.max(2, Math.round(L / STEP)), nx = (b.z - a.z) / (L || 1), nz = -(b.x - a.x) / (L || 1);
  return Array.from({ length: n + 1 }, (_, i) => { const t = i / n, q = (4 * t * (1 - t) * k + 0.18 * k * sin(t * 9.4)) * L; return { x: a.x + (b.x - a.x) * t + nx * q, z: a.z + (b.z - a.z) * t + nz * q }; });
}
/** Whose ground a spot is: that of the lobe it lies deepest in. */
const lobeAt = (l: readonly Lobe[], x: number, z: number): number => { let best = -1, least = 1; l.forEach((o, i) => { const d = hypot(o.x - x, o.z - z) / o.r; if (d < least) { least = d; best = i; } }); return best; };
/** Metres to the line round it. */
const toLine = (l: readonly Pt[], x: number, z: number): number => { let d = Infinity; l.forEach((a, i) => { const b = l[(i + 1) % l.length]!, dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, hypot(a.x + dx * t - x, a.z + dz * t - z)); }); return d; };

/** Where people walk in a place without a core: from the middle through every quarter to its far edge, and from each quarter to the next. */
function openLanes(s: Desk, lobes: readonly Lobe[], edge: readonly Pt[], turn: readonly { o: Lobe; a: number }[]): Lane[] {
  const lanes: Lane[] = [], add = (points: Pt[]): void => { lanes.push({ points, half: 1.6 }); };
  lobes.slice(0, -1).forEach((o, i) => { add(bend(s.node.banner, o, s.dice(-0.12, 0.12))); add(bend(o, edge[i]!, s.dice(-0.14, 0.14))); });
  turn.forEach((p, k) => { const q = turn[(k + 1) % turn.length]!; let gap = q.a - p.a; if (gap <= 0) gap += TAU; if (turn.length > 1 && gap < 2.3 && far(p.o, q.o) < (p.o.r + q.o.r) * 1.25) add(bend(p.o, q.o, -0.1 * s.dice(0.6, 1.5))); });
  return lanes;
}
/** Where they walk in one that has: its roads, a lane round the market, one further out, alleys from the one to the other, and the way to whoever commands. */
function coreLanes(s: Desk, core: Core, lobes: readonly Lobe[], ring: Ring): Lane[] {
  const n = s.node, last = lobes.at(-1)!, hub = lobes.at(-2)!, lanes: Lane[] = [], R = core.R, full = R * core.rows, road = (x: number, z: number): number => contRoadDistance(x, z);
  const roads = FRONT_PLAN.ways.filter((w) => w.a === n.id || w.b === n.id).map((w) => (w.a === n.id ? w.points : [...w.points].reverse()).map(([x, z]) => ({ x, z })).filter((p) => far(p, n) < R + 12)); for (const g of FRONT_PLAN.nodes.some((o) => o.id === n.id) ? [] : ring.gates) roads.push(bend(n, g, 0));
  // Points of a road lie several metres apart, and rows want them close.
  for (const l of roads) { const points: Pt[] = []; l.forEach((p, i) => { const q = l[i + 1]; if (!q) return; const k = Math.max(1, Math.round(far(p, q) / STEP)); for (let j = 0; j < k; j++) points.push({ x: p.x + ((q.x - p.x) * j) / k, z: p.z + ((q.z - p.z) * j) / k }); }); if (points.length > 3) lanes.push({ points, half: 2.7, road: true }); }
  const w1 = s.dice(0, TAU), w2 = s.dice(0, TAU), to = atan2(last.x - n.x, last.z - n.z), near = far(last, n) - last.r - 5.5;
  // A lane all the way round, so far out; before the wall of whoever commands it gives way.
  const about = (d: number, wide: number, half: number): Lane => { const points: Pt[] = []; for (let i = 0; i <= Math.round((TAU * d) / STEP); i++) { const a = (i / Math.round((TAU * d) / STEP)) * TAU, off = Math.abs(atan2(sin(a - to), cos(a - to))), room = off < 1 ? near / Math.max(0.55, cos(off)) : Infinity; points.push(round(n, a, Math.min(room, d * (1 + wide * (sin(a * 2 + w1) + 0.7 * sin(a * 3 + w2)))))); } return { points, half }; };
  lanes.push(about(R * 0.34, 0.05, 1.9)); if (full > R * 0.5) lanes.push(about(R * 0.68, 0.045, 1.7));
  const front = by(n.captain, 0, 9); lanes.push({ points: bend(hub, front, s.dice(-0.05, 0.05)), half: 2.4 });
  // Alleys, where there is a block of houses without one.
  const taken = roads.map((l) => { const p = l.find((q) => far(q, n) > R * 0.5) ?? l.at(-1)!; return atan2(p.x - n.x, p.z - n.z); }).concat(to);
  for (let k = 0, a = s.dice(0, 0.4); k < 26; k++, a += 0.27) { if (taken.some((b) => Math.abs(atan2(sin(a - b), cos(a - b))) < 0.5)) continue; taken.push(a); const p = round(n, a, R * 0.34), q = round(n, a + s.dice(-0.12, 0.12), Math.min(R * 0.95, full + 5)); if (road(q.x, q.z) > 4 && inside(ring.line, q.x, q.z)) lanes.push({ points: bend(p, q, s.dice(-0.09, 0.09)), half: 1.35 }); }
  // Behind the wall of whoever commands: round his seat.
  if (last.r > 30) { const points: Pt[] = []; for (let i = 0; i <= 44; i++) points.push(round(last, (i / 44) * TAU, last.r * 0.6)); lanes.push({ points, half: 1.8 }); }
  return lanes;
}

/** Piece by piece: whoever has a picture to draw meanwhile takes the next step when there is time (layouts/index.ts). */
export function* quarters(s: Desk, ring: Ring): Generator<void, Quarters | null> {
  const n = s.node, kind = placeOf(n), lobes = lobesOf(n), want = QUARTERS[kind], { core } = want, size = PLACE_SIZE[kind]; if (!lobes.length) return null;
  const mid = lobes.at(-1)!, sides = lobes.slice(0, core ? -2 : -1), heart: Pt = core ? n : mid, G = groundR(kind);
  s.part('lanes'); const edge = sides.map((o) => { const a = atan2(o.x - heart.x, o.z - heart.z) + s.dice(-0.45, 0.45); return round(o, a, o.r * 0.95); }), turn = sides.map((o) => ({ o, a: atan2(o.x - heart.x, o.z - heart.z) })).sort((p, q) => p.a - q.a), lanes = core ? coreLanes(s, core, lobes, ring) : openLanes(s, lobes, edge, turn);
  // By squares of eight metres: there are thousands of points, and one asks for the nearest again and again.
  const cells = new Map<number, { p: Pt; half: number }[]>(), CELL = 8, at = (i: number, k: number): number => (i + 2048) * 4096 + k + 2048; for (const l of lanes) for (const p of l.points) { const k = at(Math.floor((p.x - n.x) / CELL), Math.floor((p.z - n.z) / CELL)), c = cells.get(k); if (c) c.push({ p, half: l.half }); else cells.set(k, [{ p, half: l.half }]); }
  /** The nearest lane, its middle and its edge; none within 24 m: far. */
  const laneAt = (x: number, z: number): { d: number; edge: number; p: Pt } => { let d = Infinity, e = Infinity, p: Pt = heart; const i = Math.floor((x - n.x) / CELL), k = Math.floor((z - n.z) / CELL); for (let r = 0; r <= 3; r++) { for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue; for (const q of cells.get(at(i + a, k + b)) ?? []) { const f = hypot(q.p.x - x, q.p.z - z); if (f < d) { d = f; p = q.p; } if (f - q.half < e) e = f - q.half; } } if (d < r * CELL) break; } return { d, edge: e, p }; };
  const free = (x: number, z: number, r: number): boolean => { for (const b of s.boxes) { if (Math.abs(b.x - x) > 24 + r || Math.abs(b.z - z) > 24 + r) continue; if (beyondBox(b, x, z) < r) return false; } return true; }, dry = (x: number, z: number, r: number): boolean => depthAt(x, z) < 0.1 && unevenness(x, z, r) < r * 0.62;
  yield;

  // ── Borders: whoever goes from one quarter to the next goes by a way, and somebody stands in it. ──
  s.part('borders'); const borders: Border[] = [], towers: (Pt & { yaw: number })[] = [], GATE = 6.2;
  const along = (line: readonly Pt[], what: StructureKind, share: number, gates: readonly Pt[] = []): void => {
    const half = 2.5, step = 4.85; let open = true;
    for (let i = 1, from = line[0]!; i < line.length; i++) {
      const to = line[i]!, L = far(from, to); if (L < step * 0.8) continue; const m = { x: (from.x + to.x) / 2, z: (from.z + to.z) / 2 }, yaw = atan2(to.z - from.z, -(to.x - from.x)), long = Math.min(1.15, (L * 1.03) / (half * 2)); from = to;
      const clear = [m, by({ ...m, yaw }, -half, 0), by({ ...m, yaw }, half, 0)].every((p) => laneAt(p.x, p.z).edge > 0.9 && contRoadDistance(p.x, p.z) > 2 && inside(ring.line, p.x, p.z) && depthAt(p.x, p.z) < 0.3 && gates.every((g) => far(g, p) > GATE - 0.9)) && toLine(ring.line, m.x, m.z) > 3.4 && free(m.x, m.z, 2.6);
      if (!clear || s.rng() > share) { open = true; continue; }
      borders.push({ ...m, yaw, kind: what, s: long }); s.boxes.push({ x: m.x, z: m.z, yaw, hx: half * long + 0.2, hz: 1 });
      // Where it begins again beside a way through there is a tower behind it.
      if (gates.length && open && towers.length < 5 && towers.every((t) => far(t, m) > 13)) { const a = atan2(mid.x - m.x, mid.z - m.z), t = round(m, a, 4.4); if (free(t.x, t.z, 2.6) && laneAt(t.x, t.z).edge > 2.2 && contRoadDistance(t.x, t.z) > 3.6) { towers.push({ ...t, yaw: a + Math.PI }); s.keep(t.x, t.z, 2.7); } }
      open = false;
    }
  };
  if (core && want.inner) {
    // Its gate stands where the way from the market goes through; nobody comes to him otherwise.
    const pieces = Math.round((TAU * mid.r) / 4.85), line = Array.from({ length: pieces + 1 }, (_, i) => round(mid, (i / pieces) * TAU, mid.r)), way = lanes.find((l) => !l.road && far(l.points.at(-1)!, by(n.captain, 0, 9)) < 0.1)!.points, k = way.findIndex((p) => far(p, mid) < mid.r), g = way[Math.max(1, k)]!, h = way[Math.max(0, k - 1)]!, gate = { ...g, yaw: atan2(h.x - g.x, h.z - g.z) };
    borders.push({ ...gate, kind: want.inner === 'vhar_wall' ? 'vhar_gate' : 'spike_gate', s: 1 }); along(line, want.inner, 1, [gate]); for (const e of [-1, 1]) { const p = by(gate, e * 4.9, 0); s.boxes.push({ x: p.x, z: p.z, yaw: gate.yaw, hx: 1.3, hz: 1.8 }); }
  }
  if (want.between) turn.forEach((p, k) => {
    const q = turn[(k + 1) % turn.length]!; let gap = q.a - p.a; if (gap <= 0) gap += TAU; if (turn.length < 2 || gap > 2.6) return; const line: Pt[] = [], from = core ? lobes.at(-2)!.r + 5 : 0, deep = (o: Lobe, r: Pt): number => far(o, r) / o.r;
    for (let d = from; d < 400; d += 4.85) { let lo = p.a, hi = p.a + gap; for (let j = 0; j < 12; j++) { const a = (lo + hi) / 2, o = round(heart, a, d); if (deep(p.o, o) < deep(q.o, o)) lo = a; else hi = a; } const o = round(heart, lo, d); if (!core && deep(mid, o) < deep(p.o, o) * 1.04) continue; if (!inside(ring.line, o.x, o.z)) break; if (!core || deep(mid, o) > 1.15) line.push(o); }
    if (line.length > 2) along(line, want.between!, 0.93);
  });
  yield;

  // ── Grounds: a squad beside the way, far enough from the next one that a group can take it by itself. ──
  s.part('grounds'); const grounds: Ground[] = [], each = (size.squad[0] + size.squad[1]) / 2, shares = core ? 0 : lobes.reduce((m, o) => m + (o.last ? 1.35 : 1), 0);
  /** Squads that a quarter may have to take, and one more to choose from. */
  const need = (o: Lobe): number => { if (!core) return Math.ceil((size.stands * (o.last ? 1.35 : 1)) / shares / each) + 1; const alike = lobes.filter((q) => (want.inner ? q.stage === o.stage : true)).length, part = want.inner ? [0.21, 0.25, 0.3][o.stage]! : 0.72; return Math.ceil((size.stands * part) / alike / each); };
  lobes.forEach((o, quarter) => {
    const theme: Theme = THEMES[o.theme], count = need(o), from = o.last ? n.banner : edge[quarter] ?? n.banner, spots: Pt[] = [];
    // In a small one they make do with less room, and with a corner of the next.
    for (const [apart, R, own, wide] of [[16, G, true, 0.9], [13.5, G, true, 0.95], [11.5, G * 0.86, false, 1], [10, G * 0.74, false, 1.25]] as const) for (let i = 1; i < 190 && spots.length < count - (own ? 0 : 1); i++) {
      const d = Math.sqrt(i / 190) * o.r * wide, a = i * GOLDEN + quarter, x = o.x + sin(a) * d, z = o.z + cos(a) * d; if (own && lobeAt(lobes, x, z) !== quarter) continue; const l = Math.min(laneAt(x, z).edge, Math.max(0, contRoadDistance(x, z) - 1));
      if (l < R * (core ? 0.9 : 0.4) || l > R + 11 || !inside(ring.line, x, z) || (core && toLine(ring.line, x, z) < R + 2) || spots.some((q) => far(q, { x, z }) < apart) || grounds.some((q) => far(q, { x, z }) < apart) || !free(x, z, R + 0.3) || !dry(x, z, R)) continue;
      spots.push({ x, z }); s.keep(x, z, R);
    }
    // Whoever comes in over the edge meets the first one first; the one with the officer lies deepest.
    spots.sort((p, q) => far(p, from) - far(q, from)); if (o.last && !core) spots.reverse();
    spots.forEach((p, k) => { const { p: l } = laneAt(p.x, p.z), hard = k === spots.length - 1; grounds.push({ ...p, yaw: atan2(l.x - p.x, l.z - p.z), r: G, kind: hard ? 'hard' : theme.squads[k % theme.squads.length]!, quarter, n: k }); });
  });
  yield;

  const lots: Lot[] = [], pens: (Pt & { yaw: number })[] = [], odds: (Pt & { yaw: number; kind: StructureKind })[] = [], reach = PLACE_SIZE[kind].room;
  // ── Rows: wall to wall on both sides of every lane, gable or eaves to it, as wide as each of them is. ──
  if (core) {
    s.part('rows'); const next = lobes.map(() => 0), full = core.R * core.rows, fits = (b: Box): boolean => {
      const e = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]].map(([r, a]) => by(b, r! * b.hx, a! * b.hz)); if (far(b, n) > full && far(b, mid) > mid.r - 4) return false;
      if (e.some((p) => laneAt(p.x, p.z).edge < 0.05 || contRoadDistance(p.x, p.z) < 0.9 || !inside(ring.line, p.x, p.z)) || toLine(ring.line, b.x, b.z) < Math.max(b.hx, b.hz) + 5) return false;
      return !s.boxes.some((q) => Math.abs(q.x - b.x) < 24 && Math.abs(q.z - b.z) < 24 && touch(q, b, 0.12)) && dry(b.x, b.z, Math.min(b.hx, b.hz));
    };
    for (const l of [...lanes].sort((p, q) => q.half - p.half)) for (const side of [1, -1]) {
      const P = l.points, cum = [0]; for (let i = 1; i < P.length; i++) cum.push(cum[i - 1]! + far(P[i - 1]!, P[i]!)); const L = cum.at(-1)!; let i = 0;
      const on = (m: number): Pt & { nx: number; nz: number } => { while (i > 0 && cum[i]! > m) i--; while (i < P.length - 2 && cum[i + 1]! < m) i++; const p = P[i]!, q = P[i + 1]!, d = cum[i + 1]! - cum[i]! || 1, t = (m - cum[i]!) / d; return { x: p.x + (q.x - p.x) * t, z: p.z + (q.z - p.z) * t, nx: ((q.z - p.z) / d) * side, nz: (-(q.x - p.x) / d) * side }; };
      for (let m = 2; m < L - 2 && lots.length < core.most;) {
        const here = on(m), quarter = lobeAt(lobes, here.x + here.nx * 6, here.z + here.nz * 6), row = quarter < 0 ? undefined : (THEMES[lobes[quarter]!.theme] as Theme).rows; if (!row) { m += 3; continue; }
        // The one whose turn it is; and where he has no room somebody smaller.
        let laid = 0; for (let t = 0; t < 4 && !laid; t++) { const h = row[(next[quarter]! + t) % row.length]!, f = sizeOf(h.kind, h.s ?? 1), c = on(Math.min(L, m + f.hx)), /* On the inside of a bend its corners would be in the lane. */ bow = Math.abs(sin(atan2(on(m).nx, on(m).nz) - atan2(on(Math.min(L, m + f.hx * 2)).nx, on(Math.min(L, m + f.hx * 2)).nz))) * f.hx * 0.5, back = l.half + f.hz + (l.road ? 1.4 : 0.45) + bow + s.dice(0, 0.35), p = { x: c.x + c.nx * back, z: c.z + c.nz * back, yaw: atan2(-c.nx, -c.nz) + s.dice(-0.025, 0.025) }; if (!fits({ ...p, ...f })) continue; lots.push({ h, at: p, near: c, quarter }); s.boxes.push({ ...p, ...f }); next[quarter] = next[quarter]! + t + 1; laid = f.hx * 2; }
        m += laid ? laid + (s.rng() < 0.16 ? 2.2 : s.dice(core.gap[0], core.gap[1])) : 1.2;
      }
      yield;
    }
    // What is left behind the rows: whoever came last built there, and one reaches him between two others.
    s.part('yards'); for (let t = 0; t < 1500 && lots.length < core.most; t++) {
      const inLords = t % 5 === 0, o = inLords ? mid : n, p = round(o, s.rng() * TAU, Math.sqrt(s.rng()) * (inLords ? mid.r : full)), quarter = lobeAt(lobes, p.x, p.z), row = quarter < 0 ? undefined : (THEMES[lobes[quarter]!.theme] as Theme).rows, l = laneAt(p.x, p.z); if (!row) continue;
      const h = row[(next[quarter]! + t) % row.length]!, f = sizeOf(h.kind, h.s ?? 1), yaw = atan2(l.p.x - p.x, l.p.z - p.z) + (t % 3 ? 0 : 1.5708), b = { ...p, yaw, hx: f.hx + 0.25, hz: f.hz + 0.25 }; if (!fits(b)) continue; lots.push({ h, at: { ...p, yaw }, near: l.p, quarter }); s.boxes.push({ ...p, yaw, ...f }); if (t % 300 === 0) yield;
    }
    yield;
  }
  // ── Houses along the lanes, close to one another where there is a neighbour; in a core only what stands in the yards behind the rows. ──
  for (const [quarter, o] of lobes.entries()) {
    s.part(`houses:${quarter}`); const theme: Theme = THEMES[o.theme], count = o.last ? want.middle : want.homes, mine: Pt[] = [];
    // Pens want the most room; round a core they lie outside of it.
    for (let i = 0; i < theme.pens; i++) for (let t = 0; t < 40; t++) { const p = round(o, s.rng() * TAU, Math.sqrt(s.rng()) * o.r * (core ? 1.15 : 0.9)), l = laneAt(p.x, p.z), R = core && core.rows > 0.8 ? 4.6 : 6.6; if (l.d < 8 || (!core && l.d > 26) || (core ? far(p, n) < core.R * core.rows : lobeAt(lobes, p.x, p.z) !== quarter) || !inside(ring.line, p.x, p.z) || contRoadDistance(p.x, p.z) < 8 || !free(p.x, p.z, R) || !dry(p.x, p.z, 6)) continue; pens.push({ ...p, yaw: atan2(l.p.x - p.x, l.p.z - p.z) }); s.keep(p.x, p.z, 6.4); break; }
    for (let i = 0; i < count; i++) {
      const h = theme.homes[i % theme.homes.length]!, r = h.r * (core ? 0.86 : 1); let best: Pt | null = null, least = Infinity, door: Pt = o;
      for (let t = 0; t < 60; t++) {
        const p = round(o, s.rng() * TAU, Math.sqrt(s.rng()) * o.r * (o.last || core ? 0.96 : 0.8)), luck = s.rng(), l = laneAt(p.x, p.z), road = contRoadDistance(p.x, p.z), d = Math.min(l.d, road);
        if ((core ? l.edge < r + 0.3 || road < r + 1.4 : d < r + 1.2) || lobeAt(lobes, p.x, p.z) !== quarter || !inside(ring.line, p.x, p.z) || (core && toLine(ring.line, p.x, p.z) < r + 5)) continue;
        const kin = mine.length ? Math.min(...mine.map((q) => far(q, p))) : 20, cost = Math.max(0, d - r - 2.4) * 1.1 + Math.max(0, kin - 10.5) * 0.7 + luck * 4; if (cost >= least || !free(p.x, p.z, r + (core ? 0.25 : 0.7)) || !dry(p.x, p.z, r)) continue;
        least = cost; best = p; door = l.p;
      }
      if (!best) continue; lots.push({ h, at: best, near: door, quarter }); mine.push(best); s.keep(best.x, best.z, r);
    }
    yield;
  }
  lobes.forEach((o, quarter) => {
    s.part(`odds:${quarter}`); const theme: Theme = THEMES[o.theme]; for (let i = 0, k = 0; i < 70 && k < Math.round(o.r / (core ? 4 : 5)); i++) { const p = round(o, s.rng() * TAU, Math.sqrt(s.rng()) * o.r * 0.92), yaw = s.rng() * TAU; if (laneAt(p.x, p.z).edge < 1.3 || contRoadDistance(p.x, p.z) < 3.4 || lobeAt(lobes, p.x, p.z) !== quarter || !inside(ring.line, p.x, p.z) || !free(p.x, p.z, 1.5) || depthAt(p.x, p.z) > 0.05) continue; odds.push({ ...p, yaw, kind: theme.odds[k % theme.odds.length]! as StructureKind }); s.keep(p.x, p.z, 1.3); k++; }
  });
  // ── Fields, outside, where the ground is still theirs. ──
  s.part('fields'); const fields: (Pt & { yaw: number })[] = [], out = core ? core.R + 10 : reach * 0.8; for (let i = 0; i < 200 && fields.length < want.fields; i++) { const p = round(heart, s.rng() * TAU, out * s.dice(1, 1.45)), yaw = s.rng() * TAU; if (inside(ring.line, p.x, p.z) || toLine(ring.line, p.x, p.z) < 12 || contRoadDistance(p.x, p.z) < 9 || !free(p.x, p.z, 7) || !dry(p.x, p.z, 6)) continue; fields.push({ ...p, yaw }); s.keep(p.x, p.z, 6.6); }
  return { lobes, lanes, grounds, lots, borders, towers, pens, odds, fields };
}
