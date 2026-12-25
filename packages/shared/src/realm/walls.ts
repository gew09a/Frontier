import { atan2, cos, sin, sq as exactSq, tan } from '../exact.ts';
import { hypot } from '../town/shape.ts';
import { FOOTPRINTS, type Structure, type StructureKind } from '../frontier/layout.ts';
import type { Rng } from '../rng.ts';
import { beside, beyondBox, sizeOf, type Box, type Street } from './boxes.ts';
import type { HubDraft } from './draft.ts';
import { dry, unevenness, type Spot } from './ground.ts';
import type { Door } from './hubs.ts';

/**
 * A wall round everything that needs one, the way people build it who have to pay for it: straight from one
 * back yard to the next, in where nobody lives, out where the ground is better, and square across a street
 * where one goes through. Never a ring.
 */
type Kind = NonNullable<HubDraft['wall']>;
/** A corner. `gate`: what runs from here to the next one is a gate. */
interface Corner extends Spot { gate?: boolean }
export interface Wall { pieces: Structure[]; gates: Door[]; /** Its corners, in order. */ line: readonly Spot[]; r: number }

/** Metres behind a house, for a cart and for the camera. */
const YARD = 3.4;
/** Nobody bothers to follow the houses into a gap narrower than this. */
const GAP: Readonly<Record<Kind, number>> = { palisade: 15, stone_wall: 20, fence: 13, hedge: 13 };
const GATES: Readonly<Record<Kind, StructureKind | null>> = { palisade: 'palisade_gate', stone_wall: 'stone_gate', fence: null, hedge: null };
/** Towers stand on corners, and not closer together than this. */
const TOWERS: Readonly<Record<Kind, { kind: StructureKind; apart: number } | null>> = { palisade: { kind: 'watchtower', apart: 30 }, stone_wall: { kind: 'round_tower', apart: 24 }, fence: null, hedge: null };

const cross = (a: Spot, b: Spot, p: Spot): number => (b.x - a.x) * (p.z - a.z) - (b.z - a.z) * (p.x - a.x);
const far = (a: Spot, b: Spot): number => hypot(a.x - b.x, a.z - b.z);
const mod = (i: number, n: number): number => ((i % n) + n) % n;

/** Does somebody stand inside these corners? */
export function within(line: readonly Spot[], p: Spot): boolean {
  let odd = false;
  for (let i = 0, k = line.length - 1; i < line.length; k = i++) { const a = line[i]!, b = line[k]!; if (a.z > p.z !== b.z > p.z && p.x < ((b.x - a.x) * (p.z - a.z)) / (b.z - a.z) + a.x) odd = !odd; }
  return odd;
}
/** Convex, corners in the order in which `cross` is positive inside. */
function hullOf(points: readonly Spot[]): Corner[] {
  const p = [...points].sort((a, b) => a.x - b.x || a.z - b.z), half = (list: readonly Spot[]): Spot[] => {
    const out: Spot[] = [];
    for (const q of list) { while (out.length > 1 && cross(out.at(-2)!, out.at(-1)!, q) <= 0) out.pop(); out.push(q); }
    return out.slice(0, -1);
  };
  return [...half(p), ...half([...p].reverse())].map(({ x, z }) => ({ x, z }));
}

