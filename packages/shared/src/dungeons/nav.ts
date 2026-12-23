import { resolveCollisions, type CollisionWorld } from '../world.ts';

/**
 * The way through a building, on a grid of one metre. Local steering is enough in the open; here there are
 * corners, pillars and holes in the floor. A field holds for every cell how far it is to one goal, so any
 * number of enemies after the same player share one. Enemies, bots and the reachability tests use it.
 */
export interface NavGrid {
  readonly cols: number; readonly rows: number;
  readonly minX: number; readonly minZ: number;
  /** Bit per neighbour one can step to from here (see DIRS); 0 = nobody can stand here. */
  readonly links: Uint8Array;
  readonly free: Uint8Array;
}
export interface NavField { readonly grid: NavGrid; readonly dist: Uint16Array; readonly goal: number }

const DIRS = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]] as const;
const COST = [10, 14, 10, 14, 10, 14, 10, 14] as const;
export const NOWHERE = 0xffff;
/** More than this within an elbow's width is a face, not a stair. */
const FACE_M = 1.3, ELBOW_M = 0.42;

/** `r`: how much room a body needs. `drops`: may one jump down ledges? Only players do. */
export function buildNav(world: CollisionWorld, inside: (x: number, z: number) => boolean, r = 0.55, drops = false): NavGrid {
  const { minX, minZ, maxX, maxZ } = world.bounds, cols = Math.ceil(maxX - minX), rows = Math.ceil(maxZ - minZ), n = cols * rows;
  const free = new Uint8Array(n), y = new Float32Array(n), links = new Uint8Array(n), climb = (world.climb ?? 1.1) * 0.92;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const x = minX + i + 0.5, z = minZ + j + 0.5, k = j * cols + i;
    if (!inside(x, z)) continue;
    const p = resolveCollisions(world, x, z, r);
    if (Math.abs(p.x - x) > 0.05 || Math.abs(p.z - z) > 0.05) continue;
    free[k] = 1; y[k] = world.height(x, z);
  }
  // Rock faces and the edges of holes are only a step in the height of the floor, no collider: a way right along one
  // would be right on paper, and whoever walks it hangs at the first corner. Looked at only where the floor makes a step.
  const cramped: number[] = [];
  for (let j = 1; j < rows - 1; j++) for (let i = 1; i < cols - 1; i++) {
    const k = j * cols + i, h = y[k]!;
    if (!free[k] || !DIRS.some(([dx, dz]) => { const k2 = k + dz * cols + dx; return !free[k2] || Math.abs(y[k2]! - h) > FACE_M; })) continue;
    const x = minX + i + 0.5, z = minZ + j + 0.5;
    if (DIRS.some(([dx, dz]) => { const n = Math.hypot(dx, dz), px = x + (dx / n) * ELBOW_M, pz = z + (dz / n) * ELBOW_M, d = inside(px, pz) ? world.height(px, pz) - h : 0; return d > FACE_M || (!drops && d < -FACE_M); })) cramped.push(k);
  }
  for (const k of cramped) free[k] = 0;
  /** Straight from cell to cell without anything in between? Looked at half way, floors included. */
  const passable = (k: number, i: number, j: number, d: number): boolean => {
    const [dx, dz] = DIRS[d]!, i2 = i + dx, j2 = j + dz;
    if (i2 < 0 || j2 < 0 || i2 >= cols || j2 >= rows) return false;
    const k2 = j2 * cols + i2;
    if (!free[k2]) return false;
    if (dx !== 0 && dz !== 0 && (!free[j * cols + i2] || !free[j2 * cols + i])) return false;
    let from = y[k]!;
    const x = minX + i + 0.5, z = minZ + j + 0.5, len = Math.hypot(dx, dz);
    for (let s = 1; s <= 4; s++) {
      const h = s === 4 ? y[k2]! : world.height(x + (dx * s) / 4, z + (dz * s) / 4), rise = h - from;
      if (rise > climb * (len / 4) + 0.03 || (!drops && rise < -climb * (len / 4) - 0.03)) return false;
      from = h;
    }
    return true;
  };
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const k = j * cols + i;
    if (!free[k]) continue;
    let bits = 0;
    for (let d = 0; d < 8; d++) if (passable(k, i, j, d)) bits |= 1 << d;
    links[k] = bits;
  }
  return { cols, rows, minX, minZ, links, free };
}

