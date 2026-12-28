import { onSheet, sheetOf, trueX } from '../caves/under.ts';
import { getsUp, isWall } from '../movement.ts';
import { resolveCollisions, type Bounds, type CollisionWorld } from '../world.ts';

/**
 * The way through a building, on a grid of one metre. Local steering is enough in the open; here there are
 * corners, pillars and holes in the floor. A field holds for every cell how far it is to one goal, so any
 * number of enemies after the same player share one. Enemies, bots and the reachability tests use it.
 *
 * Where one floor lies over another each tier has a page of its own, one after the other in the same lists, and `over` says where a
 * step leads from one page onto another.
 */
export interface NavPage { readonly sheet: number; /** True places. */ readonly minX: number; readonly minZ: number; readonly cols: number; readonly rows: number; /** Its first cell. */ readonly from: number }
export interface NavGrid {
  /** Those of the first page: nearly always the only one. */
  readonly cols: number; readonly rows: number;
  readonly minX: number; readonly minZ: number;
  /** Bit per neighbour one can step to from here (see DIRS); 0 = nobody can stand here. */
  readonly links: Uint8Array;
  readonly free: Uint8Array;
  readonly y: Float32Array;
  readonly pages: readonly NavPage[];
  /** Land, and one floor over another: height counts. */
  readonly wide: boolean;
  /** From this cell in one step to those of other pages, and to this cell from those. */
  readonly over: Map<number, number[]>; readonly back: Map<number, number[]>;
}
/** `wave`: the cells it has got to and not yet gone on from. */
export interface NavField { readonly grid: NavGrid; readonly dist: Uint16Array; readonly goal: number; wave: number[]; readonly most: number }

const DIRS = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]] as const;
const COST = [10, 14, 10, 14, 10, 14, 10, 14] as const, OVER_COST = 12;
export const NOWHERE = 0xffff;
/** More than this within an elbow's width is a face, not a stair. */
const FACE_M = 1.3, ELBOW_M = 0.42;
/** Rise over run that needs no second look. */
const GENTLE = 0.3;
/** Of what feet get up, so much is a way: whoever comes a little from the side finds it steeper. */
const EASE = 0.85;
/** Up to here one cuts across; steeper ground is crossed from cell to cell, as it has been looked at. */
const CUTS = 0.45;
type Inside = (x: number, z: number) => boolean;

/** `r`: how much room a body needs. `drops`: may one jump down ledges? Only players do. */
export function buildNav(world: CollisionWorld, inside: Inside, r = 0.55, drops = false): NavGrid {
  const pages: NavPage[] = [], page = (sheet: number, b: Bounds): void => { const { from, cols, rows } = pages.at(-1) ?? { from: 0, cols: 0, rows: 0 }; pages.push({ sheet, minX: b.minX, minZ: b.minZ, cols: Math.ceil(b.maxX - b.minX), rows: Math.ceil(b.maxZ - b.minZ), from: from + cols * rows }); };
  if (world.floors) world.floors.bounds.forEach((b, i) => page(world.floors!.sheets[i]!, { minX: Math.floor(b.minX), maxX: Math.ceil(b.maxX), minZ: Math.floor(b.minZ), maxZ: Math.ceil(b.maxZ) })); else page(0, world.bounds);
  const last = pages.at(-1)!, n = last.from + last.cols * last.rows, first = pages[0]!;
  const g: NavGrid = { cols: first.cols, rows: first.rows, minX: first.minX, minZ: first.minZ, links: new Uint8Array(n), free: new Uint8Array(n), y: new Float32Array(n), pages, wide: world.floors !== undefined, over: new Map(), back: new Map() };
  for (const p of pages) look(g, p, world, inside, r, drops, 0, 0, p.cols - 1, p.rows - 1);
  for (const p of pages) step(g, p, world, inside, drops, 0, 0, p.cols - 1, p.rows - 1);
  return g;
}
/** A gate has opened or shut: only what lies round it is looked at again. `m`: how far round. */
export function mendNav(g: NavGrid, world: CollisionWorld, inside: Inside, x: number, z: number, m: number, r = 0.55, drops = false): void {
  const p = pageAt(g, x); if (!p) return;
  const i = Math.floor(x - onSheet(p.minX, p.sheet)), j = Math.floor(z - p.minZ), w = Math.ceil(m), cut = (v: number, most: number): number => Math.max(0, Math.min(most, v));
  look(g, p, world, inside, r, drops, cut(i - w, p.cols - 1), cut(j - w, p.rows - 1), cut(i + w, p.cols - 1), cut(j + w, p.rows - 1));
  step(g, p, world, inside, drops, cut(i - w - 1, p.cols - 1), cut(j - w - 1, p.rows - 1), cut(i + w + 1, p.cols - 1), cut(j + w + 1, p.rows - 1));
}
/** One of one's own, to mend as one likes. The heights are everybody's: a door changes who gets through, and never how high the ground lies. */
export const copyNav = (g: NavGrid): NavGrid => ({ ...g, links: g.links.slice(), free: g.free.slice(), over: new Map([...g.over].map(([k, l]) => [k, [...l]])), back: new Map([...g.back].map(([k, l]) => [k, [...l]])) });

