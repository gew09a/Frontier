import { finely, tube, type Facet, type Paint, type Poly, type V3, type WeightFn, type Weights } from '../../../materials/geo/index.ts';
import type { Body } from '../../body.ts';

/** Long bodies and wing skins: one hide from the tip of the tail to the skull, one sheet from wrist to flank. */

/** One section of a long body: where its middle is, half width, half height above and below the middle. */
export interface Station { z: number; y: number; w: number; h: number; /** Below the middle, as a share of `h`. */ d?: number; /** 0 round … 1 square. */ sq?: number }

/** Lofts sections standing square to the line they follow, whichever way that line climbs. Facet group = section * n + side; side 0 is the left of the back, going round by the left flank. */
export function serpent(list: readonly Station[], n = 10): Poly {
  const out: Poly = { p: [], f: [], g: [] }, m = list.length;
  list.forEach((s, i) => {
    const a = list[Math.max(0, i - 1)]!, b = list[Math.min(m - 1, i + 1)]!, l = Math.hypot(b.y - a.y, b.z - a.z) || 1, ty = (b.y - a.y) / l, tz = (b.z - a.z) / l;
    for (let k = 0; k < n; k++) {
      const t = (k / n) * Math.PI * 2, sx = Math.sin(t), cy = Math.cos(t), q = 2 + (s.sq ?? 0) ** 2 * 6, r = (Math.abs(sx) ** q + Math.abs(cy) ** q) ** (-1 / q);
      const up = cy * r * s.h * (cy < 0 ? s.d ?? 1 : 1);
      out.p.push(sx * r * s.w, s.y + up * tz, s.z - up * ty);
    }
  });
  for (let j = 0; j + 1 < m; j++) for (let k = 0; k < n; k++) {
    const a = j * n + k, b = j * n + ((k + 1) % n), c = a + n, e = b + n, g = j * n + k;
    out.f.push(a, c, e, a, e, b); out.g.push(g, g);
  }
  const g = (m - 1) * n, t = (m - 1) * n;
  for (let k = 1; k + 1 < n; k++) { out.f.push(0, k, k + 1); out.g.push(g); out.f.push(t, t + k + 1, t + k); out.g.push(g + 1); }
  return out;
}
/** Which side of a section a facet of `serpent` belongs to: 0 along the back … 1 along the belly. */
export const round = (g: number, n: number): number => { const k = (g % n) + 0.5; return Math.min(k, n - k) / (n / 2); };

/** Three tones of hide by where they sit, not by how they are lit: back, flank, belly; `mark` may overrule single facets. */
export const hide = (n: number, back: string, flank: string, belly: string, o: { shade?: string; mark?: (f: Facet, r: number) => string | null; v?: number; at?: readonly [number, number] } = {}): Paint =>
  ({ v: o.v ?? 0.08, top: 0.2, c: (f) => { const r = round(f.g, n), [a, b] = o.at ?? [0.32, 0.72]; return o.mark?.(f, r) ?? (r < a ? back : r > b ? belly : r > (a + b) / 2 && o.shade ? o.shade : flank); } });

/** Weights along a line of joints: a bone holds the middle of its own link and shares the joints with its neighbours. */
export function along(b: Body, joints: readonly (readonly [bone: string, y: number, z: number])[]): WeightFn {
  const at = joints.map((j) => j[2]), id = joints.map((j) => b.bone(j[0]));
  const s: number[] = [0];
  for (let i = 1; i < joints.length; i++) s.push(s[i - 1]! + Math.hypot(joints[i]![1] - joints[i - 1]![1], at[i]! - at[i - 1]!));
  const last = joints.length - 1;
  return (_x, y, z): Weights => {
    // Nearest point on the line, as a length along it.
    let best = Infinity, u = 0;
    for (let i = 0; i < last; i++) {
      const [, y0, z0] = joints[i]!, [, y1, z1] = joints[i + 1]!, dy = y1 - y0, dz = z1 - z0, q = dy * dy + dz * dz;
      let t = ((y - y0) * dy + (z - z0) * dz) / q;
      if (i > 0) t = Math.max(0, t);
      if (i < last - 1) t = Math.min(1, t);
      const e = (y - y0 - dy * t) ** 2 + (z - z0 - dz * t) ** 2;
      if (e < best) { best = e; u = s[i]! + t * Math.sqrt(q); }
    }
    // `joints[i]` starts bone i: full in the middle of its link.
    for (let i = 0; i < last; i++) {
      const m0 = (s[i]! + s[i + 1]!) / 2, m1 = i + 2 <= last ? (s[i + 1]! + s[i + 2]!) / 2 : s[last]! + 0.05;
      if (u <= m0) return [[id[i]!, 1]];
      if (u < m1) { const t = (u - m0) / (m1 - m0), k = t * t * (3 - 2 * t); return [[id[i + 1]!, k], [id[i]!, 1 - k]]; }
    }
    return [[id[last]!, 1]];
  };
}

