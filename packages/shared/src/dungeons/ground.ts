import { TIER_SHEET, onSheet, sheetOf, trueX } from '../caves/under.ts';
import type { Bounds, Collider, Floors } from '../world.ts';
import { theCountry } from './country.ts';
import { areaOf, bakeLand, cornerOf, sidesOf, within, type Land } from './land.ts';
import type { ScatterProp } from '../frontier/layout.ts';
import type { DungeonDef, EdgeKind, FloorPiece, GateDef, Knot3, LiftDef, Pt, RoomDef } from './types.ts';

/**
 * From land and convex pieces of floor to a place: one height per place and tier, walls along the common outline, and
 * faces where one floor ends above another. Server, prediction and pictures all read this. docs/dungeon-ground.md
 *
 * It cannot leak: something stands wherever nothing carries on, unless somebody has written that the edge is open.
 */
export interface WallSeg {
  ax: number; az: number; bx: number; bz: number;
  /** Into the room. */
  nx: number; nz: number;
  /** Floor at both ends, and where it stops. */
  ya: number; yb: number; top: number;
  room: string;
  kind: EdgeKind;
}
/** A place where the floor breaks off: the higher ground at both ends, and the lower. */
export interface LedgeSeg { ax: number; az: number; bx: number; bz: number; /** Toward the lower side. */ nx: number; nz: number; hiA: number; hiB: number; loA: number; loB: number; room: string }
/** One that somebody can go over: a ledge higher than a step, an open side, the side of a bridge. `to`: the tier he comes down on; null: the deep. */
export interface DropSeg extends LedgeSeg { to: string | null }

/** Above an opening into somewhere lower: the wall goes on from the neighbour's ceiling to one's own. */
export interface LintelSeg { ax: number; az: number; bx: number; bz: number; /** Into the higher room. */ nx: number; nz: number; from: number; top: number; room: string; to: string }

interface Edge { ax: number; az: number; bx: number; bz: number; /** Outward. */ nx: number; nz: number; len: number; kind: EdgeKind }
interface Piece { def: FloorPiece; edges: readonly Edge[]; minX: number; maxX: number; minZ: number; maxZ: number; /** Steps: what it rises from. */ base: number; /** Place in the list. */ i: number; /** Level all over. */ flat: boolean }

export interface Spot { y: number; room: RoomDef; paving: string | null; land: Land | null }
/** What lies one above the other. Everything in true places. */
export interface Tier {
  readonly id: string;
  /** Where the game keeps it: `onSheet(x, sheet)`. 0 for the ground. */
  readonly sheet: number;
  readonly bounds: Bounds;
  readonly lands: readonly Land[];
  readonly pieces: readonly FloorPiece[];
  readonly walls: readonly WallSeg[];
  readonly ledges: readonly LedgeSeg[];
  readonly lintels: readonly LintelSeg[];
  readonly drops: readonly DropSeg[];
  height(x: number, z: number): number;
  inside(x: number, z: number): boolean;
  at(x: number, z: number): Spot | null;
}
export interface DungeonGround {
  /** Trees and rocks of the country that stand in it (LandDef.country). */
  readonly wild: readonly ScatterProp[];
  /** The ground first. */
  readonly tiers: readonly Tier[];
  readonly bounds: Bounds;
  /** Those of the ground. */
  readonly walls: readonly WallSeg[];
  readonly ledges: readonly LedgeSeg[];
  readonly lintels: readonly LintelSeg[];
  /** Walls and furniture. Gates come and go (see gateCollider). */
  readonly colliders: readonly Collider[];
  readonly pieces: readonly FloorPiece[];
  /** From here on x is the place on the tier's sheet, as the game has it. */
  height(x: number, z: number): number;
  /** Is there floor? */
  inside(x: number, z: number): boolean;
  roomAt(x: number, z: number): RoomDef | null;
  /** The land as it lies, under floors too. Where there is none, a hair below the floor: only land is a wall where it is steep, and whoever asks compares the two. */
  soil(x: number, z: number): number;
  /** One over the other, for the collision world. */
  readonly floors: Floors;
}

/** Walls are this thick, away from the room. More than any step of a dash (see DASH_STEP_M). */
export const WALL_M = 0.9;
const CELL = 4;
const OUT = 0.06;
/** Floors that differ by less are one floor. */
const LEDGE = 0.22;
/** Two tiers whose floors differ by less where one of them ends are joined there. */
const JOIN_M = 0.3;
/** Somebody is on the highest floor that is not more than this above his feet. */
const REACH_M = 0.6;
/** Where a tier begins, the floor under it is as high as it for so far: nobody falls between the two. */
const LAP_M = 1.2;
/** What stands on an edge: how high, how thick. */
const PARAPET_H = 1.1, PARAPET_M = 0.4, KERB_H = 0.55, KERB_M = 0.3, ROCK_H = 4;

/** The tiers of a dungeon in the order they are first named. */
export const tierNames = (def: Pick<DungeonDef, 'floors' | 'lands'>): string[] => [...new Set([...(def.lands ?? []), ...def.floors].flatMap((q) => (q.tier ? [q.tier] : [])))];
export function sheetOfTier(def: Pick<DungeonDef, 'floors' | 'lands'>, tier: string | undefined): number {
  if (!tier || tier === 'ground') return 0;
  const i = tierNames(def).indexOf(tier); if (i < 0) throw new Error(`unknown tier ${tier}`);
  return TIER_SHEET + i;
}
/** x as the game has it, for anything written down with a tier. */
export const placed = (def: Pick<DungeonDef, 'floors' | 'lands'>, q: { x: number; tier?: string }): number => (q.tier ? onSheet(q.x, sheetOfTier(def, q.tier)) : q.x);

const keyOf = (cx: number, cz: number): number => (cx + 2048) * 4096 + cz + 2048;

function pieceOf(def: FloorPiece, index: number): Piece {
  const s = def.shape, n = s.length, turned = areaOf(s) <= 0, pts = turned ? [...s].reverse() : s;
  const edges = pts.map(([ax, az], i): Edge => {
    const [bx, bz] = pts[(i + 1) % n]!, len = Math.hypot(bx - ax, bz - az);
    // With this winding the inside lies to the left of a → b in (x, z), so outward is to the right.
    return { ax, az, bx, bz, nx: (bz - az) / len, nz: -(bx - ax) / len, len, kind: def.sides?.[turned ? (2 * n - 2 - i) % n : i] ?? def.edge ?? 'wall' };
  });
  return { def, edges, minX: Math.min(...pts.map((p) => p[0])), maxX: Math.max(...pts.map((p) => p[0])), minZ: Math.min(...pts.map((p) => p[1])), maxZ: Math.max(...pts.map((p) => p[1])), base: def.base ?? 0, i: index, flat: !def.ramp && !def.steps && def.rise === undefined };
}

