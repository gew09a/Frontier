import * as THREE from 'three';
import { surfaceId } from '../../../materials/surfaces.ts';
import type { LightAt } from '../light.ts';
import type { Lay } from '../mesh.ts';
import { joiner } from '../../../materials/kitPage.ts';
import type { Heap } from '../../kit/modelled/heap.ts';
import { chance } from '../mesh.ts';
import { lumpOf } from './crag.ts';
import type { V3 } from './field.ts';
import { settled } from './settle.ts';

/**
 * Stone laid by hand, and timber, and glass: whatever is built and not grown. Everything is said in the builder's own frame (`at`), x to his
 * right, y up, z towards him, so a bay is written once and stands wherever it is put. Light comes at the very end, when all of it stands.
 */
class Pile<T extends Float32Array | Int16Array | Uint8Array | Int8Array | Uint32Array> {
  n = 0;
  constructor(public a: T, private readonly make: (n: number) => T) {}
  room(more: number): T { if (this.n + more > this.a.length) { const b = this.make(Math.max(this.a.length * 2, this.n + more)); b.set(this.a as never); this.a = b; } return this.a; }
}
const floats = (n: number): Float32Array => new Float32Array(n), shorts = (n: number): Int16Array => new Int16Array(n), bytes = (n: number): Uint8Array => new Uint8Array(n), words = (n: number): Uint32Array => new Uint32Array(n);

/** Larger faces than this are cut up, or the light on them would run straight from corner to corner. */
const PANE = 2.6;
export interface Frame { x: number; y: number; z: number; c: number; s: number }

export class Mason {
  private readonly pos = new Pile(floats(3 << 12), floats); private readonly nor = new Pile(floats(3 << 12), floats); private readonly col = new Pile(floats(3 << 12), floats);
  /** What it is made of; how much it shines by itself (0..1). */
  private readonly surf = new Pile(bytes(1 << 12), bytes); private readonly glow = new Pile(floats(1 << 12), floats);
  private readonly edge = new Pile(shorts(4 << 12), shorts); private readonly idx = new Pile(words(6 << 12), words);
  private f: Frame = { x: 0, y: 0, z: 0, c: 1, s: 0 };
  /** In a plain dress: shapes and large planes, for whoever is far away or has a weak machine. The grammar (gothic.ts) leaves out what nobody sees then. */
  constructor(readonly plain = false) { this.parts = plain ? null : joiner.heap?.(false, 71) ?? null; }
  /** Where there are carved parts (kit/modelled), single stones, timbers and walls of blocks are laid with them. Null: everything is drawn by hand. */
  readonly parts: Heap | null;
  /** What a lay stands for as the parts want to hear it. */
  private tint(lay: Lay): string { return `#${TINT.setRGB(lay.r, lay.g, lay.b).getHexString()}`; }
  /** One carved part, so long, high and deep, brought to its place by `by` in the frame one is in. */
  part(name: string, to: readonly [number, number, number], by: (x: number, y: number, z: number) => V3, lay: Lay, k = 1): void { this.parts!.lay(name, { to, c: this.tint(lay), k, calm: true, by: (x, y, z) => this.place(...by(x, y, z)) }); }
  /** Wind response of what is laid now: cloth and ropes. */
  sway = 0;
  private readonly swing = new Pile(floats(1 << 12), floats);
  /** What stands by itself in a space (a pier, a column) opens where it would hide somebody from the lens; walls never do, the lens stays before them. */
  loose = false;
  private readonly alone = new Pile(bytes(1 << 12), bytes);

  get triangles(): number { return this.idx.n / 3 + (this.parts?.tris ?? 0); }
  get corners(): number { return this.pos.n / 3; }
  /** `job` in a frame of its own: moved to (x, y, z) and turned by `yaw`, both as seen from the frame one is in. */
  at(x: number, y: number, z: number, yaw: number, job: () => void): void {
    const was = this.f, p = this.place(x, y, z), c = Math.cos(yaw), s = Math.sin(yaw);
    this.f = { x: p[0], y: p[1], z: p[2], c: was.c * c - was.s * s, s: was.s * c + was.c * s };
    job(); this.f = was;
  }
  place(x: number, y: number, z: number): [number, number, number] { const { f } = this; return [f.x + x * f.c + z * f.s, f.y + y, f.z - x * f.s + z * f.c]; }

