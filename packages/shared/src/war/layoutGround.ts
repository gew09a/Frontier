import { atan2, cos, hypot, sin } from '../exact.ts';
import { biomeAt, contHeight, contRoadDistance } from '../continent/index.ts';
import { FOOTPRINTS, type Structure, type StructureKind } from '../frontier/layout.ts';
import { levelSeat } from '../sense/lean.ts';
import { sizeOf, touch, beyondBox, type Box } from '../realm/boxes.ts';
import { depthAt, unevenness, walkable, type Spot } from '../realm/ground.ts';
import type { BiomeId } from '../continent/api.ts';
import type { Rng } from '../rng.ts';

/**
 * Building on ground that nobody has levelled. A layout is written on paper, metres right of the middle and
 * before it, the gate ahead; this puts every piece where the land will have it, or a few steps from there, or nowhere.
 */
export const WOODED: ReadonlySet<BiomeId> = new Set(['broadleaf', 'oldgrowth', 'mangrove', 'conifer', 'taiga', 'jungle', 'gloam', 'marsh', 'blight', 'ashland']);
export interface Site2D { x: number; z: number; yaw: number }
export interface PutOptions { /** Turn on paper: 0 looks where the gate looks. */ yaw?: number; s?: number; /** Metres it may be moved. */ slack?: number; /** Metres to the next thing. */ gap?: number; /** Metres of slope it can swallow. */ steep?: number; /** On the road is fine: gates, stakes. */ road?: boolean; /** Outside the wall. */ out?: boolean }

export interface Paper {
  /** Inside these corners, if there is a wall. Set after the wall is up. */
  yard: readonly Spot[] | null;
  readonly at: Site2D; readonly rng: Rng; readonly out: Structure[]; readonly boxes: Box[]; readonly lanes: Box[];
  /** Paper to land. */
  spot(right: number, ahead: number): Spot;
  put(kind: StructureKind, right: number, ahead: number, o?: PutOptions): Structure | null;
  /** Exactly here, on the land, whatever the ground says. */
  set(kind: StructureKind, x: number, z: number, yaw: number, s?: number, solid?: boolean): Structure;
  /** Kept free for feet: from here to there on paper. */
  lane(a: readonly [number, number], b: readonly [number, number], half: number): void;
  /** Somewhere one can stand near there; null if there is nothing within `slack`. */
  stand(right: number, ahead: number, slack?: number, out?: boolean): Spot | null;
  /** The same on the land: the nearest free spot to this one. */
  free(x: number, z: number, slack: number): Spot | null;
}
const GOLDEN = 2.399963;
/** So far before the middle of it its door is trodden, and so much may the ground there be higher than its floor. */
const DOORS: Partial<Record<StructureKind, number>> = { host_pavilion: 5.8 }, STEP_M = 0.28, TURNS = [0, 0.5, -0.5, 1, -1, Math.PI / 2, -Math.PI / 2, Math.PI] as const;

