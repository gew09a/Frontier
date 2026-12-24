import { mulberry32 } from '@frontier/shared';
import { mixTone } from '../../materials/index.ts';
import { PAL } from './palette.ts';
import { block, join, loft, rock, tube, xf, type Facet, type Paint, type Poly, type V3 } from '../../materials/geo/index.ts';
import { noise2 } from '../noise.ts';
import type { Detail } from './carpentry.ts';
import { part, type Prop } from './prop.ts';
import type { Plume } from './structures.ts';

/**
 * Damage as an operation on finished buildings, not as a second set of models. A jagged surface is
 * laid over the building; whatever sticks out above it is pressed down onto it and charred. A small
 * pit makes a roof hole, a tilted plane makes a collapsed tower. Then soot, dead windows, fire.
 */
export type Harm = 0 | 1 | 2 | 3;
type Surface = (x: number, z: number) => number;

const SOOT = '#221a20', CHAR: Paint = { c: (f) => (f.g % 3 ? '#2c2227' : '#40302f'), v: 0.16, top: 0.22 };
const FIRE = 10;

/**
 * Tongues of fire. `sway` of 10 or more tells the shader to flicker instead of blow. With `under`,
 * every tongue stands on whatever is beneath it, so fire at an edge spills down instead of hanging in the air.
 */
export function flames(at: V3, size: number, seed: number, d: Detail, under?: (x: number, z: number) => number): Prop {
  const r = mulberry32(seed), n = d ? 3 : 8, out: Prop = [];
  for (let i = 0; i < n; i++) {
    // One tall tongue, the rest low and spread out: a bed of fire, not a torch.
    const a = i * 2.4 + r(), k = size * (i === 0 ? 1 : 0.34 + r() * 0.4), q = i === 0 ? 0 : size * (0.16 + r() * 0.36), w = d ? 1.45 : 1, bend = (r() - 0.5) * 0.24 * k, phase = r() * 3;
    const x = at[0] + Math.sin(a) * q, z = at[2] + Math.cos(a) * q, y = under && i ? Math.min(at[1], under(x, z)) : at[1];
    // Past the edge of the building altogether.
    if (y < 0.05 && at[1] > 1) continue;
    const flick = (_x: number, h: number) => FIRE + Math.max(0, h - y) * 0.2;
    out.push(part(xf(loft([{ y: -0.16 * k, r: 0.13 * k * w }, { y: 0.1 * k, r: 0.17 * k * w }, { y: 0.36 * k, r: 0.125 * k * w, x: bend * 0.5 }, { y: 0.68 * k, r: 0.055 * k * w, x: bend }, { y: k, r: 0.003, x: bend * 0.3 }], { n: d ? 4 : 5, phase, capBot: false }), { p: [x, y, z] }), { c: (f) => (f.y > y + size * 0.4 ? '#f0561f' : f.y > y + size * 0.17 ? '#ff8a2a' : '#ffc04a'), glow: 1, v: 0.05, top: 0, sway: flick }));
  }
  return out;
}

/** Highest point of the finished wreck above (x, z), so nothing burns in mid-air. */
function topAt(prop: Prop, x: number, z: number): number {
  let top = 0;
  for (const { poly: { p, f } } of prop) for (let t = 0; t < f.length; t += 3) {
    const a = f[t]! * 3, b = f[t + 1]! * 3, c = f[t + 2]! * 3, ax = p[a]! - x, az = p[a + 2]! - z, bx = p[b]! - x, bz = p[b + 2]! - z, cx = p[c]! - x, cz = p[c + 2]! - z;
    const u = bx * cz - bz * cx, v = cx * az - cz * ax, w = ax * bz - az * bx, sum = u + v + w;
    if (Math.abs(sum) < 1e-6 || u * sum < 0 || v * sum < 0 || w * sum < 0) continue;
    top = Math.max(top, (p[a + 1]! * u + p[b + 1]! * v + p[c + 1]! * w) / sum);
  }
  return top;
}

const tint = new Map<string, string>();
function sooty(hex: string, step: number): string {
  const key = `${hex}${step}`;
  let c = tint.get(key);
  if (!c) { c = mixTone(hex, SOOT, step * 0.27); tint.set(key, c); }
  return c;
}

