import { atan2, cos, hypot, sin } from '../../exact.ts';
import { contHeight, contRoadDistance } from '../../continent/index.ts';
import { FOOTPRINTS, type Structure, type StructureKind } from '../../frontier/layout.ts';
import { beyondBox, sizeOf, touch, type Box } from '../../realm/boxes.ts';
import { depthAt, unevenness } from '../../realm/ground.ts';
import { hashString, mulberry32 } from '../../rng.ts';
import { inside } from '../../war/layoutGround.ts';
import { QUARTERS, outline, type GroundKind, type SquadMan } from '../places/grounds.ts';
import { placeOf, type Ready } from '../places/types.ts';
import { STEPPED, stairOf } from '../stepped.ts';
import { LAMP } from '../tales/shore/nodes.ts';
import type { NodeDef, PlotKind, Spot } from '../types.ts';
import type { HomeStage } from '../refuge/homes.ts';
import type { FrontExtra, FrontFoe, FrontPerson, FrontPost, FrontThing } from './types.ts';

/**
 * Where a node is laid out: everything it will ever have, once, each piece with the word when it is there. So a tent stands where it stood
 * whatever else has come since, and whoever looks sees only the new things rise. All spots are metres on the land.
 */
export interface View {
  readonly ours: boolean; readonly growth: 0 | 1 | 2 | 3; readonly peace: boolean; readonly flag: 'us' | 'them' | 'none';
  /** Of a plot: 0 nothing, 1 a heap of timber, 2 a frame, 3 the house. */ readonly plots: Readonly<Record<PlotKind, 0 | 1 | 2 | 3>>;
  /** Eighths of the wall that stand. */ readonly wall: number; readonly fallen: ReadonlySet<number>; readonly dead: boolean;
  /** Quarters loaded, or null. */ readonly load: number | null;
  /** How much of it burns: 1 their captain is down, 2 a banner of ours stands in it, 3 we have it. */ readonly fire: 0 | 1 | 2 | 3;
  /** Parts of a war camp that have been pitched. */ readonly parts: number;
  /** While it is theirs: how awake (places/types.ts). */ readonly ready: Ready;
  /** Of a town: stages that are ours, and what there has been seen to (places/streets.ts). */ readonly won: number; readonly done: ReadonlySet<string>;
  /** Of the camp at the portal: how far each house of those who have fled is (refuge/homes.ts); else empty. */ readonly homes: readonly HomeStage[];
}
/** False: not there. A kind: this stands there instead, on the same ground. */
export type When = (v: View) => boolean | StructureKind;
type Asked<T> = { readonly it: T; readonly when: When };
export interface Pt { readonly x: number; readonly z: number }

