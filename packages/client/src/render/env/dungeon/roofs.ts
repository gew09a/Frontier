import type { DungeonDef, RoomDef } from '@frontier/shared';
import { area, boxOf, holds, isRect, middle, without, wound, type Box, type Shape } from './flat.ts';
import { chance, drift, mixLay, stain, type Lay, type LitMesh } from './mesh.ts';
import { styleOf } from './styles.ts';

/**
 * What hangs over the rooms. Each roof is a height over the floor plan first and a mesh second: the walls
 * above an opening ask it where to begin, and the camera how high it may go. Drawn from below only, so
 * a camera that has gone through it looks down into the room.
 */
export interface Roof {
  room: RoomDef;
  shape: Shape;
  kind: 'groin' | 'barrel' | 'fan' | 'gable' | 'flat';
  /** Where it begins to curve. */
  spring: number;
  /** Lines the bays run along: where the half pillars go. */
  xs: readonly number[]; zs: readonly number[];
  height(x: number, z: number): number;
  /** Has it come down here? */
  gone(x: number, z: number): boolean;
  /** Its ribs hang this much lower, metres. */
  readonly hang: number;
}
/** How deep the ribs of a groined vault are, by half the width of a bay. */
const ribOf = (half: number): number => Math.min(0.3, half * 0.07);

const BEARS: ReadonlySet<string> = new Set(['pillar', 'column', 'low_pillar', 'arcade_pier']);
/** 0 at the springing (s = 1), 1 at the crown (s = 0). `point`: 1 is a half circle, more is Gothic. */
const arch = (s: number, point: number): number => { const k = Math.min(1, Math.abs(s)); return Math.sqrt(Math.max(0, point * point - (k + point - 1) ** 2)) / Math.sqrt(point * point - (point - 1) ** 2); };

/** From wall to wall by way of the pillars; whatever is still wider than `most` is halved. */
function lines(lo: number, hi: number, at: readonly number[], most: number): number[] {
  const list = [lo, hi];
  for (const v of at) if (v > lo + 1.2 && v < hi - 1.2 && list.every((q) => Math.abs(q - v) > 1.2)) list.push(v);
  list.sort((a, b) => a - b);
  return list.flatMap((v, i) => { const next = list[i + 1]; if (next === undefined) return [v]; const n = Math.max(1, Math.round((next - v) / most)); return Array.from({ length: n }, (_, k) => v + ((next - v) * k) / n); });
}

