import * as THREE from 'three';
import { readGlb, textureOf, type Glb, type RawPage } from './glb.ts';
import { mulberry32 } from '@frontier/shared';
import { KIT_LAYER, kitUniforms } from '../../../materials/kitPage.ts';
import { tone } from '../../../materials/index.ts';
import { createMeshBuilder, rotate, type V3 } from '../../../materials/geo/index.ts';
import type { Prop } from '../prop.ts';

/** The carved parts, and how a thing is put together from them: laid, bent, joined, and at last shaded where its parts lie close to each other. */
interface Shape { pos: Float32Array; nor: Float32Array; uv: Float32Array; idx: ArrayLike<number> }
interface Part { near: Shape; far: Shape; /** For where it lies straight: it needs no points in between. */ mid: Shape | null; size: V3; mean: V3 }
export type Map3 = (x: number, y: number, z: number) => V3;
interface Sheet { long: number; high: number; v0: number; v1: number; mean: V3 }
/** What goes round: a plastered wall, masonry, field stones, and roofs as they look from far off. */
export type SheetName = 'plaster' | 'masonry' | 'rubble' | 'shingled' | 'thatched' | 'felt';
const all = new Map<string, Part>(); let sheets = {} as Record<SheetName, Sheet>;
/** On these moss grows, and rain leaves its marks. */
const STONY = /^(stone|slab|ashlar|block|drum|capital|frieze|corbel|stele|steleback|masonry|rubble)$/;
let loading: Promise<Glb> | null = null, worn: Promise<void> | null = null;
/** The shapes of the parts, once. */
export const parts = (): Promise<Glb> => { loading ??= load(); loading.catch(() => { loading = null; }); return loading; };
/** Their page, for whoever draws. `raw`: a helper has read it already. */
export const wear = (raw?: readonly [RawPage, RawPage]): Promise<void> => (worn ??= (async () => { const [a, b] = raw ?? (await (await parts()).pages()); kitUniforms.uKitPaint.value = textureOf(a, true); kitUniforms.uKitBump.value = textureOf(b, false); })());
async function load(): Promise<Glb> {
  const f = await readGlb(new URL('./kit.glb', import.meta.url).href), by = new Map(f.nodes.map((n) => [n.name, n]));
  for (const [n, m] of by) if (!/\.(far|mid)$/.test(n)) all.set(n, { near: m, far: by.get(`${n}.far`) ?? m, mid: by.get(`${n}.mid`) ?? null, size: m.extras.size as V3, mean: m.extras.mean as V3 });
  sheets = f.extras.sheets as typeof sheets; return f;
}
export const sizeOf = (name: string): V3 => all.get(name)!.size;
/** How many looks there are of a part: `stone` has stone_0, stone_1 … */
const looks = new Map<string, string[]>();
const looksOf = (name: string): string[] => { let l = looks.get(name); if (!l) looks.set(name, (l = [...all.keys()].filter((k) => k.replace(/_\d+$/, '') === name || k === name))); return l; };

export interface Lay { /** How long, high and deep it is to be, metres; null: as it was carved. */ to?: readonly [number | null, number | null, number | null]; p?: V3; r?: V3; /** After it has been given its size, before it is turned and laid. */ bend?: Map3; /** Instead of `r` and `p`. */ by?: Map3; c?: string; /** Lighter or darker. */ k?: number; glow?: number; /** Which look. */ look?: number; /** Of one colour with its neighbours: a coat, not single pieces. */ calm?: boolean; /** Too small to be looked at closely. */ small?: boolean }

/** Middle and half size of a part. */
const boxes = new WeakMap<Shape, readonly [number, number, number, number, number, number]>();
function boxOf(s: Shape): readonly [number, number, number, number, number, number] {
  let b = boxes.get(s); if (!b) { const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < s.pos.length; i++) { const c = i % 3; lo[c] = Math.min(lo[c]!, s.pos[i]!); hi[c] = Math.max(hi[c]!, s.pos[i]!); } const h = (c: number): number => Math.max(1e-3, (hi[c]! - lo[c]!) / 2); boxes.set(s, (b = [(lo[0]! + hi[0]!) / 2, (lo[1]! + hi[1]!) / 2, (lo[2]! + hi[2]!) / 2, h(0), h(1), h(2)])); } return b;
}

