import { cloth, join, xf, type Poly, type V3 } from '../../../materials/geo/index.ts';
import type { HouseSpec } from '../../kit/carpentry.ts';
import type { Heap } from '../../kit/modelled/heap.ts';
import { part } from '../../kit/prop.ts';

/** What drowned things have besides, laid with the parts of the kit: roofs over any outline, weed, slates that have slid, boards somebody nailed. */
const { ceil, cos, hypot, max, min, round, sin, PI } = Math;
const unit = (a: V3): V3 => { const l = hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** A piece of roof between its eave (from `a` to `b`, seen from outside from left to right) and its ridge (`c` over `b`, `d` over `a`; the two may be one point). */
export function slates(h: Heap, a: V3, b: V3, c: V3, d: V3, colour: string, o: { fine?: number; sag?: number } = {}): void {
  const mid = (p: V3, q: V3): V3 => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], low = mid(a, b), high = mid(d, c), L = hypot(high[0] - low[0], high[1] - low[1], high[2] - low[2]), W0 = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), W1 = hypot(c[0] - d[0], c[1] - d[1], c[2] - d[2]); if (L < 0.3 || W0 < 0.2) return;
  const u: V3 = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), s: V3 = unit([high[0] - low[0], high[1] - low[1], high[2] - low[2]]), n = unit([u[1] * s[2] - u[2] * s[1], u[2] * s[0] - u[0] * s[2], u[0] * s[1] - u[1] * s[0]]), up = n[1] < 0 ? -1 : 1, sag = o.sag ?? min(0.35, W0 * 0.02), s1 = h.dice(0, 6);
  if (h.far) { const p = [...a, ...b, ...c, ...d]; h.skin('shingled', p, W1 < 0.05 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3], colour); return; }
  /** `x` along the row, from -1 to 1; `v` up the slope; `out` of it. */
  const at = (x: number, v: number, out: number): V3 => { const t = (x + 1) / 2, k = out * up - sag * sin(min(1, max(0, v)) * PI * 0.8) * (1 - x * x) + 0.02 * sin(x * W0 * 0.7 + s1) * sin(v * L + s1); return [0, 1, 2].map((i) => { const e = a[i]! + (b[i]! - a[i]!) * t, r = d[i]! + (c[i]! - d[i]!) * t; return e + (r - e) * v + n[i]! * k; }) as unknown as V3; };
  const f = o.fine ?? min(1.5, max(1, Math.sqrt((L * (W0 + W1)) / 2 / 40))), e = 0.36 * f, rows = ceil(L / e), deep = 0.64 * f, high1 = 0.045 * f;
  for (let i = 0; i < rows; i++) {
    const v0 = i / rows, w = W0 + (W1 - W0) * v0, many = max(1, round(w / (2.1 * f))), single = i < 1;
    if (single) { for (let x = -w / 2; x < w / 2 - 0.05;) { const g = h.dice(0.28, 0.44) * f, x0 = min(x + g / 2, w / 2), slid = h.r() < 0.12 ? h.dice(0.05, 0.2) : 0, skew = h.dice(-0.04, 0.04) + slid * h.dice(-1, 1); x += g + 0.01; if (h.r() < 0.04) continue; h.lay('slate', { to: [deep, high1, g], c: colour, k: h.dice(0.75, 1.2), by: (p, q, r) => at(((x0 + r + skew * p) * 2) / w, v0 + (deep * 0.36 - slid - p) / L, 0.05 * f + q + (p / deep) * 0.07 * f) }); } }
    else for (let j = 0; j < many; j++) { const l = w / many, x0 = -w / 2 + (j + 0.5) * l, turned = h.r() < 0.5 ? -1 : 1, lift = h.dice(0, 0.014), dv = h.dice(-0.02, 0.02) * f; if (h.r() < 0.012) continue; h.lay('slaterow', { to: [l + 0.02, high1, deep], c: colour, k: h.dice(0.86, 1.14), by: (p, q, r) => at(((x0 + turned * p) * 2) / w, v0 + (deep * 0.36 + dv - r) / L, (0.05 + lift) * f + q + (r / deep) * 0.07 * f) }); }
    // Here and there one has slid and lies across the others.
    for (let j = round(w * 0.045 * h.dice(0, 2)); j > 0; j--) { const x0 = h.dice(-0.46, 0.46) * w, skew = h.dice(-0.5, 0.5); h.lay('slate', { to: [deep * 0.95, high1, 0.34 * f], c: colour, k: h.dice(0.7, 1.25), by: (p, q, r) => at(((x0 + r + skew * p) * 2) / w, v0 + (deep * 0.2 - p) / L, 0.10 * f + q + (p / deep) * 0.07 * f) }); }
  }
  // Under it, dark, so that nobody looks through where one is missing.
  h.skin('plaster', [...at(-1, 0, -0.02), ...at(1, 0, -0.02), ...at(1, 1, -0.02), ...at(-1, 1, -0.02)], [0, 1, 2, 0, 2, 3], '#231f1b');
}

