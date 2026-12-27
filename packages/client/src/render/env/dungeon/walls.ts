import { groundOf, type DungeonDef, type DungeonGround, type DungeonId, type WallSeg } from '@frontier/shared';
import { chance, drift, mixLay, stain, type Lay, type LitMesh } from './mesh.ts';
import { roofOver, type Roof } from './roofs.ts';
import { styleOf, type Style } from './styles.ts';

/** Walls, the faces where a floor breaks off, and what is built against them. One mesh per room. */
const CELL = 1.25;
const TIDE = '#2f3a31', SOOT = '#1f1d1a', DAMP = '#3f463c';
const lay: Lay = { r: 0, g: 0, b: 0, surf: 'stone' };

/** What a wall looks like at a height over its floor: dark and green where the water stood, streaks below the top. */
function masonry(st: Style, x: number, z: number, y: number, over: number, h: number): Lay {
  const q = chance(Math.round(x * 2), Math.round(z * 2) + Math.round(y * 1.3)), m = drift(x + z * 0.4, y * 1.3 + z);
  mixLay(st.wall.c[0], st.wall.c[1], q * 0.7 + (m - 0.5) * 0.5, 0.9 + q * 0.16, st.wall.surf, lay);
  const line = st.wall.tide + (drift(x * 1.3, z * 1.3) - 0.5) * 0.5;
  if (over < line) stain(lay, TIDE, 0.62 - 0.28 * (over / Math.max(0.1, line))); else if (over < line + 0.9) stain(lay, DAMP, 0.34 * (1 - (over - line) / 0.9));
  if (h - over < 2.4) stain(lay, SOOT, 0.3 * Math.max(0, m - 0.35) * (1 - (h - over) / 2.4));
  return lay;
}

/** A stretch of wall from its own floor to `top`, in pieces small enough for the light on them. */
function sheet(mesh: LitMesh, st: Style, room: string, a: readonly [number, number, number], b: readonly [number, number, number], top: (x: number, z: number) => number, nx: number, nz: number, dark = 1): void {
  const len = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.ceil(len / CELL));
  for (let i = 0; i < n; i++) {
    const t0 = i / n, t1 = (i + 1) / n, x0 = a[0] + (b[0] - a[0]) * t0, z0 = a[2] + (b[2] - a[2]) * t0, x1 = a[0] + (b[0] - a[0]) * t1, z1 = a[2] + (b[2] - a[2]) * t1, y0 = a[1] + (b[1] - a[1]) * t0, y1 = a[1] + (b[1] - a[1]) * t1, h0 = top(x0, z0), h1 = top(x1, z1), h = Math.max(h0 - y0, h1 - y1);
    if (h < 0.02) continue;
    // The foot of the wall gets a narrow row of its own: that is where it is darkest.
    const rows = [0, ...(h > 1.6 ? [0.35 / h] : []), ...Array.from({ length: Math.max(1, Math.ceil(h / CELL)) }, (_, k, ) => (k + 1) / Math.max(1, Math.ceil(h / CELL)))];
    for (let k = 0; k + 1 < rows.length; k++) {
      const r0 = rows[k]!, r1 = rows[k + 1]!, ya = y0 + (h0 - y0) * r0, yb = y1 + (h1 - y1) * r0, yc = y1 + (h1 - y1) * r1, yd = y0 + (h0 - y0) * r1, over = ((r0 + r1) / 2) * h, foot = (r: number): number => dark * (r * h < 0.3 ? 0.6 : 1);
      mesh.face([x0, ya, z0, x1, yb, z1, x1, yc, z1, x0, yd, z0], nx, 0, nz, masonry(st, (x0 + x1) / 2, (z0 + z1) / 2, (ya + yd) / 2, over, h), room, [foot(r0), foot(r0), foot(r1), foot(r1)]);
    }
  }
}

/** Something square that stands out of a wall: front, sides, top and underside. `along` runs with the wall. */
function boss(mesh: LitMesh, room: string, w: { x: number; z: number; nx: number; nz: number }, wide: number, deep: number, y0: number, y1: number, paint: string, surf: Style['wall']['surf'], tide = -99): void {
  const { x, z, nx, nz } = w, tx = -nz, tz = nx, h = wide / 2, at = (s: number, d: number, y: number): [number, number, number] => [x + tx * s + nx * d, y, z + tz * s + nz * d], n = Math.max(1, Math.round((y1 - y0) / 1.5));
  for (let i = 0; i < n; i++) {
    const a = y0 + ((y1 - y0) * i) / n, b = y0 + ((y1 - y0) * (i + 1)) / n;
    mixLay(paint, paint, 0, 0.92 + 0.18 * chance(x + i, z), surf, lay);
    if ((a + b) / 2 < tide) stain(lay, TIDE, 0.5);
    mesh.face([...at(-h, deep, a), ...at(h, deep, a), ...at(h, deep, b), ...at(-h, deep, b)], nx, 0, nz, lay, room);
    mesh.face([...at(h, 0, a), ...at(h, deep, a), ...at(h, deep, b), ...at(h, 0, b)], tx, 0, tz, lay, room, [0.65, 1, 1, 0.65]);
    mesh.face([...at(-h, 0, a), ...at(-h, deep, a), ...at(-h, deep, b), ...at(-h, 0, b)], -tx, 0, -tz, lay, room, [0.65, 1, 1, 0.65]);
  }
  mesh.face([...at(-h, 0, y1), ...at(h, 0, y1), ...at(h, deep, y1), ...at(-h, deep, y1)], 0, 1, 0, lay, room);
  mesh.face([...at(-h, 0, y0), ...at(h, 0, y0), ...at(h, deep, y0), ...at(-h, deep, y0)], 0, -1, 0, lay, room, [0.5, 0.5, 0.8, 0.8]);
}