/** The free cell at or next to a place, or -1. */
export function cellAt(g: NavGrid, x: number, z: number): number {
  const i = Math.floor(x - g.minX), j = Math.floor(z - g.minZ);
  let best = -1, bestD = Infinity;
  for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) {
    const a = i + di, b = j + dj;
    if (a < 0 || b < 0 || a >= g.cols || b >= g.rows || !g.free[b * g.cols + a]) continue;
    const d = Math.hypot(g.minX + a + 0.5 - x, g.minZ + b + 0.5 - z);
    if (d < bestD) { bestD = d; best = b * g.cols + a; }
  }
  return best;
}

/** How far to (x, z) from everywhere, up to `reach` metres. Ways are walked toward the goal, so links are read from the other end. */
export function navField(g: NavGrid, x: number, z: number, reach = 200): NavField {
  const dist = new Uint16Array(g.cols * g.rows).fill(NOWHERE), goal = cellAt(g, x, z);
  if (goal < 0) return { grid: g, dist, goal };
  // Buckets of ten: straight steps cost 10, diagonal ones 14. Nearly sorted is enough, a cell may be looked at twice.
  let wave = [goal], next: number[] = [];
  dist[goal] = 0;
  while (wave.length > 0) {
    next = [];
    for (const k of wave) {
      const at = dist[k]!;
      if (at >= reach * 10) continue;
      const i = k % g.cols, j = (k - i) / g.cols;
      for (let d = 0; d < 8; d++) {
        const [dx, dz] = DIRS[d]!, i2 = i + dx, j2 = j + dz;
        if (i2 < 0 || j2 < 0 || i2 >= g.cols || j2 >= g.rows) continue;
        const k2 = j2 * g.cols + i2;
        // From there to here is the opposite direction.
        if (!(g.links[k2]! & (1 << ((d + 4) % 8)))) continue;
        const c = at + COST[d]!;
        if (c < dist[k2]!) { dist[k2] = c; next.push(k2); }
      }
    }
    wave = next;
  }
  return { grid: g, dist, goal };
}

/** Metres to the goal along the way, or Infinity. */
export const wayLength = (f: NavField, x: number, z: number): number => { const k = cellAt(f.grid, x, z); return k < 0 || f.dist[k] === NOWHERE ? Infinity : f.dist[k]! / 10; };

/** Can one walk from cell to cell in a straight line? Every cell the line touches has to be free, and joined to the one before. */
export function straightWay(g: NavGrid, a: number, b: number): boolean {
  if (a < 0 || b < 0) return false;
  const ax = a % g.cols, az = (a - ax) / g.cols, bx = b % g.cols, bz = (b - bx) / g.cols, n = Math.max(Math.abs(bx - ax), Math.abs(bz - az));
  let px = ax, pz = az;
  for (let s = 1; s <= n; s++) {
    const cx = Math.round(ax + ((bx - ax) * s) / n), cz = Math.round(az + ((bz - az) * s) / n), dx = cx - px, dz = cz - pz;
    // Index of the direction in DIRS.
    const d = dx === 1 ? (dz === 1 ? 1 : dz === 0 ? 0 : 7) : dx === 0 ? (dz === 1 ? 2 : 6) : dz === 1 ? 3 : dz === 0 ? 4 : 5;
    if (!(g.links[pz * g.cols + px]! & (1 << d))) return false;
    px = cx; pz = cz;
  }
  return true;
}

const at = { x: 0, z: 0 };
/**
 * Where to head from (x, z): as far along the way as one can walk in a straight line, at most `look`
 * cells ahead. Null: no way, or already there. One object, overwritten by every call.
 */
export function wayPoint(f: NavField, x: number, z: number, look = 7): { x: number; z: number } | null {
  const { grid: g, dist } = f;
  let k = cellAt(g, x, z);
  if (k < 0 || dist[k] === NOWHERE || k === f.goal) return null;
  const start = k;
  let best = -1;
  for (let s = 0; s < look && k !== f.goal; s++) {
    const i = k % g.cols, j = (k - i) / g.cols;
    let to = -1, low = dist[k]!;
    for (let d = 0; d < 8; d++) {
      if (!(g.links[k]! & (1 << d))) continue;
      const k2 = (j + DIRS[d]![1]) * g.cols + i + DIRS[d]![0];
      if (dist[k2]! < low) { low = dist[k2]!; to = k2; }
    }
    if (to < 0) break;
    k = to;
    if (best < 0 || straightWay(g, start, k)) best = k; else break;
  }
  if (best < 0) return null;
  const i = best % g.cols;
  at.x = g.minX + i + 0.5; at.z = g.minZ + (best - i) / g.cols + 0.5;
  return at;
}
