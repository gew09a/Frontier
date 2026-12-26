import type { Bounds, Collider } from '../world.ts';
import type { DungeonDef, FloorPiece, GateDef, Pt, RoomDef } from './types.ts';

/**
 * From convex pieces of floor to a building: one height per place, walls along the common outline, and
 * faces where one floor ends above another. Server, prediction and pictures all read this.
 *
 * It cannot leak: a wall stands wherever no other piece carries on, so the only way out of a piece is
 * into another one.
 */
export interface WallSeg {
  ax: number; az: number; bx: number; bz: number;
  /** Into the room. */
  nx: number; nz: number;
  /** Floor at both ends, and where it stops. */
  ya: number; yb: number; top: number;
  room: string;
}
/** A place where the floor breaks off: the higher ground at both ends, and the lower. */
export interface LedgeSeg { ax: number; az: number; bx: number; bz: number; /** Toward the lower side. */ nx: number; nz: number; hiA: number; hiB: number; loA: number; loB: number; room: string }

/** Above an opening into somewhere lower: the wall goes on from the neighbour's ceiling to one's own. */
export interface LintelSeg { ax: number; az: number; bx: number; bz: number; /** Into the higher room. */ nx: number; nz: number; from: number; top: number; room: string; to: string }

interface Edge { ax: number; az: number; bx: number; bz: number; /** Outward. */ nx: number; nz: number; len: number }
interface Piece { def: FloorPiece; edges: readonly Edge[]; minX: number; maxX: number; minZ: number; maxZ: number; /** Steps: what it rises from. */ base: number; /** Place in the list. */ i: number }

export interface DungeonGround {
  readonly bounds: Bounds;
  readonly walls: readonly WallSeg[];
  readonly ledges: readonly LedgeSeg[];
  readonly lintels: readonly LintelSeg[];
  /** Walls and furniture. Gates come and go (see gateCollider). */
  readonly colliders: readonly Collider[];
  readonly pieces: readonly FloorPiece[];
  height(x: number, z: number): number;
  /** Is there floor? */
  inside(x: number, z: number): boolean;
  roomAt(x: number, z: number): RoomDef | null;
}

/** Walls are this thick, away from the room. More than any step of a dash (see DASH_STEP_M). */
export const WALL_M = 0.9;
const CELL = 4;
const OUT = 0.06;
/** Floors that differ by less are one floor. */
const LEDGE = 0.22;

const keyOf = (cx: number, cz: number): number => (cx + 2048) * 4096 + cz + 2048;

function pieceOf(def: FloorPiece, index: number): Piece {
  const s = def.shape, n = s.length;
  let area = 0;
  for (let i = 0; i < n; i++) { const [x0, z0] = s[i]!, [x1, z1] = s[(i + 1) % n]!; area += x0 * z1 - x1 * z0; }
  const pts = area > 0 ? s : [...s].reverse();
  const edges = pts.map(([ax, az], i): Edge => {
    const [bx, bz] = pts[(i + 1) % n]!, len = Math.hypot(bx - ax, bz - az);
    // With this winding the inside lies to the left of a → b in (x, z), so outward is to the right.
    return { ax, az, bx, bz, nx: (bz - az) / len, nz: -(bx - ax) / len, len };
  });
  return { def, edges, minX: Math.min(...pts.map((p) => p[0])), maxX: Math.max(...pts.map((p) => p[0])), minZ: Math.min(...pts.map((p) => p[1])), maxZ: Math.max(...pts.map((p) => p[1])), base: def.base ?? 0, i: index };
}

/** How far inside, negative outside. */
function depthIn(p: Piece, x: number, z: number): number {
  let d = Infinity;
  for (const e of p.edges) d = Math.min(d, (e.ax - x) * e.nx + (e.az - z) * e.nz);
  return d;
}