  corner(x: number, y: number, z: number, nx: number, ny: number, nz: number, lay: Lay, k: number, glow: number, e0 = 0, e1 = 0, e2 = 0, e3 = 0): number {
    const { f } = this, i = this.pos.n / 3, P = this.pos.room(3), N = this.nor.room(3), C = this.col.room(3), E = this.edge.room(4), at = i * 3;
    P[at] = f.x + x * f.c + z * f.s; P[at + 1] = f.y + y; P[at + 2] = f.z - x * f.s + z * f.c;
    N[at] = nx * f.c + nz * f.s; N[at + 1] = ny; N[at + 2] = -nx * f.s + nz * f.c;
    C[at] = lay.r * k; C[at + 1] = lay.g * k; C[at + 2] = lay.b * k;
    this.pos.n += 3; this.nor.n += 3; this.col.n += 3;
    this.surf.room(1)[i] = surfaceId(lay.surf); this.surf.n++; this.glow.room(1)[i] = glow; this.glow.n++; this.swing.room(1)[i] = this.sway; this.swing.n++; this.alone.room(1)[i] = this.loose ? 1 : 0; this.alone.n++;
    E[i * 4] = e0; E[i * 4 + 1] = e1; E[i * 4 + 2] = e2; E[i * 4 + 3] = e3; this.edge.n += 4;
    return i;
  }
  tri(a: number, b: number, c: number): void { const I = this.idx.room(3); I[this.idx.n++] = a; I[this.idx.n++] = b; I[this.idx.n++] = c; }