export function paper(at: Site2D, rng: Rng): Paper {
  const c = cos(at.yaw), s = sin(at.yaw), out: Structure[] = [], boxes: Box[] = [], lanes: Box[] = [];
  const spot = (right: number, ahead: number): Spot => ({ x: at.x + c * right + s * ahead, z: at.z - s * right + c * ahead });
  const seed = (): number => Math.floor(rng() * 1e9);
  const set = (kind: StructureKind, x: number, z: number, yaw: number, k = 1, solid = true): Structure => {
    const p: Structure = { kind, x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, yaw, s: k, seed: seed() }; out.push(p);
    if (solid) { const f = sizeOf(kind, k); boxes.push({ x: p.x, z: p.z, yaw, ...f }); }
    return p;
  };
  const self: Paper = {
    yard: null, at, rng, out, boxes, lanes, spot, set,
    put(kind, right, ahead, o = {}) {
      const straight = at.yaw + (o.yaw ?? 0), k = o.s ?? 1, f = sizeOf(kind, k), slack = (o.slack ?? 3.5) * (self.yard && !o.out ? 2.6 : 1), big = Math.max(f.hx, f.hz), base = spot(right, ahead), flat = FOOTPRINTS[kind].k === 'none', door = DOORS[kind]; let next: Site2D | null = null, least = Infinity;
      for (const turn of door ? TURNS : [0]) for (let i = 0, n = self.yard ? 80 : 34; i < n; i++) {
        const yaw = straight + turn, d = slack * Math.sqrt(i / n), a = i * GOLDEN, x = base.x + sin(a) * d, z = base.z + cos(a) * d, b: Box = { x, z, yaw, ...f };
        if (self.yard && inside(self.yard, x, z) === (o.out ?? false)) continue;
        if (depthAt(x, z) > 0.25 || (big > 1.5 && (depthAt(x + big * 0.8, z) > 0.5 || depthAt(x - big * 0.8, z) > 0.5 || depthAt(x, z + big * 0.8) > 0.5 || depthAt(x, z - big * 0.8) > 0.5))) continue;
        if (unevenness(x, z, Math.max(1.5, big)) > (o.steep ?? 1.1 + big * 0.42)) continue;
        if (!o.road && contRoadDistance(x, z) < Math.min(f.hx, f.hz) + 1.2) continue;
        if (!flat && (boxes.some((q) => touch(q, b, o.gap ?? 1.35)) || (!o.road && lanes.some((q) => touch(q, b, 0.2))))) continue;
        // Whoever lives in it has to get out of it: the bank before the door may not be higher than a step, if there is anywhere it is not; and if there is not, it looks another way.
        if (door) { const floor = levelSeat({ kind, x, z, yaw, s: k }, contHeight).y, up = Math.max(...[[0, door], [0, f.hz + 0.4], [-1.2, f.hz + 0.4], [1.2, f.hz + 0.4]].map(([u, v]) => contHeight(x + cos(yaw) * u! + sin(yaw) * v!, z - sin(yaw) * u! + cos(yaw) * v!) - floor)); if (up > STEP_M) { if (up < least) { least = up; next = { x, z, yaw }; } continue; } }
        return set(kind, x, z, yaw, k, !flat);
      }
      if (next) return set(kind, next.x, next.z, next.yaw, k, !flat);
      rng();
      return null;
    },
    lane(a, b, half) { const p = spot(...a), q = spot(...b), dx = q.x - p.x, dz = q.z - p.z; lanes.push({ x: (p.x + q.x) / 2, z: (p.z + q.z) / 2, yaw: atan2(dx, dz), hx: half, hz: hypot(dx, dz) / 2 }); },
    free(x, z, slack) { for (let i = 0; i < 26; i++) { const d = slack * Math.sqrt(i / 26), a = i * GOLDEN, X = x + sin(a) * d, Z = z + cos(a) * d; if (walkable(X, Z) && depthAt(X, Z) < 0.5 && !boxes.some((q) => beyondBox(q, X, Z) < 1.1)) return { x: X, z: Z }; } return null; },
    stand(right, ahead, slack = 5, outside = false) {
      const base = spot(right, ahead), n = self.yard && !outside ? 120 : 40, far = self.yard && !outside ? slack * 3.2 : slack;
      for (let i = 0; i < n; i++) { const d = far * Math.sqrt(i / n), a = i * GOLDEN, x = base.x + sin(a) * d, z = base.z + cos(a) * d; if (self.yard && inside(self.yard, x, z) === outside) continue; if (walkable(x, z) && depthAt(x, z) < 0.5 && !boxes.some((q) => beyondBox(q, x, z) < 1.3)) return { x, z }; }
      return null;
    },
  };
  return self;
}

// ── Walls ───────────────────────────────────────────────────────────────────────
export interface WallLook { piece: StructureKind; /** Half the length of one piece. */ half: number; corner: StructureKind | null; gate: StructureKind; gateHalf: number; /** Something large on corners, not closer than `apart`. */ tower?: { kind: StructureKind; apart: number; inside: number } }
export const TIMBER: WallLook = { piece: 'host_palisade', half: 3, corner: 'host_post', gate: 'host_gate', gateHalf: 4.6, tower: { kind: 'host_tower', apart: 26, inside: 3.6 } };
export const BRICK: WallLook = { piece: 'host_wall', half: 3, corner: null, gate: 'host_gatehouse', gateHalf: 6.6, tower: { kind: 'host_bastion', apart: 15, inside: -0.4 } };