/** Where somebody can stand, in cells i0 to i1 and j0 to j1 of a page. */
function look(g: NavGrid, p: NavPage, world: CollisionWorld, inside: Inside, r: number, drops: boolean, i0: number, j0: number, i1: number, j1: number): void {
  const { free, y } = g, { cols, rows, minZ, from } = p, minX = onSheet(p.minX, p.sheet);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const x = minX + i + 0.5, z = minZ + j + 0.5, k = from + j * cols + i;
    free[k] = 0;
    if (!inside(x, z)) continue;
    const q = resolveCollisions(world, x, z, r);
    if (Math.abs(q.x - x) > 0.05 || Math.abs(q.z - z) > 0.05) continue;
    y[k] = world.height(x, z);
    // Where another tier begins one is on that one.
    if (world.floors && (world.floors.shift(x, z, y[k]!) !== 0 || isWall(world, x, z))) continue;
    free[k] = 1;
  }
  // Rock faces and the edges of holes are only a step in the height of the floor, no collider: a way right along one
  // would be right on paper, and whoever walks it hangs at the first corner. Looked at only where the floor makes a step.
  const cramped: number[] = [];
  for (let j = Math.max(1, j0); j <= Math.min(rows - 2, j1); j++) for (let i = Math.max(1, i0); i <= Math.min(cols - 2, i1); i++) {
    const k = from + j * cols + i, h = y[k]!;
    if (!free[k] || !DIRS.some(([dx, dz]) => { const k2 = k + dz * cols + dx; return !free[k2] || Math.abs(y[k2]! - h) > FACE_M; })) continue;
    const x = minX + i + 0.5, z = minZ + j + 0.5;
    if (DIRS.some(([dx, dz]) => { const n = Math.hypot(dx, dz), px = x + (dx / n) * ELBOW_M, pz = z + (dz / n) * ELBOW_M, d = world.floors || inside(px, pz) ? world.height(px, pz) - h : 0; return d > FACE_M || ((!drops || world.floors) && d < -FACE_M); })) cramped.push(k);
  }
  for (const k of cramped) free[k] = 0;
}
const file = (m: Map<number, number[]>, k: number, v: number): void => { const l = m.get(k); if (l) l.push(v); else m.set(k, [v]); };
/** And where one gets to from there in one step. */
function step(g: NavGrid, p: NavPage, world: CollisionWorld, inside: Inside, drops: boolean, i0: number, j0: number, i1: number, j1: number): void {
  const { free, y, links } = g, { cols, rows, minZ, from } = p, minX = onSheet(p.minX, p.sheet), climb = (world.climb ?? 1.1) * 0.92;
  /** Straight from cell to cell without anything in between? Looked at half way, floors included. */
  const passable = (k: number, i: number, j: number, d: number): boolean => {
    const [dx, dz] = DIRS[d]!, i2 = i + dx, j2 = j + dz;
    if (i2 < 0 || j2 < 0 || i2 >= cols || j2 >= rows) return false;
    const k2 = from + j2 * cols + i2;
    if (!free[k2]) return false;
    if (dx !== 0 && dz !== 0 && (!free[from + j * cols + i2] || !free[from + j2 * cols + i])) return false;
    let was = y[k]!;
    const x = minX + i + 0.5, z = minZ + j + 0.5, len = Math.hypot(dx, dz);
    // On land steepness counts as it does for feet. Most of it is gentle, and needs no second look.
    if (world.floors) { if (Math.abs(y[k2]! - was) < GENTLE * len) return true; const x2 = x + dx, z2 = z + dz; return getsUp(world, x, z, x2, z2, EASE) && getsUp(world, x2, z2, x, z, EASE); }
    for (let s = 1; s <= 4; s++) {
      const h = s === 4 ? y[k2]! : world.height(x + (dx * s) / 4, z + (dz * s) / 4), rise = h - was;
      if (rise > climb * (len / 4) + 0.03 || (!drops && rise < -climb * (len / 4) - 0.03)) return false;
      was = h;
    }
    return true;
  };
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const k = from + j * cols + i, old = g.over.get(k);
    if (old) { g.over.delete(k); for (const q of old) { const l = g.back.get(q)!; l.splice(l.indexOf(k), 1); } }
    links[k] = 0;
    if (!free[k]) continue;
    let bits = 0;
    for (let d = 0; d < 8; d++) if (passable(k, i, j, d)) bits |= 1 << d; else if (world.floors) {
      const to = across(g, world, k, minX + i + 0.5, minZ + j + 0.5, d, drops, climb);
      if (to >= 0) { file(g.over, k, to); file(g.back, to, k); }
    }
    links[k] = bits;
  }
}
/** The cell of another page somebody is on who has gone from this one to there; -1: he has not changed over, or cannot get there. */
function across(g: NavGrid, world: CollisionWorld, k: number, x0: number, z0: number, d: number, drops: boolean, climb: number): number {
  const [dx, dz] = DIRS[d]!, x = x0 + dx, z = z0 + dz, h = world.height(x, z), { shift } = world.floors!; let off = shift(x, z, h);
  // Over an edge: he lands on the highest floor under his feet, whatever his own tier has down there, and gets there only where no wall stands at the edge.
  if (drops && h < g.y[k]! - FACE_M) { off = shift(x, z, g.y[k]!); if (off !== 0 && !open(world, x0, z0, dx, dz)) return -1; }
  if (off === 0) return -1;
  const rise = h - g.y[k]!; if (rise > climb * 1.42 + 0.3 || (!drops && rise < -climb * 1.42 - 0.3)) return -1;
  const q = pageAt(g, x + off); if (!q) return -1;
  const i = Math.floor(x + off - onSheet(q.minX, q.sheet)), j = Math.floor(z - q.minZ); if (i < 0 || j < 0 || i >= q.cols || j >= q.rows) return -1;
  const to = q.from + j * q.cols + i; return g.free[to] ? to : -1;
}

