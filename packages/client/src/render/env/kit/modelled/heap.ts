import * as THREE from 'three';
import { readGlb } from './glb.ts';
import { mulberry32 } from '@frontier/shared';
import { KIT_LAYER, kitUniforms } from '../../../materials/kitPage.ts';
import { tone } from '../../../materials/index.ts';
import { createMeshBuilder, rotate, type V3 } from '../../../materials/geo/index.ts';
import type { Prop } from '../prop.ts';

/** The carved parts, and how a thing is put together from them: laid, bent, joined, and at last shaded where its parts lie close to each other. */
interface Shape { pos: Float32Array; nor: Float32Array; uv: Float32Array; idx: ArrayLike<number> }
interface Part { near: Shape; far: Shape; size: V3; mean: V3 }
export type Map3 = (x: number, y: number, z: number) => V3;
const all = new Map<string, Part>(); let wall = { long: 9.6, high: 2.4, v0: 0.75, mean: [0.4, 0.35, 0.27] as V3 };
let loading: Promise<void> | null = null;
export const parts = (): Promise<void> => (loading ??= load());
async function load(): Promise<void> {
  const f = await readGlb(new URL('./kit.glb', import.meta.url).href), by = new Map(f.nodes.map((n) => [n.name, n]));
  for (const [n, m] of by) if (!n.endsWith('.far')) all.set(n, { near: m, far: by.get(`${n}.far`) ?? m, size: m.extras.size as V3, mean: m.extras.mean as V3 });
  wall = f.extras.wall as typeof wall; kitUniforms.uKitPaint.value = f.paint; kitUniforms.uKitBump.value = f.bump;
}
export const sizeOf = (name: string): V3 => all.get(name)!.size;
/** How many looks there are of a part: `stone` has stone_0, stone_1 … */
const looks = new Map<string, string[]>();
const looksOf = (name: string): string[] => { let l = looks.get(name); if (!l) looks.set(name, (l = [...all.keys()].filter((k) => k.replace(/_\d+$/, '') === name || k === name))); return l; };

export interface Lay { /** How long, high and deep it is to be, metres; null: as it was carved. */ to?: readonly [number | null, number | null, number | null]; p?: V3; r?: V3; /** After it has been given its size, before it is turned and laid. */ bend?: Map3; /** Instead of `r` and `p`. */ by?: Map3; c?: string; /** Lighter or darker. */ k?: number; glow?: number; /** Which look. */ look?: number; /** Of one colour with its neighbours: a coat, not single pieces. */ calm?: boolean }