  /** Four corners, counterclockwise for whoever looks at it. `k`: darker or lighter at each. */
  quad(a: V3, b: V3, c: V3, d: V3, lay: Lay, o: { k?: readonly [number, number, number, number]; glow?: number; /** No worn edge: it goes on beside. */ plain?: boolean; pane?: number } = {}): void {
    const ux = c[0] - a[0], uy = c[1] - a[1], uz = c[2] - a[2], vx = d[0] - b[0], vy = d[1] - b[1], vz = d[2] - b[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.sqrt(nx * nx + ny * ny + nz * nz);
    if (l < 1e-7) return;
    nx /= l; ny /= l; nz /= l;
    if (this.parts && lay.surf === 'brick' && !(o.glow! > 0)) { const q = [a, b, c, d].map((e) => this.place(e[0], e[1], e[2])), k = o.k ? (o.k[0] + o.k[1] + o.k[2] + o.k[3]) / 4 : 1; WALL.r = lay.r * k; WALL.g = lay.g * k; WALL.b = lay.b * k; this.parts.skin('masonry', q.flat(), [0, 1, 2, 0, 2, 3], this.tint(WALL)); return; }
    const w = Math.max(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), Math.hypot(c[0] - d[0], c[1] - d[1], c[2] - d[2])), h = Math.max(Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]), Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2])), pane = this.plain ? 7 : o.pane ?? PANE, m = Math.max(1, Math.ceil(w / pane - 0.2)), n = Math.max(1, Math.ceil(h / pane - 0.2)), k = o.k, glow = o.glow ?? 0;
    const hw = o.plain || glow >= 0.3 ? 0 : Math.min(32000, Math.round(w * 500)), hh = o.plain || glow >= 0.3 ? 0 : Math.min(32000, Math.round(h * 500)), base = this.pos.n / 3;
    for (let j = 0; j <= n; j++) for (let i = 0; i <= m; i++) {
      const u = i / m, v = j / n, p = (1 - u) * (1 - v), q = u * (1 - v), r = u * v, s = (1 - u) * v;
      this.corner(a[0] * p + b[0] * q + c[0] * r + d[0] * s, a[1] * p + b[1] * q + c[1] * r + d[1] * s, a[2] * p + b[2] * q + c[2] * r + d[2] * s, nx, ny, nz, lay, k ? k[0] * p + k[1] * q + k[2] * r + k[3] * s : 1, glow, Math.round((u * 2 - 1) * 1000), Math.round((v * 2 - 1) * 1000), hw, hh);
    }
    for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) { const q = base + j * (m + 1) + i; this.tri(q, q + 1, q + m + 2); this.tri(q, q + m + 2, q + m + 1); }
  }
  /** Square to the frame. `skip`: faces nobody sees, by letter: l r b t (below, top) f k (front, back). */
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, lay: Lay, skip = '', glow = 0): void {
    const o = { glow }, w3 = x1 - x0, h3 = y1 - y0, d3 = z1 - z0;
    // A stone one man or four could have set: one part. Larger ones are walls.
    if (this.parts && !glow && (lay.surf === 'brick' || lay.surf === 'mud' || lay.surf === 'stone') && (lay.surf === 'brick' ? /* A stretch of a wall, not one stone: a parapet goes on from piece to piece. */ Math.max(w3, d3) < 1 && h3 < 0.62 : Math.max(w3, d3) < 1.75 && h3 < 1.1) && Math.min(w3, h3, d3) > 0.14 && skip.length < 3) { const long = w3 >= d3, mx = (x0 + x1) / 2, my = (y0 + y1) / 2, mz = (z0 + z1) / 2; this.part(h3 < Math.min(w3, d3) * 0.45 ? 'slab' : 'block', long ? [w3, h3, d3] : [d3, h3, w3], (u, v, w) => (long ? [mx + u, my + v, mz + w] : [mx + w, my + v, mz - u]), lay); return; }
    if (!skip.includes('f')) this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], lay, o);
    if (!skip.includes('k')) this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], lay, o);
    if (!skip.includes('r')) this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], lay, o);
    if (!skip.includes('l')) this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], lay, o);
    if (!skip.includes('t')) this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], lay, o);
    if (!skip.includes('b')) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], lay, o);
  }
  /** A block that lies as it fell: middle, half its sides, and how it is turned (about x, then y, then z). */
  fallen(x: number, y: number, z: number, hx: number, hy: number, hz: number, rx: number, ry: number, rz: number, lay: Lay): void {
    const cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry), cz = Math.cos(rz), sz = Math.sin(rz);
    if (this.parts) {
      const flat = hy < Math.min(hx, hz) * 0.45, wood = lay.surf === 'timber', long = hx >= hz, to: [number, number, number] = long ? [hx * 2, hy * 2, hz * 2] : [hz * 2, hy * 2, hx * 2];
      this.part(wood ? 'plank' : flat ? (Math.max(hx, hz) > 0.34 ? 'slab' : 'stone') : hx * hy * hz > 0.05 ? 'block' : 'stone', wood ? to : [to[0] * 1.06, to[1] * 1.1, to[2] * 1.06], (u, v, w) => { const a = long ? u : w, c = long ? w : -u, y1 = v * cx - c * sx, z1 = v * sx + c * cx, x2 = a * cy + z1 * sy, z2 = -a * sy + z1 * cy; return [x + x2 * cz - y1 * sz, y + x2 * sz + y1 * cz, z + z2]; }, lay, 1.05); return;
    }
    const p = (a: number, b: number, c: number): V3 => { const y1 = b * hy * cx - c * hz * sx, z1 = b * hy * sx + c * hz * cx, x1 = a * hx, x2 = x1 * cy + z1 * sy, z2 = -x1 * sy + z1 * cy; return [x + x2 * cz - y1 * sz, y + x2 * sz + y1 * cz, z + z2]; };
    this.quad(p(-1, -1, 1), p(1, -1, 1), p(1, 1, 1), p(-1, 1, 1), lay); this.quad(p(1, -1, -1), p(-1, -1, -1), p(-1, 1, -1), p(1, 1, -1), lay);
    this.quad(p(1, -1, 1), p(1, -1, -1), p(1, 1, -1), p(1, 1, 1), lay); this.quad(p(-1, -1, -1), p(-1, -1, 1), p(-1, 1, 1), p(-1, 1, -1), lay);
    this.quad(p(-1, 1, 1), p(1, 1, 1), p(1, 1, -1), p(-1, 1, -1), lay); this.quad(p(-1, -1, -1), p(1, -1, -1), p(1, -1, 1), p(-1, -1, 1), lay);
  }
  /** A squared timber or a bar from one place to another. */
  beam(a: V3, b: V3, wide: number, tall: number, lay: Lay): void {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], flat = Math.hypot(dx, dz), l = Math.hypot(flat, dy) || 1, sx = flat > 1e-4 ? (-dz / flat) * wide / 2 : wide / 2, sz = flat > 1e-4 ? (dx / flat) * wide / 2 : 0, vx = flat > 1e-4 ? (-(dx / flat) * (dy / l) * tall) / 2 : 0, vy = flat > 1e-4 ? ((flat / l) * tall) / 2 : 0, vz = flat > 1e-4 ? (-(dz / flat) * (dy / l) * tall) / 2 : tall / 2;
    if (this.parts && lay.surf === 'timber' && Math.min(wide, tall) > 0.05) {
      const n = Math.max(1, Math.round(l / 3.2)), one = l / n, name = Math.min(wide, tall) < 0.09 ? 'plank' : one > 1.7 ? 'beam' : 'post';
      for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; this.part(name, [one + 0.02, tall, wide], (u, v, w) => [a[0] + dx * (t + u / l) + ((sx * 2) / wide) * w + ((vx * 2) / tall) * v, a[1] + dy * (t + u / l) + ((vy * 2) / tall) * v, a[2] + dz * (t + u / l) + ((sz * 2) / wide) * w + ((vz * 2) / tall) * v], lay); } return;
    }
    const p = (e: V3, s: number, v: number): V3 => [e[0] + sx * s + vx * v, e[1] + vy * v, e[2] + sz * s + vz * v];
    this.quad(p(a, 1, 1), p(b, 1, 1), p(b, -1, 1), p(a, -1, 1), lay); this.quad(p(a, -1, -1), p(b, -1, -1), p(b, 1, -1), p(a, 1, -1), lay);
    this.quad(p(a, 1, -1), p(b, 1, -1), p(b, 1, 1), p(a, 1, 1), lay); this.quad(p(a, -1, 1), p(b, -1, 1), p(b, -1, -1), p(a, -1, -1), lay);
    this.quad(p(a, -1, -1), p(a, 1, -1), p(a, 1, 1), p(a, -1, 1), lay); this.quad(p(b, 1, -1), p(b, -1, -1), p(b, -1, 1), p(b, 1, 1), lay);
  }
  /** Turned on a wheel: how far from the middle at which height, from below upwards. `from`, `to` in turns, if it is not the whole round. */
  round(x: number, z: number, shape: readonly (readonly [r: number, y: number])[], n: number, lay: Lay, o: { from?: number; to?: number; flat?: boolean; k?: (y: number) => number } = {}): void {
    // Carved: a shaft is drums, one on the other, none quite as thick as the next, with a dark joint between them.
    if (this.parts && !o.flat && !o.k && (lay.surf === 'mud' || lay.surf === 'brick')) { const cut: [number, number][] = [], joints: number[] = []; for (let s = 0; s < shape.length; s++) { const [r1, y1] = shape[s]!; if (s) { const [r0, y0] = shape[s - 1]!, long = Math.abs(y1 - y0), many = long > 1.7 && Math.abs(r1 - r0) < long * 0.08 ? Math.max(2, Math.round(long / (r0 < 0.4 ? 1.55 : 1.15))) : 1; for (let i = 1; i < many; i++) { const t = (i + 0.22 * (chance(x + i * 3.1, z + y0) - 0.5)) / many, y = y0 + (y1 - y0) * t, r = r0 + (r1 - r0) * t, d = Math.sign(y1 - y0) * 0.016, e = 1 + 0.03 * (chance(i, x * 2.3 + z) - 0.5); cut.push([r * e, y - d], [r * 0.955, y], [r / e, y + d]); joints.push(y); } } cut.push([r1, y1]); } if (joints.length) { this.round(x, z, cut, n, lay, { ...o, k: (y) => (joints.some((j) => Math.abs(j - y) < 1e-6) ? 0.4 : 1) }); return; } }
    const from = (o.from ?? 0) * Math.PI * 2, to = (o.to ?? 1) * Math.PI * 2;
    for (let s = 0; s + 1 < shape.length; s++) {
      const [r0, y0] = shape[s]!, [r1, y1] = shape[s + 1]!, dr = r1 - r0, dy = y1 - y0, l = Math.hypot(dr, dy);
      if (l < 1e-5) continue;
      const nr = dy / l, ny = -dr / l, cuts = Math.max(1, Math.ceil(l / PANE)), k = o.k ?? ((): number => 1);
      if (o.flat) for (let i = 0; i < n; i++) { const a = from + ((to - from) * i) / n, b = from + ((to - from) * (i + 1)) / n, ca = Math.sin(a), sa = Math.cos(a), cb = Math.sin(b), sb = Math.cos(b); this.quad([x + ca * r0, y0, z + sa * r0], [x + cb * r0, y0, z + sb * r0], [x + cb * r1, y1, z + sb * r1], [x + ca * r1, y1, z + sa * r1], lay); }
      else for (let c = 0; c < cuts; c++) {
        const t0 = c / cuts, t1 = (c + 1) / cuts, base = this.pos.n / 3;
        for (const t of [t0, t1]) for (let i = 0; i <= n; i++) { const a = from + ((to - from) * i) / n, u = Math.sin(a), v = Math.cos(a), r = r0 + dr * t, y = y0 + dy * t; this.corner(x + u * r, y, z + v * r, u * nr, ny, v * nr, lay, k(y), 0); }
        for (let i = 0; i < n; i++) { const q = base + i; this.tri(q, q + 1, q + n + 2); this.tri(q, q + n + 2, q + n + 1); }
      }
    }
  }
  /**
   * A moulding drawn along a line that lies in one plane: `side` is the way out of that plane. The section is a row of points [towards `side`, outward],
   * where outward is to the right of whoever walks the line with `side` as his up: for an arch walked from right to left, away from its middle.
   * It is walked from the opening outward, or, for what hangs, from `side` down and round.
   */
  draw(line: readonly V3[], side: V3, section: readonly (readonly [number, number])[], lay: Lay, o: { smooth?: boolean; shut?: boolean; k?: (i: number) => number } = {}): void {
    // Carved: an arch is stones, each cut by itself, laid a finger's breadth out of line with the next.
    if (this.parts && lay.surf === 'mud' && !o.k && line.length > 1) {
      const at0 = [0]; for (let i = 1; i < line.length; i++) at0.push(at0[i - 1]! + Math.hypot(line[i]![0] - line[i - 1]![0], line[i]![1] - line[i - 1]![1], line[i]![2] - line[i - 1]![2])); const L = at0.at(-1)!, wide = Math.max(...section.map((q) => Math.hypot(q[0], q[1]))), one = Math.max(0.62, Math.min(1.3, 0.55 + wide * 1.6)), many = Math.max(1, Math.round(L / one));
      if (many > 1 && L > 0.7) {
        const cx = section.reduce((a, q) => a + q[0], 0) / section.length, cy = section.reduce((a, q) => a + q[1], 0) / section.length, G = 0.013, cuts = Array.from({ length: many + 1 }, (_, i) => (i === 0 ? 0 : i === many ? L : (L * (i + 0.3 * (chance(line[0]![0] + i * 1.7, line[0]![1] + line[0]![2]) - 0.5))) / many));
        /** Where along it, how far drawn in, and which stone. */ const rings: [s: number, k: number, n: number][] = []; for (let i = 0; i < many; i++) { const a = cuts[i]!, b = cuts[i + 1]!; if (i) rings.push([a, 0, i]); rings.push([i ? a + G : a, 1, i]); let last = a; for (let k = 1; k + 1 < line.length; k++) { const s = at0[k]!; if (s < a + G * 4 || s > b - G * 4) continue; const p = line[k - 1]!, q = line[k]!, r = line[k + 1]!, l0 = at0[k]! - at0[k - 1]! || 1, l1 = at0[k + 1]! - at0[k]! || 1, cos = ((q[0] - p[0]) * (r[0] - q[0]) + (q[1] - p[1]) * (r[1] - q[1]) + (q[2] - p[2]) * (r[2] - q[2])) / (l0 * l1); if (cos < 0.985 || s - last > 1.4) { rings.push([s, 1, i]); last = s; } } rings.push([i + 1 < many ? b - G : b, 1, i]); }
        const way = (s: number): { p: V3; e: V3 } => { let i = 1; while (i < line.length - 1 && at0[i]! < s) i++; const t = (s - at0[i - 1]!) / (at0[i]! - at0[i - 1]! || 1), a = line[i - 1]!, b = line[i]!, tan = (k: number): V3 => { const u = o.shut && (k === 0 || k === line.length - 1) ? line[line.length - 2]! : line[Math.max(0, k - 1)]!, w = o.shut && (k === 0 || k === line.length - 1) ? line[1]! : line[Math.min(line.length - 1, k + 1)]!; return [w[0] - u[0], w[1] - u[1], w[2] - u[2]]; }, T0 = tan(i - 1), T1 = tan(i), l0 = Math.hypot(...T0) || 1, l1 = Math.hypot(...T1) || 1, T: V3 = [0, 1, 2].map((q) => (T0[q]! / l0) * (1 - t) + (T1[q]! / l1) * t) as unknown as V3, e: V3 = [T[1] * side[2] - T[2] * side[1], T[2] * side[0] - T[0] * side[2], T[0] * side[1] - T[1] * side[0]], l = Math.hypot(...e) || 1; return { p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], e: [e[0] / l, e[1] / l, e[2] / l] }; };
        const all = rings.map(([s, k, i]) => { const { p, e } = way(s), out = 0.020 * (chance(i, p[0] + p[2]) - 0.5), q = k ? 1 : 0.90; return { e, tone: k ? 0.88 + 0.24 * chance(i * 1.3, p[1] + p[0]) : 0.34, at: (j: number): V3 => { const S = cx + (section[j]![0] - cx) * q + out, T = cy + (section[j]![1] - cy) * q + out; return [p[0] + side[0] * S + e[0] * T, p[1] + side[1] * S + e[1] * T, p[2] + side[2] * S + e[2] * T]; } }; });
        const M = section.length; for (let j = 0; j + 1 < M; j++) { const [s0, t0] = section[j]!, [s1, t1] = section[j + 1]!, l = Math.hypot(s1 - s0, t1 - t0) || 1, base = this.pos.n / 3, nrm = (q: number): [number, number] => { if (!o.smooth) return [(t1 - t0) / l, -(s1 - s0) / l]; const a = section[Math.max(0, q - 1)]!, b = section[Math.min(M - 1, q + 1)]!, w = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / w, -(b[0] - a[0]) / w]; }, w0 = nrm(j), w1 = nrm(j + 1); for (const r of all) for (const [q, w] of [[j, w0], [j + 1, w1]] as const) { const p = r.at(q); this.corner(p[0], p[1], p[2], side[0] * w[0] + r.e[0] * w[1], side[1] * w[0] + r.e[1] * w[1], side[2] * w[0] + r.e[2] * w[1], lay, r.tone, 0); } for (let i = 0; i + 1 < all.length; i++) { const q = base + i * 2; this.tri(q, q + 3, q + 2); this.tri(q, q + 1, q + 3); } }
        return;
      }
    }
    const n = line.length, m = section.length, out: V3[] = [];
    for (let i = 0; i < n; i++) { const a = line[Math.max(0, i - 1)]!, b = line[Math.min(n - 1, i + 1)]!, p = o.shut && (i === 0 || i === n - 1) ? line[n - 2]! : a, q = o.shut && (i === 0 || i === n - 1) ? line[1]! : b, tx = q[0] - p[0], ty = q[1] - p[1], tz = q[2] - p[2], x = ty * side[2] - tz * side[1], y = tz * side[0] - tx * side[2], z = tx * side[1] - ty * side[0], l = Math.hypot(x, y, z) || 1; out.push([x / l, y / l, z / l]); }
    const at = (i: number, j: number): V3 => { const p = line[i]!, e = out[i]!, [s, t] = section[j]!; return [p[0] + side[0] * s + e[0] * t, p[1] + side[1] * s + e[1] * t, p[2] + side[2] * s + e[2] * t]; };
    for (let j = 0; j + 1 < m; j++) {
      const [s0, t0] = section[j]!, [s1, t1] = section[j + 1]!, l = Math.hypot(s1 - s0, t1 - t0) || 1, ns = (t1 - t0) / l, nt = -(s1 - s0) / l, base = this.pos.n / 3;
      // Smooth: the normal of a point is the mean of the faces beside it.
      const way = (q: number): [number, number] => { if (!o.smooth) return [ns, nt]; const a = section[Math.max(0, q - 1)]!, b = section[Math.min(m - 1, q + 1)]!, w = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / w, -(b[0] - a[0]) / w]; }, w0 = way(j), w1 = way(j + 1);
      for (let i = 0; i < n; i++) { const e = out[i]!, k = o.k ? o.k(i) : 1; for (const [q, w] of [[j, w0], [j + 1, w1]] as const) { const p = at(i, q); this.corner(p[0], p[1], p[2], side[0] * w[0] + e[0] * w[1], side[1] * w[0] + e[1] * w[1], side[2] * w[0] + e[2] * w[1], lay, k, 0); } }
      for (let i = 0; i + 1 < n; i++) { const q = base + i * 2; this.tri(q, q + 3, q + 2); this.tri(q, q + 1, q + 3); }
    }
  }
  /** A carved shape of the rock's file (crag.ts: a leaf, a block), so large, brought to its place by `by` in the frame one is in. False: there is none. */
  shape(kind: Parameters<typeof lumpOf>[0], i: number, to: V3, by: (x: number, y: number, z: number) => V3, lay: Lay): boolean {
    const l = this.parts ? lumpOf(kind, i) : null; if (!l) return false; const { pos, uv, idx } = l.near, k = [to[0] / l.size[0], to[1] / l.size[1], to[2] / l.size[2]], n = pos.length / 3, P: V3[] = [], N = new Float32Array(n * 3); for (let v = 0; v < n; v++) P.push(by(pos[v * 3]! * k[0]!, pos[v * 3 + 1]! * k[1]!, pos[v * 3 + 2]! * k[2]!));
    for (let t = 0; t < idx.length; t += 3) { const [a, b, c] = [idx[t]!, idx[t + 1]!, idx[t + 2]!], [p, q, r] = [P[a]!, P[b]!, P[c]!], ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], vx = r[0] - p[0], vy = r[1] - p[1], vz = r[2] - p[2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const v of [a, b, c]) { N[v * 3]! += x; N[v * 3 + 1]! += y; N[v * 3 + 2]! += z; } }
    const base = this.pos.n / 3; for (let v = 0; v < n; v++) { const w = Math.hypot(N[v * 3]!, N[v * 3 + 1]!, N[v * 3 + 2]!) || 1, p = P[v]!; this.corner(p[0], p[1], p[2], N[v * 3]! / w, N[v * 3 + 1]! / w, N[v * 3 + 2]! / w, lay, (0.35 + 0.65 * uv[v * 2]!) * (0.75 + 0.5 * uv[v * 2 + 1]!), 0); } for (let t = 0; t < idx.length; t++) { const I = this.idx.room(1); I[this.idx.n++] = base + idx[t]!; } return true;
  }
  /** Three corners by themselves, with a normal of their own. */
  facet(a: V3, b: V3, c: V3, lay: Lay, k: readonly [number, number, number] = [1, 1, 1], glow = 0): void {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz);
    if (l < 1e-8) return;
    const i = this.corner(a[0], a[1], a[2], nx / l, ny / l, nz / l, lay, k[0], glow), j = this.corner(b[0], b[1], b[2], nx / l, ny / l, nz / l, lay, k[1], glow), m = this.corner(c[0], c[1], c[2], nx / l, ny / l, nz / l, lay, k[2], glow);
    this.tri(i, j, m);
  }

  /** What it comes to: light on every corner, and the weather `grime` paints before it (wet, 0..1, is the fourth). */
  build(light: LightAt | null, grime?: Grime): THREE.BufferGeometry | null {
    const laid = this.parts?.tris ? settled(this.parts.build({ shade: false, weather: false }), new THREE.Matrix4(), light ?? DAY, { grime, flag: 0, exact: true }) : null;
    if (!this.idx.n) return laid;
    const n = this.pos.n / 3, pos = this.pos.a.slice(0, n * 3), nor = this.nor.a.slice(0, n * 3), fx = new Float32Array(n * 3), texN = new Int8Array(n * 4), paint = new Uint8Array(n * 4), lit = new Uint8Array(n * 4), l = new Float32Array(3), c = new Float32Array(4);
    for (let i = 0; i < n; i++) {
      const g = this.glow.a[i]!, q = i * 3, x = pos[q]!, y = pos[q + 1]!, z = pos[q + 2]!, nx = nor[q]!, ny = nor[q + 1]!, nz = nor[q + 2]!, shines = g >= 0.3;
      fx[q] = g; fx[q + 1] = this.swing.a[i]!; fx[q + 2] = 1;
      texN[i * 4] = Math.round(nx * 127); texN[i * 4 + 1] = Math.round(ny * 127); texN[i * 4 + 2] = Math.round(nz * 127); texN[i * 4 + 3] = shines ? 0 : this.surf.a[i]!;
      c[0] = this.col.a[q]!; c[1] = this.col.a[q + 1]!; c[2] = this.col.a[q + 2]!; c[3] = 0;
      if (grime && !shines) grime(x, y, z, nx, ny, nz, c);
      if (light && !shines) light(x, y, z, nx, ny, nz, '', l); else l[0] = l[1] = l[2] = 1;
      pack(paint, lit, i, c, l, this.alone.a[i] ? LOOSE : 0);
    }
    const own = skinOf(pos, nor, paint, lit, fx, texN, this.edge.a.slice(0, n * 4), this.idx.a.slice(0, this.idx.n)); return laid ? both(own, laid) : own;
  }
}
const TINT = new THREE.Color(), WALL: Lay = { r: 0, g: 0, b: 0, surf: 'brick' }, DAY: LightAt = (_x, _y, _z, _a, _b, _c, _r, o) => { o[0] = o[1] = o[2] = 1; };
/** Two skins as one. */
function both(a: THREE.BufferGeometry, b: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry(), n = a.getAttribute('position').count; for (const [k, p] of Object.entries(a.attributes) as [string, THREE.BufferAttribute][]) { const q = b.getAttribute(k) as THREE.BufferAttribute, v = new (p.array.constructor as new (n: number) => THREE.TypedArray)(p.array.length + q.array.length); v.set(p.array); v.set(q.array, p.array.length); g.setAttribute(k, new THREE.BufferAttribute(v, p.itemSize, p.normalized)); }
  const i = a.index!.array, j = b.index!.array, idx = new Uint32Array(i.length + j.length); idx.set(i); for (let k = 0; k < j.length; k++) idx[i.length + k] = j[k]! + n; g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeBoundingSphere(); g.computeBoundingBox(); a.dispose(); b.dispose(); return g;
}
/** Weather and dirt on a corner: changes its paint (linear rgb) and says how wet it is. */
export type Grime = (x: number, y: number, z: number, nx: number, ny: number, nz: number, c: Float32Array) => void;