/** One step from there with nothing to climb over: no parapet, no rail. */
function open(world: CollisionWorld, x0: number, z0: number, dx: number, dz: number): boolean {
  for (let t = 0.25; t <= 1; t += 0.25) { const x = x0 + dx * t, z = z0 + dz * t, q = resolveCollisions(world, x, z, 0.3); if (Math.abs(q.x - x) > 0.02 || Math.abs(q.z - z) > 0.02) return false; }
  return true;
}
const pageAt = (g: NavGrid, x: number): NavPage | undefined => { if (g.pages.length === 1) return g.pages[0]; const s = sheetOf(x); return g.pages.find((p) => p.sheet === s); };
const pageOf = (g: NavGrid, k: number): NavPage => { for (let i = g.pages.length - 1; i > 0; i--) if (k >= g.pages[i]!.from) return g.pages[i]!; return g.pages[0]!; };
const leftOf = (p: NavPage): number => (p.sheet === 0 ? p.minX : onSheet(p.minX, p.sheet));

/** The free cell at or next to a place, or -1. */
export function cellAt(g: NavGrid, x: number, z: number): number {
  const p = pageAt(g, x); if (!p) return -1;
  const left = leftOf(p), i = Math.floor(x - left), j = Math.floor(z - p.minZ);
  let best = -1, bestD = Infinity;
  for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) {
    const a = i + di, b = j + dj;
    if (a < 0 || b < 0 || a >= p.cols || b >= p.rows || !g.free[p.from + b * p.cols + a]) continue;
    const d = Math.hypot(left + a + 0.5 - x, p.minZ + b + 0.5 - z);
    if (d < bestD) { bestD = d; best = p.from + b * p.cols + a; }
  }
  return best;
}
/** Can one stand in the square metre this place is in? */
export function isFree(g: NavGrid, x: number, z: number): boolean { const p = pageAt(g, x); if (!p) return false; const i = Math.floor(x - leftOf(p)), j = Math.floor(z - p.minZ); return i >= 0 && j >= 0 && i < p.cols && j < p.rows && g.free[p.from + j * p.cols + i] === 1; }
/** The cells round a place, `r` to every side, whether or not one can stand there. */
export function cellsRound(g: NavGrid, x: number, z: number, r: number): number[] {
  const p = pageAt(g, x), out: number[] = []; if (!p) return out;
  const i = Math.floor(x - leftOf(p)), j = Math.floor(z - p.minZ);
  for (let b = Math.max(0, j - r); b <= Math.min(p.rows - 1, j + r); b++) for (let a = Math.max(0, i - r); a <= Math.min(p.cols - 1, i + r); a++) out.push(p.from + b * p.cols + a);
  return out;
}
/** Everywhere one gets from a cell: 1. */
export function floodNav(g: NavGrid, from: number): Uint8Array {
  const seen = new Uint8Array(g.free.length); if (from < 0) return seen;
  const todo = [from]; seen[from] = 1;
  while (todo.length > 0) {
    const k = todo.pop()!, { cols } = pageOf(g, k);
    for (let d = 0; d < 8; d++) { if (!(g.links[k]! & (1 << d))) continue; const k2 = k + DIRS[d]![1] * cols + DIRS[d]![0]; if (!seen[k2]) { seen[k2] = 1; todo.push(k2); } }
    for (const k2 of g.over.get(k) ?? NONE) if (!seen[k2]) { seen[k2] = 1; todo.push(k2); }
  }
  return seen;
}
/** The middle of a cell, as the game has it. */
export const placeOf = (g: NavGrid, k: number): { x: number; z: number } => { const p = pageOf(g, k), q = k - p.from, i = q % p.cols; return { x: leftOf(p) + i + 0.5, z: p.minZ + (q - i) / p.cols + 0.5 }; };

