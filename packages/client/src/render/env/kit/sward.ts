import { mulberry32 } from '@frontier/shared';
import { join, loft, xf, type Poly, type V3 } from '../../materials/geo/index.ts';
import { part, type Prop } from './prop.ts';

/**
 * What covers the ground between things, one handful at a time: grass, low leaves, small flowers, fallen leaves, rounded stones.
 * Every blade is a real one, bent and pointed, lit from above like the ground it stands on, so that a meadow is one surface
 * and not a crowd. Seen from both sides, so a cover draws them double-sided. White is painted by whoever plants it.
 */
const TAU = Math.PI * 2;
const sway = (much: number) => (_x: number, y: number): number => Math.max(0, y) ** 1.4 * much;

/** Blades out of one root. `reach` how far their roots stand apart, `bend` how far the tips lean out, as a share of their height. The last `plain` of them are straight ones, a third of the price: nobody sees which. */
function blades(n: number, h: number, w: number, reach: number, bend: number, seed: number, plain = 0): Poly {
  const r = mulberry32(seed), out: Poly[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + r() * 1.2, d = reach * Math.sqrt(r()), x = Math.sin(a) * d, z = Math.cos(a) * d, l = h * (0.6 + r() * 0.55), o = a + (r() - 0.5) * 1.6, X = Math.sin(o), Z = Math.cos(o), t = o + 1.57 + (r() - 0.5) * 0.9, sx = Math.sin(t) * w * (0.8 + r() * 0.4), sz = Math.cos(t) * w * (0.8 + r() * 0.4), b = l * bend * (0.6 + r() * 0.8);
    if (i >= n - plain) { out.push({ p: [x - sx, -0.04, z - sz, x + sx, -0.04, z + sz, x + X * b * 0.8, l * 0.9, z + Z * b * 0.8], f: [0, 1, 2], g: [0] }); continue; }
    out.push({ p: [x - sx, -0.04, z - sz, x + sx, -0.04, z + sz, x + X * b * 0.32 - sx * 0.85, l * 0.58, z + Z * b * 0.32 - sz * 0.85, x + X * b * 0.32 + sx * 0.85, l * 0.58, z + Z * b * 0.32 + sz * 0.85, x + X * b, l, z + Z * b], f: [0, 1, 3, 0, 3, 2, 2, 3, 4], g: [0, 0, 0] });
  }
  return join(...out);
}
export const sward = (seed: number, n = 7, h = 0.27, w = 0.014, reach = 0.24, bend = 0.55, plain = 0): Prop => [part(blades(n, h, w, reach, bend, seed, plain), { c: '#ffffff', v: 0, top: 0, flatUp: true, fade: [0, h, 0.58], sway: sway(0.62), surf: 'none' })];
/** Long grass that has gone to seed: arching blades, and a few pale heads over them. */
export function rank(seed: number, h = 0.62, ear = '#fff2cc', full = 1, n = 9, plain = 0): Prop {
  const r = mulberry32(seed + 5), ears: Poly[] = [];
  for (let i = 0; i < 4; i++) { const a = i * 1.7 + r(), X = Math.sin(a), Z = Math.cos(a), y = h * (0.95 + r() * 0.3), b = (0.16 + r() * 0.16) * h / 0.62, w = 0.011 * full; ears.push({ p: [X * 0.04, 0, Z * 0.04, X * b * 0.62 - Z * w, y * 0.84, Z * b * 0.62 + X * w, X * b * 0.62 + Z * w, y * 0.84, Z * b * 0.62 - X * w, X * b * 1.55, y, Z * b * 1.55], f: [0, 1, 2, 1, 3, 2], g: [0, 0] }); }
  return [part(blades(n, h, 0.016 * (1 + (9 - n) * 0.12), 0.16, 0.7, seed, plain), { c: '#ffffff', v: 0, top: 0, flatUp: true, fade: [0, h * 0.9, 0.52], sway: sway(0.4), surf: 'none' }), part(join(...ears), { c: ear, v: 0, top: 0, flatUp: true, fade: [0, h, 0.6], sway: sway(0.45), surf: 'none' })];
}