/** Outlines, metres right and before the middle as shares of the size: from the right end of the front, round the back, to its left end. Nobody lays out a fort with a compass. */
const FORMS: readonly (readonly (readonly [number, number])[])[] = [
  [[0.62, 1], [0.72, -0.2], [0.6, -1.12], [-0.64, -1.14], [-0.7, 0.1], [-0.6, 1]],
  [[1.12, 0.62], [1.2, -0.55], [0.3, -0.84], [-1.08, -0.64], [-1.18, 0.55]],
  [[0.46, 1.02], [1, -0.5], [0.86, -0.96], [-0.88, -0.9], [-1.02, -0.36], [-0.46, 1]],
  [[1.1, 0.74], [1.12, -0.12], [0.36, -0.18], [0.34, -1.14], [-0.9, -1.06], [-0.96, 0.74]],
  [[0.9, 0.86], [1.06, 0.08], [0.56, -1.1], [-0.36, -1], [-1, -0.1], [-0.7, 0.92]],
];
/** Metres one gets from here towards there before there is a river in the way. */
function dryUpTo(from: Spot, to: Spot): number { const d = hypot(to.x - from.x, to.z - from.z); for (let t = 4; t < d; t += 2) if (depthAt(from.x + ((to.x - from.x) * t) / d, from.z + ((to.z - from.z) * t) / d) > 0.5) return t; return Infinity; }
/** Which way the gate looks: as asked, or the nearest direction to that in which somebody can walk up to it. */
export function facing(x: number, z: number, yaw: number, r: number): number {
  for (const turn of [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1, 1.5, -1.5, 2, -2, 2.6, -2.6, Math.PI]) {
    const a = yaw + turn; let ok = true, h = contHeight(x, z);
    for (let t = 6; t <= r + 18 && ok; t += 3) for (const side of [-3, 0, 3]) { const X = x + sin(a) * t + cos(a) * side, Z = z + cos(a) * t - sin(a) * side; if (depthAt(X, Z) > 0.6 || !walkable(X, Z)) ok = false; if (side === 0) { const n = contHeight(X, Z); if (Math.abs(n - h) > 2.4) ok = false; h = n; } }
    if (ok) return a;
  }
  return yaw;
}
/** Corners of a wall: one of the forms, mirrored or not, each corner moved to where the ground is dry, level with the rest and not a road. */
export function cornersOf(p: Paper, r: number): Spot[] {
  const h0 = contHeight(p.at.x, p.at.z), form = FORMS[Math.floor(p.rng() * FORMS.length)]!, mirror = p.rng() < 0.5, list = mirror ? [...form].reverse().map(([a, b]) => [-a, b] as const) : form;
  return list.map(([u, v], i) => {
    const end = i === 0 || i === list.length - 1, R = (u + (p.rng() - 0.5) * (end ? 0.06 : 0.16)) * r, A = (v + (p.rng() - 0.5) * (end ? 0.05 : 0.16)) * r;
    let best = p.spot(R, A), cost = Infinity;
    for (const k of [1, 0.92, 1.08, 0.84, 1.15, 0.74]) { const q = p.spot(R * k, A * k), h = contHeight(q.x, q.z), c = Math.abs(h - h0) * 0.11 + (h < h0 ? (h0 - h) * 0.05 : 0) + Math.abs(k - 1) * 1.6 + (depthAt(q.x, q.z) > 0.2 ? 4 : 0) + (contRoadDistance(q.x, q.z) < 4 ? 1.5 : 0); if (c < cost) { cost = c; best = q; } }
    // A wall stops at the bank, and a little before it.
    const L = hypot(best.x - p.at.x, best.z - p.at.z), wet = dryUpTo(p.at, best); if (wet < L) { const k = Math.max(0.5, (wet - 4) / L); best = { x: p.at.x + (best.x - p.at.x) * k, z: p.at.z + (best.z - p.at.z) * k }; }
    return best;
  });
}
export const inside = (line: readonly Spot[], x: number, z: number): boolean => { let odd = false; for (let i = 0, k = line.length - 1; i < line.length; k = i++) { const a = line[i]!, b = line[k]!; if (a.z > z !== b.z > z && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x) odd = !odd; } return odd; };

