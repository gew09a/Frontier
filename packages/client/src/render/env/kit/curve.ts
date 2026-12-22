import { tube, type Poly, type V3 } from '../../materials/geo/index.ts';

/** A tube along a curve through these points: roots, vines and thorns have no corners. `per`: stations between two points. */
export function vine(path: readonly V3[], radii: readonly number[], n = 6, per = 4): Poly {
  const out: V3[] = [], r: number[] = [];
  for (let i = 0; i + 1 < path.length; i++) {
    const a = path[Math.max(0, i - 1)]!, b = path[i]!, c = path[i + 1]!, d = path[Math.min(path.length - 1, i + 2)]!, ra = radii[i] ?? radii.at(-1)!, rb = radii[i + 1] ?? radii.at(-1)!;
    for (let k = 0; k < per; k++) {
      const t = k / per, at = (q: 0 | 1 | 2) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3);
      out.push([at(0), at(1), at(2)]); r.push(ra + (rb - ra) * t);
    }
  }
  out.push(path.at(-1)!); r.push(radii.at(-1)!);
  return tube(out, r, n);
}