/** Numbers in one piece that grows: a castle has a million of them, and as a list they would keep the dustman busy. */
class Row { a = new Float32Array(3072); n = 0; put(x: number, y: number, z: number): void { if (this.n + 3 > this.a.length) { const b = new Float32Array(this.a.length * 2); b.set(this.a); this.a = b; } const { a, n } = this; a[n] = x; a[n + 1] = y; a[n + 2] = z; this.n = n + 3; } }

/** Does it lie as straight as it was carved, give or take half a finger? */
function straight(s: Shape, f: Map3): boolean { const [cx, cy, cz, hx, hy, hz] = boxOf(s), a = f(cx - hx, cy, cz), b = f(cx + hx, cy, cz), slack = 0.010 + hx * 0.006; return [-0.5, 0, 0.5].every((t) => { const m = f(cx + t * hx, cy, cz); return [0, 1, 2].every((i) => Math.abs(m[i]! - a[i]! - (b[i]! - a[i]!) * (t / 2 + 0.5)) < slack); }) && [hy, hz].every((_, k) => { const p = f(cx, cy + (k ? 0 : hy), cz + (k ? hz : 0)), q = f(cx - hx, cy + (k ? 0 : hy), cz + (k ? hz : 0)), r = f(cx + hx, cy + (k ? 0 : hy), cz + (k ? hz : 0)); return [0, 1, 2].every((i) => Math.abs(p[i]! - (q[i]! + r[i]!) / 2) < slack); }); }