export class Heap {
  private readonly pos: number[] = []; private readonly nor: number[] = []; private readonly col: number[] = []; private readonly fx: number[] = []; private readonly tex: number[] = []; private readonly layer: number[] = []; private readonly idx: number[] = [];
  readonly r: () => number;
  /** Laid over everything that is put down from now on: the sag of a roof, the lean of a wall. */
  over: Map3 | null = null; /** Turns and shifts what a builder lays, before `over`. */ frame: Map3 | null = null; /** Where the whole of it stands in something larger. */ home: Map3 | null = null;
  constructor(readonly far: boolean, seed: number) { this.r = mulberry32(seed); }
  get triangles(): number { return this.idx.length / 3; }
  /** Of what it is made: triangles by part. */
  readonly of: Record<string, number> = {};
  dice(a: number, b: number): number { return a + (b - a) * this.r(); }
  lay(name: string, o: Lay = {}): void {
    const l = looksOf(name); this.of[name] = (this.of[name] ?? 0) + (this.far ? all.get(l[0]!)!.far : all.get(l[0]!)!.near).idx.length / 3; const n = l[(o.look ?? Math.floor(this.r() * 97)) % l.length]!, q = all.get(n)!, s = this.far ? q.far : q.near, k = [0, 1, 2].map((i) => { const t = o.to?.[i]; return t == null ? 1 : t / q.size[i]!; }) as [number, number, number], t = tone(o.c ?? '#808080'), light = (o.k ?? 1) * (1 + (this.r() - 0.5) * (o.calm ? 0.05 : 0.16)), r = o.r ?? [0, 0, 0], p = o.p ?? [0, 0, 0];
    const f: Map3 = (x, y, z) => { let v: V3 = [x * k[0], y * k[1], z * k[2]]; if (o.bend) v = o.bend(...v); if (o.by) v = o.by(...v); else { const w = rotate(v, r); v = [w[0] + p[0], w[1] + p[1], w[2] + p[2]]; } if (this.frame) v = this.frame(...v); if (this.over) v = this.over(...v); return this.home ? this.home(...v) : v; };
    this.take(s, f, o.c ? [t.r / q.mean[0] * light, t.g / q.mean[1] * light, t.b / q.mean[2] * light] : [light, light, light], o.glow ?? 0);
  }
  private take(s: Shape, f: Map3, c: V3, glow: number): void {
    const base = this.pos.length / 3, n = s.pos.length / 3, E = 0.004; let turned = 0;
    for (let i = 0; i < n; i++) {
      const x = s.pos[i * 3]!, y = s.pos[i * 3 + 1]!, z = s.pos[i * 3 + 2]!, nx = s.nor[i * 3]!, ny = s.nor[i * 3 + 1]!, nz = s.nor[i * 3 + 2]!;
      // Two ways along the face, and what has become of them: that says how it lies now, however it was bent.
      const b = Math.abs(ny) < 0.8 ? [nz, 0, -nx] : [0, -nz, ny], bl = Math.hypot(b[0]!, b[1]!, b[2]!) || 1, tx = b[0]! / bl, ty = b[1]! / bl, tz = b[2]! / bl, ux = ny * tz - nz * ty, uy = nz * tx - nx * tz, uz = nx * ty - ny * tx;
      const a = f(x, y, z), d = f(x + tx * E, y + ty * E, z + tz * E), e = f(x + ux * E, y + uy * E, z + uz * E), h = f(x + nx * E, y + ny * E, z + nz * E);
      const ax = d[0] - a[0], ay = d[1] - a[1], az = d[2] - a[2], gx = e[0] - a[0], gy = e[1] - a[1], gz = e[2] - a[2]; let mx = ay * gz - az * gy, my = az * gx - ax * gz, mz = ax * gy - ay * gx; const ml = Math.hypot(mx, my, mz) || 1;
      // Laid the other way round, its inside would look out.
      const side = mx * (h[0] - a[0]) + my * (h[1] - a[1]) + mz * (h[2] - a[2]) < 0 ? -1 : 1; mx *= side / ml; my *= side / ml; mz *= side / ml; turned += side;
      this.pos.push(a[0], a[1], a[2]); this.nor.push(mx, my, mz); this.col.push(c[0], c[1], c[2]); this.fx.push(glow, 0, 1); this.tex.push(s.uv[i * 2]!, s.uv[i * 2 + 1]!, 0); this.layer.push(KIT_LAYER);
    }
    for (let i = 0; i < s.idx.length; i += 3) if (turned < 0) this.idx.push(base + s.idx[i]!, base + s.idx[i + 2]!, base + s.idx[i + 1]!); else this.idx.push(base + s.idx[i]!, base + s.idx[i + 1]!, base + s.idx[i + 2]!);
  }
  /** Where on the long picture of the wall to begin. In two places on it the plaster has come off; most walls are to be whole. */
  private sound(wide: number): number { const { long } = wall, hurt = [0.17, 0.62], broken = this.r() < 0.28; let best = 0, least = Infinity; for (let i = 0; i < 10; i++) { const s = this.r() * long; let n = 0; for (const h of hurt) for (const t of [h, h + 1]) if (t * long > s - 0.7 && t * long < s + wide + 0.7) n++; if (broken) return s; if (n < least) { least = n; best = s; } } return best; }
  /** Plaster over a wall: `at` says where a point of it lies, x along, y up. Where it is wide, the picture goes on; where it is high, another piece of it begins. */
  daub(x0: number, x1: number, y0: number, y1: number, c: string, at: Map3 = (x, y, z) => [x, y, z], top: ((x: number) => number) | null = null): void {
    const { long, high, v0, mean } = wall, start = this.sound(x1 - x0), step = this.far ? 3 : 0.55, nx = Math.max(1, Math.ceil((x1 - x0) / step)), t = tone(c), up = y1 - y0 > high ? high / (y1 - y0) : 1, low = this.dice(0, Math.max(0, high - (y1 - y0))), ny = Math.max(1, Math.ceil((y1 - y0) / step)), pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) { const x = x0 + ((x1 - x0) * i) / nx, y = y0 + ((top ? top(x) : y1) - y0) * (j / ny); pos.push(x, y, 0); nor.push(0, 0, 1); uv.push((start + x - x0) / long, 1 - ((low + (y - y0) * up) / high) * (1 - v0)); if (i && j) { const a = (i - 1) * (ny + 1) + j - 1, b = a + ny + 1; idx.push(a, b, b + 1, a, b + 1, a + 1); } }
    this.take({ pos: Float32Array.from(pos), nor: Float32Array.from(nor), uv: Float32Array.from(uv), idx }, (x, y, z) => { let v = at(x, y, z); if (this.frame) v = this.frame(...v); if (this.over) v = this.over(...v); return this.home ? this.home(...v) : v; }, [t.r / mean[0] * 1.2, t.g / mean[1] * 1.2, t.b / mean[2] * 1.2], 0);
  }
  /** What is still made the old way and belongs to it. */
  old(prop: Prop): void {
    if (!prop.length) return;
    const mb = createMeshBuilder(false); for (const q of prop) mb.add(q.poly, q.paint); const g = mb.build(false), base = this.pos.length / 3, n = g.getAttribute('position').count, get = (k: string, i: number, c: number): number => g.getAttribute(k).getComponent(i, c);
    for (let i = 0; i < n; i++) { for (let c = 0; c < 3; c++) { this.pos.push(get('position', i, c)); this.nor.push(get('normal', i, c)); this.col.push(get('color', i, c)); this.fx.push(get('aFx', i, c)); this.tex.push(get('aTex', i, c)); } this.layer.push(-1 - this.loose.length); }
    this.loose.push({ g, from: base }); for (const i of g.index!.array) this.idx.push(base + i);
  }
  private readonly loose: { g: THREE.BufferGeometry; from: number }[] = [];
  /**
   * Light that does not get in: under eaves, behind posts, between stones, at the ground. The thing is filled into small cubes, and from every corner
   * some short looks go out into the open. It costs some milliseconds and is done once.
   */
  private shade(): Float32Array {
    const { pos, nor, idx } = this, n = pos.length / 3, C = 0.1, lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity], out = new Float32Array(n).fill(1);
    for (let i = 0; i < pos.length; i++) { const a = i % 3; lo[a] = Math.min(lo[a]!, pos[i]! - 0.2); hi[a] = Math.max(hi[a]!, pos[i]! + 0.2); }
    const N = [0, 1, 2].map((a) => Math.ceil((hi[a]! - lo[a]!) / C) + 1) as [number, number, number], full = new Uint8Array(N[0] * N[1] * N[2]), at = (x: number, y: number, z: number): number => { const i = Math.floor((x - lo[0]!) / C), j = Math.floor((y - lo[1]!) / C), k = Math.floor((z - lo[2]!) / C); return i < 0 || j < 0 || k < 0 || i >= N[0] || j >= N[1] || k >= N[2] ? -1 : i + N[0] * (j + N[1] * k); };
    for (let t = 0; t < idx.length; t += 3) { const a = idx[t]! * 3, b = idx[t + 1]! * 3, c = idx[t + 2]! * 3, l = Math.max(Math.hypot(pos[b]! - pos[a]!, pos[b + 1]! - pos[a + 1]!, pos[b + 2]! - pos[a + 2]!), Math.hypot(pos[c]! - pos[a]!, pos[c + 1]! - pos[a + 1]!, pos[c + 2]! - pos[a + 2]!), Math.hypot(pos[c]! - pos[b]!, pos[c + 1]! - pos[b + 1]!, pos[c + 2]! - pos[b + 2]!)), m = Math.ceil(l / (C * 0.8)); for (let i = 0; i <= m; i++) for (let j = 0; j <= m - i; j++) { const u = i / m, v = j / m, w = 1 - u - v, q = at(pos[a]! * w + pos[b]! * u + pos[c]! * v, pos[a + 1]! * w + pos[b + 1]! * u + pos[c + 1]! * v, pos[a + 2]! * w + pos[b + 2]! * u + pos[c + 2]! * v); if (q >= 0) full[q] = 1; } }
    const G = Math.PI * (3 - Math.sqrt(5)), ways = Array.from({ length: 26 }, (_, i): V3 => { const y = 1 - (i + 0.5) / 13, s = Math.sqrt(1 - y * y); return [Math.cos(G * i) * s, y, Math.sin(G * i) * s]; }), steps = [0.1, 0.2, 0.32, 0.5, 0.75, 1.1];
    for (let i = 0; i < n; i++) {
      const nx = nor[i * 3]!, ny = nor[i * 3 + 1]!, nz = nor[i * 3 + 2]!, x = pos[i * 3]! + nx * 0.13, y = pos[i * 3 + 1]! + ny * 0.13, z = pos[i * 3 + 2]! + nz * 0.13; let sum = 0, shut = 0;
      for (const w of ways) { const c = w[0] * nx + w[1] * ny + w[2] * nz; if (c < 0.12) continue; sum += c; for (const [k, s] of steps.entries()) { const py = y + w[1] * s, q = at(x + w[0] * s, py, z + w[2] * s); if (py < -0.05 || (q >= 0 && full[q])) { shut += c * (1 - k * 0.13); break; } } }
      const a = 1 - (sum ? shut / sum : 0); out[i] = 0.40 + 0.60 * Math.pow(a, 0.8);
    }
    return out;
  }
  build(): THREE.BufferGeometry {
    const n = this.pos.length / 3, shade = this.shade(), g = new THREE.BufferGeometry(), col = Float32Array.from(this.col), texN = new Int8Array(n * 4), edge = new Int16Array(n * 4);
    let shut: { g: THREE.BufferGeometry; from: number } | null = null; let nth = -1;
    for (let i = 0; i < n; i++) {
      const l = this.layer[i]!;
      if (l < 0) { if (-l - 1 !== nth) { nth = -l - 1; shut = this.loose[nth]!; } for (let c = 0; c < 4; c++) { texN[i * 4 + c] = shut!.g.getAttribute('aTexN').getComponent(i - shut!.from, c); edge[i * 4 + c] = shut!.g.getAttribute('aEdge')?.getComponent(i - shut!.from, c) ?? 0; } continue; }
      for (let c = 0; c < 3; c++) { texN[i * 4 + c] = this.nor[i * 3 + c]! * 127; if (this.fx[i * 3]! === 0) col[i * 3 + c]! *= shade[i]!; } texN[i * 4 + 3] = l;
      // Splashed and trodden up to the knee.
      const y = this.pos[i * 3 + 1]!, d = Math.max(0, 1 - y / 0.8) * 0.26; if (y > -0.2) { col[i * 3]! *= 1 - d * 0.85; col[i * 3 + 1]! *= 1 - d; col[i * 3 + 2]! *= 1 - d * 1.2; }
    }
    const put = (k: string, a: Float32Array | Int8Array | Int16Array, w: number): void => { g.setAttribute(k, new THREE.BufferAttribute(a, w)); };
    put('position', Float32Array.from(this.pos), 3); put('normal', Float32Array.from(this.nor), 3); put('color', col, 3); put('aFx', Float32Array.from(this.fx), 3); put('aTex', Float32Array.from(this.tex), 3); put('aTexN', texN, 4); put('aEdge', edge, 4);
    g.setIndex(new THREE.BufferAttribute(n > 65535 ? Uint32Array.from(this.idx) : Uint16Array.from(this.idx), 1)); g.computeBoundingSphere(); for (const o of this.loose) o.g.dispose(); return g;
  }
}