/** Soot in drifts, thicker higher up and with more damage. Windows die or turn to fire. */
function burnt(p: Paint, level: Harm, seed: number, top: number): Paint {
  const base = p.c, glow = p.glow;
  const g = (f: Facet) => (typeof glow === 'function' ? glow(f) : glow ?? 0), dead = (f: Facet) => (Math.sin(f.x * 12.9 + f.y * 78.2 + f.z * 37.7 + seed) * 43758.5) % 1;
  return {
    ...p,
    c: (f) => {
      const own = typeof base === 'string' ? base : base(f);
      if (g(f) > 0.3) return Math.abs(dead(f)) < [0, 0.25, 0.6, 0.72][level]! ? '#2a2026' : level > 1 ? PAL.ember : own;
      const n = noise2(f.x * 0.42 + seed, f.z * 0.42 + f.y * 0.37) + (f.y / Math.max(1, top)) * 0.22;
      return sooty(own, Math.max(0, Math.min(3, Math.floor((n - [9, 0.66, 0.45, 0.3][level]!) * 6 + 0.6))));
    },
    glow: (f) => (g(f) > 0.3 && Math.abs(dead(f)) < [0, 0.25, 0.6, 0.72][level]! ? 0 : g(f)),
  };
}

/** Press everything above `H` down onto it. Returns what still stands and the charred cap separately. */
function press(a: Poly, H: Surface, cloth: boolean, step: number): { stand: Poly; cap: Poly } {
  const nv = a.p.length / 3, root = Int32Array.from({ length: nv }, (_, i) => i);
  const find = (i: number): number => { while (root[i] !== i) { root[i] = root[root[i]!]!; i = root[i]!; } return i; };
  for (let t = 0; t < a.f.length; t += 3) { const r = find(a.f[t]!); root[find(a.f[t + 1]!)] = r; root[find(a.f[t + 2]!)] = r; }
  const floor = new Float32Array(nv).fill(Infinity);
  for (let i = 0; i < nv; i++) { const r = find(i); floor[r] = Math.min(floor[r]!, a.p[i * 3 + 1]!); }

  const ids = a.h ?? a.g, stand: Poly = { p: a.p.slice(), f: [], g: [], h: [], crease: a.crease }, cap: Poly = { p: [], f: [], g: [] };
  let next = 1e5;
  const over = (x: number, y: number, z: number) => y > H(x, z) + 0.015;
  const cut = (ax: number, ay: number, az: number, bx: number, by: number, bz: number, cx: number, cy: number, cz: number, base: number, depth: number): void => {
    const A = over(ax, ay, az), B = over(bx, by, bz), C = over(cx, cy, cz);
    const ab = (bx - ax) ** 2 + (by - ay) ** 2 + (bz - az) ** 2, bc = (cx - bx) ** 2 + (cy - by) ** 2 + (cz - bz) ** 2, ca = (ax - cx) ** 2 + (ay - cy) ** 2 + (az - cz) ** 2;
    // Halve the longest edge only: a slender log then costs a few triangles instead of dozens.
    if (depth > 0 && Math.max(ab, bc, ca) > step * step) {
      const mx = ab >= bc && ab >= ca ? (ax + bx) / 2 : bc >= ca ? (bx + cx) / 2 : (cx + ax) / 2, my = ab >= bc && ab >= ca ? (ay + by) / 2 : bc >= ca ? (by + cy) / 2 : (cy + ay) / 2, mz = ab >= bc && ab >= ca ? (az + bz) / 2 : bc >= ca ? (bz + cz) / 2 : (cz + az) / 2;
      if (A || B || C || over(mx, my, mz)) {
        if (ab >= bc && ab >= ca) { cut(ax, ay, az, mx, my, mz, cx, cy, cz, base, depth - 1); cut(mx, my, mz, bx, by, bz, cx, cy, cz, base, depth - 1); }
        else if (bc >= ca) { cut(ax, ay, az, bx, by, bz, mx, my, mz, base, depth - 1); cut(ax, ay, az, mx, my, mz, cx, cy, cz, base, depth - 1); }
        else { cut(ax, ay, az, bx, by, bz, mx, my, mz, base, depth - 1); cut(mx, my, mz, bx, by, bz, cx, cy, cz, base, depth - 1); }
        return;
      }
    }
    const all = A && B && C;
    // Cloth tears off where it is cut. Pressed, its corners would stretch into hairs across the sky.
    if (cloth && (A || B || C)) return;
    const ya = A ? H(ax, az) : ay, yb = B ? H(bx, bz) : by, yc = C ? H(cx, cz) : cy;
    // Pressed below its own underside: this piece fell away entirely here.
    if (all && Math.max(ya, yb, yc) < base + 0.05) return;
    const up = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
    if (all && up <= 1e-5) return;
    const out = all ? cap : stand, i = out.p.length / 3;
    out.p.push(ax, ya, az, bx, yb, bz, cx, yc, cz); out.f.push(i, i + 1, i + 2); out.g.push(next); out.h?.push(next); next++;
  };
  for (let t = 0; t < a.f.length; t += 3) {
    const [i, j, k] = [a.f[t]!, a.f[t + 1]!, a.f[t + 2]!], P = a.p;
    const v = [P[i * 3]!, P[i * 3 + 1]!, P[i * 3 + 2]!, P[j * 3]!, P[j * 3 + 1]!, P[j * 3 + 2]!, P[k * 3]!, P[k * 3 + 1]!, P[k * 3 + 2]!] as const;
    const hit = over(v[0], v[1], v[2]) || over(v[3], v[4], v[5]) || over(v[6], v[7], v[8]) || over((v[0] + v[3]) / 2, (v[1] + v[4]) / 2, (v[2] + v[5]) / 2) || over((v[3] + v[6]) / 2, (v[4] + v[7]) / 2, (v[5] + v[8]) / 2) || over((v[6] + v[0]) / 2, (v[7] + v[1]) / 2, (v[8] + v[2]) / 2) || over((v[0] + v[3] + v[6]) / 3, (v[1] + v[4] + v[7]) / 3, (v[2] + v[5] + v[8]) / 3);
    if (!hit) { stand.f.push(i, j, k); stand.g.push(a.g[t / 3]!); stand.h!.push(ids[t / 3]!); continue; }
    cut(...v, floor[find(i)]!, 6);
  }
  return { stand, cap };
}