const WEED = ['#3d4a2c', '#4b5631', '#33402b'] as const;
/** Weed the river has hung on something: strips from `p`, so long, that still move a little. */
export function weed(h: Heap, list: readonly (readonly [p: V3, long: number, yaw: number])[]): void {
  if (h.far || !list.length) return; const by: Poly[][] = [[], [], []];
  for (const [i, [p, long, yaw]] of list.entries()) by[i % 3]!.push(xf(cloth({ w0: 0.05 + 0.05 * h.r(), w1: 0.02, len: long, cols: 1, rows: 3 }), { p, r: [0.05, yaw, h.dice(-0.12, 0.12)] }));
  const top = max(...list.map(([p]) => p[1])); h.old(by.flatMap((q, i) => (q.length ? [part(join(...q), { c: WEED[i]!, v: 0.12, top: 0.05, surf: 'leaf', sway: (_x: number, y: number) => max(0, top - y) * 0.03 })] : [])));
}
/** A house that has stood in a river for years and has not been mended: weed under the eaves and on every sill, slates in its gutter and before its door, boards over a window. */
export function drownedHouse(o: HouseSpec): (h: Heap, v: number, far: boolean) => void {
  return (h, v, far) => {
    if (far) return; const jet = o.jetty ?? 0, floor = o.floor ?? o.wall, W = o.w - 0.3, D = o.d - 0.3, W2 = W + jet * 1.2, D2 = D + jet * 2, long = o.gableFront ? D2 : W2, span = o.gableFront ? W2 : D2, over = o.roof.over ?? 0.4, slope = o.rise / (span / 2), eave = o.wall - over * slope, roof = o.roof.color, turned = (x: number, y: number, z: number): V3 => (o.gableFront ? [z, y, -x] : [x, y, z]);
    const hung: [V3, number, number][] = [];
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const x = h.dice(-0.5, 0.5) * long; hung.push([turned(x, eave + 0.02, s * (span / 2 + over - 0.05)), h.dice(0.3, 1.1), (o.gableFront ? PI / 2 : 0) + h.dice(-0.4, 0.4)]); }
    for (const [x, y] of o.windows) for (let i = 0; i < 2; i++) if (h.r() < 0.6) hung.push([[x + h.dice(-0.4, 0.4), y - 0.5, (y > floor ? D2 : D) / 2 + 0.24], h.dice(0.25, 0.8), h.dice(-0.3, 0.3)]);
    weed(h, hung);
    // Slates hang over the edge, half out of their row.
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const x = h.dice(-0.45, 0.45) * long, tilt = h.dice(0.15, 0.7), skew = h.dice(-0.5, 0.5), out = span / 2 + over + h.dice(-0.02, 0.12); h.lay('slate', { to: [0.62, 0.04, h.dice(0.28, 0.42)], c: roof, k: h.dice(0.8, 1.2), by: (p, q, r) => { const a = Math.atan(slope) + tilt * 0.4; return turned(x + r + skew * p, eave + 0.12 - p * sin(a) + q * cos(a), s * (out + p * cos(a) + q * sin(a))); } }); }
    // And some lie where they fell, at the foot of the wall.
    for (let i = 0; i < 5; i++) { const s = i % 2 ? -1 : 1, x = h.dice(-0.45, 0.45) * long, out = span / 2 + h.dice(0.25, 0.5), lean = h.dice(0.05, 0.35), yaw = h.dice(-0.6, 0.6); if (s > 0 && !o.gableFront && Math.abs(x - (o.doorX ?? 0)) < 1.3) continue; h.lay('slate', { to: [0.6, 0.05, 0.36], c: roof, k: h.dice(0.7, 1), by: (p, q, r) => { const u = p * cos(yaw) + r * sin(yaw), w = r * cos(yaw) - p * sin(yaw); return turned(x + u, 0.05 + q + Math.abs(p) * lean * 0.4 + i * 0.012, s * (out + w * 0.8)); } }); }
    // Somebody has nailed two boards over one of its windows.
    const at = o.windows[(v * 3 + 1) % o.windows.length]; if (at && v % 2) { const z = (at[1] > floor ? D2 : D) / 2 + 0.2; for (const e of [-1, 1]) h.lay('plank', { to: [1.35, 0.17, 0.05], p: [at[0], at[1] + e * 0.17, z + 0.02 * e], r: [0, 0, e * h.dice(0.12, 0.5)], c: '#5a4b39' }); }
  };
}
