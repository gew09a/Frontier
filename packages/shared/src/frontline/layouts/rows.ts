import { atan2, cos, sin } from '../../exact.ts';
import type { Box } from '../../realm/boxes.ts';
import { sizeOf, touch } from '../../realm/boxes.ts';
import { depthAt, unevenness } from '../../realm/ground.ts';
import { inside } from '../../war/layoutGround.ts';
import { THEMES, type Core, type Lobe, type Theme } from '../places/grounds.ts';
import { GREAT, HIDE } from '../places/kinds.ts';
import type { Home } from '../places/types.ts';
import { FRONT_PLAN } from '../plan.ts';
import { by, far, type Desk, type Pt, type Ring } from './desk.ts';
import { lobeAt, toLine, type Lane, type Nearest } from './lanes.ts';

/** Metres to the next lane or to the wall, for every metre of a place: drawn once, then only read. Asking each lane for every corner of every house took ten times as long. */
class Floor {
  readonly #a: Float32Array; readonly #n: number;
  constructor(readonly o: Pt, readonly W: number) { this.#n = 2 * W + 2; this.#a = new Float32Array(this.#n * this.#n).fill(FAR); }
  line(points: readonly Pt[], half: number, closed = false): void {
    const n = this.#n, a = this.#a, m = half + FAR; for (let i = closed ? 0 : 1; i < points.length; i++) {
      const p = points[(i || points.length) - 1]!, q = points[i]!, px = p.x - this.o.x + this.W, pz = p.z - this.o.z + this.W, dx = q.x - p.x, dz = q.z - p.z, l = dx * dx + dz * dz || 1, x1 = Math.min(n - 1, Math.floor(Math.max(px, px + dx) + m)), z1 = Math.min(n - 1, Math.floor(Math.max(pz, pz + dz) + m));
      for (let z = Math.max(0, Math.ceil(Math.min(pz, pz + dz) - m)); z <= z1; z++) for (let x = Math.max(0, Math.ceil(Math.min(px, px + dx) - m)); x <= x1; x++) { const t = Math.max(0, Math.min(1, ((x - px) * dx + (z - pz) * dz) / l)), ex = px + dx * t - x, ez = pz + dz * t - z, d = Math.sqrt(ex * ex + ez * ez) - half; if (d < a[z * n + x]!) a[z * n + x] = d; }
    }
  }
  at(x: number, z: number): number { const n = this.#n, a = this.#a, u = x - this.o.x + this.W, v = z - this.o.z + this.W, i = Math.floor(u), k = Math.floor(v); if (i < 0 || k < 0 || i > n - 2 || k > n - 2) return -1; const s = u - i, t = v - k, j = k * n + i; return (a[j]! * (1 - s) + a[j + 1]! * s) * (1 - t) + (a[j + n]! * (1 - s) + a[j + n + 1]! * s) * t; }
}
/** Further than this from a lane is simply far. */
const FAR = 12;
/** What stands already, by squares of twelve metres. */
class Stood {
  readonly #c = new Map<number, Box[]>();
  constructor(boxes: readonly Box[]) { for (const b of boxes) this.add(b); }
  #each(b: Box, f: (key: number) => boolean): boolean { const r = Math.sqrt(b.hx * b.hx + b.hz * b.hz) + 0.2; for (let i = Math.floor((b.x - r) / 12); i <= Math.floor((b.x + r) / 12); i++) for (let k = Math.floor((b.z - r) / 12); k <= Math.floor((b.z + r) / 12); k++) if (f(i * 8192 + k)) return true; return false; }
  add(b: Box): void { this.#each(b, (k) => { const c = this.#c.get(k); if (c) c.push(b); else this.#c.set(k, [b]); return false; }); }
  hits(b: Box, gap: number): boolean { return this.#each(b, (k) => (this.#c.get(k) ?? []).some((q) => touch(q, b, gap))); }
}

export interface Lot { readonly h: Home; /** With the way it looks, where a row has settled that. */ readonly at: Pt & { readonly yaw?: number }; readonly near: Pt; readonly quarter: number }
const RIM = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]] as const, /** Of the lane round the wall, which nobody may build in. */ BEHIND = 6;
/** The halls of the clans, on both sides of the seat of whoever commands: they are the largest there are, and so they come before anybody looks for a place to stand. */
export function halls(s: Desk, seat: Lobe, line: readonly Pt[]): Lot[] {
  const out: Lot[] = [], to = atan2(s.node.captain.x - seat.x, s.node.captain.z - seat.z), f = sizeOf(GREAT.kind), d = seat.r * 0.5 + 1.9 + f.hx;
  for (const e of [1, -1]) for (const a of [1.5, 1.25, 1.75, 1, 2, 2.3, 2.6]) {
    const p = by({ ...seat, yaw: to + e * a }, 0, d), yaw = to + e * a + Math.PI / 2, b = { ...p, yaw, ...f }; if (RIM.some(([r, z]) => { const q = by(b, r * f.hx, z * f.hz); return !inside(line, q.x, q.z) || toLine(line, q.x, q.z) < 2.5 || depthAt(q.x, q.z) > 0.05; }) || s.boxes.some((q) => touch(q, b, 0.4))) continue;
    out.push({ h: GREAT, at: { ...p, yaw }, near: by({ ...seat, yaw: to + e * a }, 0, seat.r * 0.5), quarter: -1 }); s.boxes.push(b); break;
  }
  return out;
}
/**
 * Houses of a place that is built close together: wall to wall on both sides of every lane, gable or eaves to it, as wide as each of them is, and behind those
 * whatever still fits. Where the one whose turn it is has no room somebody smaller moves in: a gap in a row is there because nobody at all could live in it.
 */
export function* rows(s: Desk, core: Core, lobes: readonly Lobe[], lanes: readonly Lane[], ring: Ring, laneAt: Nearest): Generator<void, Lot[]> {
  const n = s.node, mid = lobes.at(-1)!, full = core.R * core.rows, lots: Lot[] = [], next = lobes.map(() => 0), floor = new Floor(n, Math.ceil(core.R + 45)), stood = new Stood(s.boxes);
  for (const l of lanes) floor.line(l.points, l.half + (l.road ? 1.1 : 0.2)); floor.line(ring.line, BEHIND, true);
  // The roads as far as anybody builds, not only as far as they are lanes of its core.
  for (const w of FRONT_PLAN.ways) if (w.a === n.id || w.b === n.id) { const l = w.points.map(([x, z]) => ({ x, z })).filter((p) => far(p, n) > core.R && far(p, n) < core.R + 45); if (l.length > 1) floor.line(l, 3.8); } yield;
  const fits = (b: Box, gap: number): boolean => {
    if (floor.at(b.x, b.z) < Math.min(b.hx, b.hz) || (far(b, n) > full && far(b, mid) > mid.r - 4) || !inside(ring.line, b.x, b.z)) return false;
    for (const [r, a] of RIM) { const p = by(b, r * b.hx, a * b.hz); if (floor.at(p.x, p.z) < 0) return false; }
    return !stood.hits(b, gap) && depthAt(b.x, b.z) < 0.1 && unevenness(b.x, b.z, Math.min(b.hx, b.hz)) < Math.min(b.hx, b.hz) * 0.7;
  };
  const shape = (h: Home): { hx: number; hz: number } => sizeOf(h.kind, h.s ?? 1);
  const themed = (quarter: number): readonly Home[] | undefined => (quarter < 0 ? undefined : (THEMES[lobes[quarter]!.theme] as Theme).rows), settle = (h: Home, p: Pt & { yaw: number }, near: Pt, quarter: number): void => { const b = { ...p, ...sizeOf(h.kind, h.s ?? 1) }; lots.push({ h, at: p, near, quarter }); s.boxes.push(b); stood.add(b); };
  const kinds = lobes.map((_, i) => { const r = themed(i) ?? []; return [...new Set(r)].sort((a, b) => shape(b).hx - shape(a).hx); });
  for (const l of [...lanes].sort((p, q) => q.half - p.half)) for (const side of [1, -1]) {
    s.part(`row:${lanes.indexOf(l)}:${side}`); const P = l.points, cum = [0]; for (let i = 1; i < P.length; i++) cum.push(cum[i - 1]! + far(P[i - 1]!, P[i]!)); const L = cum.at(-1)!; let i = 0;
    const on = (m: number): Pt & { nx: number; nz: number } => { while (i > 0 && cum[i]! > m) i--; while (i < P.length - 2 && cum[i + 1]! < m) i++; const p = P[i]!, q = P[i + 1]!, d = cum[i + 1]! - cum[i]! || 1, t = (m - cum[i]!) / d; return { x: p.x + (q.x - p.x) * t, z: p.z + (q.z - p.z) * t, nx: ((q.z - p.z) / d) * side, nz: (-(q.x - p.x) / d) * side }; };
    for (let m = 0.5; m < L - 2 && lots.length < core.most;) {
      const here = on(m), quarter = lobeAt(lobes, here.x + here.nx * 6, here.z + here.nz * 6, true), row = themed(quarter); if (!row) { m += 2; continue; }
      const turn = row[next[quarter]! % row.length]!; let laid = 0; for (const h of [turn, ...kinds[quarter]!]) {
        const f = shape(h), c = on(Math.min(L, m + f.hx)), e = on(Math.min(L, m + f.hx * 2)), /* On the inside of a bend its corners would be in the lane. */ bow = Math.abs(sin(atan2(here.nx, here.nz) - atan2(e.nx, e.nz))) * f.hx * 0.5;
        const back = l.half + f.hz + (l.road ? 1.25 : 0.4) + bow, p = { x: c.x + c.nx * back, z: c.z + c.nz * back, yaw: atan2(-c.nx, -c.nz) + s.dice(-0.02, 0.02) }; if (!fits({ ...p, ...f }, 0.1)) continue; settle(h, p, c, quarter); if (h === turn) next[quarter]!++; laid = f.hx * 2; break;
      }
      m += laid ? laid + (s.rng() < 0.1 ? 1.9 : s.dice(core.gap[0], core.gap[1])) : 0.8;
    }
    yield;
  }
  // Behind the rows: whoever came last built there, whoever has a turn, then small houses, then hides over a hole in the ground; one reaches him between two others.
  s.part('yards'); for (const k of [0, 1, 2]) for (let z = -full; z <= full; z += 1.6) {
    for (let x = -full; x <= full && lots.length < core.most; x += 1.6) {
      const p = { x: n.x + x + (k % 2 ? 0.8 : 0), z: n.z + z }, deep = floor.at(p.x, p.z); if (deep < 2.4 || far(p, n) > full) continue; const quarter = lobeAt(lobes, p.x, p.z, true), own = kinds[quarter]; if (!own?.length) continue;
      const h = k === 2 ? HIDE : own[k ? own.length - 1 : lots.length % own.length]!, f = shape(h), gap = core.gap[0] + 0.35; if (deep < Math.min(f.hx, f.hz) + 0.3 || stood.hits({ ...p, yaw: 0, hx: 1.6, hz: 1.6 }, 0)) continue;
      const l = laneAt(p.x, p.z), yaw = atan2(l.p.x - p.x, l.p.z - p.z); for (const a of [0, Math.PI / 2]) if (fits({ ...p, yaw: yaw + a, ...f }, gap)) { settle(h, { ...p, yaw: yaw + a }, l.p, quarter); break; }
    }
    if (Math.round(z / 1.6) % 16 === 0) yield;
  }
  return lots;
}