/** A sheet that remembers how every one of its corners is held. */
export class Sheet {
  readonly poly: Poly = { p: [], f: [], g: [] };
  private readonly held = new Map<string, Weights>();
  groups = 0;
  readonly weights: WeightFn = (x, y, z) => this.held.get(`${x},${y},${z}`) ?? [[1, 1]];
  corner(p: V3, w: readonly (readonly [number, number])[]): number {
    const best = [...w].filter((k) => k[1] > 0.004).sort((a, b) => b[1] - a[1]).slice(0, 4), sum = best.reduce((a, k) => a + k[1], 0) || 1;
    this.held.set(`${p[0]},${p[1]},${p[2]}`, best.map(([i, k]) => [i, k / sum] as const));
    return this.poly.p.push(p[0], p[1], p[2]) / 3 - 1;
  }
  quad(a: number, b: number, c: number, d: number): void { this.poly.f.push(a, b, c, a, c, d); this.poly.g.push(this.groups, this.groups); this.groups++; }
  tri(a: number, b: number, c: number): void { this.poly.f.push(a, b, c); this.poly.g.push(this.groups++); }
  /**
   * A thin skin over a grid of points, `cols` by `rows`: upper side first, then the under side. Facet
   * group = 2 * (row * cols + col), plus one below. `turn` when the grid runs the other way round.
   */
  grid(cols: number, rows: number, at: (u: number, v: number) => { p: V3; w: readonly (readonly [number, number])[] }, thick: number, turn: boolean, up: V3 = [0, 1, 0]): void {
    const m = cols + 1, base = this.poly.p.length / 3;
    for (const k of [0.5, -0.5]) for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
      const c = at(i / cols, j / rows), q = k * thick;
      this.corner([c.p[0] + up[0] * q, c.p[1] + up[1] * q, c.p[2] + up[2] * q], c.w);
    }
    const off = m * (rows + 1), face = (a: number, b: number, c: number, d: number): void => { if (turn) this.quad(a, d, c, b); else this.quad(a, b, c, d); };
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const a = base + j * m + i;
      face(a, a + 1, a + m + 1, a + m);
      face(off + a, off + a + m, off + a + m + 1, off + a + 1);
    }
    const rim = (a: number, b: number): void => face(b, a, off + a, off + b);
    for (let i = 0; i < cols; i++) { rim(base + i, base + i + 1); rim(base + rows * m + i + 1, base + rows * m + i); }
    for (let j = 0; j < rows; j++) { rim(base + (j + 1) * m, base + j * m); rim(base + j * m + cols, base + (j + 1) * m + cols); }
  }
}

/** Tapering spar along points with a weight for each: fingers of a wing, tail fins. */
export function spar(s: Sheet, path: readonly V3[], radii: readonly number[], w: readonly (readonly (readonly [number, number])[])[], n = 5): void {
  const t = finely('plain', () => tube(path, radii, n)), base = s.poly.p.length / 3;
  for (let i = 0; i < t.p.length / 3; i++) s.corner([t.p[i * 3]!, t.p[i * 3 + 1]!, t.p[i * 3 + 2]!], w[Math.min(w.length - 1, Math.floor(i / n))]!);
  let last = -1;
  for (let i = 0; i < t.f.length; i += 3) {
    if (t.g[i / 3] !== last) { last = t.g[i / 3]!; s.groups++; }
    s.poly.g.push(s.groups); s.poly.f.push(t.f[i]! + base, t.f[i + 1]! + base, t.f[i + 2]! + base);
  }
  s.groups++;
}