export function enclose(kind: Kind, middle: Spot, boxes: readonly Box[], streets: readonly Street[], open: number, rng: Rng): Wall { for (const job = encloseSteps(kind, middle, boxes, streets, open, rng); ;) { const q = job.next(); if (q.done) return q.value; } }
/** The same in pieces, for whoever has a tick to keep. */
export function* encloseSteps(kind: Kind, middle: Spot, boxes: readonly Box[], streets: readonly Street[], open: number, rng: Rng): Generator<void, Wall, void> {
  const inner = streets.filter((s) => s.inner), outer = streets.filter((s) => !s.inner), points: Spot[] = [];
  for (const b of boxes) for (const [i, k] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) points.push(beside(b, (b.hx + YARD) * i, (b.hz + YARD) * k));
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; points.push({ x: middle.x + sin(a) * (open + 5), z: middle.z + cos(a) * (open + 5) }); }
  for (const s of inner) for (let i = 0; i < s.points.length; i += 3) for (const d of [-1, 1]) points.push({ x: s.points[i]!.x + (s.half + 3) * d, z: s.points[i]!.z }, { x: s.points[i]!.x, z: s.points[i]!.z + (s.half + 3) * d });
  const trodden = outer.flatMap((s) => s.points);
  const wide = boxes.map((o) => ({ o, r: hypot(o.hx, o.hz) }));
  /** May a wall run here? Not through a house, not through a yard, not over the square. */
  const clear = (a: Spot, b: Spot, room = 1.7): boolean => {
    for (let i = 0, n = Math.ceil(far(a, b)); i <= n; i++) {
      const x = a.x + ((b.x - a.x) * i) / n, z = a.z + ((b.z - a.z) * i) / n;
      if (hypot(x - middle.x, z - middle.z) < open + 3 || wide.some(({ o, r }) => exactSq(o.x - x) + exactSq(o.z - z) < exactSq(r + room + 0.01) && beyondBox(o, x, z) < room)) return false;
    }
    return true;
  };

  // ── In where nobody lives ──
  const line = hullOf(points);
  yield;
  for (let i = 0, guard = 0; i < line.length && guard < 400; guard++) {
    if (guard % 4 === 3) yield;
    const a = line[i]!, b = line[(i + 1) % line.length]!, len = far(a, b);
    let best: Spot | null = null, depth = Infinity;
    if (len > GAP[kind]) for (const p of points) {
      const d = cross(a, b, p) / len, along = ((p.x - a.x) * (b.x - a.x) + (p.z - a.z) * (b.z - a.z)) / len;
      if (d > 0.05 && d < depth && along > 0 && along < len && !line.some((q) => q.x === p.x && q.z === p.z)) { best = p; depth = d; }
    }
    const p = best, fits = p && depth < len * 0.62 && far(a, p) > 5 && far(p, b) > 5 && clear(a, p) && clear(p, b)
      // A street that leaves here keeps its piece of wall.
      && !trodden.some((q) => cross(a, p, q) < 0 && cross(p, b, q) < 0 && cross(a, b, q) > 0);
    if (fits) line.splice(i + 1, 0, { x: p.x, z: p.z }); else i++;
  }

  // ── A mason does not turn for a single step ──
  const drop = (i: number, room?: number): boolean => { const n = line.length, a = line[mod(i - 1, n)]!, b = line[(i + 1) % n]!; if (n < 6 || line[i]!.gate || a.gate || !clear(a, b, room)) return false; line.splice(i, 1); return true; };
  const bend = (i: number): number => { const n = line.length, a = line[mod(i - 1, n)]!, b = line[(i + 1) % n]!; return Math.abs(cross(a, b, line[i]!)) / Math.max(0.1, far(a, b)); };
  const tidy = (): void => {
    for (let again = true; again;) {
      again = false;
      for (let i = 0; i < line.length && !again; i++) { const n = line.length, short = far(line[i]!, line[(i + 1) % n]!) < 7; if (bend(i) < 1.6) again = drop(i); else if (short) again = bend(i) < bend((i + 1) % n) ? drop(i) || drop((i + 1) % n) : drop((i + 1) % n) || drop(i); }
    }
  };
  yield; tidy(); yield;

  // ── Out to better ground ──
  for (let i = 0; i < line.length; i++) {
    const n = line.length, v = line[i]!, a = line[mod(i - 1, n)]!, b = line[(i + 1) % n]!, la = far(a, v), lb = far(v, b), ox = (v.x - a.x) / la - (b.x - v.x) / lb, oz = (v.z - a.z) / la - (b.z - v.z) / lb, l = hypot(ox, oz);
    if (l < 0.25 || cross(a, v, b) <= 0) continue;
    let best = v, worst = Infinity;
    for (let k = 0; k <= 6; k += 1.5) {
      const p = { x: v.x + (ox / l) * k, z: v.z + (oz / l) * k }, w = unevenness(p.x, p.z, 3) * 2 + (dry(p.x, p.z) ? 0 : 20) + Math.abs(k - 1.5) * 0.3 + rng() * 1.4;
      if (w < worst) { best = p; worst = w; }
    }
    // By the river the wall stops short of the bank.
    for (let k = 1; k <= 12 && !dry(best.x, best.z); k++) { const p = { x: v.x - (ox / l) * k, z: v.z - (oz / l) * k }; if (!clear(a, p) || !clear(p, b)) break; best = p; }
    line[i] = { x: best.x, z: best.z };
  }

  // ── Square across the streets ──
  const gateKind = GATES[kind], g = gateKind ? FOOTPRINTS[gateKind] : null, half = g?.k === 'gate' ? g.hx : 3.2, gates: Door[] = [];
  yield;
  for (const s of outer) for (let k = 1; k < s.points.length; k++) {
    if (k % 24 === 0) yield;
    const p = s.points[k - 1]!, q = s.points[k]!;
    for (let i = 0; i < line.length; i++) {
      const a = line[i]!, b = line[(i + 1) % line.length]!, sp = cross(a, b, p), sq = cross(a, b, q);
      if (a.gate || sp * sq > 0 || sp === sq) continue;
      const t = sp / (sp - sq), c = { x: p.x + (q.x - p.x) * t, z: p.z + (q.z - p.z) * t }, len = far(a, b), ux = (b.x - a.x) / len, uz = (b.z - a.z) / len, at = (c.x - a.x) * ux + (c.z - a.z) * uz;
      if (at < 0 || at > len || gates.some((o) => far(o, c) < 14)) continue;
      const w = far(p, q) || 1, turn = -(q.z - p.z) * ux + (q.x - p.x) * uz > 0 ? 1 : -1;
      let tx = (-(q.z - p.z) / w) * turn, tz = ((q.x - p.x) / w) * turn;
      // A street that leaves at a slant: half way between the two, or the wall would have to fold.
      if (tx * ux + tz * uz < 0.8) { tx += ux; tz += uz; const m = hypot(tx, tz); tx /= m; tz /= m; }
      const from: Corner = { x: c.x - tx * half, z: c.z - tz * half, gate: true }, to: Corner = { x: c.x + tx * half, z: c.z + tz * half };
      line.splice(i + 1, 0, from, to);
      gates.push({ ...c, yaw: atan2(tz, -tx) });
      // Corners right beside the gate would only be stubs, and behind it the wall would fold.
      if (at < half + 5) drop(line.indexOf(a), at < half ? 0.4 : undefined);
      if (at > len - half - 5) drop(line.indexOf(b), at > len - half ? 0.4 : undefined);
      break;
    }
  }
  yield; tidy(); yield;

  // ── Built ──
  const pieces: Structure[] = [], add = (k: StructureKind, x: number, z: number, yaw: number, s = 1): void => { pieces.push({ kind: k, x, z, yaw, s, seed: Math.floor(rng() * 1e9) }); }, { hx, hz } = sizeOf(kind), n = line.length;
  const turnAt = (i: number): number => { const a = line[mod(i - 1, n)]!, v = line[mod(i, n)]!, b = line[mod(i + 1, n)]!; return atan2(cross(a, v, b), (v.x - a.x) * (b.x - v.x) + (v.z - a.z) * (b.z - v.z)); };
  if (gateKind) for (const o of gates) if (dry(o.x, o.z)) add(gateKind, o.x, o.z, o.yaw);
  for (let i = 0; i < n; i++) {
    const a = line[i]!, b = line[(i + 1) % n]!, len = far(a, b), ux = (b.x - a.x) / len, uz = (b.z - a.z) / len, over = (t: number): number => Math.min(1, hz * tan(Math.min(1.2, Math.abs(t) / 2)));
    if (a.gate || len < 0.5) continue;
    // A little longer at both ends, so that no light falls through the corners.
    const from = -over(turnAt(i)), run = len + over(turnAt(i + 1)) - from, m = Math.max(1, Math.round(run / (hx * 2)));
    yield;
    for (let k = 0; k < m; k++) {
      const l = from + (run * (k + 0.5)) / m, x = a.x + ux * l, z = a.z + uz * l, yaw = atan2(uz, -ux), s = run / m / (hx * 2);
      // Nobody builds a fence into the river, or across a street that has its gate next door.
      if (dry(x, z) && !trodden.some((p) => beyondBox({ x, z, hx: hx * s, hz, yaw }, p.x, p.z) < 0.5)) add(kind, x, z, yaw, s);
    }
  }
  const tower = TOWERS[kind], stand: Spot[] = [];
  if (tower) for (const { i } of line.map((_, i) => ({ i, t: turnAt(i) })).filter(({ t }) => t > 0.45).sort((a, b) => b.t - a.t)) {
    const v = line[i]!;
    if (dry(v.x, v.z) && !stand.some((o) => far(o, v) < tower.apart) && !gates.some((o) => far(o, v) < 9)) { stand.push(v); add(tower.kind, v.x, v.z, atan2(middle.x - v.x, middle.z - v.z)); }
  }
  return { pieces, gates, line, r: Math.max(...line.map((v) => far(v, middle))) + 1 };
}