function roofOf(def: DungeonDef, room: RoomDef, shape: Shape): Roof {
  const b = boxOf(shape), { top } = room, floor = Math.max(...def.floors.filter((f) => f.room === room.id && !f.steps).map((f) => Math.max(f.y, f.ramp?.y ?? f.y))), w = b.x1 - b.x0, d = b.z1 - b.z0;
  const bears = def.props.filter((q) => BEARS.has(q.kind) && q.x > b.x0 - 0.5 && q.x < b.x1 + 0.5 && q.z > b.z0 - 0.5 && q.z < b.z1 + 0.5);
  const holes = room.roof === 'broken' ? def.props.filter((q) => q.kind === 'ray' && holds(shape, q.x, q.z)).map((q) => ({ x: q.x, z: q.z, r: 3.6 * (q.s ?? 1) })) : [];
  const gone = (x: number, z: number): boolean => holes.some((h) => Math.hypot(x - h.x, z - h.z) + (drift(x * 2.3, z * 2.3) - 0.5) * 4.5 + (chance(Math.round(x), Math.round(z)) - 0.5) * 1.6 < h.r);
  const own = { room, shape, gone };
  if (!isRect(shape)) {
    // An apse opens toward the room it belongs to: its crown lies on the seam. Anything else is a dome.
    const pts = wound(shape), seam = pts.findIndex((p, i) => { const q = pts[(i + 1) % pts.length]!, m = middle([p, q]); return def.floors.some((f) => f.room === room.id && f.shape !== shape && isRect(f.shape) && holds(f.shape, m[0], m[1])); });
    const c = seam >= 0 ? middle([pts[seam]!, pts[(seam + 1) % pts.length]!]) : middle(pts), rise = Math.min((top - floor) * 0.42, seam >= 0 ? 5.6 : 2.2);
    const share = (x: number, z: number): number => { let t = 0; pts.forEach((p, i) => { if (i === seam) return; const q = pts[(i + 1) % pts.length]!, l = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = (q[1] - p[1]) / l, nz = -(q[0] - p[0]) / l, far = (p[0] - c[0]) * nx + (p[1] - c[1]) * nz; if (far > 1e-3) t = Math.max(t, ((x - c[0]) * nx + (z - c[1]) * nz) / far); }); return t; };
    return { ...own, hang: 0.24, kind: 'fan', spring: top - rise, xs: [], zs: [], height: (x, z) => top - rise * (1 - arch(share(x, z), 1.35)) };
  }
  if (room.roof === 'timber' || (room.roof === 'broken' && room.top < 10)) {
    const alongZ = d >= w, span = alongZ ? w : d, rise = Math.min(w, d) >= 9 ? span * 0.27 : 0, mid = alongZ ? (b.x0 + b.x1) / 2 : (b.z0 + b.z1) / 2, bays = lines(alongZ ? b.z0 : b.x0, alongZ ? b.z1 : b.x1, [], 4.6);
    return { ...own, hang: 0, kind: rise ? 'gable' : 'flat', spring: top - 0.1, xs: alongZ ? [] : bays, zs: alongZ ? bays : [], height: (x, z) => top + rise * (1 - Math.min(1, Math.abs((alongZ ? x : z) - mid) / (span / 2))) };
  }
  if (room.roof === 'barrel' && bears.length === 0) {
    // The largest piece of a room runs its own way, a smaller one through the side by which it joins a larger: across it, it would stand open there.
    const size = (q: Box): number => (q.x1 - q.x0) * (q.z1 - q.z0), shared = (a0: number, a1: number, b0: number, b1: number): boolean => Math.min(a1, b1) - Math.max(a0, b0) > 0.5, meets = (u: number, v: number): boolean => Math.abs(u - v) < 0.2;
    let joins = b, through: 'x' | 'z' | null = null;
    for (const f of def.floors) if (f.room === room.id && !f.steps && f.shape !== shape) {
      const q = boxOf(f.shape), side = (meets(q.x1, b.x0) || meets(q.x0, b.x1)) && shared(q.z0, q.z1, b.z0, b.z1) ? 'x' : (meets(q.z1, b.z0) || meets(q.z0, b.z1)) && shared(q.x0, q.x1, b.x0, b.x1) ? 'z' : null;
      if (side && size(q) > size(joins)) { joins = q; through = side; }
    }
    const alongZ = through ? through === 'z' : d >= w, half = (alongZ ? w : d) / 2, rise = Math.min(half, (top - floor) * 0.42), mid = alongZ ? (b.x0 + b.x1) / 2 : (b.z0 + b.z1) / 2, bays = lines(alongZ ? b.z0 : b.x0, alongZ ? b.z1 : b.x1, [], 4.2);
    return { ...own, hang: 0.2, kind: 'barrel', spring: top - rise, xs: alongZ ? [] : bays, zs: alongZ ? bays : [], height: (x, z) => top - rise * (1 - arch(((alongZ ? x : z) - mid) / half, 1)) };
  }
  const xs = lines(b.x0, b.x1, bears.map((q) => q.x), room.roof === 'broken' ? 99 : 7), zs = lines(b.z0, b.z1, bears.map((q) => q.z), room.roof === 'broken' ? 99 : 7);
  const widest = Math.max(...xs.slice(1).map((v, i) => v - xs[i]!), ...zs.slice(1).map((v, i) => v - zs[i]!)), rise = Math.min((top - floor) * (room.roof === 'barrel' ? 0.36 : 0.4), widest * 0.5), point = room.roof === 'barrel' ? 1.05 : 1.4;
  const at = (list: readonly number[], v: number): number => { let i = 0; while (i + 2 < list.length && v > list[i + 1]!) i++; const a = list[i]!, c = list[i + 1]!; return Math.max(-1, Math.min(1, ((v - a) / (c - a)) * 2 - 1)); };
  return { ...own, hang: ribOf(Math.max(...xs.slice(1).map((v, i) => v - xs[i]!)) / 2) * 1.25, kind: 'groin', spring: top - rise, xs, zs, height: (x, z) => top - rise * (1 - Math.max(arch(at(xs, x), point), arch(at(zs, z), point))) };
}