/** Where a squad of theirs is when nobody disturbs it: as many places as may ever be wanted, the first ones first. */
export interface SquadGround extends Spot { /** -1: outside, in the camp of that number. */ readonly quarter: number; readonly camp?: number; readonly n: number; readonly r: number; readonly kind: GroundKind; readonly slots: readonly SquadMan[]; readonly way?: readonly Pt[]; readonly door: Pt }
export interface Desk {
  readonly node: NodeDef; readonly rng: () => number;
  readonly items: Asked<Structure>[]; readonly things: Asked<FrontThing>[]; readonly people: Asked<FrontPerson>[]; readonly posts: Asked<FrontPost>[]; readonly foes: Asked<FrontFoe>[]; readonly extras: Asked<FrontExtra>[];
  readonly clears: Asked<{ x: number; z: number; r: number }>[]; readonly yards: Asked<{ x: number; z: number; r: number; grade: number }>[];
  /** Grounds of the squads of theirs, quarter by quarter (quarters.ts). */ readonly squads: SquadGround[];
  readonly boxes: Box[]; /** Of a town: a clear spot in each of its stages (streets.ts). */ readonly stages: Spot[];
  /** From here on the dice are those of this name: what comes before does not change them. */
  part(name: string): void;
  dice(a: number, b: number): number;
  keep(x: number, z: number, hx: number, hz?: number, yaw?: number): void;
  /** Exactly here. */
  set(kind: StructureKind, at: Pt, yaw: number, when: When, s?: number): Structure;
  /** Here if the land allows it: dry, off the road, not in something else. */
  put(kind: StructureKind, at: Pt, yaw: number, when: When, s?: number): Structure | null;
  /** The nearest level ground of this size to `near`, and nobody else's; it is kept. `in`: all of it inside this line, `out`: all outside. */
  room(near: Pt, r: number, o?: { within?: number; from?: number; in?: readonly Pt[] | null; out?: readonly Pt[] | null; steep?: number }): Pt | null;
}
export const by = (o: Pt & { yaw?: number }, right: number, ahead: number): Pt => { const c = cos(o.yaw ?? 0), s = sin(o.yaw ?? 0); return { x: o.x + c * right + s * ahead, z: o.z - s * right + c * ahead }; };
export const round = (o: Pt, a: number, d: number): Pt => ({ x: o.x + sin(a) * d, z: o.z + cos(a) * d });
export const far = (a: Pt, b: Pt): number => hypot(a.x - b.x, a.z - b.z);
export const spot = (p: Pt, yaw = 0): Spot => ({ x: p.x, z: p.z, yaw });
/** Not worth measuring otherwise: no corner of it is within `r` of there. */
const close = (b: Box, x: number, z: number, r: number): boolean => { const m = b.hx + b.hz + r * 1.45; return Math.abs(b.x - x) < m && Math.abs(b.z - z) < m; };
const cm = (v: number): number => Math.round(v * 100) / 100, GOLDEN = 2.399963;

export function desk(node: NodeDef, name: string): Desk {
  let cur = mulberry32(hashString(`${node.seed}:${name}`)); const rng = (): number => cur(), boxes: Box[] = [];
  const self: Desk = {
    node, rng, boxes, items: [], things: [], people: [], posts: [], foes: [], extras: [], clears: [], yards: [], stages: [], squads: [],
    part(p) { cur = mulberry32(hashString(`${node.seed}:${name}:${p}`)); },
    dice: (a, b) => a + (b - a) * rng(),
    keep(x, z, hx, hz = hx, yaw = 0) { boxes.push({ x, z, hx, hz, yaw }); },
    set(kind, at, yaw, when, s = 1) { const it: Structure = { kind, x: cm(at.x), z: cm(at.z), yaw, s, seed: Math.floor(rng() * 1e9) }; self.items.push({ it, when }); return it; },
    put(kind, at, yaw, when, s = 1) {
      const f = sizeOf(kind, s), b: Box = { x: at.x, z: at.z, yaw, ...f }, big = Math.max(f.hx, f.hz), seed = rng();
      if (depthAt(at.x, at.z) > 0.25 || contRoadDistance(at.x, at.z) < Math.min(f.hx, f.hz) + 0.5 || unevenness(at.x, at.z, Math.max(1.4, big)) > 1 + big * 0.45 || (FOOTPRINTS[kind].k !== 'none' && boxes.some((q) => close(q, at.x, at.z, big + 0.3) && touch(q, b, 0.3)))) return null;
      // What is long may stand clear of a road with its middle and lie in it with one end.
      if (FOOTPRINTS[kind].k !== 'none' && big > 1.5 && contRoadDistance(at.x, at.z) < big + 1.2 && [-1, 0, 1].some((e) => [-1, 1].some((k) => { const p = by(b, e * f.hx, k * f.hz); return contRoadDistance(p.x, p.z) < 0.9; }))) return null;
      const it: Structure = { kind, x: cm(at.x), z: cm(at.z), yaw, s, seed: Math.floor(seed * 1e9) }; self.items.push({ it, when }); if (FOOTPRINTS[kind].k !== 'none') boxes.push(b); return it;
    },
    room(near, r, o = {}) {
      const within = o.within ?? node.r, from = o.from ?? 0, n = 150, steep = [o.steep ?? 0.2, 0.34, 0.5], about = boxes.filter((b) => close(b, near.x, near.z, within + r + 0.6)), level: { x: number; z: number; u: number }[] = [];
      const take = ({ x, z }: Pt): Pt => { boxes.push({ x, z, hx: r, hz: r, yaw: 0 }); return { x, z }; };
      // What is cheap to ask comes first. Whoever finds nothing level enough makes do with the first that is a little steeper.
      for (let i = 0; i < n; i++) {
        const d = from + (within - from) * Math.sqrt(i / n), a = i * GOLDEN, x = near.x + sin(a) * d, z = near.z + cos(a) * d;
        if (about.some((b) => close(b, x, z, r + 0.6) && beyondBox(b, x, z) < r + 0.6) || contRoadDistance(x, z) < r * 0.86 || depthAt(x, z) > 0.1) continue;
        const rim = Array.from({ length: 8 }, (_, k): Pt => ({ x: x + sin(k * 0.7854) * r, z: z + cos(k * 0.7854) * r }));
        if ((o.in && rim.some((q) => !inside(o.in!, q.x, q.z))) || (o.out && rim.some((q) => inside(o.out!, q.x, q.z))) || rim.some((q) => depthAt(q.x, q.z) > 0.15)) continue;
        const u = unevenness(x, z, r); if (u <= r * 2 * steep[0]!) return take({ x, z }); level.push({ x, z, u });
      }
      for (const k of steep.slice(1)) { const q = level.find(({ u }) => u <= r * 2 * k); if (q) return take(q); }
      return null;
    },
  };
  return self;
}