/** How far inside, negative outside. */
function depthIn(p: Piece, x: number, z: number): number {
  let d = Infinity;
  for (const e of p.edges) d = Math.min(d, (e.ax - x) * e.nx + (e.az - z) * e.nz);
  return d;
}

/** How far from the line through two corners. */
const offLine = (a: Pt, b: Pt, x: number, z: number): number => { const dx = b[0] - a[0], dz = b[1] - a[1]; return Math.abs((x - a[0]) * dz - (z - a[1]) * dx) / Math.sqrt(dx * dx + dz * dz); };
function heightIn(p: Piece, x: number, z: number): number {
  const { def } = p;
  if (def.ramp) {
    const [fx, fz] = def.ramp.from, dx = def.ramp.to[0] - fx, dz = def.ramp.to[1] - fz, t = ((x - fx) * dx + (z - fz) * dz) / (dx * dx + dz * dz);
    return def.y + (def.ramp.y - def.y) * Math.max(0, Math.min(1, t));
  }
  if (def.rise !== undefined) {
    const [a, b, c, d] = def.shape as unknown as readonly [Pt, Pt, Pt, Pt], near = offLine(a, b, x, z), far = offLine(c, d, x, z), all = near + far;
    return def.y + (def.rise - def.y) * (all > 1e-9 ? near / all : 0);
  }
  if (def.steps) return p.base + (def.y - p.base) * Math.max(0, Math.min(1, depthIn(p, x, z) / def.steps));
  return def.y;
}

/** The part of a → b that lies inside `p`, as shares of its length, or null. */
function clip(ax: number, az: number, bx: number, bz: number, p: Piece): [number, number] | null {
  let t0 = 0, t1 = 1;
  for (const e of p.edges) {
    const da = (e.ax - ax) * e.nx + (e.az - az) * e.nz, db = (e.ax - bx) * e.nx + (e.az - bz) * e.nz;
    if (da < 0 && db < 0) return null;
    if (da >= 0 && db >= 0) continue;
    const t = da / (da - db);
    if (da < 0) t0 = Math.max(t0, t); else t1 = Math.min(t1, t);
    if (t0 >= t1) return null;
  }
  return [t0, t1];
}

function subtract(list: [number, number][], cut: [number, number]): [number, number][] {
  return list.flatMap(([a, b]): [number, number][] => (cut[1] <= a || cut[0] >= b ? [[a, b]] : [...(cut[0] > a ? [[a, cut[0]] as [number, number]] : []), ...(cut[1] < b ? [[cut[1], b] as [number, number]] : [])]));
}