function heightIn(p: Piece, x: number, z: number): number {
  const { def } = p;
  if (def.ramp) {
    const [fx, fz] = def.ramp.from, dx = def.ramp.to[0] - fx, dz = def.ramp.to[1] - fz, t = ((x - fx) * dx + (z - fz) * dz) / (dx * dx + dz * dz);
    return def.y + (def.ramp.y - def.y) * Math.max(0, Math.min(1, t));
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

export function buildGround(def: Pick<DungeonDef, 'floors' | 'rooms' | 'props'>, solid: (kind: string) => { r?: number; hx?: number; hz?: number; h: number } | null): DungeonGround {
  const pieces = def.floors.map(pieceOf), rooms = new Map(def.rooms.map((r) => [r.id, r]));
  const cells = new Map<number, Piece[]>();
  for (const p of pieces) {
    if (!rooms.has(p.def.room)) throw new Error(`floor in unknown room ${p.def.room}`);
    for (let cx = Math.floor((p.minX - 0.5) / CELL); cx <= Math.floor((p.maxX + 0.5) / CELL); cx++) for (let cz = Math.floor((p.minZ - 0.5) / CELL); cz <= Math.floor((p.maxZ + 0.5) / CELL); cz++) {
      const k = keyOf(cx, cz), list = cells.get(k);
      if (list) list.push(p); else cells.set(k, [p]);
    }
  }
  const none: Piece[] = [], low = Math.min(...def.floors.map((f) => Math.min(f.y, f.ramp?.y ?? f.y))) - 3;
  /** The last piece in the list that is there wins: a dais is written after the hall it stands in. */
  const pieceAt = (x: number, z: number, before = Infinity): Piece | null => {
    const list = cells.get(keyOf(Math.floor(x / CELL), Math.floor(z / CELL))) ?? none;
    for (let i = list.length - 1; i >= 0; i--) { const p = list[i]!; if (p.i < before && x >= p.minX - 1e-6 && x <= p.maxX + 1e-6 && z >= p.minZ - 1e-6 && z <= p.maxZ + 1e-6 && depthIn(p, x, z) >= -1e-6) return p; }
    return null;
  };
  for (const p of pieces) {
    if (!p.def.steps || p.def.base !== undefined) continue;
    const e = p.edges[0]!, under = pieceAt((e.ax + e.bx) / 2 + e.nx * OUT, (e.az + e.bz) / 2 + e.nz * OUT, p.i);
    if (!under) throw new Error(`steps in ${p.def.room} lead nowhere`);
    p.base = heightIn(under, (e.ax + e.bx) / 2, (e.az + e.bz) / 2);
  }
  const heightOf = (p: Piece, x: number, z: number): number => {
    const h = heightIn(p, x, z);
    if (!p.def.steps || p.def.y < p.base) return h;
    const under = pieceAt(x, z, p.i);
    return under ? Math.max(h, heightOf(under, x, z)) : h;
  };
  // Rounding must never open a crack between two pieces that share an edge: whoever stands on it stands on one of them.
  const height = (x: number, z: number): number => { const p = pieceAt(x, z); return p ? heightOf(p, x, z) : low; };
  const roomAt = (x: number, z: number): RoomDef | null => { const p = pieceAt(x, z); return p ? rooms.get(p.def.room)! : null; };

  const walls: WallSeg[] = [], ledges: LedgeSeg[] = [], lintels: LintelSeg[] = [];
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
    const at = (t: number): Pt => [e.ax + (e.bx - e.ax) * t, e.az + (e.bz - e.az) * t];
    for (const [t0, t1] of open) {
      if ((t1 - t0) * e.len < 0.05) continue;
      const [ax, az] = at(t0), [bx, bz] = at(t1);
      walls.push({ ax, az, bx, bz, nx: -e.nx, nz: -e.nz, ya: height(ax + e.nx * -OUT, az + e.nz * -OUT), yb: height(bx + e.nx * -OUT, bz + e.nz * -OUT), top: rooms.get(p.def.room)!.top, room: p.def.room });
    }
    // Where another floor carries on lower down (or higher up), there is a face to look at.
    for (const [t0, t1] of along) {
      const n = Math.max(1, Math.ceil(((t1 - t0) * e.len) / 2));
      for (let k = 0; k < n; k++) {
        const a = at(t0 + ((t1 - t0) * k) / n), b = at(t0 + ((t1 - t0) * (k + 1)) / n), mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
        if (pieceAt(mx - ox, mz - oz) !== p) continue;
        const sample = (q: Pt, side: number): number => height(q[0] + (mx - q[0]) * 0.02 + ox * side, q[1] + (mz - q[1]) * 0.02 + oz * side);
        const ia = sample(a, -1), ib = sample(b, -1), oa = sample(a, 1), ob = sample(b, 1), gap = (ia + ib - oa - ob) / 2;
        // Told once, by the higher side.
        if (gap > LEDGE) ledges.push({ ax: a[0], az: a[1], bx: b[0], bz: b[1], nx: e.nx, nz: e.nz, hiA: ia, hiB: ib, loA: oa, loB: ob, room: p.def.room });
        // Round a hole in the middle of a floor that has no side there: the hole tells it.
        const q = gap < -LEDGE ? pieceAt(mx + ox, mz + oz) : null;
        if (q && depthIn(q, mx, mz) > 0.15) ledges.push({ ax: a[0], az: a[1], bx: b[0], bz: b[1], nx: -e.nx, nz: -e.nz, hiA: oa, hiB: ob, loA: ia, loB: ib, room: q.def.room });
      }
    }
  }
  const bounds: Bounds = { minX: Math.min(...pieces.map((p) => p.minX)) - 2, maxX: Math.max(...pieces.map((p) => p.maxX)) + 2, minZ: Math.min(...pieces.map((p) => p.minZ)) - 2, maxZ: Math.max(...pieces.map((p) => p.maxZ)) + 2 };
  return {
    bounds, walls, ledges, lintels, pieces: def.floors, height, roomAt,
    inside: (x, z) => pieceAt(x, z) !== null,
    // Walls last: whoever is squeezed between a crate and a wall is pushed out by the wall in the end, not by the crate.
    colliders: [...def.props.flatMap((q): Collider[] => {
      const s = q.soft ? null : solid(q.kind), k = q.s ?? 1;
      if (!s) return [];
      return [s.r !== undefined ? { k: 'circle', x: q.x, z: q.z, r: s.r * k, h: s.h * k, tag: q.kind } : { k: 'box', x: q.x, z: q.z, hx: s.hx! * k, hz: s.hz! * k, yaw: q.yaw ?? 0, h: s.h * k, tag: q.kind }];
    }), ...walls.map(wallCollider)],
  };
}

/** Outside of the floor, one wall thick, and a little longer at both ends so that corners close. */
function wallCollider(w: WallSeg): Collider {
  const len = Math.hypot(w.bx - w.ax, w.bz - w.az), h = Math.max(2, w.top - Math.min(w.ya, w.yb));
  return { k: 'box', x: (w.ax + w.bx) / 2 - (w.nx * WALL_M) / 2, z: (w.az + w.bz) / 2 - (w.nz * WALL_M) / 2, hx: len / 2, hz: WALL_M / 2, yaw: Math.atan2(w.nx, w.nz), h, tag: 'wall' };
}

/** A shut gate. Water too deep to cross can be seen across. */
export function gateCollider(g: GateDef): Collider {
  return { k: 'box', x: g.x, z: g.z, hx: g.w / 2, hz: g.kind === 'deep' ? 0.5 : 0.45, yaw: g.yaw, h: g.kind === 'deep' || g.kind === 'bars' || g.kind === 'portcullis' ? 1.2 : g.h, tag: `gate:${g.kind}` };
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
/** Millimetres, so that pieces which meet really share their corners. */
const round = (v: number): number => Math.round(v * 1000) / 1000;