const jag = (seed: number, amp: number): Surface => (x, z) => (noise2(x * 1.15 + seed, z * 1.15 - seed) - 0.5) * amp;
/** Hole with sloping sides. */
const pit = (cx: number, cz: number, y0: number, slope: number, seed: number): Surface => { const j = jag(seed, 0.9); return (x, z) => y0 + Math.sqrt((x - cx) ** 2 + (z - cz) ** 2) * slope + j(x, z); };
/** Tilted break running through the whole body. */
const shear = (y0: number, tx: number, tz: number, seed: number, amp = 1.1): Surface => { const j = jag(seed, amp); return (x, z) => Math.max(0.35, y0 + x * tx + z * tz + j(x, z)); };
const lowest = (...s: Surface[]): Surface => (x, z) => { let m = Infinity; for (const f of s) m = Math.min(m, f(x, z)); return m; };
const NONE: Surface = () => Infinity;

/** `half` limits a surface to one side in x (gates lose one tower, not both). */
const side = (s: Surface, sign: number, from = 0): Surface => (x, z) => (x * sign > from ? s(x, z) : Infinity);

/** Metropolis pieces break like the City pieces they stand in for. */
const FAMILY: Readonly<Record<string, string>> = { metro_wall: 'stone_wall', metro_gate: 'stone_gate', metro_tower: 'round_tower', metro_house: 'townhouse', metro_keep: 'keep', metro_guildhall: 'guildhall', metro_chapel: 'chapel' };

interface Fate { H: Surface; fires: [number, number, number, number][]; rubble: number; plume?: [size: number, x: number, z: number] }