/** A fern: fronds that rise and bow over, each with its leaflets on both sides, shorter towards the tip. */
export function fern(seed: number, n = 7, l = 0.62, PAIRS = 7): Prop {
  const r = mulberry32(seed), sides: [Poly[], Poly[]] = [[], []], long = 0.735 / PAIRS;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + r() * 0.6, X = Math.sin(a), Z = Math.cos(a), k = l * (0.75 + r() * 0.45), up = 0.62 + r() * 0.5, bend = (r() - 0.5) * 0.3, at = (t: number): V3 => [X * k * t - Z * bend * k * t * t, k * up * (1.55 * t - 1.05 * t * t), Z * k * t + X * bend * k * t * t];
    for (const side of [0, 1] as const) {
      const p: number[] = [], f: number[] = [], g: number[] = [], s = side ? 1 : -1;
      for (let j = 0; j < PAIRS; j++) {
        // Leaflets lie one behind the other, longest a third of the way up, the last ones close into a tip.
        const t = 0.14 + (j / PAIRS) * 0.84, c = at(t), e = at(Math.min(1, t + long)), w = k * 0.27 * Math.sin(Math.PI * Math.min(1, 0.24 + t * 0.76)) ** 0.75 * (0.92 + r() * 0.16), lead = at(Math.min(1.1, t + long * 1.5)), o = p.length / 3;
        p.push(...c, lead[0] - Z * w * s, lead[1] - 0.07 * k * (w / (k * 0.27)), lead[2] + X * w * s, ...e); f.push(...(s > 0 ? [o, o + 1, o + 2] : [o, o + 2, o + 1])); g.push(0);
      }
      sides[side].push({ p, f, g });
    }
  }
  return sides.map((q, i) => part(join(...q), { c: i ? '#ffffff' : '#dcdcdc', v: 0.04, top: 0, flatUp: true, fade: [0, l * 0.5, 0.52], sway: sway(0.35), surf: 'none' }));
}

/** Bells and spires: a stem with its flowers one over the other, small ones that nod to one side and the other; `far`: only the shape of them. */
export function spikes(seed: number, n = 7, h = 0.62, w = 0.034, petal = '#ffffff', far = false): Prop {
  const r = mulberry32(seed), stems: Poly[] = [], heads: Poly[] = [], low: Poly[] = [];
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + r(), d = 0.30 * Math.sqrt((i + 0.4) / n), x = Math.sin(a) * d, z = Math.cos(a) * d, k = h * (0.7 + r() * 0.45), lx = (r() - 0.5) * 0.24 * k, lz = (r() - 0.5) * 0.24 * k, at = (t: number): V3 => [x + lx * t * t, k * t, z + lz * t * t], tip = at(0.98);
    stems.push({ p: [x - 0.006, -0.03, z, x + 0.006, -0.03, z, ...tip], f: [0, 1, 2], g: [0] });
    if (far) for (let j = 0; j < 2; j++) { const o = a + j * 1.57, X = Math.sin(o) * w, Z = Math.cos(o) * w, b = at(0.42), m = at(0.56), t = at(1); heads.push({ p: [...b, m[0] - X, m[1], m[2] - Z, m[0] + X, m[1], m[2] + Z, ...t], f: [0, 1, 2, 1, 3, 2], g: [0, 0] }); }
    else for (let j = 0; j < 6; j++) {
      // Each a small bell: narrow where it hangs, open below; the uppermost are still buds.
      const u = 0.44 + j * 0.098, c = at(u), o = a + j * 2.4, X = Math.sin(o), Z = Math.cos(o), q = w * (1.05 - j * 0.12) * 1.25, y = c[1], out = q * 0.85, X0 = c[0], Z0 = c[2];
      heads.push({ p: [X0, y, Z0, X0 + X * out - Z * q * 0.55, y - q * 1.15, Z0 + Z * out + X * q * 0.55, X0 + X * out * 1.25, y - q * 0.95, Z0 + Z * out * 1.25, X0 + X * out + Z * q * 0.55, y - q * 1.15, Z0 + Z * out - X * q * 0.55], f: [0, 1, 2, 0, 2, 3], g: [0, 0] });
    }
    const o = r() * TAU, X = Math.sin(o), Z = Math.cos(o); if (!far || i % 2) low.push({ p: [x, 0, z, x + X * 0.09 - Z * 0.014, k * 0.26, z + Z * 0.09 + X * 0.014, x + X * 0.09 + Z * 0.014, k * 0.26, z + Z * 0.09 - X * 0.014, x + X * 0.19, k * 0.20, z + Z * 0.19], f: [0, 1, 2, 1, 3, 2], g: [0, 0] });
  }
  return [part(join(...stems, ...low), { c: '#ffffff', v: 0, top: 0, flatUp: true, fade: [0, h * 0.6, 0.55], sway: sway(0.4), surf: 'none' }), part(join(...heads), { c: petal, v: 0.05, top: 0, flatUp: true, fade: [h * 0.3, h, 0.75], sway: sway(0.4), surf: 'none' })];
}