type Rooms = ReadonlyMap<string, RoomDef>;
/** One tier by itself, before it is known what the others are. */
interface Core {
  id: string; sheet: number; pieces: readonly Piece[]; lands: readonly Land[]; bounds: Bounds;
  pieceAt(x: number, z: number): Piece | null;
  landAt(x: number, z: number): Land | null;
  /** Where there is floor. */
  height(x: number, z: number): number;
  inside(x: number, z: number): boolean;
  /** Is there floor somewhere in this square metre? */
  covers(x: number, z: number): boolean;
  /** As if its floor went on over the edge it is nearest to. */
  goesOn(x: number, z: number): number;
  /** The room there, or that of the edge one has just gone over. */
  roomBy(x: number, z: number): RoomDef | null;
}
/** So much one floor may be above the other where they meet. */
const MEETS_M = 2.5;
/** And so far from the line itself one still goes over it: the longest step of a dash. */
const AT_JOINT_M = 1.9;
/** So far the floor of his own tier may be over his feet and still be the one he is on. */
const OWN_M = 2;
const NONE: Piece[] = [];
/** From this number on it is land that fills a square metre, and before it a floor. */
const WHOLE_LAND = 1 << 20;
/** 0: no such land in this square metre, 1: nothing else, 2: its edge is in there. */
function coverAt(l: Land, x: number, z: number): number {
  const n = Math.max(1, Math.round(1 / l.cell)); let all = 1, any = 0;
  for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
    const i = Math.floor((x + (a + 0.5) / n - l.minX) / l.cell), j = Math.floor((z + (b + 0.5) / n - l.minZ) / l.cell), c = i < 0 || j < 0 || i >= l.cols - 1 || j >= l.rows - 1 ? 0 : l.cover[j * l.cols + i]!;
    if (c !== 0) any = 1; if (c !== 1 && c !== 3) all = 0;
  }
  return all ? 1 : any ? 2 : 0;
}
function coreOf(def: Pick<DungeonDef, 'floors' | 'lands'>, id: string, sheet: number, rooms: Rooms): Core {
  const pieces = def.floors.map((f, i) => [f, i] as const).filter(([f]) => (f.tier ?? '') === id).map(([f, i]) => pieceOf(f, i)), byIndex = new Map(pieces.map((p) => [p.i, p])), cells = new Map<number, Piece[]>();
  const roomOf = (r: string): RoomDef => { const q = rooms.get(r); if (!q) throw new Error(`floor in unknown room ${r}`); return q; };
  const lands = (def.lands ?? []).filter((l) => (l.tier ?? '') === id).map((l) => bakeLand(l, roomOf));
  for (const p of pieces) {
    roomOf(p.def.room);
    for (let cx = Math.floor((p.minX - 0.5) / CELL); cx <= Math.floor((p.maxX + 0.5) / CELL); cx++) for (let cz = Math.floor((p.minZ - 0.5) / CELL); cz <= Math.floor((p.maxZ + 0.5) / CELL); cz++) {
      const k = keyOf(cx, cz), list = cells.get(k);
      if (list) list.push(p); else cells.set(k, [p]);
    }
  }
  const near = (x: number, z: number): Piece[] => cells.get(keyOf(Math.floor(x / CELL), Math.floor(z / CELL))) ?? NONE;
  /** The last piece in the list that is there wins: a dais is written after the hall it stands in. */
  const pieceAt = (x: number, z: number, before = Infinity): Piece | null => {
    const list = near(x, z);
    for (let i = list.length - 1; i >= 0; i--) { const p = list[i]!; if (p.i < before && x >= p.minX - 1e-6 && x <= p.maxX + 1e-6 && z >= p.minZ - 1e-6 && z <= p.maxZ + 1e-6 && depthIn(p, x, z) >= -1e-6) return p; }
    return null;
  };
  const landAt = (x: number, z: number): Land | null => { for (let i = lands.length - 1; i >= 0; i--) if (lands[i]!.inside(x, z)) return lands[i]!; return null; };
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const p of pieces) { minX = Math.min(minX, p.minX); maxX = Math.max(maxX, p.maxX); minZ = Math.min(minZ, p.minZ); maxZ = Math.max(maxZ, p.maxZ); }
  for (const l of lands) for (const [x, z] of l.def.outline) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z); }
  // Which floor or land it is, metre by metre: nearly everywhere one and the same for the whole of it, and only at the edges somebody has to look closer.
  const X0 = Math.floor(minX) - 1, Z0 = Math.floor(minZ) - 1, W = Math.ceil(maxX) + 2 - X0, H = Math.ceil(maxZ) + 2 - Z0, what = new Int32Array(Math.max(1, W * H)), close: { pieces: Piece[]; lands: Land[] }[] = [], edges = new Map<number, Piece[]>();
  for (const p of pieces) for (let j = Math.floor(p.minZ - 1e-5) - Z0; j <= Math.floor(p.maxZ + 1e-5) - Z0; j++) for (let i = Math.floor(p.minX - 1e-5) - X0; i <= Math.floor(p.maxX + 1e-5) - X0; i++) {
    const x = X0 + i, z = Z0 + j, k = j * W + i, d = depthIn(p, x + 0.5, z + 0.5); if (d < -0.7072) continue;
    if (d >= 0.7072 || (depthIn(p, x, z) >= 0 && depthIn(p, x + 1, z) >= 0 && depthIn(p, x, z + 1) >= 0 && depthIn(p, x + 1, z + 1) >= 0)) { what[k] = p.i + 1; edges.delete(k); continue; }
    let l = edges.get(k); if (!l) edges.set(k, l = what[k]! > 0 ? [byIndex.get(what[k]! - 1)!] : []);
    l.unshift(p);
  }
  if (lands.length > 0 || edges.size > 0) for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const k = j * W + i, l = edges.get(k); if (!l && what[k]! > 0) continue;
    const under: Land[] = []; let whole = l !== undefined && what[k]! > 0;
    for (let n = lands.length - 1; n >= 0 && !whole; n--) { const c = coverAt(lands[n]!, X0 + i, Z0 + j); if (c === 0) continue; under.push(lands[n]!); whole = c === 1; }
    if (!l && under.length === 0) continue;
    if (!l && under.length === 1 && whole) { what[k] = WHOLE_LAND + lands.indexOf(under[0]!); continue; }
    close.push({ pieces: l ?? NONE, lands: under }); what[k] = -close.length;
  }
  /** Sets `piece` and `land`: what carries whoever is there. */
  let piece: Piece | null = null, land: Land | null = null;
  const find = (x: number, z: number): void => {
    piece = null; land = null; const i = Math.floor(x) - X0, j = Math.floor(z) - Z0; if (i < 0 || j < 0 || i >= W || j >= H) return;
    const c = what[j * W + i]!; if (c === 0) return;
    if (c > 0) { if (c >= WHOLE_LAND) land = lands[c - WHOLE_LAND]!; else piece = byIndex.get(c - 1)!; return; }
    const q = close[-c - 1]!;
    for (const p of q.pieces) if (x >= p.minX - 1e-6 && x <= p.maxX + 1e-6 && z >= p.minZ - 1e-6 && z <= p.maxZ + 1e-6 && depthIn(p, x, z) >= -1e-6) { piece = p; return; }
    for (const l of q.lands) if (l.inside(x, z)) { land = l; return; }
  };
  for (const p of pieces) {
    if (!p.def.steps || p.def.base !== undefined) continue;
    const e = p.edges[0]!, mx = (e.ax + e.bx) / 2, mz = (e.az + e.bz) / 2, under = pieceAt(mx + e.nx * OUT, mz + e.nz * OUT, p.i), land = under ? null : landAt(mx + e.nx * OUT, mz + e.nz * OUT);
    if (!under && !land) throw new Error(`steps in ${p.def.room} lead nowhere`);
    p.base = under ? heightIn(under, mx, mz) : land!.height(mx, mz);
  }
  const heightOf = (p: Piece, x: number, z: number): number => {
    const h = heightIn(p, x, z);
    if (!p.def.steps || p.def.y < p.base) return h;
    const under = pieceAt(x, z, p.i), land = under ? null : landAt(x, z);
    return under ? Math.max(h, heightOf(under, x, z)) : land ? Math.max(h, land.height(x, z)) : h;
  };
  // Land that lies under a floor is told: nobody will see it.
  for (const l of lands) for (let j = 0; j + 1 < l.rows; j++) for (let i = 0; i + 1 < l.cols; i++) if (l.cover[j * l.cols + i] === 1) {
    const x = l.minX + i * l.cell, z = l.minZ + j * l.cell; if (pieceAt(x, z) && pieceAt(x + l.cell, z) && pieceAt(x, z + l.cell) && pieceAt(x + l.cell, z + l.cell) && pieceAt(x + l.cell / 2, z + l.cell / 2)) l.cover[j * l.cols + i] = 3;
  }
  return {
    id, sheet, pieces, lands, bounds: { minX: minX - 2, maxX: maxX + 2, minZ: minZ - 2, maxZ: maxZ + 2 },
    pieceAt: (x, z) => { find(x, z); return piece; }, landAt,
    height: (x, z) => { find(x, z); return piece ? (piece.flat ? piece.def.y : heightOf(piece, x, z)) : land ? land.height(x, z) : -Infinity; },
    inside: (x, z) => { find(x, z); return piece !== null || land !== null; },
    covers: (x, z) => { const i = Math.floor(x) - X0, j = Math.floor(z) - Z0; return i >= 0 && j >= 0 && i < W && j < H && what[j * W + i] !== 0; },
    goesOn(x, z) {
      let best: Piece | null = null, d = -1.5;
      for (const p of near(x, z)) { const k = depthIn(p, x, z); if (k > d) { d = k; best = p; } }
      if (best) return heightIn(best, x, z);
      for (const l of lands) if (x > l.minX && z > l.minZ && x < l.minX + (l.cols - 1) * l.cell && z < l.minZ + (l.rows - 1) * l.cell) return l.height(x, z);
      return -Infinity;
    },
    roomBy(x, z) {
      find(x, z); if (piece) return rooms.get((piece as Piece).def.room)!;
      const over = (l: Land): RoomDef => l.rooms[l.room[cornerOf(l, x, z)]!]!; if (land) return over(land);
      let best: Piece | null = null, d = -1.5; for (const p of near(x, z)) { const k = depthIn(p, x, z); if (k > d) { d = k; best = p; } }
      if (best) return rooms.get(best.def.room)!;
      for (const l of lands) if (x > l.minX && z > l.minZ && x < l.minX + (l.cols - 1) * l.cell && z < l.minZ + (l.rows - 1) * l.cell) return over(l);
      return null;
    },
  };
}