export function roofsOf(def: DungeonDef): Roof[] {
  const out: Roof[] = [];
  for (const room of def.rooms) {
    if (room.roof === 'open') continue;
    for (const f of def.floors) if (f.room === room.id && !f.steps) out.push(roofOf(def, room, f.shape));
  }
  return out;
}
/** For the camera: how high there is room for its lens, ribs and all. Half of a rib is within what the lens keeps to itself anyway. */
export const roomUnder = (r: Roof, x: number, z: number): number => r.height(x, z) - r.hang * 0.55;
export function roofOver(roofs: readonly Roof[], x: number, z: number, room?: string): Roof | null { for (const r of roofs) if ((!room || r.room.id === room) && holds(r.shape, x, z)) return r; return null; }

const lay: Lay = { r: 0, g: 0, b: 0, surf: 'stone' };

/** A slope of the height, as a normal that looks down into the room. */
function normal(r: Roof, x: number, z: number, cx: number, cz: number, out: number[]): void {
  // Measured a little toward the middle of the facet: on a groin the two sides look different ways.
  const e = 0.06, px = x + (cx - x) * 0.12, pz = z + (cz - z) * 0.12, dx = (r.height(px + e, pz) - r.height(px - e, pz)) / (2 * e), dz = (r.height(px, pz + e) - r.height(px, pz - e)) / (2 * e), k = Math.min(1, 3 / (Math.hypot(dx, dz) || 1)), l = Math.hypot(dx * k, 1, dz * k);
  out.push((dx * k) / l, -1 / l, (dz * k) / l);
}

function facet(r: Roof, mesh: LitMesh, pts: readonly (readonly [number, number])[], thick = 0): void {
  const cx = pts.reduce((v, p) => v + p[0], 0) / pts.length, cz = pts.reduce((v, p) => v + p[1], 0) / pts.length;
  if (r.gone(cx, cz)) return;
  const p: number[] = [], n: number[] = [], st = styleOf(r.room.style), gable = r.kind === 'gable' || r.kind === 'flat';
  for (const [x, z] of pts) { p.push(x, r.height(x, z) - thick, z); normal(r, x, z, cx, cz, n); }
  const q = chance(cx, cz);
  mixLay(st.roof, st.wall.c[1], q * 0.6, 0.8 + q * 0.25, gable ? 'timber' : st.wall.surf === 'plaster' ? 'stone' : st.wall.surf, lay);
  stain(lay, '#262a26', Math.max(0, drift(cx * 0.8, cz * 0.8) - 0.55) * 0.9);
  // Dirt sits in the low corners.
  mesh.round(p, n, lay, r.room.id, pts.map(([x, z]) => 0.72 + 0.28 * Math.min(1, (r.height(x, z) - r.spring) / 1.5)));
}

/** A rib that follows the vault between two points. Three sides of it can be seen. */
function rib(r: Roof, mesh: LitMesh, ax: number, az: number, bx: number, bz: number, w: number, deep: number, trim: string): void {
  const len = Math.hypot(bx - ax, bz - az), n = Math.max(3, Math.ceil(len / 0.8)), sx = (-(bz - az) / len) * (w / 2), sz = ((bx - ax) / len) * (w / 2);
  let last: readonly [number, number, number] | null = null;
  for (let i = 0; i <= n; i++) {
    // Never quite at the ends: there the height jumps to the next bay.
    const t = 0.004 + (0.992 * i) / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t, y = r.height(x, z), was = last;
    last = r.gone(x, z) ? null : [x, y, z];
    if (!was || !last) continue;
    const [x0, y0, z0] = was, low0 = y0 - deep, low1 = y - deep, ny = -Math.hypot(x - x0, z - z0), up = y - y0, l = Math.hypot(ny, up) || 1, dx = (bx - ax) / len, dz = (bz - az) / len;
    mixLay(trim, trim, 0, 0.9 + 0.2 * chance(x, z), 'stone', lay);
    mesh.face([x0 + sx * 0.6, low0, z0 + sz * 0.6, x + sx * 0.6, low1, z + sz * 0.6, x - sx * 0.6, low1, z - sz * 0.6, x0 - sx * 0.6, low0, z0 - sz * 0.6], (dx * up) / l, ny / l, (dz * up) / l, lay, r.room.id);
    for (const s of [1, -1]) mesh.face([x0 + sx * s, y0 + 0.05, z0 + sz * s, x + sx * s, y + 0.05, z + sz * s, x + sx * s * 0.6, low1, z + sz * s * 0.6, x0 + sx * s * 0.6, low0, z0 + sz * s * 0.6], (sx * s * 2) / w * 0.95, -0.3, (sz * s * 2) / w * 0.95, lay, r.room.id, [0.7, 0.7, 1, 1]);
  }
}