export interface Gate extends Site2D { half: number }
/** Rise over run from which on a stretch of wall would hang in the air with one end; and metres that the ground may fall away under a tower. */
const BREAK = 1.15, FALLS_M = 1.9;
/** Pieces along one stretch, as many as it takes, their fronts away from `within`. */
function stretch(p: Paper, w: WallLook, a: Spot, b: Spot, within: Spot): void {
  const L = hypot(b.x - a.x, b.z - a.z); if (L < 1.2) return;
  const n = Math.max(1, Math.ceil(L / (w.half * 2 * 0.97))), step = L / n, s = Math.max(0.6, Math.min(1, (step * 1.04) / (w.half * 2))), dx = (b.x - a.x) / L, dz = (b.z - a.z) / L;
  let nx = dz, nz = -dx; if (nx * ((a.x + b.x) / 2 - within.x) + nz * ((a.z + b.z) / 2 - within.z) < 0) { nx = -nx; nz = -nz; }
  // Not in a road, neither with its middle nor with an end; and where the ground breaks off under it the edge is wall enough.
  const end = w.half * s * 0.96, broken = (x: number, z: number): boolean => { const h = contHeight(x, z); return [-end, end].some((t) => Math.abs(contHeight(x + dx * t, z + dz * t) - h) > end * BREAK || contRoadDistance(x + dx * t, z + dz * t) < 0.6); };
  for (let i = 0; i < n; i++) { const x = a.x + dx * step * (i + 0.5), z = a.z + dz * step * (i + 0.5); if (depthAt(x, z) > 1.1 || contRoadDistance(x, z) < 1.4 || broken(x, z)) continue; p.set(w.piece, x, z, atan2(nx, nz), s); }
}
/** The wall itself, with a gate in the front and, if asked, one in the edge nearest to `back`. */
export function wallRound(p: Paper, w: WallLook, line: readonly Spot[], back = false): Gate[] {
  const n = line.length, mid: Spot = { x: line.reduce((s, q) => s + q.x, 0) / n, z: line.reduce((s, q) => s + q.z, 0) / n }, gates: Gate[] = [];
  const doorIn = (a: Spot, b: Spot, want: Spot): void => {
    const L = hypot(b.x - a.x, b.z - a.z), dx = (b.x - a.x) / L, dz = (b.z - a.z) / L, t = Math.max(w.gateHalf + 0.6, Math.min(L - w.gateHalf - 0.6, (want.x - a.x) * dx + (want.z - a.z) * dz)), x = a.x + dx * t, z = a.z + dz * t;
    let nx = dz, nz = -dx; if (nx * (x - mid.x) + nz * (z - mid.z) < 0) { nx = -nx; nz = -nz; }
    const yaw = atan2(nx, nz); p.set(w.gate, x, z, yaw); gates.push({ x, z, yaw, half: w.gateHalf });
    stretch(p, w, a, { x: x - dx * (w.gateHalf - 0.2), z: z - dz * (w.gateHalf - 0.2) }, mid); stretch(p, w, { x: x + dx * (w.gateHalf - 0.2), z: z + dz * (w.gateHalf - 0.2) }, b, mid);
  };
  const rear = back ? Math.floor(n / 2) - 1 : -1;
  for (let i = 0; i < n; i++) {
    const a = line[i]!, b = line[(i + 1) % n]!, L = hypot(b.x - a.x, b.z - a.z);
    if (i === n - 1) doorIn(b, a, p.spot(0, 60)); else if (i === rear && L > w.gateHalf * 2 + 3) doorIn(a, b, { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }); else stretch(p, w, a, b, mid);
  }
  if (w.corner) for (const q of line) p.set(w.corner, q.x, q.z, p.rng() * 6);
  if (w.tower) { const stood: Spot[] = []; for (const q of line) { if (stood.some((o) => hypot(o.x - q.x, o.z - q.z) < w.tower!.apart) || depthAt(q.x, q.z) > 0.8) continue; const d = hypot(mid.x - q.x, mid.z - q.z) || 1, k = w.tower.inside, x = q.x + ((mid.x - q.x) / d) * k, z = q.z + ((mid.z - q.z) / d) * k; if (depthAt(x, z) > 0.8 || Array.from({ length: 8 }, (_, i) => contHeight(x + sin(i * 0.785) * 2.8, z + cos(i * 0.785) * 2.8)).some((h) => h < contHeight(x, z) - FALLS_M)) continue; stood.push(q); p.set(w.tower.kind, x, z, atan2(q.x - mid.x, q.z - mid.z)); } }
  return gates;
}
/** Groves cut down round a hold: only where there was something to cut. */
export function fell(p: Paper, from: number, to: number, n: number, clears: { x: number; z: number; r: number }[]): void {
  for (let i = 0; i < n; i++) { const a = p.rng() * Math.PI * 2, d = from + (to - from) * p.rng(), q = p.spot(sin(a) * d, cos(a) * d); if (!WOODED.has(biomeAt(q.x, q.z)) || [-3, 0, 3].some((u) => depthAt(q.x + u, q.z) > 0.2 || depthAt(q.x, q.z + u) > 0.2) || contRoadDistance(q.x, q.z) < 5) continue; p.set('felled', q.x, q.z, p.rng() * 6, 0.9 + p.rng() * 0.3, false); clears.push({ x: q.x, z: q.z, r: 7.5 }); }
}