/** How far to (x, z) from everywhere, up to `reach` metres. Ways are walked toward the goal, so links are read from the other end. */
export const navField = (g: NavGrid, x: number, z: number, reach = 200): NavField => growField(startField(g, x, z, reach));
/** The same, not worked out yet: `growField` goes on with it as far as somebody needs it. */
export function startField(g: NavGrid, x: number, z: number, reach = 200, into?: Uint16Array): NavField {
  const dist = (into ?? new Uint16Array(g.free.length)).fill(NOWHERE), goal = cellAt(g, x, z);
  if (goal >= 0) dist[goal] = 0;
  // `into`: the list of a field nobody needs any more.
  return { grid: g, dist, goal, wave: goal < 0 ? [] : [goal], most: reach * 10 };
}
/** So many waves more than it takes to get there: a longer way round may have come first. */
const SETTLES = 3;
/** On to everywhere, or until it has come to `until`. Whoever chases somebody ten metres off does not need to know the way from the other end of the valley. */
export function growField(f: NavField, until = -1): NavField {
  const { grid: g, dist, most } = f, { links, back } = g, one = g.pages.length === 1; let { wave } = f, more = Infinity;
  if (until >= 0 && dist[until] !== NOWHERE) return f;
  // Buckets of ten: straight steps cost 10, diagonal ones 14. Nearly sorted is enough, a cell may be looked at twice.
  while (wave.length > 0 && more > 0) {
    if (until >= 0 && more === Infinity && dist[until] !== NOWHERE) more = SETTLES;
    more--;
    const next: number[] = [];
    for (const k of wave) {
      const at = dist[k]!;
      if (at >= most) continue;
      const { cols, rows, from } = one ? g.pages[0]! : pageOf(g, k), q = k - from, i = q % cols, j = (q - i) / cols;
      for (let d = 0; d < 8; d++) {
        const [dx, dz] = DIRS[d]!, i2 = i + dx, j2 = j + dz;
        if (i2 < 0 || j2 < 0 || i2 >= cols || j2 >= rows) continue;
        const k2 = from + j2 * cols + i2;
        // From there to here is the opposite direction.
        if (!(links[k2]! & (1 << ((d + 4) % 8)))) continue;
        const c = at + COST[d]!;
        if (c < dist[k2]!) { dist[k2] = c; next.push(k2); }
      }
      if (!one) for (const k2 of back.get(k) ?? NONE) if (at + OVER_COST < dist[k2]!) { dist[k2] = at + OVER_COST; next.push(k2); }
    }
    wave = next;
  }
  f.wave = wave;
  return f;
}
const NONE: readonly number[] = [];