/** A squared timber between two points, seen from below. */
export function beam(mesh: LitMesh, room: string, a: readonly [number, number, number], b: readonly [number, number, number], w: number, h: number, paint: string): void {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], flat = Math.hypot(dx, dz), len = Math.hypot(dx, dy, dz) || 1;
  // Sideways, and "down" as far as the timber allows.
  const sx = flat > 1e-3 ? -dz / flat : 1, sz = flat > 1e-3 ? dx / flat : 0, vx = flat > 1e-3 ? (dx / flat) * (dy / len) : 0, vy = flat > 1e-3 ? -flat / len : 0, vz = flat > 1e-3 ? (dz / flat) * (dy / len) : 1;
  const n = Math.max(1, Math.round(len / 2.2)), at = (t: number, s: number, v: number): [number, number, number] => [a[0] + dx * t + sx * s * w / 2 + vx * v * h / 2, a[1] + dy * t + vy * v * h / 2, a[2] + dz * t + sz * s * w / 2 + vz * v * h / 2];
  for (let i = 0; i < n; i++) {
    const t0 = i / n, t1 = (i + 1) / n, q = chance(a[0] + i, a[2] + b[1]);
    mixLay(paint, '#2c2119', q * 0.5, 0.85 + q * 0.3, 'timber', lay);
    for (const [s0, v0, s1, v1, nx, ny, nz] of [[1, 1, -1, 1, vx, vy, vz], [1, -1, 1, 1, sx, 0, sz], [-1, 1, -1, -1, -sx, 0, -sz], [-1, -1, 1, -1, -vx, -vy, -vz]] as const)
      mesh.face([...at(t0, s0, v0), ...at(t1, s0, v0), ...at(t1, s1, v1), ...at(t0, s1, v1)], nx, ny, nz, lay, room);
  }
}

function groin(r: Roof, mesh: LitMesh, trim: string): void {
  for (let i = 0; i + 1 < r.xs.length; i++) for (let k = 0; k + 1 < r.zs.length; k++) {
    const x0 = r.xs[i]!, x1 = r.xs[i + 1]!, z0 = r.zs[k]!, z1 = r.zs[k + 1]!, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, hx = (x1 - x0) / 2, hz = (z1 - z0) / 2;
    // Four webs, each round one way, meeting along the diagonals.
    for (const [acrossX, s] of [[true, 1], [true, -1], [false, 1], [false, -1]] as const) {
      const wide = acrossX ? hx : hz, deep = acrossX ? hz : hx, m = Math.max(6, Math.min(18, Math.ceil((wide * 2) / 1.1))), n = Math.max(2, Math.min(12, Math.ceil(deep / 1.4)));
      const at = (a: number, b: number): [number, number] => { const q = Math.min(0.9995, 1 - b / n), p = (-1 + (2 * a) / m) * q; return acrossX ? [cx + p * hx, cz + s * q * hz] : [cx + s * q * hx, cz + p * hz]; };
      for (let b = 0; b < n; b++) for (let a = 0; a < m; a++) facet(r, mesh, b + 1 === n ? [at(a, b), at(a + 1, b), [cx, cz]] : [at(a, b), at(a + 1, b), at(a + 1, b + 1), at(a, b + 1)]);
    }
    const deep = ribOf(hx);
    rib(r, mesh, x0, z0, x1, z1, deep * 1.1, deep, trim); rib(r, mesh, x0, z1, x1, z0, deep * 1.1, deep, trim);
    if (i > 0) rib(r, mesh, x0 + 0.01, z0, x0 + 0.01, z1, deep * 1.9, deep * 1.25, trim);
    if (k > 0) rib(r, mesh, x0, z0 + 0.01, x1, z0 + 0.01, deep * 1.9, deep * 1.25, trim);
  }
}