/** What breaks where, per family of building. `w`, `h`, `dp` are the model's own extents. */
function fateOf(kind: string, level: Harm, r: () => number, w: number, h: number, dp: number): Fate {
  const s = r() < 0.5 ? -1 : 1, q = r() < 0.5 ? -1 : 1, seed = r() * 90, L = level;
  if (kind === 'stone_wall' || kind === 'palisade') {
    const x = s * w * (0.05 + r() * 0.2);
    return { H: pit(x, 0, h * [1, 0.72, 0.42, 0.3][L]!, [0, 2.2, 1.0, 0.42][L]!, seed), fires: kind === 'palisade' && L > 1 ? [[x + s * 0.9, h * 0.42, 0, L > 2 ? 1.9 : 1.3]] : L > 2 ? [[x, 0.9, 0.8, 1.2]] : [], rubble: [0, 1, 4, 7][L]! };
  }
  if (kind === 'stone_gate' || kind === 'palisade_gate') {
    const tower = w * 0.41;
    if (L === 1) return { H: pit(s * tower, 0, h * 0.72, 1.6, seed), fires: [], rubble: 1 };
    if (L === 2) return { H: side(shear(h * 0.6, -s * 0.3, 0.1, seed), s, w * 0.24), fires: [[s * tower, h * 0.58, 0, 2.4], [-s * w * 0.1, h * 0.55, 0.4, 1.5]], rubble: 3, plume: [1.3, s * tower, 0] };
    return { H: lowest(side(shear(h * 0.36, -s * 0.35, 0.15, seed), s, w * 0.25), pit(s * w * 0.1, 0, h * 0.3, 0.9, seed)), fires: [[s * tower, h * 0.36, 0, 3.0], [-s * tower, h * 0.72, 0, 2.0]], rubble: 7, plume: [1.7, s * tower, 0] };
  }
  if (kind === 'round_tower' || kind === 'watchtower' || kind === 'windmill' || kind === 'statue') {
    const big = kind !== 'statue';
    if (L === 1) return { H: pit(s * w * 0.3, q * dp * 0.3, h * 0.74, 1.9, seed), fires: [], rubble: 1 };
    if (L === 2) return { H: shear(h * 0.62, s * 0.55, q * 0.35, seed), fires: big ? [[0, h * 0.6, 0, 2.6]] : [], rubble: 3, ...(big ? { plume: [1.15, 0, 0] as [number, number, number] } : {}) };
    return { H: shear(h * 0.36, s * 1.0, q * 0.6, seed, 1.8), fires: big ? [[-s * w * 0.12, h * 0.34, 0, 3.0]] : [], rubble: 8, ...(big ? { plume: [1.5, 0, 0] as [number, number, number] } : {}) };
  }
  if (kind === 'grand_spire') {
    // The needle itself stays whole for as long as the town is only hurt: it is what people look for from afar.
    if (L === 1) return { H: side(pit(s * 5.2, q * 3, 8.2, 1.8, seed), s, 2.7), fires: [], rubble: 2, plume: [0.9, s * 5, q * 3] };
    if (L === 2) return { H: lowest(side(pit(s * 4.8, q * 3, 5.6, 1.4, seed), s, 2.7), side(pit(-s * 3, 0, 24, 2.4, seed), -s, 0.6)), fires: [[s * 3.6, 10.4, q * 2, 4.2], [-s * 2.6, 20.6, 0, 3.6], [0, 30.4, 1.9, 2.8]], rubble: 5, plume: [3.2, 0, 0] };
    return { H: shear(22.5, s * 1.5, q * 0.9, seed, 3), fires: [[0, 22, 0, 6.0], [s * 4, 10.4, q * 2, 4.4], [-s * 3.4, 10.4, -q * 2.6, 3.6]], rubble: 14, plume: [4.2, 0, 0] };
  }
  if (kind === 'keep' || kind === 'guildhall' || kind === 'chapel') {
    const big = kind === 'keep' ? 1.35 : 1;
    if (L === 1) return { H: pit(s * w * 0.3, q * dp * 0.26, h * 0.62, 1.8, seed), fires: [], rubble: 2, plume: [0.8, s * w * 0.3, q * dp * 0.26] };
    if (L === 2) return { H: pit(s * w * 0.22, q * dp * 0.18, h * 0.42, 1.25, seed), fires: [[s * w * 0.22, h * 0.42, q * dp * 0.18, 4 * big], [-s * w * 0.26, h * 0.62, 0, 2.4 * big]], rubble: 4, plume: [2.7 * big, s * w * 0.2, 0] };
    return { H: lowest(shear(h * 0.46, -s * h * 0.035, q * h * 0.022, seed, 2.2), pit(s * w * 0.28, 0, h * 0.16, 0.9, seed)), fires: [[s * w * 0.2, h * 0.24, 0, 5 * big], [-s * w * 0.26, h * 0.48, q * dp * 0.2, 3.4 * big]], rubble: 11, plume: [3.4 * big, 0, 0] };
  }
  if (kind === 'banner' || kind === 'well' || kind === 'field' || kind === 'market') return { H: L > 2 && kind === 'market' ? shear(h * 0.55, s * 0.45, 0, seed) : NONE, fires: kind === 'market' && L > 1 ? [[0, h * 0.42, 0.2, 1.5]] : kind === 'field' && L > 1 ? [[s, 0.1, q, 0.9]] : [], rubble: 0 };
  // Houses, halls, sheds: a roof hole, a burning roof, then half the building gone.
  const cx = s * w * 0.22, cz = q * dp * 0.12;
  if (L === 1) return { H: pit(cx, cz, h * 0.66, 2.0, seed), fires: [], rubble: 1, plume: [0.55, cx, cz] };
  if (L === 2) return { H: pit(cx, cz, h * 0.46, 1.15, seed), fires: [[cx, h * 0.46, cz, 3.0], [-cx * 1.2, h * 0.7, cz, 1.6]], rubble: 2, plume: [1.25, cx, cz] };
  return { H: lowest(shear(h * 0.5, -s * h * 0.075, q * 0.12, seed, 1.5), pit(cx * 1.4, 0, h * 0.12, 0.75, seed)), fires: [[cx, h * 0.22, 0, 3.4], [-cx, h * 0.5, cz, 2.2]], rubble: 7, plume: [1.6, 0, 0] };
}

