import { block, join, loft, rock, tube, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { skin, type Detail } from '../../kit/carpentry.ts';
import { part, type Prop } from '../../kit/prop.ts';
import { joiner } from '../../../materials/kitPage.ts';
import { dice, HEWN, TAU, type Piece } from './common.ts';

/**
 * The pit the bell has made. It fell through the crossing, through the vault under it and through the floor of that, and what one stands between now is
 * the church cut open: courses of its foundations, bays of a crypt that nobody had gone into for two hundred years, and the feet of its piers. In the
 * world's metres; the corners are those of the floor (shared/dungeons/abbey/layout.ts).
 */
const CORNERS: readonly (readonly [number, number])[] = [[9, -84], [13, -98], [23, -102], [34, -96], [36, -83], [28, -75], [16, -76]], LOW = -9.3, HIGH = 9, STOOD = 7.9;
const noise = (a: number, b: number, c: number): number => { const s = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return s - Math.floor(s); };
const smooth = (u: number, v: number, s: number): number => { const a = Math.floor(u), b = Math.floor(v), f = u - a, g = v - b, x = f * f * (3 - 2 * f), y = g * g * (3 - 2 * g); return (noise(a, b, s) * (1 - x) + noise(a + 1, b, s) * x) * (1 - y) + (noise(a, b + 1, s) * (1 - x) + noise(a + 1, b + 1, s) * x) * y; };
// Two years under water: slime at the bottom, a pale line where it stood, clean stone above.
const wet: Paint = { c: (f) => { const q = f.g % 5; return f.y > STOOD - 0.5 ? (q ? '#8b8472' : '#9a927e') : f.y > STOOD - 1.3 ? '#a3a18c' : f.y < -6.4 ? (q % 2 ? '#3a463c' : '#434f42') : q === 0 ? '#5d665a' : q === 1 ? '#6b6e60' : q === 2 ? '#525c51' : '#626759'; }, v: 0.08, top: 0.12, surf: 'stone' };
const core: Paint = { c: (f) => (f.g % 2 ? '#3a4039' : '#31373a'), v: 0.14, top: 0, surf: 'scree' }, trim: Paint = { c: (f) => (f.y > STOOD - 0.4 ? '#aaa28d' : f.g % 3 ? '#7b7e6f' : '#6c7062'), v: 0.06, top: 0.16, surf: 'stone' };

interface Side { at(u: number, y: number, out: number): V3; long: number; yaw: number }
const sides: readonly Side[] = CORNERS.map(([ax, az], i): Side => {
  const [bx, bz] = CORNERS[(i + 1) % CORNERS.length]!, long = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / long, dz = (bz - az) / long; let nx = dz, nz = -dx; if (nx * (22 - (ax + bx) / 2) + nz * (-88 - (az + bz) / 2) < 0) { nx = -nx; nz = -nz; }
  return { long, yaw: Math.atan2(nx, nz), at: (u, y, out) => [ax + dx * u - nx * out, y, az + dz * u - nz * out] };
});
/** Where a bay of the old crypt was cut through: which side, how far along it, half its width, its floor, where its arch begins and how much that rises. The first is the way in. */
const BAYS: readonly { side: number; u: number; half: number; floor: number; spring: number; rise: number; deep: number }[] = [
  { side: 2, u: 8.75, half: 3.35, floor: LOW - 1, spring: -6.6, rise: 2.7, deep: 0 },
  { side: 0, u: 3.6, half: 1.7, floor: -4.6, spring: -2.6, rise: 1.7, deep: 2.2 }, { side: 0, u: 9.6, half: 1.9, floor: -4.4, spring: -2.4, rise: 1.8, deep: 2.6 }, { side: 1, u: 5.2, half: 2, floor: -4.7, spring: -2.6, rise: 1.9, deep: 2.6 },
  { side: 3, u: 4, half: 1.8, floor: -4.5, spring: -2.5, rise: 1.7, deep: 2.4 }, { side: 3, u: 9.6, half: 1.7, floor: -4.6, spring: -2.7, rise: 1.6, deep: 2 }, { side: 5, u: 4.4, half: 2, floor: -4.4, spring: -2.4, rise: 1.9, deep: 2.6 }, { side: 6, u: 5.2, half: 1.8, floor: -4.6, spring: -2.5, rise: 1.8, deep: 2.4 },
];
const crown = (b: (typeof BAYS)[number], x: number): number => b.spring + b.rise * Math.sqrt(Math.max(0, 1 - (x / b.half) ** 2));

function pit(_v: number, d: Detail): Prop {
  const p: number[] = [], f: number[] = [], g: number[] = []; let id = 0;
  const quad = (a: V3, b: V3, c: V3, e: V3, s: number, flip: boolean): void => { const n = p.length / 3; p.push(...a, ...b, ...c, ...e); if (flip) f.push(n, n + 2, n + 1, n, n + 3, n + 2); else f.push(n, n + 1, n + 2, n, n + 2, n + 3); g.push(s, s); };
  const COURSE = d ? 4.6 : 0.92, STONE = d ? 5 : 1.75, rows = Math.ceil((HIGH - LOW) / COURSE), dark: Poly[] = [], cut: Poly[] = [], q = dice(808);
  for (const [i, s] of sides.entries()) {
    // Which way round one looks at it from inside.
    const a = s.at(0, 0, 0), b = s.at(1, 0, 0), n: V3 = [Math.sin(s.yaw), 0, Math.cos(s.yaw)], flip = (b[0] - a[0]) * n[2] - (b[2] - a[2]) * n[0] < 0;
    const bays = BAYS.filter((e) => e.side === i), cols = Math.max(1, Math.round(s.long / STONE)), w = s.long / cols;
    // How far a stone stands back. Whole stretches have lost their face, and the lower courses stand out like steps.
    const back = (c: number, r: number): number => { if (d) return 0.45; const u = c * w, y = LOW + r * COURSE, hole = smooth(u / 4.2 + i * 9, y / 3.4, 5), foot = Math.max(0, 1 - (y - LOW) / 3.6) * 0.34; return 0.5 - foot + 0.2 * noise(c, r, i) + (hole > 0.6 ? 0.28 + Math.floor((hole - 0.6) * 9) * 0.3 : 0); };
    for (let r = 0; r < rows; r++) { const shift = r % 2 && !d ? 0.5 : 0, y0 = LOW + r * COURSE, y1 = Math.min(HIGH, y0 + COURSE);
      for (let c = 0; c < cols + (shift ? 1 : 0); c++) {
        const u0 = Math.max(0, (c - shift) * w), u1 = Math.min(s.long, (c + 1 - shift) * w), mid = (u0 + u1) / 2, my = (y0 + y1) / 2; if (u1 - u0 < 0.05) continue;
        const bay = bays.find((e) => Math.abs(mid - e.u) < e.half + 0.15 && my > e.floor && my < crown(e, Math.min(e.half * 0.98, Math.abs(mid - e.u))) + 0.25); if (bay) continue;
        // At the rim some have gone after the bell.
        if (!d && r >= rows - 2 && noise(c, i, 77) > (r === rows - 1 ? 0.5 : 0.8)) continue;
        const o = back(c - shift, r), e = d ? 0 : 0.012, k = id++; quad(s.at(u0 + e, y0 + e, o), s.at(u1 - e, y0 + e, o), s.at(u1 - e, y1 - e, o), s.at(u0 + e, y1 - e, o), k, flip); if (d) continue;
        const D = 2.4; quad(s.at(u0 + e, y1 - e, o), s.at(u1 - e, y1 - e, o), s.at(u1 - e, y1 - e, o + 0.9), s.at(u0 + e, y1 - e, o + 0.9), k, flip); quad(s.at(u1 - e, y0 + e, o), s.at(u1 - e, y0 + e, o + 0.9), s.at(u1 - e, y1 - e, o + 0.9), s.at(u1 - e, y1 - e, o), k, flip); quad(s.at(u0 + e, y0 + e, o + 0.9), s.at(u0 + e, y0 + e, o), s.at(u0 + e, y1 - e, o), s.at(u0 + e, y1 - e, o + 0.9), k, flip); void D;
      } }
    // What is behind it all: the core, rubble in lime, black with wet; and the bays go back into it.
    const seg = d ? 1 : 6, solid = (u: number, y: number): boolean => !bays.some((e) => e.deep > 0 && Math.abs(u - e.u) < e.half && y > e.floor && y < e.spring + e.rise); for (let k = 0; k < seg; k++) for (let r = 0; r < (d ? 1 : 6); r++) { const u0 = (s.long * k) / seg, u1 = (s.long * (k + 1)) / seg, h = (HIGH - LOW) / (d ? 1 : 6), y = LOW + r * h; if (!d && !solid((u0 + u1) / 2, y + h / 2)) continue; const n0: Poly = { p: [...s.at(u0, y, 1.5), ...s.at(u1, y, 1.5), ...s.at(u1, y + h, 1.5), ...s.at(u0, y + h, 1.5)], f: flip ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3], g: [k + r, k + r] }; if (!bays.some((e) => e.deep === 0 && u1 > e.u - e.half && u0 < e.u + e.half && y < e.spring + e.rise)) dark.push(n0); }
    for (const e of bays) {
      const N = d ? 5 : 12, ring = Array.from({ length: N + 1 }, (_, k): [number, number] => { const t = Math.PI * (1 - k / N); return [e.u + Math.cos(t) * e.half, e.spring + Math.sin(t) * e.rise]; }), line: [number, number][] = [[e.u - e.half, e.floor], ...ring, [e.u + e.half, e.floor]];
      // The arch, stone by stone, and in the bays what one sees of the crypt before it gets dark.
      if (!d) for (let k = 0; k < N; k++) { const [u0, y0] = ring[k]!, [u1, y1] = ring[k + 1]!, m = s.at((u0 + u1) / 2, (y0 + y1) / 2 + 0.16, 0.36), tilt = Math.atan2(y1 - y0, u1 - u0); if (e.deep && noise(k, i, e.u) > 0.88) continue; cut.push(xf(xf(block(Math.hypot(u1 - u0, y1 - y0) * 0.94, 0.42, 0.66, { bev: 0.04 }), { r: [0, 0, flip ? -tilt : tilt] }), { r: [0, s.yaw, 0], p: m })); }
      if (e.deep) { dark.push(skin(line.length - 1, 1, (k, j) => { const [u, y] = line[k]!; return s.at(u, y, j ? 0.5 + e.deep : 0.45); }, 30, !flip), skin(1, 1, (k, j) => s.at(e.u + (k ? 1 : -1) * e.half, j ? e.spring + e.rise : e.floor, 0.5 + e.deep), 30, flip), skin(1, 1, (k, j) => s.at(e.u + (k ? 1 : -1) * e.half, e.floor, j ? 0.5 + e.deep : 0.4), 30, flip));
        // One pillar of the crypt still stands in every bay, or half of it.
        if (!d) { const c = s.at(e.u + (noise(e.u, i, 3) - 0.5) * 1.2, 0, 1.5), h = noise(e.u, i, 9) > 0.4 ? e.spring + e.rise - 0.2 : e.floor + 0.9; cut.push(xf(loft([{ y: e.floor, r: 0.4 }, { y: e.floor + 0.2, r: 0.26 }, { y: h - 0.4, r: 0.24 }, { y: h, r: h > e.spring ? 0.5 : 0.25 }], { n: 8, cut: true }), { p: [c[0], 0, c[2]] })); } }
    }
  }
  // The feet of the piers in every corner, broken off at every height, and what is left of the ribs that came from them.
  const UP = [3.4, -1.6, 6.2, 0.8, 7.6, 2.2, -3.4]; for (const [i, [x, z]] of CORNERS.entries()) {
    const h = UP[i]!, l = Math.hypot(22 - x, -88 - z), nx = (22 - x) / l, nz = (-88 - z) / l, px = x - nx * 0.25, pz = z - nz * 0.25, n = d ? 6 : 12; cut.push(xf(loft([{ y: LOW, r: 1.25 }, { y: LOW + 0.9, r: 1.2 }, { y: LOW + 1.1, r: 0.86 }, { y: h - 0.7, r: 0.8 }, { y: h - 0.3, r: 0.95 }, { y: h, r: i % 2 ? 0.62 : 1.06 }], { n, cut: true }), { p: [px, 0, pz] })); if (d) continue;
    for (const a of [0.4, 1.7, 2.9, 4.1, 5.3]) cut.push(xf(loft([{ y: LOW + 1, r: 0.22 }, { y: h - 0.8 - 0.7 * noise(i, a, 1), r: 0.2 }], { n: 6 }), { p: [px + Math.sin(a) * 0.82, 0, pz + Math.cos(a) * 0.82] }));
    if (i % 2 === 0) for (const turn of [-0.55, 0.35]) { const c = Math.cos(turn), s = Math.sin(turn), vx = nx * c - nz * s, vz = nx * s + nz * c, far = 1.6 + 1.8 * noise(i, turn, 4); cut.push(tube([[px, h - 0.1, pz], [px + vx * 0.5 * far, h + 1.05, pz + vz * 0.5 * far], [px + vx * far, h + 1.75, pz + vz * far]], [0.36, 0.33, 0.28], 5)); }
  }
  // The bed runs on under the foot of the masonry, for its courses stand back from the edge of the floor here and there. Not where the way in is: that has a floor.
  for (const [i, e] of sides.entries()) { if (i === 2) continue; for (let u = 0; u < e.long; u += 3) { const u1 = Math.min(e.long, u + 3), n = p.length / 3, c4 = [e.at(u, -9.08, -0.6), e.at(u1, -9.08, -0.6), e.at(u1, -9.08, 1.9), e.at(u, -9.08, 1.9)]; for (const c of c4) p.push(...c); const up = (c4[1]![0] - c4[0]![0]) * (c4[2]![2] - c4[0]![2]) - (c4[1]![2] - c4[0]![2]) * (c4[2]![0] - c4[0]![0]) < 0; if (up) f.push(n, n + 1, n + 2, n, n + 2, n + 3); else f.push(n, n + 2, n + 1, n, n + 3, n + 2); g.push(i, i); } }
  // Between the courses and behind them there are slits. The rough stones along the rim hid them; carved ones do so less well, so the dark goes on behind it all: a wall further back than the deepest bay, and a lid under the floor.
  if (!d && joiner.piece) for (const [i, e] of sides.entries()) {
    const low = i === 2 ? -3.3 : LOW - 0.4, sheet = (a: V3, b: V3, c: V3, h: V3): void => { dark.push({ p: [...a, ...b, ...c, ...h], f: [0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2], g: [1, 1, 1, 1] }); };
    sheet(e.at(-2, low, 3.4), e.at(e.long + 2, low, 3.4), e.at(e.long + 2, HIGH - 0.12, 3.4), e.at(-2, HIGH - 0.12, 3.4)); sheet(e.at(-0.4, HIGH - 0.12, 1.3), e.at(e.long + 0.4, HIGH - 0.12, 1.3), e.at(e.long + 2, HIGH - 0.12, 3.4), e.at(-2, HIGH - 0.12, 3.4));
  }
  const out: Prop = [part({ p, f, g, crease: 15 }, wet), part(join(...dark), core), part(join(...cut), trim)]; if (d) return out;
  // At its foot lies what did not go through.
  out.push(part(join(...Array.from({ length: 46 }, (): Poly => { const s = sides[Math.floor(q() * sides.length)]!, u = q() * s.long, b = BAYS[0]!; if (s === sides[b.side] && Math.abs(u - b.u) < b.half + 0.8) return { p: [], f: [], g: [] }; const c = s.at(u, 0, -0.25 - q() * 0.9), k = 0.22 + q() * 0.5; return xf(q() > 0.5 ? block(k * 2, k * 1.1, k * 1.4, { bev: 0.05 }) : rock(q, k, { cuts: 6 }), { p: [c[0], LOW + 0.3 + k * 0.3, c[2]], r: [q() * 0.9, q() * 6, q() * 0.7] }); })), wet)); return out;
}
/** The other half of the rose. It came down with the bell and leans where it stopped. */
function fallenRose(_v: number, d: Detail): Prop {
  const R = 5.6, bars: Poly[] = [], q = dice(809), arc = (r: number, a0: number, a1: number, t: number, n: number): Poly => tube(Array.from({ length: n + 1 }, (_, i): V3 => { const a = a0 + ((a1 - a0) * i) / n; return [Math.cos(a) * r, Math.sin(a) * r, 0]; }), [t], d ? 4 : 6);
  bars.push(arc(R, 0.12, 2.5, 0.34, d ? 6 : 14), arc(R * 0.62, 0.3, 2.2, 0.17, d ? 5 : 10), arc(R * 0.26, 0.2, 2.9, 0.2, d ? 4 : 8)); for (let i = 0; i < 6; i++) { const a = 0.32 + i * 0.4, b = i === 4 ? 0.7 : 1; bars.push(tube([[Math.cos(a) * R * 0.26, Math.sin(a) * R * 0.26, 0], [Math.cos(a) * R * b, Math.sin(a) * R * b, 0]], [0.14], 5)); }
  const out: Prop = [part(join(...bars), trim)]; if (d) return out; const glass: Poly[] = []; for (let i = 0; i < 5; i++) { if (q() < 0.35) continue; const a0 = 0.36 + i * 0.4, a1 = a0 + 0.32; glass.push(skin(2, 2, (u, j) => { const a = a0 + ((a1 - a0) * u) / 2, r = R * (0.66 + (0.26 * j) / 2); return [Math.cos(a) * r, Math.sin(a) * r, 0.01]; }, 60), skin(2, 2, (u, j) => { const a = a0 + ((a1 - a0) * u) / 2, r = R * (0.66 + (0.26 * j) / 2); return [Math.cos(a) * r, Math.sin(a) * r, -0.01]; }, 60, true)); }
  if (glass.length) out.push(part(join(...glass), { c: (f) => ['#8a4a22', '#a5642a', '#6d3a24'][f.g % 3]!, glow: 0.12, v: 0.08, top: 0, surf: 'none' })); void TAU; return out;
}
/** Carved, its walls are courses of masonry and what was trimmed is hewn stone; else as it is painted above. */
const cutOut = (prop: Prop): Prop => (joiner.piece ? prop.map((q) => ({ poly: q.poly, paint: q.paint === wet ? { ...wet, surf: 'brick' } : q.paint === trim ? { ...trim, surf: HEWN } : q.paint })) : prop);
export const PIT_PIECES: Readonly<Record<string, Piece>> = { abbey_pit: { build: (v) => cutOut(pit(v, 0)), plain: (v) => cutOut(pit(v, 1)), bake: true, lod: 70, hide: 220, cut: { world: true } }, abbey_rosefall: { build: (v) => fallenRose(v, 0), plain: (v) => fallenRose(v, 1), bake: true, lod: 50, hide: 160, cut: { moss: 0.8 } } };