/** Half pillars, a plinth, and a course of stone where the vault begins. */
function dress(def: DungeonDef, st: Style, w: WallSeg, roof: Roof | null, mesh: LitMesh): void {
  const len = Math.hypot(w.bx - w.ax, w.bz - w.az), dx = (w.bx - w.ax) / len, dz = (w.bz - w.az) / len, level = Math.abs(w.ya - w.yb) < 0.05, h = w.top - Math.max(w.ya, w.yb);
  if (len < 0.8 || h < 1.2) return;
  const strip = (y: number, tall: number, deep: number, paint: string): void => {
    const n = Math.max(1, Math.round(len / 2.4));
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, p = { x: w.ax + dx * len * t, z: w.az + dz * len * t, nx: w.nx, nz: w.nz }; boss(mesh, w.room, p, len / n, deep, y, y + tall, paint, 'stone', w.ya + st.wall.tide); }
  };
  if (level && st.wall.tide < 5) strip(w.ya - 0.1, 0.46, 0.07, st.wall.c[1]);
  const spring = roof ? Math.min(roof.spring, w.top - 0.6) : w.top - 1;
  if (level && len > 2 && spring - w.ya > 2.6 && st.wall.surf !== 'plaster') strip(spring - 0.02, 0.2, 0.11, st.trim);
  for (const t of postsOf(def, st, w, roof)) {
    const p = { x: w.ax + dx * len * t, z: w.az + dz * len * t, nx: w.nx, nz: w.nz }, foot = w.ya + (w.yb - w.ya) * t;
    const post = st.wall.surf === 'plaster', wide = post ? 0.3 : 0.56, deep = post ? 0.12 : 0.24;
    boss(mesh, w.room, p, wide, deep, foot - 0.1, spring, st.trim, post ? 'timber' : 'brick', w.ya + st.wall.tide);
    if (!post) { boss(mesh, w.room, p, wide + 0.26, deep + 0.14, spring - 0.34, spring + 0.04, st.trim, 'stone'); boss(mesh, w.room, p, wide + 0.2, deep + 0.1, foot - 0.1, foot + 0.55, st.trim, 'stone', w.ya + st.wall.tide); }
  }
}
/** Where half pillars stand along a wall, as shares of its length. */
function postsOf(def: DungeonDef, st: Style, w: WallSeg, roof: Roof | null): number[] {
  const len = Math.hypot(w.bx - w.ax, w.bz - w.az), dx = (w.bx - w.ax) / len, dz = (w.bz - w.az) / len, at: number[] = [];
  if (!st.bays || len < 2.4 || w.top - Math.max(w.ya, w.yb) < 1.2) return at;
  const alongX = Math.abs(dx) > 0.98, alongZ = Math.abs(dz) > 0.98, grid = roof && roof.kind !== 'fan' ? (alongX ? roof.xs : alongZ ? roof.zs : []) : [];
  for (const v of grid) { const t = alongX ? (v - w.ax) / (w.bx - w.ax) : (v - w.az) / (w.bz - w.az); if (t * len > 0.7 && (1 - t) * len > 0.7) at.push(t); }
  if (!grid.length) for (let i = 1, n = Math.round(len / st.bays); i < n; i++) at.push(i / n);
  // Nothing is built over a window, a niche or a torch.
  return at.filter((t) => { const x = w.ax + dx * len * t, z = w.az + dz * len * t; return !def.props.some((q) => q.lift !== undefined && Math.hypot(q.x - x, q.z - z) < 1.2) && !def.gates.some((q) => Math.hypot(q.x - x, q.z - z) < q.w / 2 + 0.8); });
}
const roofBefore = (roofs: readonly Roof[], w: WallSeg): Roof | null => roofOver(roofs, (w.ax + w.bx) / 2 + w.nx * 0.2, (w.az + w.bz) / 2 + w.nz * 0.2, w.room);
/** For the camera: a wall with half pillars begins where they do, from the first to the last. (One by one they would make it dodge at every step.) Nothing before a doorway. */
export interface Band { x: number; z: number; nx: number; nz: number; /** Half its length. */ half: number; /** Out of the wall. */ deep: number }
export function bandsOf(def: DungeonDef, id: DungeonId, roofs: readonly Roof[]): Band[] {
  const out: Band[] = [];
  for (const w of groundOf(id).walls) {
    const st = styleOf(def.rooms.find((r) => r.id === w.room)!.style), at = st.wall.surf === 'plaster' ? [] : postsOf(def, st, w, roofBefore(roofs, w));
    if (!at.length) continue;
    const a = Math.min(...at), b = Math.max(...at), t = (a + b) / 2;
    out.push({ x: w.ax + (w.bx - w.ax) * t, z: w.az + (w.bz - w.az) * t, nx: w.nx, nz: w.nz, half: ((b - a) / 2) * Math.hypot(w.bx - w.ax, w.bz - w.az) + 0.41, deep: 0.38 });
  }
  return out;
}