// ── The line of a wall ──────────────────────────────────────────────────────────
export interface Crossing extends Spot { /** Which edge it is in, and how far along. */ edge: number; t: number }
export interface Ring { readonly line: readonly Pt[]; readonly gates: readonly Crossing[]; readonly pieces: readonly (Spot & { s: number; /** 0 to 1: the nearer to a gate, the earlier it is built. */ rank: number })[]; readonly mid: Pt }
/** A gate looks down its road and not along with its wall, as far as it can be turned in it: else a wagon that comes at a slant takes a post with it. */
function facingRoad(p: Pt, wall: number): number { let best = wall, least = Infinity; for (let k = -8; k <= 8; k++) { const a = wall + k * 0.1, q = [4, 7].reduce((m, d) => m + Math.max(-1.6, contRoadDistance(p.x + sin(a) * d, p.z + cos(a) * d)) + Math.max(-1.6, contRoadDistance(p.x - sin(a) * d, p.z - cos(a) * d)), 0) + Math.abs(k) * 0.02; if (q < least) { least = q; best = a; } } return best; }
export const isTown = (n: NodeDef): boolean => placeOf(n) === 'town';
/** Behind whoever has the main settlement: there their temple stands (stepped.ts), its stair comes down to his back, and the wall goes round it. */
const TEMPLE = STEPPED.vhar_temple!, BACK_M = 13.5;
export const keepAt = (n: NodeDef): Spot => { const p = by(n.captain, 0, -BACK_M - stairOf(TEMPLE).foot); return { ...p, yaw: n.captain.yaw }; };
/** What of its ground nobody else may have: the mountain, and the stair before it. */
export const keepBoxes = (n: NodeDef): Box[] => { const k = keepAt(n), m = by(k, 0, TEMPLE.back), foot = stairOf(TEMPLE).foot, from = TEMPLE.back + TEMPLE.foot[1], q = by(k, 0, (from + foot) / 2); return [{ ...m, yaw: k.yaw, hx: TEMPLE.foot[0] + 1.5, hz: TEMPLE.foot[1] + 1.5 }, { ...q, yaw: k.yaw, hx: TEMPLE.curb + 3.4, hz: (foot - from) / 2 + 1.5 }]; };
/** Where a road goes through an outline the wall stands across it, so that a gate has room for it: the piece there is turned square to the road, and corners too near to it go. */
function squared(line: readonly Pt[]): Pt[] {
  const H = 9, CLEAR = 13, at: { edge: number; t: number; a: Pt; b: Pt }[] = [];
  line.forEach((p, edge) => {
    const q = line[(edge + 1) % line.length]!, L = far(p, q), dx = (q.x - p.x) / L, dz = (q.z - p.z) / L; let from = -1, best = 0, deep = Infinity;
    for (let t = 0; t <= L + 0.5; t += 0.5) {
      const r = contRoadDistance(p.x + dx * t, p.z + dz * t); if (r < 0.5 && t <= L) { if (from < 0) from = t; if (r < deep) { deep = r; best = t; } continue; } if (from < 0) continue;
      const o = { x: p.x + dx * best, z: p.z + dz * best }; from = -1; deep = Infinity; if (at.some((k) => far({ x: (k.a.x + k.b.x) / 2, z: (k.a.z + k.b.z) / 2 }, o) < H * 2 + 4)) continue;
      // Which way the road runs there: to its nearest point a little way out, from its nearest point a little way in.
      const side = (sign: number): Pt => { let m = o, least = Infinity; for (let i = -11; i <= 11; i++) { const a = atan2(dz * sign, -dx * sign) + i * 0.13, k = round(o, a, 9), w = contRoadDistance(k.x, k.z) + Math.abs(i) * 0.01; if (w < least) { least = w; m = k; } } return m; }, u = side(1), v = side(-1), l = far(u, v) || 1; let nx = (u.z - v.z) / l, nz = -(u.x - v.x) / l; if (nx * dx + nz * dz < 0) { nx = -nx; nz = -nz; }
      // Never turned so far that it lies along the wall it is part of.
      if (nx * dx + nz * dz < 0.35) continue; at.push({ edge, t: best, a: { x: o.x - nx * H, z: o.z - nz * H }, b: { x: o.x + nx * H, z: o.z + nz * H } });
    }
  });
  const out: Pt[] = []; line.forEach((p, edge) => { const room = 'fixed' in p ? 6 : CLEAR; if (!at.some((k) => far(k.a, p) < room || far(k.b, p) < room)) out.push(p); for (const k of at.filter((q) => q.edge === edge).sort((q, r) => q.t - r.t)) out.push(k.a, k.b); }); return out;
}
/** What the wall at the portal takes in besides: metres to the right of whoever comes out of it and goes to the banner, and ahead of him. Not the same on both sides: on the one the sea slopes away, on the other the road comes in, and two roads part just outside the gate there: were the wall further out a wagon on the one would scrape along the post of the other. */
const AROUND: readonly (readonly [right: number, ahead: number])[] = [[-22, -17], [-40, -5], [-44, 12], [-41, 33], [20, -19], [32, -12]];
/** Round its level ground where the map has drawn some, else round everything that has a fixed place, a few steps outside of it, with a gate where a road comes through. `half`: of a piece; `gate`: of the gate. */
export function ringOf(n: NodeDef, half = 2.5, gate = 3.7, /** At the portal: without what the wall takes in round it. The camp in the middle is laid out within that. */ inner = false): Ring {
  const pts: Pt[] = [], add = (o: Pt & { yaw?: number }, hx: number, hz: number): void => { for (const a of [-1, 1]) for (const b of [-1, 1]) pts.push(by(o, a * (hx + 4.5), b * (hz + 4.5))); };
  add(n.yard, 12, 8); add(n.banner, 9, 9); add({ ...by(n.captain, 0, -2), yaw: n.captain.yaw }, 8, 9); if (isTown(n)) add(keepAt(n), TEMPLE.foot[0], -TEMPLE.back + TEMPLE.foot[1]); for (const p of n.plots) add(p, p.w / 2, p.d / 2);
  // Where our people come out the wall goes round the portal as well, and round the houses and tents they put up on both sides of the way from there to the banner (the owner, 2 January; refuge.ts).
  if (n.landmark.kind === 'portal' && !inner) { const p = n.landmark; add({ x: p.x, z: p.z, yaw: atan2(n.banner.x - p.x, n.banner.z - p.z) }, 9, 9); for (const [right, ahead] of AROUND) add({ ...by({ x: p.x, z: p.z, yaw: atan2(n.banner.x - p.x, n.banner.z - p.z) }, right, ahead) }, 0, 0); }
  const drawn = outline(n); if (drawn.length && isTown(n)) { const [m] = keepBoxes(n); for (const a of [-1, 1]) for (const b of [-1, 1]) drawn.push({ ...by(m!, a * (m!.hx + 5), b * (m!.hz + 5)), fixed: true }); }
  const mid = drawn.length ? { x: n.x, z: n.z } : { x: pts.reduce((s, p) => s + p.x, 0) / pts.length, z: pts.reduce((s, p) => s + p.z, 0) / pts.length };
  // What of it lies in water, or far down a slope, comes in.
  const h0 = contHeight(n.banner.x, n.banner.z), safe = (drawn.length ? drawn : pts).map((p) => { let k = 1; while (k > 0.45 && (depthAt(mid.x + (p.x - mid.x) * k, mid.z + (p.z - mid.z) * k) > 0.2 || (!drawn.length && Math.abs(contHeight(mid.x + (p.x - mid.x) * k, mid.z + (p.z - mid.z) * k) - h0) > 7))) k -= 0.06; return { ...('fixed' in p && k === 1 ? { fixed: true } : {}), x: mid.x + (p.x - mid.x) * k, z: mid.z + (p.z - mid.z) * k }; }); if (!drawn.length) safe.sort((a, b) => a.x - b.x || a.z - b.z);
  const cross = (o: Pt, a: Pt, b: Pt): number => (a.x - o.x) * (b.z - o.z) - (a.z - o.z) * (b.x - o.x), half_ = (l: readonly Pt[]): Pt[] => { const out: Pt[] = []; for (const p of l) { while (out.length > 1 && cross(out[out.length - 2]!, out[out.length - 1]!, p) <= 0) out.pop(); out.push(p); } out.pop(); return out; };
  // Round a place that is built close together the wall goes the shortest way.
  const tight = drawn.length > 0 && QUARTERS[placeOf(n)].core !== undefined, sorted = tight ? [...safe].sort((a, b) => a.x - b.x || a.z - b.z) : safe; let line = drawn.length && !tight ? safe : [...half_(sorted), ...half_([...sorted].reverse())];
  // Corners close together become one.
  for (let i = 0; i < line.length && line.length > 4;) { const a = line[i]!, b = line[(i + 1) % line.length]!; if (far(a, b) < 13) { const m = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }; line = line.filter((_, k) => k !== (i + 1) % line.length).map((p) => (p === a ? m : p)); i = 0; } else i++; }
  if (drawn.length) line = squared(line);
  // A road that comes at a slant lies along the wall for a while: there the wall stands in its verge, and one goes through the gate. Only where a road has no gate of its own does it stay open.
  // At the portal one goes down to the shore every day, where no road leads: the wall has a gate where the way to the lamp there crosses it. It is the last of them all, so that those on the roads keep their numbers.
  const gates: Crossing[] = [], pieces: (Spot & { s: number; rank: number })[] = [], from_ = n.landmark.kind === 'portal' ? LAMP : null; let way: Crossing | null = null;
  line.forEach((a, edge) => {
    const b = line[(edge + 1) % line.length]!, L = far(a, b), dx = (b.x - a.x) / L, dz = (b.z - a.z) / L; let nx = dz, nz = -dx; if (nx * ((a.x + b.x) / 2 - mid.x) + nz * ((a.z + b.z) / 2 - mid.z) < 0) { nx = -nx; nz = -nz; }
    const yaw = atan2(nx, nz), on: [number, number][] = [];
    const deep: number[] = []; for (let t = 0; t <= L; t += 0.5) { const r = contRoadDistance(a.x + dx * t, a.z + dz * t); if (r >= 0.5) continue; const l = on[on.length - 1]; if (l && t - l[1] < 1.5) { l[1] = t; if (r < deep[on.length - 1]!) { deep[on.length - 1] = r; l[0] = t; } } else { on.push([t, t]); deep.push(r); } }
    // On the road, wherever that comes through, at a corner as well: the wall makes room, not the gate.
    const wanted = on.map(([p]) => p).filter((t, i, l) => i === 0 || t - l[i - 1]! > gate * 2 + 1);
    // Two gates side by side are one too many; and where there is none after all the wall goes on.
    const doors = wanted.filter((t) => { const p = { x: a.x + dx * t, z: a.z + dz * t }; if (gates.some((g) => far(g, p) < gate * 2 + 1)) return false; gates.push({ ...p, yaw: facingRoad(p, yaw), edge, t }); return true; });
    if (from_ && !way) {
      const ux = n.banner.x - from_.x, uz = n.banner.z - from_.z, fx = from_.x - a.x, fz = from_.z - a.z, det = dx * uz - dz * ux, t0 = det ? (fx * uz - fz * ux) / det : -1, k = det ? (fx * dz - fz * dx) / det : -1, room = gate + 0.6;
      // Not in a corner: there it moves along the wall until its posts have something to stand beside.
      if (k > 0 && k < 1 && t0 >= 0 && t0 <= L && L > room * 2) { const t = Math.max(room, Math.min(L - room, t0)), p = { x: a.x + dx * t, z: a.z + dz * t }; if (!gates.some((g) => far(g, p) < gate * 2 + 1)) { way = { ...p, yaw, edge, t }; doors.push(t); doors.sort((q, w) => q - w); } }
    }
    let from = 0; for (const to of [...doors.map((t) => [t - gate + 0.15, t + gate - 0.15] as const), [L, L] as const]) {
      const l = to[0] - from; if (l > 0.8) { const m = Math.max(1, Math.round(l / (half * 1.94))), step = l / m; for (let i = 0; i < m; i++) { const t = from + step * (i + 0.5), x = a.x + dx * t, z = a.z + dz * t; if (depthAt(x, z) > 0.9) continue; if (contRoadDistance(x, z) >= 0.9 || gates.some((g) => far(g, { x, z }) < gate + 11)) { pieces.push({ x, z, yaw, s: Math.max(0.55, Math.min(1.15, (step * 1.03) / (half * 2))), rank: 0 }); continue; } for (const e of [-0.25, 0.25]) { const X = x + dx * step * e, Z = z + dz * step * e; if (contRoadDistance(X, Z) >= 0.55) pieces.push({ x: X, z: Z, yaw, s: 0.55, rank: 0 }); } } } from = to[1];
    }
  });
  if (way) gates.push(way);
  // Beside a gate the wall ends where the wheels go: a length that reaches into the road is cut to what stands clear of it, or left out.
  for (let i = pieces.length - 1; i >= 0; i--) {
    const q = pieces[i]!, g = gates.find((o) => far(o, q) < gate + 9); if (!g) continue;
    const middle = contRoadDistance(g.x, g.z), N = 16, H = half * q.s, at = (k: number): Pt => by(q, -H + (2 * H * k) / N, 0), free = Array.from({ length: N + 1 }, (_, k) => [-0.7, 0, 0.7].every((o) => { const p = by({ ...at(k), yaw: q.yaw }, 0, o); return far(g, p) > gate - 0.55 && (contRoadDistance(p.x, p.z) - middle >= 1.35 || contRoadDistance(p.x, p.z) > 0.2); }));
    if (free.every(Boolean)) continue; let best = [0, -1] as [number, number], from = -1; free.forEach((f, k) => { if (f && from < 0) from = k; if ((!f || k === N) && from >= 0) { const to = f ? k : k - 1; if (to - from > best[1] - best[0]) best = [from, to]; from = -1; } });
    const long = (2 * H * (best[1] - best[0])) / N; if (long < 1.1) { pieces.splice(i, 1); continue; } const m = at((best[0] + best[1]) / 2); pieces[i] = { ...q, x: m.x, z: m.z, s: long / (2 * half) };
  }
  const order = pieces.map((p, i) => ({ i, d: gates.length ? Math.min(...gates.map((g) => far(g, p))) : i })).sort((a, b) => a.d - b.d); order.forEach((o, k) => { pieces[o.i]!.rank = k / order.length; });
  return { line, gates, pieces, mid };
}