/** Stretches of a line on which `what` says the same, to the centimetre. Null is left out. */
function stretches<T>(len: number, what: (t: number) => T | null): { from: number; to: number; is: T }[] {
  const out: { from: number; to: number; is: T }[] = [], n = Math.max(2, Math.ceil(len / 0.25)), at = (k: number): number => Math.min(1 - 1e-4, Math.max(1e-4, k / n));
  let from = 0, is = what(at(0));
  for (let k = 1; k <= n; k++) {
    const now = what(at(k)); if (now === is && k < n) continue;
    let to = 1;
    if (now !== is) { let a = at(k - 1), b = at(k); while ((b - a) * len > 0.01) { const m = (a + b) / 2; if (what(m) === is) a = m; else b = m; } to = b; }
    if (is !== null && (to - from) * len > 0.05) out.push({ from, to, is });
    from = to; is = now;
    if (k === n && to < 1 && now !== null && (1 - from) * len > 0.05) out.push({ from, to: 1, is: now });
  }
  return out;
}

interface Lines { walls: WallSeg[]; ledges: LedgeSeg[]; lintels: LintelSeg[]; drops: DropSeg[]; /** Where another tier carries on, and whether that one goes on beneath. */ joins: { ax: number; az: number; bx: number; bz: number; nx: number; nz: number; to: Core }[] }
/** What stands along the outline of one tier. */
function linesOf(t: Core, all: readonly Core[], rooms: Rooms, low: number): Lines {
  const { pieces, pieceAt, landAt } = t, others = all.filter((o) => o !== t), alone = t.lands.length === 0 && others.length === 0;
  const walls: WallSeg[] = [], ledges: LedgeSeg[] = [], lintels: LintelSeg[] = [], drops: DropSeg[] = [], joins: Lines['joins'] = [];
  const height = (x: number, z: number): number => { const y = t.height(x, z); return y === -Infinity ? low : y; };
  /** The tier one walks onto here from this height. */
  const joined = (x: number, z: number, y: number): Core | null => others.find((o) => o.inside(x, z) && Math.abs(o.height(x, z) - y) <= JOIN_M) ?? null;
  /** What somebody comes down on who goes over an edge here. */
  const below = (x: number, z: number, y: number): { y: number; to: string | null } => { let best: { y: number; to: string | null } = { y: low, to: null }; for (const o of all) if (o.inside(x, z)) { const h = o.height(x, z); if (h <= y && h > best.y) best = { y: h, to: o.id || 'ground' }; } return best; };
  /** Nothing of its own carries on between these two: something stands there, or another tier begins, or one falls. */
  const ends = (e: Omit<Edge, 'len'>, a: Pt, b: Pt, room: string): void => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), at = (k: number): Pt => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    const stands = (p: Pt, q: Pt): void => {
      const ya = height(p[0] - e.nx * OUT, p[1] - e.nz * OUT), yb = height(q[0] - e.nx * OUT, q[1] - e.nz * OUT);
      if (e.kind !== 'open') walls.push({ ax: p[0], az: p[1], bx: q[0], bz: q[1], nx: -e.nx, nz: -e.nz, ya, yb, top: rooms.get(room)!.top, room, kind: e.kind });
      if (e.kind !== 'open' && e.kind !== 'kerb' && e.kind !== 'parapet') return;
      const n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 2));
      for (let k = 0; k < n; k++) {
        const u: Pt = [p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n], v: Pt = [p[0] + ((q[0] - p[0]) * (k + 1)) / n, p[1] + ((q[1] - p[1]) * (k + 1)) / n], hiA = ya + ((yb - ya) * k) / n, hiB = ya + ((yb - ya) * (k + 1)) / n, m = below((u[0] + v[0]) / 2 + e.nx * 0.5, (u[1] + v[1]) / 2 + e.nz * 0.5, (hiA + hiB) / 2);
        drops.push({ ax: u[0], az: u[1], bx: v[0], bz: v[1], nx: e.nx, nz: e.nz, hiA, hiB, loA: m.y, loB: m.y, room, to: m.to });
      }
    };
    if (others.length === 0) { stands(a, b); return; }
    for (const s of stretches<Core | Edge['kind']>(len, (k) => { const [x, z] = at(k); return joined(x + e.nx * OUT, z + e.nz * OUT, height(x - e.nx * OUT, z - e.nz * OUT)) ?? e.kind; })) {
      const p = at(s.from), q = at(s.to);
      if (typeof s.is === 'string') stands(p, q); else joins.push({ ax: p[0], az: p[1], bx: q[0], bz: q[1], nx: e.nx, nz: e.nz, to: s.is });
    }
  };
  /** Another floor carries on lower down, or higher up: there is a face to look at. Told by the higher side; `both`: the other one has nothing to tell it with. */
  const face = (e: Omit<Edge, 'len' | 'kind'>, a: Pt, b: Pt, room: string, other: (mx: number, mz: number) => string | null): void => {
    const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, ox = e.nx * OUT, oz = e.nz * OUT, sample = (q: Pt, side: number): number => height(q[0] + (mx - q[0]) * 0.02 + ox * side, q[1] + (mz - q[1]) * 0.02 + oz * side);
    const ia = sample(a, -1), ib = sample(b, -1), oa = sample(a, 1), ob = sample(b, 1), gap = (ia + ib - oa - ob) / 2, up = gap < -LEDGE ? other(mx, mz) : null;
    const l: LedgeSeg | null = gap > LEDGE ? { ax: a[0], az: a[1], bx: b[0], bz: b[1], nx: e.nx, nz: e.nz, hiA: ia, hiB: ib, loA: oa, loB: ob, room } : up ? { ax: a[0], az: a[1], bx: b[0], bz: b[1], nx: -e.nx, nz: -e.nz, hiA: oa, hiB: ob, loA: ia, loB: ib, room: up } : null;
    if (!l) return;
    ledges.push(l); if ((l.hiA + l.hiB - l.loA - l.loB) / 2 > REACH_M) drops.push({ ...l, to: t.id || 'ground' });
  };

  for (const p of pieces) for (const e of p.edges) {
    // Just outside the edge: whatever carries on there leaves no wall.
    const ox = e.nx * OUT, oz = e.nz * OUT;
    let open: [number, number][] = [[0, 1]];
    const along: [number, number][] = [];
    for (const q of pieces) {
      if (q === p) continue;
      const c = clip(e.ax + ox, e.az + oz, e.bx + ox, e.bz + oz, q);
      if (!c || (c[1] - c[0]) * e.len <= 1e-3) continue;
      open = subtract(open, c); along.push(c);
      const mine = rooms.get(p.def.room)!, theirs = rooms.get(q.def.room)!;
      // The one next door is lower, or its vault is: a round one of the same height still leaves two corners open over the way through.
      if (mine.top <= theirs.top + 0.3 && !(mine !== theirs && theirs.roof === 'barrel' && mine.top > theirs.top - 0.3)) continue;
      // Step by step: another piece may lie over part of either side.
      const n = Math.max(1, Math.round(((c[1] - c[0]) * e.len) / 0.5));
      let since = -1;
      for (let k = 0; k <= n; k++) {
        const m = c[0] + ((c[1] - c[0]) * (k + 0.5)) / n, mx = e.ax + (e.bx - e.ax) * m, mz = e.az + (e.bz - e.az) * m, over = k < n && pieceAt(mx - ox, mz - oz) === p && pieceAt(mx + ox, mz + oz) === q;
        if (over && since < 0) since = k;
        if (over || since < 0) continue;
        const t0 = c[0] + ((c[1] - c[0]) * since) / n, t1 = c[0] + ((c[1] - c[0]) * k) / n;
        since = -1;
        lintels.push({ ax: e.ax + (e.bx - e.ax) * t0, az: e.az + (e.bz - e.az) * t0, bx: e.ax + (e.bx - e.ax) * t1, bz: e.az + (e.bz - e.az) * t1, nx: -e.nx, nz: -e.nz, from: theirs.top, top: mine.top, room: mine.id, to: theirs.id });
      }
    }
    const at = (k: number): Pt => [e.ax + (e.bx - e.ax) * k, e.az + (e.bz - e.az) * k];
    for (const [t0, t1] of open) {
      if ((t1 - t0) * e.len < 0.05) continue;
      if (alone) { ends(e, at(t0), at(t1), p.def.room); continue; }
      // The land carries on, or nothing of this tier does.
      for (const s of stretches<'land' | 'end'>((t1 - t0) * e.len, (k) => { const [x, z] = at(t0 + (t1 - t0) * k); return pieceAt(x - ox, z - oz) !== p ? null : landAt(x + ox, z + oz) ? 'land' : 'end'; })) {
        const a = at(t0 + (t1 - t0) * s.from), b = at(t0 + (t1 - t0) * s.to);
        if (s.is === 'end') { ends(e, a, b, p.def.room); continue; }
        const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])));
        for (let k = 0; k < n; k++) face(e, [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n], [a[0] + ((b[0] - a[0]) * (k + 1)) / n, a[1] + ((b[1] - a[1]) * (k + 1)) / n], p.def.room, (mx, mz) => { const l = landAt(mx + ox, mz + oz); return l ? l.rooms[l.room[cornerOf(l, mx + ox, mz + oz)]!]!.id : null; });
      }
    }
    for (const [t0, t1] of along) {
      const n = Math.max(1, Math.ceil(((t1 - t0) * e.len) / 2));
      for (let k = 0; k < n; k++) {
        const a = at(t0 + ((t1 - t0) * k) / n), b = at(t0 + ((t1 - t0) * (k + 1)) / n);
        if (pieceAt((a[0] + b[0]) / 2 - ox, (a[1] + b[1]) / 2 - oz) !== p) continue;
        // Round a hole in the middle of a floor that has no side there: the hole tells it.
        face(e, a, b, p.def.room, (mx, mz) => { const q = pieceAt(mx + ox, mz + oz); return q && depthIn(q, mx, mz) > 0.15 ? q.def.room : null; });
      }
    }
  }
  for (const land of t.lands) for (const e of sidesOf(land.def)) {
    const len = Math.hypot(e.bx - e.ax, e.bz - e.az), at = (k: number): Pt => [e.ax + (e.bx - e.ax) * k, e.az + (e.bz - e.az) * k];
    // Under a floor, or where a floor or other land goes on, it is no end.
    for (const s of stretches<'end' | 'land'>(len, (k) => { const [x, z] = at(k), ix = x - e.nx * OUT, iz = z - e.nz * OUT, x2 = x + e.nx * OUT, z2 = z + e.nz * OUT; return pieceAt(ix, iz) || landAt(ix, iz) !== land || pieceAt(x2, z2) ? null : landAt(x2, z2) ? 'land' : 'end'; })) {
      const a = at(s.from), b = at(s.to), mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, room = land.rooms[land.room[cornerOf(land, mx, mz)]!]!.id;
      if (s.is === 'end') { ends(e, a, b, room); continue; }
      const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])));
      for (let k = 0; k < n; k++) face(e, [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n], [a[0] + ((b[0] - a[0]) * (k + 1)) / n, a[1] + ((b[1] - a[1]) * (k + 1)) / n], room, () => null);
    }
  }
  return { walls, ledges, lintels, drops, joins };
}