/** Leaves lying flat or nearly so: four corners each. */
function leaves(n: number, l: number, w: number, reach: number, y: readonly [number, number], tilt: number, seed: number): Poly {
  const r = mulberry32(seed), out: Poly[] = [];
  for (let i = 0; i < n; i++) {
    const a = r() * TAU, d = reach * Math.sqrt((i + 0.5) / n), x = Math.sin(a) * d, z = Math.cos(a) * d, o = r() * TAU, k = l * (0.7 + r() * 0.6), X = Math.sin(o) * k, Z = Math.cos(o) * k, u = y[0] + r() * (y[1] - y[0]), up = (r() - 0.3) * tilt * l, s = (r() - 0.5) * tilt * w, q = w / l;
    out.push({ p: [x - X * 0.5, u, z - Z * 0.5, x - Z * q * 0.5, u + s + up * 0.4, z + X * q * 0.5, x + X * 0.5, u + up, z + Z * 0.5, x + Z * q * 0.5, u - s + up * 0.4, z - X * q * 0.5], f: [0, 1, 2, 0, 2, 3], g: [0, 0] });
  }
  return join(...out);
}
/** Clover and what else keeps low. */
export const clover = (seed: number): Prop => [part(leaves(16, 0.074, 0.060, 0.28, [0.025, 0.085], 0.5, seed), { c: '#ffffff', v: 0.10, top: 0, flatUp: true, fade: [0, 0.09, 0.7], surf: 'none' })];
/** What came down from the trees last week, and the year before. */
export function fallen(seed: number): Prop {
  const r = mulberry32(seed), out: Poly[] = [], n = 8;
  for (let i = 0; i < n; i++) {
    const a = r() * TAU, d = 0.42 * Math.sqrt((i + 0.5) / n), x = Math.sin(a) * d, z = Math.cos(a) * d, o = r() * TAU, X = Math.sin(o), Z = Math.cos(o), l = 0.07 + r() * 0.045, w = l * (0.26 + r() * 0.12), y = 0.012 + r() * 0.02, curl = (r() - 0.2) * 0.03, p: number[] = [];
    for (const [u, v] of [[-1, 0], [-0.35, 1], [0.35, 0.8], [1, 0], [0.35, -0.8], [-0.35, -1]] as const) p.push(x + X * u * l * 0.5 - Z * v * w, y + Math.abs(u) * curl + Math.abs(v) * 0.006, z + Z * u * l * 0.5 + X * v * w);
    out.push({ p, f: [0, 1, 5, 1, 2, 5, 2, 4, 5, 2, 3, 4], g: [0, 0, 0, 0] });
  }
  return [part(join(...out), { c: '#ffffff', v: 0.22, top: 0, flatUp: true, surf: 'none' })];
}

/** A low bush, knee high: leaves in a loose dome, dark within, on a few twigs. */
export function shrub(seed: number, n = 34, twig = '#4e4030'): Prop {
  const r = mulberry32(seed), out: Poly[] = [], twigs: Poly[] = [];
  for (let i = 0; i < n; i++) {
    const v = (i + 0.5) / n, a = i * 2.39996 + r() * 0.5, up = 1 - v * 0.92, d = 0.36 * Math.sqrt(1 - up * up) * (0.8 + r() * 0.35), y = 0.10 + 0.40 * up * (0.82 + r() * 0.3), x = Math.sin(a) * d, z = Math.cos(a) * d, l = 0.13 + r() * 0.06, w = l * 0.36, o = a + (r() - 0.5) * 1.3, X = Math.sin(o), Z = Math.cos(o), lift = l * (0.55 * up - 0.12 + (r() - 0.5) * 0.4);
    out.push({ p: [x - X * l * 0.4, y - lift * 0.4, z - Z * l * 0.4, x - Z * w, y + lift * 0.12, z + X * w, x + X * l * 0.6, y + lift * 0.6, z + Z * l * 0.6, x + Z * w, y + lift * 0.12, z - X * w], f: [0, 1, 2, 0, 2, 3], g: [0, 0] });
  }
  for (let i = 0; i < 4; i++) { const a = i * 1.6 + r(), X = Math.sin(a), Z = Math.cos(a); twigs.push({ p: [-Z * 0.008, -0.04, X * 0.008, Z * 0.008, -0.04, -X * 0.008, X * 0.2, 0.34, Z * 0.2], f: [0, 1, 2], g: [0] }); }
  return [part(join(...out), { c: '#ffffff', v: 0.16, top: 0, flatUp: true, fade: [0.05, 0.42, 0.42], sway: sway(0.16), surf: 'none' }), part(join(...twigs), { c: twig, v: 0, flatUp: true, sway: sway(0.16), surf: 'none' })];
}