export class Heap {
  private readonly pos = new Row(); private readonly nor = new Row(); private readonly col = new Row(); private readonly fx = new Row(); private readonly tex = new Row(); private readonly stony: number[] = []; private readonly layer: number[] = []; private readonly idx: number[] = [];
  readonly r: () => number;
  /** How much grows on its stones. */ moss = 1; /** Up to so many metres single stones are laid; higher up a wall is a sheet. */ reach = 5.6;
  /** A little light of its own, for whatever is laid from now on: indoors the sun does not come. */ ember = 0; /** Only what looks this way is laid: a wall one looks through from behind. */ front: V3 | null = null;
  /** Laid over everything that is put down from now on: the sag of a roof, the lean of a wall. */
  over: Map3 | null = null; /** Turns and shifts what a builder lays, before `over`. */ frame: Map3 | null = null; /** Where the whole of it stands in something larger. */ home: Map3 | null = null;
  constructor(readonly far: boolean, seed: number) { this.r = mulberry32(seed); }
  dice(a: number, b: number): number { return a + (b - a) * this.r(); }
  lay(name: string, o: Lay = {}): void {
    const l = looksOf(name), n = l[(o.look ?? Math.floor(this.r() * 97)) % l.length]!, q = all.get(n)!, s = this.far || o.small ? q.far : q.near, stony = STONY.test(name), warm = stony && !o.calm ? 1 + (this.r() - 0.5) * 0.13 : 1, k = [0, 1, 2].map((i) => { const t = o.to?.[i]; return t == null ? 1 : t / q.size[i]!; }) as [number, number, number], t = tone(o.c ?? '#808080'), light = (o.k ?? 1) * (1 + (this.r() - 0.5) * (o.calm ? 0.05 : 0.16)), r = o.r ?? [0, 0, 0], p = o.p ?? [0, 0, 0];
    const f: Map3 = (x, y, z) => { let v: V3 = [x * k[0], y * k[1], z * k[2]]; if (o.bend) v = o.bend(...v); if (o.by) v = o.by(...v); else { const w = rotate(v, r); v = [w[0] + p[0], w[1] + p[1], w[2] + p[2]]; } if (this.frame) v = this.frame(...v); if (this.over) v = this.over(...v); return this.home ? this.home(...v) : v; };
    this.take(!this.far && q.mid && straight(q.mid, f) ? q.mid : s, f, o.c ? [t.r / q.mean[0] * light * warm, t.g / q.mean[1] * light, t.b / q.mean[2] * light / warm] : [light, light, light], o.glow ?? this.ember, stony);
  }
  private take(s: Shape, f: Map3, c: V3, glow: number, stony = false): void {
    const { front } = this; if (!front) { this.put(s, f, c, glow, stony); return; }
    const from = this.idx.length; this.put(s, f, c, glow, stony); const l = this.idx.splice(from), { a } = this.pos;
    for (let i = 0; i < l.length; i += 3) { const [p, q, r] = [l[i]! * 3, l[i + 1]! * 3, l[i + 2]! * 3] as const, ux = a[q]! - a[p]!, uy = a[q + 1]! - a[p + 1]!, uz = a[q + 2]! - a[p + 2]!, vx = a[r]! - a[p]!, vy = a[r + 1]! - a[p + 1]!, vz = a[r + 2]! - a[p + 2]!, nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; if (nx * front[0] + ny * front[1] + nz * front[2] > 0.35 * Math.hypot(nx, ny, nz)) this.idx.push(l[i]!, l[i + 1]!, l[i + 2]!); }
  }
  private put(s: Shape, f: Map3, c: V3, glow: number, stony: boolean): void {
    const base = this.pos.n / 3, n = s.pos.length / 3, E = 0.004; let turned = 0;
    // Most parts are only turned, stretched and set down: then one look at their corners says where every point goes.
    const box = boxOf(s), [cx, cy, cz, hx, hy, hz] = box, o = f(cx, cy, cz), a1 = f(cx + hx, cy, cz), a2 = f(cx, cy + hy, cz), a3 = f(cx, cy, cz + hz), m = [0, 1, 2].map((i) => [(a1[i]! - o[i]!) / hx, (a2[i]! - o[i]!) / hy, (a3[i]! - o[i]!) / hz] as V3) as [V3, V3, V3], slack = 0.0015 + (hx + hy + hz) * 0.002;
    if (n > 4 && [[1, 1, 1], [-1, 1, -1], [-1, -1, 1], [1, -1, -1], [-1, 0, 0]].every(([i, j, k]) => { const q = f(cx + i! * hx, cy + j! * hy, cz + k! * hz); return m.every((r, c) => Math.abs(o[c]! + r[0] * i! * hx + r[1] * j! * hy + r[2] * k! * hz - q[c]!) < slack); })) {
      const [A, B, C] = m, N = [[B[1] * C[2] - B[2] * C[1], B[2] * C[0] - B[0] * C[2], B[0] * C[1] - B[1] * C[0]], [A[2] * C[1] - A[1] * C[2], A[0] * C[2] - A[2] * C[0], A[1] * C[0] - A[0] * C[1]], [A[1] * B[2] - A[2] * B[1], A[2] * B[0] - A[0] * B[2], A[0] * B[1] - A[1] * B[0]]] as [V3, V3, V3], det = A[0] * N[0][0] + A[1] * N[0][1] + A[2] * N[0][2], sg = det < 0 ? -1 : 1;
      for (let i = 0; i < n; i++) {
        const x = s.pos[i * 3]! - cx, y = s.pos[i * 3 + 1]! - cy, z = s.pos[i * 3 + 2]! - cz, nx = s.nor[i * 3]!, ny = s.nor[i * 3 + 1]!, nz = s.nor[i * 3 + 2]!, mx = (N[0][0] * nx + N[0][1] * ny + N[0][2] * nz) * sg, my = (N[1][0] * nx + N[1][1] * ny + N[1][2] * nz) * sg, mz = (N[2][0] * nx + N[2][1] * ny + N[2][2] * nz) * sg, l = Math.hypot(mx, my, mz) || 1;
        this.pos.put(o[0] + A[0] * x + A[1] * y + A[2] * z, o[1] + B[0] * x + B[1] * y + B[2] * z, o[2] + C[0] * x + C[1] * y + C[2] * z); this.nor.put(mx / l, my / l, mz / l); this.col.put(c[0], c[1], c[2]); this.fx.put(glow, 0, 1); this.tex.put(s.uv[i * 2]!, s.uv[i * 2 + 1]!, 0); this.layer.push(KIT_LAYER); this.stony.push(stony ? 1 : 0);
      }
      for (let i = 0; i < s.idx.length; i += 3) if (sg < 0) this.idx.push(base + s.idx[i]!, base + s.idx[i + 2]!, base + s.idx[i + 1]!); else this.idx.push(base + s.idx[i]!, base + s.idx[i + 1]!, base + s.idx[i + 2]!);
      return;
    }
    for (let i = 0; i < n; i++) {
      const x = s.pos[i * 3]!, y = s.pos[i * 3 + 1]!, z = s.pos[i * 3 + 2]!, nx = s.nor[i * 3]!, ny = s.nor[i * 3 + 1]!, nz = s.nor[i * 3 + 2]!;
      // Two ways along the face, and what has become of them: that says how it lies now, however it was bent.
      const b = Math.abs(ny) < 0.8 ? [nz, 0, -nx] : [0, -nz, ny], bl = Math.hypot(b[0]!, b[1]!, b[2]!) || 1, tx = b[0]! / bl, ty = b[1]! / bl, tz = b[2]! / bl, ux = ny * tz - nz * ty, uy = nz * tx - nx * tz, uz = nx * ty - ny * tx;
      const a = f(x, y, z), d = f(x + tx * E, y + ty * E, z + tz * E), e = f(x + ux * E, y + uy * E, z + uz * E), h = f(x + nx * E, y + ny * E, z + nz * E);
      const ax = d[0] - a[0], ay = d[1] - a[1], az = d[2] - a[2], gx = e[0] - a[0], gy = e[1] - a[1], gz = e[2] - a[2]; let mx = ay * gz - az * gy, my = az * gx - ax * gz, mz = ax * gy - ay * gx; const ml = Math.hypot(mx, my, mz) || 1;
      // Laid the other way round, its inside would look out.
      const side = mx * (h[0] - a[0]) + my * (h[1] - a[1]) + mz * (h[2] - a[2]) < 0 ? -1 : 1; mx *= side / ml; my *= side / ml; mz *= side / ml; turned += side;
      this.pos.put(a[0], a[1], a[2]); this.nor.put(mx, my, mz); this.col.put(c[0], c[1], c[2]); this.fx.put(glow, 0, 1); this.tex.put(s.uv[i * 2]!, s.uv[i * 2 + 1]!, 0); this.layer.push(KIT_LAYER); this.stony.push(stony ? 1 : 0);
    }
    for (let i = 0; i < s.idx.length; i += 3) if (turned < 0) this.idx.push(base + s.idx[i]!, base + s.idx[i + 2]!, base + s.idx[i + 1]!); else this.idx.push(base + s.idx[i]!, base + s.idx[i + 1]!, base + s.idx[i + 2]!);
  }
  /** Where on the long picture of the wall to begin. In two places on it the plaster has come off; most walls are to be whole. */
  private sound(wide: number): number { const { long } = sheets.plaster, hurt = [0.17, 0.62], broken = this.r() < 0.28; let best = 0, least = Infinity; for (let i = 0; i < 10; i++) { const s = this.r() * long; let n = 0; for (const h of hurt) for (const t of [h, h + 1]) if (t * long > s - 0.7 && t * long < s + wide + 0.7) n++; if (broken) return s; if (n < least) { least = n; best = s; } } return best; }
  /** Plaster over a wall. */
  daub(x0: number, x1: number, y0: number, y1: number, c: string, at: Map3 = (x, y, z) => [x, y, z], top: ((x: number) => number) | null = null): void { this.sheet('plaster', x0, x1, y0, y1, c, at, { top, k: 1.2 }); }
  /** A sheet over something: `at` says where a point of it lies, x along, y up. Where it is wide, the picture goes on; where it is high, another piece of it begins. `step`: so often it bends. */
  sheet(name: SheetName, x0: number, x1: number, y0: number, y1: number, c: string, at: Map3 = (x, y, z) => [x, y, z], o: { top?: ((x: number) => number) | null; foot?: ((x: number) => number) | null; k?: number; step?: number; glow?: number; /** Up the slope: rows must begin at its foot. */ laid?: boolean; /** Mortar, a dark back: no part of the picture that says anything. */ mute?: boolean; /** Sound all over: it goes to and fro between the two places where the plaster has come off. */ clear?: boolean } = {}): void {
    if (x1 - x0 < 0.02 || y1 - y0 < 0.02) return;
    const { long, high, v0, v1, mean } = sheets[name], start = o.mute || o.clear ? long * 0.27 : name === 'plaster' ? this.sound(x1 - x0) : this.r() * long, along = o.mute ? Math.min(1, 1.6 / (x1 - x0)) : 1, step = o.step ?? (name === 'plaster' && !this.far ? 0.55 : this.far ? 3 : 1.6), nx = Math.max(1, Math.ceil((x1 - x0) / step)), t = tone(c), k = (o.k ?? 1) * (1 + (this.r() - 0.5) * 0.06), pieces = Math.max(1, Math.ceil((y1 - y0) / high - 0.12)), up = (y1 - y0) / pieces, squeeze = Math.min(1, high / up), low = o.laid ? 0 : this.dice(0, Math.max(0, high - up)), ny = Math.max(1, Math.ceil(up / step)), pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let q = 0; q < pieces; q++) { const base = pos.length / 3, from = o.mute || o.clear ? start : start + q * 3.7, swing = long * 0.25, along_ = (d: number): number => { if (!o.clear) return d * along; const t = (((d + q * 1.1) % (2 * swing)) + 2 * swing) % (2 * swing); return t < swing ? t : 2 * swing - t; }; for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) { const x = x0 + ((x1 - x0) * i) / nx, hi = o.top ? o.top(x) : y1, lo = o.foot ? o.foot(x) : y0, y = Math.max(lo, Math.min(hi, y0 + up * (q + j / ny))); pos.push(x, y, 0); nor.push(0, 0, 1); uv.push((from + along_(x - x0)) / long, v1 - ((low + (y - y0 - q * up) * squeeze) / high) * (v1 - v0)); if (i && j) { const a = base + (i - 1) * (ny + 1) + j - 1, b = a + ny + 1; idx.push(a, b, b + 1, a, b + 1, a + 1); } } }
    this.take({ pos: Float32Array.from(pos), nor: Float32Array.from(nor), uv: Float32Array.from(uv), idx }, (x, y, z) => { let v = at(x, y, z); if (this.frame) v = this.frame(...v); if (this.over) v = this.over(...v); return this.home ? this.home(...v) : v; }, [t.r / mean[0] * k, t.g / mean[1] * k, t.b / mean[2] * k], o.glow ?? this.ember, STONY.test(name));
  }
  /** Any flat piece, corner by corner, painted with a sheet: for what has no shape one could name. */
  skin(name: SheetName, p: readonly number[], f: readonly number[], c: string): void {
    const { long, high, v0, v1, mean } = sheets[name], t = tone(c), at = (i: number): V3 => [p[i * 3]!, p[i * 3 + 1]!, p[i * 3 + 2]!];
    for (let i = 0; i < f.length; i += 3) {
      const q = [at(f[i]!), at(f[i + 1]!), at(f[i + 2]!)], [a, b, d] = q as [V3, V3, V3], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], n = [u[1]! * w[2]! - u[2]! * w[1]!, u[2]! * w[0]! - u[0]! * w[2]!, u[0]! * w[1]! - u[1]! * w[0]!], l = Math.hypot(n[0]!, n[1]!, n[2]!); if (l < 1e-6) continue;
      const m: V3 = [n[0]! / l, n[1]! / l, n[2]! / l], s = Math.hypot(m[0], m[2]), e: V3 = s > 0.2 ? [m[2] / s, 0, -m[0] / s] : [1, 0, 0], g: V3 = [m[1] * e[2] - m[2] * e[1], m[2] * e[0] - m[0] * e[2], m[0] * e[1] - m[1] * e[0]], uu = q.map((v) => v[0] * e[0] + v[1] * e[1] + v[2] * e[2]), vv = q.map((v) => v[0] * g[0] + v[1] * g[1] + v[2] * g[2]);
      // The sheet is as high as a man can reach and does not go on upwards: a taller piece is cut where it ends.
      const cutAt = (pts: [number, number, V3][], v0_: number, up: boolean): [number, number, V3][] => { const o: [number, number, V3][] = []; pts.forEach((s0, i) => { const s1 = pts[(i + 1) % pts.length]!, in0 = up ? s0[1] <= v0_ : s0[1] >= v0_, in1 = up ? s1[1] <= v0_ : s1[1] >= v0_; if (in0) o.push(s0); if (in0 !== in1) { const t = (v0_ - s0[1]) / (s1[1] - s0[1]); o.push([s0[0] + (s1[0] - s0[0]) * t, v0_, [0, 1, 2].map((c) => s0[2][c]! + (s1[2][c]! - s0[2][c]!) * t) as unknown as V3]); } }); return o; };
      const whole = q.map((v, j): [number, number, V3] => [uu[j]!, vv[j]!, v]), m0 = Math.floor(Math.min(...vv) / high + 1e-4), m1 = Math.ceil(Math.max(...vv) / high - 1e-4);
      for (let z = m0; z < Math.max(m1, m0 + 1); z++) { const g2 = cutAt(cutAt(whole, z * high, false), (z + 1) * high, true); if (g2.length < 3) continue; const idx: number[] = []; for (let j = 1; j + 1 < g2.length; j++) idx.push(0, j, j + 1); this.take({ pos: Float32Array.from(g2.flatMap((v) => v[2])), nor: Float32Array.from(g2.flatMap(() => m)), uv: Float32Array.from(g2.flatMap((v) => [(v[0] + z * 3.7) / long, v1 - ((v[1] - z * high) / high) * (v1 - v0)])), idx }, (x, y, z_) => [x, y, z_], [t.r / mean[0], t.g / mean[1], t.b / mean[2]], this.ember, STONY.test(name)); }
    }
  }
  /** What is still made the old way and belongs to it. */
  old(prop: Prop): void {
    if (!prop.length) return;
    const mb = createMeshBuilder(false); for (const q of prop) mb.add(q.poly, q.paint); const g = mb.build(false), base = this.pos.n / 3, n = g.getAttribute('position').count, get = (k: string, i: number, c: number): number => g.getAttribute(k).getComponent(i, c);
    for (let i = 0; i < n; i++) { for (const [row, k] of [[this.pos, 'position'], [this.nor, 'normal'], [this.col, 'color'], [this.fx, 'aFx'], [this.tex, 'aTex']] as const) row.put(get(k, i, 0), get(k, i, 1), get(k, i, 2)); this.layer.push(-1 - this.loose.length); this.stony.push(0); }
    this.loose.push({ g, from: base }); for (const i of g.index!.array) this.idx.push(base + i);
  }
  private readonly loose: { g: THREE.BufferGeometry; from: number }[] = [];
  /**
   * Light that does not get in: under eaves, behind posts, between stones, at the ground. The thing is filled into small cubes, and from every corner
   * some short looks go out into the open. It costs some milliseconds and is done once.
   */
  private shade(): Float32Array {
    const pos = this.pos.a, nor = this.nor.a, { idx } = this, n = this.pos.n / 3, lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity], out = new Float32Array(n).fill(1);
    for (let i = 0; i < n * 3; i++) { const a = i % 3, v = pos[i]!; if (v < lo[a]!) lo[a] = v; if (v > hi[a]!) hi[a] = v; }
    // A cathedral is measured with a longer stick than a stool. Round it lies as much air as the longest look needs, so that no look has to ask where it is.
    const C = Math.max(0.1, Math.cbrt(((hi[0]! - lo[0]! + 0.4) * (hi[1]! - lo[1]! + 0.4) * (hi[2]! - lo[2]! + 0.4)) / 4e6)), far = 1.1 * Math.max(1, C / 0.14), off = Math.max(0.13, C * 1.3), room = far + off + C * 2; for (let a = 0; a < 3; a++) { lo[a]! -= room; hi[a]! += room; }
    const [X, Y, Z] = lo as [number, number, number], N0 = Math.ceil((hi[0]! - X) / C) + 2, N1 = Math.ceil((hi[1]! - Y) / C) + 2, N2 = Math.ceil((hi[2]! - Z) / C) + 2, K = 1 / C, full = new Uint8Array(N0 * N1 * N2);
    // The ground.
    const deep = Math.max(0, Math.min(N1, Math.floor((-0.05 - Y) * K))); if (deep) for (let k = 0; k < N2; k++) full.fill(1, N0 * N1 * k, N0 * N1 * k + N0 * deep);
    for (let t = 0; t < idx.length; t += 3) {
      const a = idx[t]! * 3, b = idx[t + 1]! * 3, c = idx[t + 2]! * 3, ax = (pos[a]! - X) * K, ay = (pos[a + 1]! - Y) * K, az = (pos[a + 2]! - Z) * K, ux = (pos[b]! - pos[a]!) * K, uy = (pos[b + 1]! - pos[a + 1]!) * K, uz = (pos[b + 2]! - pos[a + 2]!) * K, vx = (pos[c]! - pos[a]!) * K, vy = (pos[c + 1]! - pos[a + 1]!) * K, vz = (pos[c + 2]! - pos[a + 2]!) * K;
      const m = Math.ceil(Math.sqrt(Math.max(ux * ux + uy * uy + uz * uz, vx * vx + vy * vy + vz * vz, (vx - ux) ** 2 + (vy - uy) ** 2 + (vz - uz) ** 2)) * 1.25) || 1, q = 1 / m;
      for (let i = 0; i <= m; i++) for (let j = 0; j <= m - i; j++) { const u = i * q, v = j * q; full[((ax + ux * u + vx * v) | 0) + N0 * (((ay + uy * u + vy * v) | 0) + N1 * ((az + uz * u + vz * v) | 0))] = 1; }
    }
    // Every look is a row of cubes counted from where it starts; which looks a face has depends only on where it faces, roughly.
    const G = Math.PI * (3 - Math.sqrt(5)), ways = Array.from({ length: 26 }, (_, i): V3 => { const y = 1 - (i + 0.5) / 13, s = Math.sqrt(1 - y * y); return [Math.cos(G * i) * s, y, Math.sin(G * i) * s]; }), steps = [0.1, 0.2, 0.32, 0.5, 0.75, 1.1].map((v) => v * Math.max(1, C / 0.14) * K), S = steps.length, jump = new Int32Array(26 * S);
    ways.forEach((w, i) => { steps.forEach((s, k) => { jump[i * S + k] = Math.round(w[0] * s) + N0 * (Math.round(w[1] * s) + N1 * Math.round(w[2] * s)); }); });
    const seen: (Float32Array | undefined)[] = [];
    for (let i = 0; i < n; i++) {
      const nx = nor[i * 3]!, ny = nor[i * 3 + 1]!, nz = nor[i * 3 + 2]!, key = Math.round(nx * 4 + 4) + 9 * (Math.round(ny * 4 + 4) + 9 * Math.round(nz * 4 + 4)); let w = seen[key]; if (!w) { const l: number[] = []; let sum = 0; ways.forEach((q, j) => { const c = q[0] * nx + q[1] * ny + q[2] * nz; if (c >= 0.12) { l.push(j * S, c); sum += c; } }); seen[key] = w = Float32Array.from(l.map((v, j) => (j % 2 ? v / sum : v))); }
      const at = (((pos[i * 3]! + nx * off - X) * K) | 0) + N0 * ((((pos[i * 3 + 1]! + ny * off - Y) * K) | 0) + N1 * (((pos[i * 3 + 2]! + nz * off - Z) * K) | 0)); let shut = 0;
      for (let j = 0; j < w.length; j += 2) for (let k = 0, o = w[j]!; k < S; k++) if (full[at + jump[o + k]!]) { shut += w[j + 1]! * (1 - k * 0.13); break; }
      out[i] = 0.50 + 0.50 * Math.pow(Math.max(0, 1 - shut), 0.8);
    }
    return out;
  }
  /** Triangles so far. */
  get tris(): number { return this.idx.length / 3; }
  /** `shade`: dark where parts lie close; not worth its time where all of it is walls. `weather`: moss and splashes, by the height over its own foot: not for what lies in the world's metres. */
  build(o: { shade?: boolean; weather?: boolean } = {}): THREE.BufferGeometry {
    const n = this.pos.n / 3, shade = o.shade === false ? new Float32Array(n).fill(0.93) : this.shade(), g = new THREE.BufferGeometry(), whole = (r: Row): Float32Array => r.a.slice(0, r.n), P = this.pos.a, M = this.nor.a, col = whole(this.col), tint = this.col.a, fx = this.fx.a, texN = new Int8Array(n * 4), edge = new Int16Array(n * 4);
    let shut: { g: THREE.BufferGeometry; from: number } | null = null; let nth = -1;
    for (let i = 0; i < n; i++) {
      const l = this.layer[i]!;
      if (l < 0) { if (-l - 1 !== nth) { nth = -l - 1; shut = this.loose[nth]!; } for (let c = 0; c < 4; c++) { texN[i * 4 + c] = shut!.g.getAttribute('aTexN').getComponent(i - shut!.from, c); edge[i * 4 + c] = shut!.g.getAttribute('aEdge')?.getComponent(i - shut!.from, c) ?? 0; } continue; }
      for (let c = 0; c < 3; c++) { texN[i * 4 + c] = M[i * 3 + c]! * 127; if (fx[i * 3]! === 0) col[i * 3 + c]! *= shade[i]! * 1.12; } texN[i * 4 + 3] = l;
      // Splashed and trodden up to the knee.
      if (o.weather === false) continue;
      if (this.stony[i]) {
        // Moss at the foot and wherever rain stays, and dark runs down from every edge.
        const px = P[i * 3]!, py = P[i * 3 + 1]!, pz = P[i * 3 + 2]!, ny = M[i * 3 + 1]!, s0 = Math.sin(px * 1.7 + pz * 2.3 + Math.sin(py * 1.1) * 1.3) * Math.sin(pz * 1.9 - px * 0.9 + py * 0.7), pale = Math.min(1, (tint[i * 3 + 1]! + tint[i * 3]!) * 0.9), wet = Math.min(1, Math.max(0, 0.75 * this.moss - py / (1.2 * this.moss) + 0.7 * s0) * 0.55 + Math.max(0, ny - 0.55) * Math.max(0, s0 + 0.25) * 0.9 + (this.moss - 1) * Math.max(0, 0.45 + 0.6 * s0) * 0.4) * pale, run = Math.max(0, Math.sin(px * 4.7 + Math.sin(pz * 5.3)) * Math.sin(pz * 3.9 + px * 2.1) - 0.15) * (1 - Math.abs(ny)) * 0.30;
        col[i * 3]! *= (1 - 0.36 * wet) * (1 - run); col[i * 3 + 1]! *= (1 - 0.13 * wet) * (1 - run); col[i * 3 + 2]! *= (1 - 0.48 * wet) * (1 - run);
      }
      const y = P[i * 3 + 1]!, d = Math.max(0, 1 - y / 0.8) * 0.26; if (y > -0.2) { col[i * 3]! *= 1 - d * 0.85; col[i * 3 + 1]! *= 1 - d; col[i * 3 + 2]! *= 1 - d * 1.2; }
    }
    const put = (k: string, a: Float32Array | Int8Array | Int16Array, w: number): void => { g.setAttribute(k, new THREE.BufferAttribute(a, w)); };
    put('position', whole(this.pos), 3); put('normal', whole(this.nor), 3); put('color', col, 3); put('aFx', whole(this.fx), 3); put('aTex', whole(this.tex), 3); put('aTexN', texN, 4); put('aEdge', edge, 4);
    g.setIndex(new THREE.BufferAttribute(n > 65535 ? Uint32Array.from(this.idx) : Uint16Array.from(this.idx), 1)); g.computeBoundingSphere(); for (const o of this.loose) o.g.dispose(); return g;
  }
}