export function buildGround(def: Pick<DungeonDef, 'floors' | 'rooms' | 'lifts' | 'props' | 'lands' | 'deeps'>, solid: (kind: string) => { r?: number; hx?: number; hz?: number; h: number } | null): DungeonGround {
  const rooms = new Map(def.rooms.map((r) => [r.id, r])), cores = ['', ...tierNames(def)].map((id, i) => coreOf(def, id, i ? TIER_SHEET + i - 1 : 0, rooms));
  let low = Math.min(...def.floors.map((f) => Math.min(f.y, f.ramp?.y ?? f.y, f.rise ?? f.y)), ...(def.deeps ?? []).map((d) => d.y));
  for (const c of cores) for (const l of c.lands) for (const v of l.y) if (v < low) low = v;
  low -= 3;
  const lines = cores.map((c) => linesOf(c, cores, rooms, low)), many = cores.length > 1;

  // ── One above the other ──
  const all = cores.map((c) => c.bounds), bounds: Bounds = { minX: Math.min(...all.map((b) => b.minX)), maxX: Math.max(...all.map((b) => b.maxX)), minZ: Math.min(...all.map((b) => b.minZ)), maxZ: Math.max(...all.map((b) => b.maxZ)) };
  /** Which tiers have floor in this square metre, as bits: most places have one, and are done with. And on which of them another one begins there. */
  const X0 = Math.floor(bounds.minX) - 1, Z0 = Math.floor(bounds.minZ) - 1, W = many ? Math.ceil(bounds.maxX) + 2 - X0 : 0, H = many ? Math.ceil(bounds.maxZ) + 2 - Z0 : 0, there = new Uint16Array(W * H), begins = new Uint16Array(W * H);
  const squareOf = (x: number, z: number): number => { const i = Math.floor(x) - X0, j = Math.floor(z) - Z0; return i < 0 || j < 0 || i >= W || j >= H ? -1 : j * W + i; }, bitsAt = (x: number, z: number): number => { const k = squareOf(x, z); return k < 0 ? 0 : there[k]!; };
  const laps = cores.map(() => new Map<number, { shape: Pt[]; to: Core }[]>());
  if (many) {
    if (cores.length > 16) throw new Error('more than fifteen tiers');
    cores.forEach((c, i) => { for (let j = Math.floor(c.bounds.minZ); j <= c.bounds.maxZ; j++) for (let k = Math.floor(c.bounds.minX); k <= c.bounds.maxX; k++) if (c.covers(k + 0.5, j + 0.5)) there[squareOf(k + 0.5, j + 0.5)]! |= 1 << i; });
    cores.forEach((c, i) => { for (const j of lines[i]!.joins) {
      // The floor under the first steps of this tier is as high as it: it is what those steps rest on.
      const inX = -j.nx * LAP_M, inZ = -j.nz * LAP_M, shape: Pt[] = [[j.ax, j.az], [j.bx, j.bz], [j.bx + inX, j.bz + inZ], [j.ax + inX, j.az + inZ]], list = laps[cores.indexOf(j.to)]!;
      const x0 = Math.min(...shape.map((p) => p[0])), x1 = Math.max(...shape.map((p) => p[0])), z0 = Math.min(...shape.map((p) => p[1])), z1 = Math.max(...shape.map((p) => p[1]));
      for (let x = Math.floor(x0 - 1e-5); x <= Math.floor(x1 + 1e-5); x++) for (let z = Math.floor(z0 - 1e-5); z <= Math.floor(z1 + 1e-5); z++) { const k = squareOf(x, z); if (k < 0) continue; begins[k]! |= 1 << cores.indexOf(j.to); const l = list.get(k); if (l) l.push({ shape, to: c }); else list.set(k, [{ shape, to: c }]); }
    } });
  }
  const holds = (s: readonly Pt[], x: number, z: number): boolean => { let side = 0; for (let i = 0; i < 4; i++) { const [ax, az] = s[i]!, [bx, bz] = s[(i + 1) % 4]!, c = (bx - ax) * (z - az) - (bz - az) * (x - ax); if (Math.abs(c) < 1e-7) continue; if (side === 0) side = c > 0 ? 1 : -1; else if (c > 0 !== side > 0) return false; } return true; };
  /** The tier that begins here, on whose first steps one is. */
  const lapAt = (i: number, x: number, z: number): Core | null => { const k = squareOf(x, z); if (k < 0 || !(begins[k]! & (1 << i))) return null; const l = laps[i]!.get(k); if (l) for (const q of l) if (holds(q.shape, x, z) && q.to.inside(x, z)) return q.to; return null; };
  /** Is one right at a line where the two of them meet? Beside it there is the wall of whatever has a roof. */
  const atJoint = (i: number, k: number, x: number, z: number): boolean => [[i, k], [k, i]].some(([a, b]) => lines[a!]?.joins.some((j) => {
    if (j.to !== cores[b!]) return false; const dx = j.bx - j.ax, dz = j.bz - j.az, t = Math.max(0, Math.min(1, ((x - j.ax) * dx + (z - j.az) * dz) / (dx * dx + dz * dz || 1)));
    return (x - j.ax - dx * t) ** 2 + (z - j.az - dz * t) ** 2 < AT_JOINT_M * AT_JOINT_M;
  }) ?? false);
  const roofless = (r: RoomDef | null): boolean => !r || r.roof === 'open' || r.roof === 'water' || r.roof === 'broken';
  /**
   * May one who is on (or has just gone over the edge of) tier `i` come down on this floor of tier `k`? What has a roof is not fallen into from outside: from under the sky
   * one gets in where the floors meet, out of a room over its own railing as long as that is below the vault, and into a passage, which has rock all round it, only by its ends.
   */
  const lets = (i: number, k: number, x: number, z: number, y: number, o: number): boolean => {
    const to = cores[k]!.roomBy(x, z); if (roofless(to)) return true;
    const e = cores[i]?.goesOn(x, z) ?? -Infinity; if (Math.abs(e - o) <= MEETS_M && atJoint(i, k, x, z)) return true;
    return e !== -Infinity && y >= e - 1.5 && to!.roof !== 'barrel' && !roofless(cores[i]!.roomBy(x, z)) && e <= to!.top;
  };
  const heightOn = (i: number, x: number, z: number): number => {
    const c = cores[i]!;
    if (!many) { const y = c.height(x, z); return y === -Infinity ? low : y; }
    const lap = lapAt(i, x, z), y = c.height(x, z);
    if (lap) { const h = lap.height(x, z); if (h > y) return h; }
    if (y !== -Infinity) return y;
    // Over its edge: whatever is there, for whoever goes that way.
    const edge = c.goesOn(x, z) + REACH_M, bits = bitsAt(x, z); let best = low;
    for (let k = 0; k < cores.length; k++) if (k !== i && bits & (1 << k)) { const h = cores[k]!.height(x, z); if (h <= edge && h > best && lets(i, k, x, z, edge, h)) best = h; }
    return best;
  };
  const shift = (wx: number, z: number, y: number): number => {
    if (!many) return 0;
    const x = trueX(wx), sheet = sheetOf(wx), i = sheet === 0 ? 0 : sheet - TIER_SHEET + 1, bits = bitsAt(x, z), lap = lapAt(i, x, z); if (bits === 1 << i && !lap) return 0;
    if (lap && Math.abs(lap.height(x, z) - y) <= REACH_M) return onSheet(x, lap.sheet) - wx;
    const c = cores[i]; let best = i, h = c && c.inside(x, z) ? c.height(x, z) : -Infinity;
    // His own floor may have come up a little past his feet: whoever dashes up a stair is in the air, and it is steeper than he climbs.
    if (h > y + (c?.sheet ? OWN_M : REACH_M)) h = -Infinity;
    // Over the roof of a room of the same tier, and so outside of it.
    const over = h !== -Infinity && y > h + 4 && c!.pieceAt(x, z) !== null && !roofless(c!.roomBy(x, z)) && y > c!.roomBy(x, z)!.top + 1; if (over) h = -Infinity;
    const mine = h !== -Infinity;
    // In a passage there is nothing overhead but its vault, whatever goes on above that.
    if (mine && c!.roomBy(x, z)!.roof === 'barrel') return 0;
    let shut = over;
    for (let k = 0; k < cores.length; k++) if (k !== i && bits & (1 << k)) { const o = cores[k]!.height(x, z); if (o === -Infinity || o > y + REACH_M || o <= h + (mine && best === i ? REACH_M : 0)) continue; if (!mine && !lets(i, k, x, z, y, o)) { shut = true; continue; } h = o; best = k; }
    // Past a roof: he stays with the edge he has gone over, or it would be forgotten that he is outside.
    if (h === -Infinity && shut) { if (!over) return 0; for (let k = 0; k < cores.length; k++) if (!(bits & (1 << k))) return onSheet(x, cores[k]!.sheet) - wx; }
    // Nothing under him anywhere: he falls past the ground, wherever he came from.
    if (h === -Infinity) best = 0;
    return best === i ? 0 : onSheet(x, cores[best]!.sheet) - wx;
  };

  const tiers = cores.map((c, i): Tier => ({
    id: c.id || 'ground', sheet: c.sheet, bounds: c.bounds, lands: c.lands, pieces: c.pieces.map((p) => p.def), ...lines[i]!,
    height: (x, z) => heightOn(i, x, z), inside: c.inside,
    at(x, z) { const p = c.pieceAt(x, z), l = p ? null : c.landAt(x, z), k = l ? cornerOf(l, x, z) : 0; return p ? { y: c.height(x, z), room: rooms.get(p.def.room)!, paving: p.def.paving ?? null, land: null } : l ? { y: l.height(x, z), room: l.rooms[l.room[k]!]!, paving: l.pavings[l.paving[k]!]!, land: l } : null; },
  }));
  const on = (x: number): number => { if (!many && !def.lifts?.length) return 0; const s = sheetOf(x); return s === 0 ? 0 : s - TIER_SHEET + 1; };
  // Behind the last of the tiers: the lifts, wherever they are at the moment (lifts.ts).
  const liftAt = (i: number, x: number, z: number): LiftDef | null => { const l = def.lifts?.[i - cores.length]; return l && within(l.shape, x, z) ? l : null; };
  const roomAt = (wx: number, z: number): RoomDef | null => { const i = on(wx), c = cores[i], x = i ? trueX(wx) : wx; if (!c) { const l = liftAt(i, x, z); return l ? rooms.get(l.room)! : null; } const p = c.pieceAt(x, z); if (p) return rooms.get(p.def.room)!; const l = c.landAt(x, z); return l ? l.rooms[l.room[cornerOf(l, x, z)]!]! : null; };
  // What grows in the country, where the dungeon is a piece of it and nobody has built on it.
  const wild: ScatterProp[] = [], built: Collider[] = [];
  for (const l of def.lands ?? []) if (l.country?.grows && !l.tier) {
    const c = theCountry(`the land of ${l.room}`), box = l.outline.reduce((b, [x, z]) => [Math.min(b[0]!, x), Math.min(b[1]!, z), Math.max(b[2]!, x), Math.max(b[3]!, z)], [Infinity, Infinity, -Infinity, -Infinity]), all = c.stands(box[0]!, box[1]!, box[2]!, box[3]!), land = cores[0]!;
    const here = (x: number, z: number, r: number): boolean => land.landAt(x, z)?.def === l && !l.country!.cleared?.some((s) => within(s, x, z)) && [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].every(([dx, dz]) => land.pieceAt(x + dx!, z + dz!) === null);
    for (const p of all.scatter) if (here(p.x, p.z, p.r)) wild.push(p);
    for (const q of all.colliders) if (here(q.x, q.z, 0)) built.push(q);
  }
  return {
    wild, tiers, bounds, walls: lines[0]!.walls, ledges: lines[0]!.ledges, lintels: lines[0]!.lintels, pieces: def.floors, roomAt,
    floors: { sheets: cores.map((c) => c.sheet), bounds: cores.map((c) => c.bounds), shift, near: (x, z) => (many ? bitsAt(x, z) : 1), height: (n, x, z) => cores[n]!.height(x, z) },
    height: (x, z) => { const i = on(x); return i ? (cores[i] ? heightOn(i, trueX(x), z) : low) : heightOn(0, x, z); },
    inside: (x, z) => { const i = on(x); return i ? cores[i]?.inside(trueX(x), z) ?? liftAt(i, trueX(x), z) !== null : cores[0]!.inside(x, z); },
    soil: (wx, z) => {
      const i = on(wx), c = cores[i], x = i ? trueX(wx) : wx; if (!c) return low;
      const l = c.landAt(x, z) ?? c.lands.find((q) => x > q.minX && z > q.minZ && x < q.minX + (q.cols - 1) * q.cell && z < q.minZ + (q.rows - 1) * q.cell);
      return l ? l.height(x, z) : heightOn(i, x, z) - 0.01;
    },
    // Walls last: whoever is squeezed between a crate and a wall is pushed out by the wall in the end, not by the crate.
    colliders: [...def.props.flatMap((q): Collider[] => {
      const s = q.soft ? null : solid(q.kind), k = q.s ?? 1, x = placed(def, q);
      if (!s) return [];
      const y = (q.lift ?? 0) + heightOn(on(x), q.x, q.z);
      return [s.r !== undefined ? { k: 'circle', y, x, z: q.z, r: s.r * k, h: s.h * k, tag: q.kind } : { k: 'box', y, x, z: q.z, hx: s.hx! * k, hz: s.hz! * k, yaw: q.yaw ?? 0, h: s.h * k, tag: q.kind }];
    }), ...wild.filter((p) => p.r > 0).map((p): Collider => ({ k: 'circle', y: heightOn(0, p.x, p.z), x: p.x, z: p.z, r: p.r, h: p.h, tag: p.kind })), ...built.map((c) => ({ ...c, y: heightOn(0, c.x, c.z) })), ...lines.flatMap((l, i) => l.walls.map((w) => { const c = wallCollider(w); return i ? { ...c, x: onSheet(c.x, cores[i]!.sheet) } : c; }))],
  };
}