function barrel(r: Roof, mesh: LitMesh, b: Box, trim: string): void {
  const alongZ = r.zs.length > 0, bays = alongZ ? r.zs : r.xs, m = Math.max(8, Math.ceil((alongZ ? b.x1 - b.x0 : b.z1 - b.z0) / 0.75));
  const at = (t: number, v: number): [number, number] => { const s = -Math.cos(t * Math.PI) * 0.5 + 0.5, q = 0.0002 + s * 0.9996; return alongZ ? [b.x0 + (b.x1 - b.x0) * q, v] : [v, b.z0 + (b.z1 - b.z0) * q]; };
  for (let i = 0; i + 1 < bays.length; i++) {
    const n = Math.max(1, Math.round((bays[i + 1]! - bays[i]!) / 1.6));
    for (let k = 0; k < n; k++) for (let a = 0; a < m; a++) { const v0 = bays[i]! + ((bays[i + 1]! - bays[i]!) * k) / n, v1 = bays[i]! + ((bays[i + 1]! - bays[i]!) * (k + 1)) / n; facet(r, mesh, [at(a / m, v0), at((a + 1) / m, v0), at((a + 1) / m, v1), at(a / m, v1)]); }
    if (i > 0) { const [ax, az] = at(0, bays[i]!), [bx, bz] = at(1, bays[i]!); rib(r, mesh, ax, az, bx, bz, 0.5, 0.2, trim); }
  }
}

function fan(r: Roof, mesh: LitMesh, trim: string): void {
  const pts = wound(r.shape), c = middle(pts);
  // The crown: the highest place there is.
  let best = -Infinity, cx = c[0], cz = c[1];
  pts.forEach((p, i) => { for (const m of [middle([p, pts[(i + 1) % pts.length]!]), c]) { const h = r.height(m[0], m[1]); if (h > best + 1e-6) { best = h; [cx, cz] = m; } } });
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length]!;
    if (Math.abs(area([p, q, [cx, cz]])) < 0.05) return;
    const m = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 1.6)), n = 6;
    const at = (a: number, b: number): [number, number] => { const ex = p[0] + ((q[0] - p[0]) * a) / m, ez = p[1] + ((q[1] - p[1]) * a) / m, t = Math.cos((b / n) * Math.PI * 0.5) * 0.9995; return [cx + (ex - cx) * t, cz + (ez - cz) * t]; };
    for (let a = 0; a < m; a++) for (let b = 0; b < n; b++) facet(r, mesh, b + 1 === n ? [at(a, b), at(a + 1, b), [cx, cz]] : [at(a, b), at(a + 1, b), at(a + 1, b + 1), at(a, b + 1)]);
    rib(r, mesh, p[0], p[1], cx, cz, 0.26, 0.24, trim);
  });
}