const spins = (p: Paint): boolean => { const s = p.sway?.(0, 0, 0); return s !== undefined && s < -0.5; };

export interface Wreck { prop: Prop; plume: Plume | null }
/** The same building after `level` of siege. */
export function wreck(prop: Prop, kind: string, level: Harm, seed: number, d: Detail): Wreck {
  const job = wreckSlices(prop, kind, level, seed, d);
  for (let q = job.next(); ; q = job.next()) if (q.done) return q.value;
}
/** Part by part, so that a town can break mid-fight without anyone feeling it. */
export function* wreckSlices(prop: Prop, name: string, level: Harm, seed: number, d: Detail): Generator<undefined, Wreck> {
  const kind = FAMILY[name] ?? name;
  if (level === 0) return { prop, plume: null };
  const r = mulberry32(seed * 31 + level * 7 + kind.length);
  let w = 0, h = 0, dp = 0;
  for (const q of prop) if (!spins(q.paint)) for (let i = 0; i < q.poly.p.length; i += 3) { w = Math.max(w, Math.abs(q.poly.p[i]!)); h = Math.max(h, q.poly.p[i + 1]!); dp = Math.max(dp, Math.abs(q.poly.p[i + 2]!)); }
  const f = fateOf(kind, level, r, w * 2, h, dp * 2), out: Prop = [], caps: Poly[] = [], step = d ? 3.2 : Math.max(1.1, h * 0.1);
  for (const q of prop) {
    // Sails and orbiting lights stop when the works underneath them go.
    if (spins(q.paint)) { if (level < 3 && kind !== 'waystone') out.push(part(q.poly, burnt(q.paint, level, seed, h))); continue; }
    const c = f.H === NONE ? { stand: q.poly, cap: { p: [], f: [], g: [] } } : press(q.poly, f.H, q.paint.sway !== undefined, step);
    if (c.stand.f.length) out.push(part(kind === 'banner' && q.paint.sway ? torn(c.stand, seed, level, h) : c.stand, burnt(q.paint, level, seed, h)));
    if (c.cap.f.length) caps.push(c.cap);
    yield;
  }
  if (caps.length) out.push(part(join(...caps), CHAR));
  const seats = f.fires.map(([x, y, z, s]) => {
    // Second lowest of five samples: neither a flagpole nor the edge of an eave may hold a whole fire up.
    const e = s * 0.3, five = [topAt(out, x, z), topAt(out, x + e, z), topAt(out, x - e, z), topAt(out, x, z + e), topAt(out, x, z - e)].sort((a, b) => a - b);
    return [x, Math.min(y + 1, five[1]!), z, s] as const;
  });
  yield;
  const solid = out.slice(), under = (x: number, z: number) => topAt(solid, x, z);
  for (const [i, [x, y, z, s]] of seats.entries()) { out.push(...flames([x, y, z], s, seed + i * 5, d, under)); yield; }
  if (!d) {
    const heap: Poly[] = [], beams: Poly[] = [];
    for (let i = 0; i < f.rubble; i++) { const a = r() * 6.28, k = 0.24 + r() * (0.16 + h * 0.022), X = Math.sin(a) * (w * 0.94 + 0.1), Z = Math.cos(a) * (dp * 0.94 + 0.1); heap.push(i % 3 ? xf(rock(r, k, { detail: 0, cuts: 3 }), { p: [X, k * 0.25, Z] }) : xf(block(k * 1.7, k * 1.1, k * 1.3), { p: [X, k * 0.35, Z], r: [r(), r() * 3, r()] })); }
    // Charred rafters lean out around the fire, never through it: dark spots inside a flame read as a face.
    if (f.fires.length && kind !== 'field' && kind !== 'stone_wall') for (const [x, y, z, s] of seats.slice(0, 2)) for (let i = 0; i < 4; i++) {
      const a = i * 1.57 + r(), e = s * 0.52;
      // Only where there is something to lean on: on a narrow tower they would stand in the air.
      if (under(x + Math.sin(a) * e * 0.8, z + Math.cos(a) * e * 0.8) < y - 1.6) continue;
      beams.push(tube([[x + Math.sin(a) * e * 0.8, y - 0.6, z + Math.cos(a) * e * 0.8], [x + Math.sin(a) * e * 1.35, y + 0.3 + s * (0.1 + r() * 0.22), z + Math.cos(a) * e * 1.35]], [0.14, 0.08], 4)); }
    // One leaf of the gate hangs off its last hinge.
    if (level === 3 && (kind === 'stone_gate' || kind === 'palisade_gate')) for (const q of [-1, 1]) { const H = Math.min(4, h * 0.4); beams.push(xf(join(...[0, 1, 2, 3].map((i) => xf(block(0.5, H * (0.8 + r() * 0.25), 0.14), { p: [(i - 1.5) * 0.54, H / 2, 0] })), xf(block(2.2, 0.26, 0.24), { p: [0, H * 0.28, 0.04] }), xf(block(2.2, 0.26, 0.24), { p: [0, H * 0.72, 0.04] })), { p: [q * w * 0.5, q > 0 ? 0.5 : -0.1, 0.7 + q * 0.3], r: [0.12, q * 1.15, q * (q > 0 ? 0.42 : 0.16)] })); }
    if (heap.length) out.push(part(join(...heap), { c: (q) => (q.g % 3 ? '#6b5a50' : '#453a3c'), v: 0.12, top: 0.18 }));
    if (beams.length) out.push(part(join(...beams), CHAR));
  }
  const p = f.plume;
  return { prop: out, plume: p ? { at: [p[1], Math.min(h * 0.7, Math.max(1, f.H(p[1], p[2]))) + 0.6, p[2]], size: p[0], soot: level === 1 ? 0.55 : 0.97, tall: level === 1 ? 1.3 : 2.6 } : null };
}

/** Hem eaten away by fire. */
function torn(a: Poly, seed: number, level: Harm, h: number): Poly {
  const p = a.p.slice(), cut = h * [0, 0.5, 0.6, 0.72][level]!;
  for (let i = 0; i < p.length; i += 3) p[i + 1] = Math.max(p[i + 1]!, cut + (noise2(p[i]! * 5 + seed, seed) - 0.5) * h * 0.26);
  return { ...a, p };
}