/** Outside of the floor, one wall thick, and a little longer at both ends so that corners close. A kerb stands on the floor: whoever hops onto it stands on it. */
function wallCollider(w: WallSeg): Collider {
  const len = Math.hypot(w.bx - w.ax, w.bz - w.az), mx = (w.ax + w.bx) / 2, mz = (w.az + w.bz) / 2, yaw = Math.atan2(w.nx, w.nz), y = Math.min(w.ya, w.yb);
  if (w.kind === 'kerb') return { k: 'box', y, x: mx + (w.nx * KERB_M) / 2, z: mz + (w.nz * KERB_M) / 2, hx: len / 2, hz: KERB_M / 2, yaw, h: KERB_H, top: KERB_H, tag: 'kerb' };
  if (w.kind === 'parapet') return { k: 'box', y, x: mx - (w.nx * PARAPET_M) / 2, z: mz - (w.nz * PARAPET_M) / 2, hx: len / 2, hz: PARAPET_M / 2, yaw, h: PARAPET_H, tag: 'parapet' };
  const h = Math.max(w.kind === 'rock' ? ROCK_H : 2, w.top - y);
  return { k: 'box', y, x: mx - (w.nx * WALL_M) / 2, z: mz - (w.nz * WALL_M) / 2, hx: len / 2, hz: WALL_M / 2, yaw, h, tag: 'wall' };
}

