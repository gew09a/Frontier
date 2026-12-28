import { layerOf, type Light, type Skin, type Tone } from './skin.ts';

/** Places instead of numbers: a layer over the skin for whatever is built out of single pieces. Nobody has to think of the order of corners: a face is told what lies behind it. */
export type P3 = readonly [number, number, number];
export interface Laying { /** Which surface; bark if nothing is said. */ surf?: number; /** Her plates on it: how much of them, and where on them. */ plates?: number; bu?: number; bv?: number; glow?: number }
export interface Shape {
  put(p: P3, c: readonly number[], u: number, v: number, how?: Laying): number;
  /** `behind`: a place the face looks away from. */
  tri(a: number, b: number, c: number, behind: P3): void; quad(a: number, b: number, c: number, d: number, behind: P3): void;
  /** A long round thing along a line: a root, a post, a beam. `r` and `paint` may depend on how far along it is and on the direction round it. */
  tube(line: readonly P3[], r: (t: number, w: number) => number, N: number, paint: (t: number, w: number, up: number) => Tone, how?: Laying): void;
}
export function shapeOn(skin: Skin, light: Light, share = 0.85): Shape {
  const at = new Map<number, P3>(), bark = layerOf('bark'), where = (i: number): P3 => at.get(i)!;
  const looks = (a: P3, b: P3, c: P3, d: P3, from: P3): boolean => { const px = c[0] - a[0], py = c[1] - a[1], pz = c[2] - a[2], qx = d[0] - b[0], qy = d[1] - b[1], qz = d[2] - b[2], x = (a[0] + b[0] + c[0] + d[0]) / 4 - from[0], y = (a[1] + b[1] + c[1] + d[1]) / 4 - from[1], z = (a[2] + b[2] + c[2] + d[2]) / 4 - from[2]; return (py * qz - pz * qy) * x + (pz * qx - px * qz) * y + (px * qy - py * qx) * z > 0; };
  const shape: Shape = {
    put(p, c, u, v, how = {}) { const i = skin.corner(p[0], p[1], p[2], c, u, v, how.bu ?? 0, how.bv ?? 0, how.plates ?? 0, how.surf ?? bark, light(p[0], p[1], p[2]) * share, how.glow ?? 0); at.set(i, p); return i; },
    tri(a, b, c, behind) { const p = where(a), q = where(b), s = where(c), m: P3 = [(p[0] + s[0]) / 2, (p[1] + s[1]) / 2, (p[2] + s[2]) / 2]; if (looks(p, q, s, m, behind)) skin.face(a, b, c); else skin.face(c, b, a); },
    quad(a, b, c, d, behind) { if (looks(where(a), where(b), where(c), where(d), behind)) skin.square(a, b, c, d); else skin.square(d, c, b, a); },
    tube(line, r, N, paint, how = {}) {
      const n = line.length - 1, rows: number[][] = []; let nx = 0, ny = 0, nz = 0, s = 0;
      for (let j = 0; j <= n; j++) {
        const p = line[j]!, a = line[Math.max(0, j - 1)]!, b = line[Math.min(n, j + 1)]!, l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1, tx = (b[0] - a[0]) / l, ty = (b[1] - a[1]) / l, tz = (b[2] - a[2]) / l; if (j) { const o = line[j - 1]!; s += Math.hypot(p[0] - o[0], p[1] - o[1], p[2] - o[2]); }
        if (j === 0) { if (Math.abs(ty) > 0.8) { nx = 1; ny = nz = 0; } else { nx = nz = 0; ny = 1; } } { const d = nx * tx + ny * ty + nz * tz; nx -= d * tx; ny -= d * ty; nz -= d * tz; const m = Math.hypot(nx, ny, nz) || 1; nx /= m; ny /= m; nz /= m; }
        const bx = ty * nz - tz * ny, by = tz * nx - tx * nz, bz = tx * ny - ty * nx, t = j / n, row: number[] = [];
        for (let i = 0; i <= N; i++) { const w = ((i % N) / N) * Math.PI * 2, c = Math.cos(w), d = Math.sin(w), q = r(t, w), up = ny * c + by * d; row.push(shape.put([p[0] + (nx * c + bx * d) * q, p[1] + up * q, p[2] + (nz * c + bz * d) * q], paint(t, w, up), (i / N) * Math.max(0.5, q * 6), s, { ...how, bu: (how.bu ?? 0) + (i / N) * 0.8, bv: (how.bv ?? 0) + s / 9 })); }
        skin.seam(row[0]!, row[N]!); if (j) for (let i = 0; i < N; i++) { const o = line[j - 1]!, k = rows[j - 1]!; shape.quad(k[i]!, k[i + 1]!, row[i + 1]!, row[i]!, [(o[0] + p[0]) / 2, (o[1] + p[1]) / 2, (o[2] + p[2]) / 2]); } rows.push(row);
      }
    },
  };
  return shape;
}
/** A smooth line through a few places, in so many pieces. */
export function curve(l: readonly P3[], n: number): P3[] {
  const N = l.length - 1; return Array.from({ length: n + 1 }, (_, k) => { const t = (k / n) * N, i = Math.min(N - 1, Math.floor(t)), f = t - i, p1 = l[i]!, p2 = l[i + 1]!, p0 = l[i - 1] ?? p1, p3 = l[i + 2] ?? p2, g = (q: 0 | 1 | 2): number => 0.5 * (2 * p1[q] + (p2[q] - p0[q]) * f + (2 * p0[q] - 5 * p1[q] + 4 * p2[q] - p3[q]) * f * f + (3 * p1[q] - p0[q] - 3 * p2[q] + p3[q]) * f * f * f); return [g(0), g(1), g(2)] as const; });
}