/** Metres to the goal along the way, or Infinity. */
export const wayLength = (f: NavField, x: number, z: number): number => { const k = cellAt(f.grid, x, z); return k < 0 || f.dist[k] === NOWHERE ? Infinity : f.dist[k]! / 10; };

/** Can one walk from cell to cell in a straight line? Every cell the line touches has to be free, and joined to the one before. */
export function straightWay(g: NavGrid, a: number, b: number): boolean {
  if (a < 0 || b < 0) return false;
  const p = pageOf(g, a), { cols, from } = p; if (b < from || b >= from + cols * p.rows) return false;
  const ax = (a - from) % cols, az = (a - from - ax) / cols, bx = (b - from) % cols, bz = (b - from - bx) / cols, n = Math.max(Math.abs(bx - ax), Math.abs(bz - az));
  let px = ax, pz = az;
  for (let s = 1; s <= n; s++) {
    const cx = Math.round(ax + ((bx - ax) * s) / n), cz = Math.round(az + ((bz - az) * s) / n), dx = cx - px, dz = cz - pz;
    // Index of the direction in DIRS.
    const d = dx === 1 ? (dz === 1 ? 1 : dz === 0 ? 0 : 7) : dx === 0 ? (dz === 1 ? 2 : 6) : dz === 1 ? 3 : dz === 0 ? 4 : 5;
    if (!(g.links[from + pz * cols + px]! & (1 << d))) return false;
    if (g.wide && Math.abs(g.y[from + cz * cols + cx]! - g.y[from + pz * cols + px]!) > CUTS * (dx !== 0 && dz !== 0 ? 1.42 : 1)) return false;
    px = cx; pz = cz;
  }
  return true;
}

const at = { x: 0, z: 0 };
/**
 * Where to head from (x, z): as far along the way as one can walk in a straight line, at most `look`
 * cells ahead. Null: no way, or already there. One object, overwritten by every call. Where the way goes on along another tier it is
 * given on one's own, for feet find the other one by themselves; `there`: on the one it lies on.
 */
export function wayPoint(f: NavField, x: number, z: number, look = 7, there = false): { x: number; z: number } | null {
  const { grid: g, dist } = f;
  let k = cellAt(g, x, z);
  if (k < 0 || dist[k] === NOWHERE || k === f.goal) return null;
  const start = k, { cols } = pageOf(g, k);
  let best = -1, over = -1;
  for (let s = 0; s < look && k !== f.goal; s++) {
    let to = -1, low = dist[k]!; over = -1;
    for (let d = 0; d < 8; d++) {
      if (!(g.links[k]! & (1 << d))) continue;
      const k2 = k + DIRS[d]![1] * cols + DIRS[d]![0];
      if (dist[k2]! < low) { low = dist[k2]!; to = k2; }
    }
    if (g.over.size > 0) for (const k2 of g.over.get(k) ?? NONE) if (dist[k2]! < low) { low = dist[k2]!; over = k2; }
    // From here it goes on along another tier: up to the line first, then over it.
    if (over >= 0) { if (k === start) { best = over; } break; }
    if (to < 0) break;
    k = to;
    if (best < 0 || straightWay(g, start, k)) best = k; else break;
  }
  if (best < 0) return null;
  const to = placeOf(g, best), mine = pageOf(g, start).sheet;
  at.x = !there && best === over && mine !== pageOf(g, best).sheet ? onSheet(trueX(to.x), mine) : to.x; at.z = to.z;
  return at;
}