/** Plantain and dock: a rosette of broad leaves. */
export function weed(seed: number): Prop {
  const r = mulberry32(seed), out: Poly[] = [];
  for (let i = 0; i < 7; i++) { const a = i * 0.9 + r() * 0.5, X = Math.sin(a), Z = Math.cos(a), l = 0.20 + r() * 0.12, w = 0.040 + r() * 0.014, up = 0.10 + r() * 0.10; out.push({ p: [X * 0.02, 0, Z * 0.02, X * l * 0.55 - Z * w, up, Z * l * 0.55 + X * w, X * l * 0.55 + Z * w, up, Z * l * 0.55 - X * w, X * l, up * 0.75, Z * l], f: [0, 2, 1, 1, 2, 3], g: [0, 0] }); }
  return [part(join(...out), { c: '#ffffff', v: 0.10, top: 0, flatUp: true, fade: [0, 0.14, 0.6], sway: sway(0.3), surf: 'none' })];
}

/** Small flowers by the handful, on stems one hardly sees, each head turned its own way. `far`: a head is one plain disc. */
export function blossoms(seed: number, n = 11, tall = 1, wide = 1, petal = '#ffffff', far = false): Prop {
  const r = mulberry32(seed), stems: Poly[] = [], heads: Poly[] = [];
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + r(), d = 0.34 * Math.sqrt((i + 0.4) / n), x = Math.sin(a) * d, z = Math.cos(a) * d, h = (0.13 + r() * 0.15) * tall, k = (0.026 + r() * 0.013) * wide, tx = (r() - 0.5) * 0.9, tz = (r() - 0.5) * 0.9, w = 0.005;
    stems.push({ p: [x * 0.8 - w, -0.02, z * 0.8, x * 0.8 + w, -0.02, z * 0.8, x, h, z], f: [0, 1, 2], g: [0] });
    const turn = r() * TAU, at = (q: number, d: number): V3 => { const X = Math.sin(q) * d, Z = Math.cos(q) * d; return [x + X, h + 0.004 + X * tx + Z * tz + d * 0.35, z + Z]; };
    if (far) { const ring: number[] = []; for (let j = 0; j < 5; j++) ring.push(...at(turn + (j / 5) * TAU, k)); heads.push({ p: ring, f: [0, 1, 2, 0, 2, 3, 0, 3, 4], g: [0, 0, 0] }); continue; }
    // Close by one sees that they are petals: five, narrow at the heart, with light between them, in a shallow cup.
    const p: number[] = [...at(0, 0)], f: number[] = []; for (let j = 0; j < 5; j++) { const q = turn + (j / 5) * TAU, l = k * (0.92 + r() * 0.2), o = 1 + j * 2; p.push(...at(q - 0.42, l), ...at(q + 0.42, l)); f.push(0, o, o + 1); }
    heads.push({ p, f, g: [0, 0, 0, 0, 0] });
  }
  return [part(join(...stems), { c: '#5f7a3a', v: 0.05, flatUp: true, sway: sway(0.5), surf: 'none' }), part(join(...heads), { c: petal, v: 0.02, top: 0, flatUp: true, sway: sway(0.5), surf: 'none' })];
}

/** Two stones that water or feet have rounded, half sunk. */
export function cobbles(seed: number, c = '#8a8272'): Prop {
  const r = mulberry32(seed), out: Poly[] = [];
  for (let i = 0; i < 2; i++) { const a = i * 1.9 + r(), d = i ? 0.10 + r() * 0.12 : 0, k = (i ? 0.45 + r() * 0.4 : 1) * 0.11, p: V3 = [Math.sin(a) * d, 0, Math.cos(a) * d], wide = 0.8 + r() * 0.5; const q = loft([{ y: -0.3 * k, r: k * 0.96 }, { y: 0.34 * k, r: k * 0.90 }, { y: 0.66 * k, r: k * 0.36 }], { n: 6, capBot: false, phase: r() }); for (let v = 0; v < q.p.length; v += 3) q.p[v]! *= wide; out.push(xf(q, { p, r: [0, r() * 6, 0] })); }
  return [part(join(...out), { c, v: 0.14, top: 0.15, crease: 70, surf: 'none' })];
}