/** Light goes up to this; more than that nobody could tell from white. */
export const LIT_MOST = 4;
/** Paint and light of one corner as eight bytes, both as their square roots, or what is dark would come in steps. `grown`: 1 for rock, which gets beds and streaks from the shader. */
/** What the fourth part of the light says of a corner: 1 grown rock, 0.5 ground, this a thing that stands free, 0 all other masonry. */
export const LOOSE = 0.2;
export function pack(paint: Uint8Array, lit: Uint8Array, i: number, c: ArrayLike<number>, l: ArrayLike<number>, grown: number): void {
  const root = (v: number): number => (v <= 0 ? 0 : v >= 1 ? 255 : Math.round(Math.sqrt(v) * 255)), q = i * 4;
  paint[q] = root(c[0]!); paint[q + 1] = root(c[1]!); paint[q + 2] = root(c[2]!); paint[q + 3] = Math.round(Math.max(0, Math.min(1, c[3]!)) * 255);
  lit[q] = root(l[0]! / LIT_MOST); lit[q + 1] = root(l[1]! / LIT_MOST); lit[q + 2] = root(l[2]! / LIT_MOST); lit[q + 3] = Math.round(grown * 255);
}
/** The way every skin of a great place goes to the card, so that all of them lie in one batch. The surface lies in the world and carries on over every seam. */
export function skinOf(pos: Float32Array, nor: ArrayLike<number>, paint: Uint8Array, lit: Uint8Array, fx: Float32Array, texN: Int8Array, edge: Int16Array | null, idx: ArrayLike<number>, /** Where it lies in its picture, if that is not where it lies in the world: a plank has its grain along itself. */ tex?: Float32Array): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry(), n = pos.length / 3, look = new Int8Array(n * 4);
  for (let i = 0; i < n; i++) { look[i * 4] = Math.round(nor[i * 3]! * 127); look[i * 4 + 1] = Math.round(nor[i * 3 + 1]! * 127); look[i * 4 + 2] = Math.round(nor[i * 3 + 2]! * 127); }
  const at = new THREE.BufferAttribute(pos, 3);
  geo.setAttribute('position', at); geo.setAttribute('normal', new THREE.BufferAttribute(look, 4, true)); geo.setAttribute('color', new THREE.BufferAttribute(paint, 4, true)); geo.setAttribute('aLit', new THREE.BufferAttribute(lit, 4, true));
  geo.setAttribute('aFx', new THREE.BufferAttribute(fx, 3)); geo.setAttribute('aTex', tex ? new THREE.BufferAttribute(tex, 3) : at); geo.setAttribute('aTexN', new THREE.BufferAttribute(texN, 4));
  geo.setAttribute('aEdge', new THREE.BufferAttribute(edge ?? new Int16Array(n * 4), 4));
  geo.setIndex(new THREE.BufferAttribute(Uint32Array.from(idx), 1));
  geo.computeBoundingSphere(); geo.computeBoundingBox();
  return geo;
}