function timbered(r: Roof, mesh: LitMesh, b: Box): void {
  const st = styleOf(r.room.style), alongZ = r.zs.length > 0, bays = alongZ ? r.zs : r.xs, lo = alongZ ? b.x0 : b.z0, hi = alongZ ? b.x1 : b.z1, mid = (lo + hi) / 2, id = r.room.id;
  const pt = (s: number, v: number): [number, number] => (alongZ ? [s, v] : [v, s]), p3 = (s: number, y: number, v: number): [number, number, number] => (alongZ ? [s, y, v] : [v, y, s]);
  const half = (hi - lo) / 2, n = Math.max(2, Math.round(half / 0.9));
  // Boards, each its own colour, from the eaves to the ridge.
  for (let v = bays[0]!; v < bays[bays.length - 1]! - 0.01; v += 1.5) for (const s of [-1, 1]) for (let k = 0; k < n; k++) {
    const a = mid + s * half * (k / n), c = mid + s * half * ((k + 1) / n) * 0.9999, e = Math.min(v + 1.5, bays[bays.length - 1]!);
    facet(r, mesh, [pt(a, v), pt(c, v), pt(c, e), pt(a, e)]);
  }
  const wood = st.roof, ridge = r.height(...pt(mid, bays[0]!)), eave = r.room.top;
  for (let i = 0; i < bays.length; i++) {
    const v = Math.max(bays[0]! + 0.3, Math.min(bays[bays.length - 1]! - 0.3, bays[i]!)), broken = r.gone(...pt(mid, v));
    // What fell left its stumps in the wall.
    if (broken) { const s = chance(v, lo) > 0.5 ? 1 : -1; beam(mesh, id, p3(mid + s * half, eave - 0.25, v), p3(mid + s * half * 0.45, eave - 0.45 - chance(v, 2), v + 0.2), 0.32, 0.36, wood); continue; }
    beam(mesh, id, p3(lo, eave - 0.25, v), p3(hi, eave - 0.25, v), 0.34, 0.42, wood);
    for (const s of [-1, 1]) {
      // Braces down to the wall, and what carries the ridge.
      beam(mesh, id, p3(mid + s * half, eave - 1.9, v), p3(mid + s * (half - 1.5), eave - 0.4, v), 0.24, 0.26, wood);
      if (r.kind === 'gable') { beam(mesh, id, p3(mid + s * half, eave + 0.02, v), p3(mid, ridge - 0.2, v), 0.28, 0.34, wood); beam(mesh, id, p3(mid + s * half * 0.42, eave - 0.1, v), p3(mid + s * half * 0.42, eave + (ridge - eave) * 0.52, v), 0.22, 0.24, wood); }
    }
    if (r.kind === 'gable') { beam(mesh, id, p3(mid, eave - 0.1, v), p3(mid, ridge - 0.2, v), 0.3, 0.3, wood); beam(mesh, id, p3(mid - half * 0.42, eave + (ridge - eave) * 0.5, v), p3(mid + half * 0.42, eave + (ridge - eave) * 0.5, v), 0.24, 0.28, wood); }
  }
  if (r.kind !== 'gable') return;
  for (const s of [-0.5, 0, 0.5]) for (let i = 0; i + 1 < bays.length; i++) if (!r.gone(...pt(mid + s * half, (bays[i]! + bays[i + 1]!) / 2))) { const y = r.height(...pt(mid + s * half, bays[i]!)) - 0.16; beam(mesh, id, p3(mid + s * half, y, bays[i]!), p3(mid + s * half, y, bays[i + 1]!), 0.24, 0.26, wood); }
  // The gable ends are wall.
  for (const [v, dir] of [[bays[0]!, 1], [bays[bays.length - 1]!, -1]] as const) for (let k = 0; k < n; k++) for (const s of [-1, 1]) {
    const a = mid + s * half * (k / n), c = mid + s * half * ((k + 1) / n), nx = alongZ ? 0 : dir, nz = alongZ ? dir : 0;
    mixLay(st.wall.c[1], st.wall.c[0], chance(a, v), 0.85, st.wall.surf, lay);
    mesh.face([...p3(a, eave, v), ...p3(c, eave, v), ...p3(c, r.height(...pt(c, v)), v), ...p3(a, r.height(...pt(a, v)), v)], nx, 0, nz, lay, id, [0.8, 0.8, 0.6, 0.6]);
  }
}

export function drawRoof(r: Roof, mesh: LitMesh): void {
  const trim = styleOf(r.room.style).trim, b = boxOf(r.shape);
  if (r.kind === 'groin') groin(r, mesh, trim); else if (r.kind === 'barrel') barrel(r, mesh, b, trim); else if (r.kind === 'fan') fan(r, mesh, trim); else timbered(r, mesh, b);
}
/** A piece of ceiling that is nobody's floor: roofs over holes in the floor. */
export const uncovered = (s: Shape, by: readonly Shape[]): Shape[] => by.reduce<Shape[]>((list, b) => list.flatMap((q) => without(q, b)), [s]);
