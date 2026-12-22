import { CARDS, type Card } from '../surfaces.ts';
import type { Poly, V3 } from './poly.ts';

/**
 * Foliage out of flat cards. Paint them with `round` (the middle of the crown): then a crown is lit
 * as one soft mass, and only its edge is made of leaves.
 */
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

const none = (): Poly => ({ p: [], f: [], g: [], uv: [], crease: 0 });

/** One card: `at` is where it grows from (the middle of its lower edge), `up` where to, `face` where it looks. Seen from both sides. */
export function card(kind: Card, at: V3, up: V3, face: V3, w: number, h: number, into: Poly = none()): Poly {
  const y = unit(up), x = unit(cross(y, face)), b = into.p.length / 3, g = b / 8, cell = CARDS.indexOf(kind);
  for (let side = 0; side < 2; side++) for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]] as const) {
    const s = (u - 0.5) * w, t = v * h;
    into.p.push(at[0] + x[0] * s + y[0] * t, at[1] + x[1] * s + y[1] * t, at[2] + x[2] * s + y[2] * t);
    into.uv!.push(u, 1 - v, cell);
  }
  into.f.push(b, b + 1, b + 2, b, b + 2, b + 3, b + 4, b + 6, b + 5, b + 4, b + 7, b + 6);
  into.g.push(g * 2, g * 2, g * 2 + 1, g * 2 + 1);
  return into;
}

/** Cards standing on the hull of a clump, pointing outwards and a little up. `n` of `size` metres on radii `r`. */
export function clump(rnd: () => number, kind: Card, mid: V3, r: V3, n: number, size: number, into: Poly = none()): Poly {
  for (let i = 0; i < n; i++) {
    // Evenly round the clump, then shaken.
    const y = 1 - (2 * (i + 0.5)) / n, a = i * 2.39996 + rnd() * 0.8, q = Math.sqrt(1 - y * y), k = 0.42 + rnd() * 0.3;
    const out: V3 = [Math.sin(a) * q, y, Math.cos(a) * q], at: V3 = [mid[0] + out[0] * r[0] * k, mid[1] + out[1] * r[1] * k, mid[2] + out[2] * r[2] * k];
    const up: V3 = [out[0] + (rnd() - 0.5) * 0.7, out[1] * 0.8 + 0.35 + (rnd() - 0.5) * 0.4, out[2] + (rnd() - 0.5) * 0.7], turn = rnd() * Math.PI, s = size * (0.75 + rnd() * 0.5);
    card(kind, at, up, [Math.sin(turn), 0.35 * (rnd() - 0.5), Math.cos(turn)], s, s, into);
  }
  return into;
}