/** A shut gate. Water too deep to cross can be seen across. `sheet`: that of its tier. */
export function gateCollider(g: GateDef, sheet = 0, y?: number): Collider {
  return { k: 'box', ...(y === undefined ? {} : { y }), x: onSheet(g.x, sheet), z: g.z, hx: g.w / 2, hz: g.kind === 'deep' ? 0.5 : 0.45, yaw: g.yaw, h: g.kind === 'deep' || g.kind === 'bars' || g.kind === 'portcullis' ? 1.2 : g.h, tag: `gate:${g.kind}` };
}

// ── For whoever writes one ──────────────────────────────────────────────────────

export const rect = (x0: number, z0: number, x1: number, z1: number): Pt[] => [[Math.min(x0, x1), Math.min(z0, z1)], [Math.max(x0, x1), Math.min(z0, z1)], [Math.max(x0, x1), Math.max(z0, z1)], [Math.min(x0, x1), Math.max(z0, z1)]];
/** Regular, `n` sides, flat sides facing the axes for 8. */
export const ngon = (x: number, z: number, r: number, n: number, turn = Math.PI / n): Pt[] => Array.from({ length: n }, (_, i): Pt => { const a = turn + (i / n) * Math.PI * 2; return [round(x + Math.sin(a) * r), round(z + Math.cos(a) * r)]; });
/** A straight way of width `w` between two points. */
export function strip(ax: number, az: number, bx: number, bz: number, w: number): Pt[] {
  const len = Math.hypot(bx - ax, bz - az), nx = (-(bz - az) / len) * (w / 2), nz = ((bx - ax) / len) * (w / 2);
  return [[round(ax + nx), round(az + nz)], [round(bx + nx), round(bz + nz)], [round(bx - nx), round(bz - nz)], [round(ax - nx), round(az - nz)]];
}
/** A way of floor with bends and heights, mitred so that its pieces share their corners. */
export function band(line: readonly Knot3[], wide: number, more: Omit<FloorPiece, 'shape' | 'y' | 'rise'>): FloorPiece[] {
  const way = line.slice(1).map((b, i) => { const a = line[i]!, dx = b[0] - a[0], dz = b[1] - a[1], l = Math.sqrt(dx * dx + dz * dz); return [dx / l, dz / l] as const; });
  const across = line.map((_, i): readonly [number, number] => {
    const a = way[Math.max(0, i - 1)]!, b = way[Math.min(way.length - 1, i)]!, sx = -(a[1] + b[1]), sz = a[0] + b[0], l = Math.sqrt(sx * sx + sz * sz), k = wide / 2 / Math.max(0.35, (sx * -b[1] + sz * b[0]) / l);
    return [(sx / l) * k, (sz / l) * k];
  });
  return way.map((_, i) => { const a = line[i]!, b = line[i + 1]!, p = across[i]!, q = across[i + 1]!; return { ...more, y: a[2], rise: b[2], shape: [[round(a[0] + p[0]), round(a[1] + p[1])], [round(a[0] - p[0]), round(a[1] - p[1])], [round(b[0] - q[0]), round(b[1] - q[1])], [round(b[0] + q[0]), round(b[1] + q[1])]] }; });
}
/** The side of every piece of a `band` to the right of whoever goes along it, and to the left. */
export const RIGHT_OF_WAY = 1, LEFT_OF_WAY = 3;
/** A stair round (x, z): its middle `r` away, from one angle to another in turns (0 looks along +z, a quarter along +x). One tier holds less than a whole turn. */
export const wind = (x: number, z: number, r: number, wide: number, from: number, to: number, y0: number, y1: number, more: Omit<FloorPiece, 'shape' | 'y' | 'rise'>): FloorPiece[] => {
  const n = Math.max(1, Math.ceil(Math.abs(to - from) * 24)); return band(Array.from({ length: n + 1 }, (_, i): Knot3 => { const a = (from + ((to - from) * i) / n) * Math.PI * 2; return [x + Math.sin(a) * r, z + Math.cos(a) * r, y0 + ((y1 - y0) * i) / n]; }), wide, more);
};
/** Millimetres, so that pieces which meet really share their corners. */
const round = (v: number): number => Math.round(v * 1000) / 1000;