/** Edge stones that hang on where a floor broke off. */
function rim(mesh: LitMesh, st: Style, room: string, l: DungeonGround['ledges'][number]): void {
  const len = Math.hypot(l.bx - l.ax, l.bz - l.az), n = Math.max(1, Math.round(len / 0.9));
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, x = l.ax + (l.bx - l.ax) * t, z = l.az + (l.bz - l.az) * t, q = chance(x, z), y = l.hiA + (l.hiB - l.hiA) * t;
    if (q < 0.18) continue;
    boss(mesh, room, { x, z, nx: l.nx, nz: l.nz }, (len / n) * (0.8 + q * 0.3), 0.08 + q * q * 0.5, y - 0.2 - q * 0.28, y - 0.005 - q * 0.015, st.floor.c[q > 0.6 ? 1 : 0], 'stone');
    if (q > 0.62) boss(mesh, room, { x: x + l.nz * 0.2, z: z - l.nx * 0.2, nx: l.nx, nz: l.nz }, 0.5, 0.05 + q * 0.22, y - 1.1 - q, y - 0.62, st.wall.c[1], 'stone');
  }
}

export function raiseWalls(def: DungeonDef, id: DungeonId, room: string, roofs: readonly Roof[], mesh: LitMesh): void {
  const g = groundOf(id), st = styleOf(def.rooms.find((r) => r.id === room)!.style);
  for (const w of g.walls) {
    if (w.room !== room) continue;
    const roof = roofBefore(roofs, w);
    // Up to a little above the vault: what is behind that nobody sees.
    const top = (x: number, z: number): number => (roof && roof.kind !== 'gable' ? Math.min(w.top, roof.height(x + w.nx * 0.05, z + w.nz * 0.05) + 0.4) : w.top);
    sheet(mesh, st, room, [w.ax, w.ya - 0.12, w.az], [w.bx, w.yb - 0.12, w.bz], top, w.nx, w.nz);
    dress(def, st, w, roof, mesh);
  }
  for (const l of g.lintels) {
    if (l.room !== room) continue;
    // Over an opening the wall begins where the vault behind it ends.
    const len = Math.hypot(l.bx - l.ax, l.bz - l.az), n = Math.max(2, Math.ceil(len / 0.7)), roof = roofOver(roofs, (l.ax + l.bx) / 2 - l.nx * 0.1, (l.az + l.bz) / 2 - l.nz * 0.1, l.to);
    const low = (x: number, z: number): number => Math.min(l.from, roof ? roof.height(x - l.nx * 0.03, z - l.nz * 0.03) : l.from);
    for (let i = 0; i < n; i++) {
      const p = (t: number): [number, number, number] => { const x = l.ax + (l.bx - l.ax) * t, z = l.az + (l.bz - l.az) * t; return [x, low(x, z), z]; }, a = p(i / n), b = p((i + 1) / n);
      sheet(mesh, st, room, a, b, () => l.top, l.nx, l.nz);
      // The arch itself: a band of cut stone along the edge, standing out a little.
      mixLay(st.trim, st.trim, 0, 0.95 + 0.15 * chance(a[0], a[2]), 'stone', lay);
      const o = 0.09, f = (q: readonly number[], up: number, d: number): number[] => [q[0]! + l.nx * d, q[1]! + up, q[2]! + l.nz * d];
      mesh.face([...f(a, 0, o), ...f(b, 0, o), ...f(b, 0.34, o), ...f(a, 0.34, o)], l.nx, 0, l.nz, lay, room);
      mesh.face([...f(a, 0, -0.3), ...f(b, 0, -0.3), ...f(b, 0, o), ...f(a, 0, o)], 0, -1, 0, lay, room, [0.6, 0.6, 0.9, 0.9]);
      mesh.face([...f(a, 0.34, 0), ...f(b, 0.34, 0), ...f(b, 0.34, o), ...f(a, 0.34, o)], 0, 1, 0, lay, room);
    }
  }
  for (const l of g.ledges) {
    if (l.room !== room) continue;
    const hi = Math.max(l.hiA, l.hiB), tall = hi - Math.min(l.loA, l.loB);
    const top = (x: number, z: number): number => { const t = Math.hypot(x - l.ax, z - l.az) / (Math.hypot(l.bx - l.ax, l.bz - l.az) || 1); return l.hiA + (l.hiB - l.hiA) * t; };
    sheet(mesh, tall > 3 ? styleOf(st.face ?? 'undercroft') : st, room, [l.ax, l.loA - 0.1, l.az], [l.bx, l.loB - 0.1, l.bz], top, l.nx, l.nz, 0.9);
    if (tall > 3) rim(mesh, st, room, l);
  }
}
