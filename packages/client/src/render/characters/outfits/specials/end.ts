import { chain } from '../../body.ts';
import type { Family } from '../catalogue.ts';
import { bell, bodice, fan, mantle, sleeves } from '../cloth/forms.ts';
import { astral } from '../cloth/high.ts';
import { block, collar, cuff, dome, fin, horn, jewel, join, leaf, loft, mulberry32, plaque, ringOf, rock, scales, skirt, skirtAt, skirtWeights, spike, teeth, tube, warp, xf, type Facet, type Paint, type Poly, type V3 } from '../kit.ts';
import { wyrmhide } from '../leather/high.ts';
import { kingsguard } from '../mail/high.ts';
import { chestBand, cuirass, gorget, greave, hauberk, sleeves as mailSleeves, steel, vambrace, elbow } from '../mail/forms.ts';
import { but, dyed, dyedAll, plus } from '../mend.ts';
import { cloth_, gem_, hide_, mix, type Palette } from '../palettes.ts';

/** Sets from the far country, second half: the Cinderlands and the Wyrmspine. The last things anybody finds. */

const hot = (p: Palette): string => (p.lit ? p.gem : '#ff8a34');
const fire = (p: Palette, glow = 1): Paint => ({ c: hot(p), glow, v: 0.06, line: 0, top: 0 });
const ember_ = (p: Palette): Paint => ({ c: (f) => ((f.g * 5) % 7 < 3 ? mix(hot(p), '#ffe08a', 0.5) : hot(p)), glow: 1, v: 0.06, line: 0, top: 0 });
const CHAR = '#241d20';
/** Tongues of flame along a line, licking up or down. */
const tongues = (pts: readonly V3[], h: number, w: number, seed: number, o: { out?: (p: V3) => number; tilt?: number } = {}): Poly => { const rng = mulberry32(seed); return join(...pts.map((p) => { const k = h * (0.55 + rng() * 0.75), b = (rng() - 0.5) * 0.4; return xf(warp(loft([{ y: 0, rx: w, rz: w * 0.3 }, { y: k * 0.35, rx: w * 0.85, rz: w * 0.26 }, { y: k * 0.7, rx: w * 0.4, rz: w * 0.16 }, { y: k, r: 0.001 }], { n: 4 }), (x, y, z) => [x + Math.sin((y / k) * 3) * b * w * 2, y, z]), { r: [o.tilt ?? 0, o.out?.(p) ?? Math.atan2(p[0], p[2]), 0], p }); })); };

// ── The Cinderlands ─────────────────────────────────────────────────────────────

const burnt = (p: Palette): Partial<Palette> => ({ main: mix(p.main, CHAR, 0.45), dark: mix(p.dark, '#120d10', 0.4), pale: mix(p.gem, '#ffe0b0', 0.4), alt: mix(p.alt, CHAR, 0.3), trim: mix(p.trim, '#8f3d1c', 0.35), trimDark: '#6e2f1a' });
const bitten = (n: number, d: number, s: number) => (a: number): number => d * Math.abs(Math.sin(a * n + s)) - d * 0.35 + d * 0.3 * Math.sin(a * (n * 2 + 1));
export const emberweave: Family = but(dyedAll(astral, burnt), {
  head: {
    home: 'mage', hides: [],
    build(b) {
      const p = b.pal; b.part('head', loft([{ y: 0.24, rx: 0.172, rz: 0.186, z: -0.008, tz: 0.1 }, { y: 0.3, rx: 0.182, rz: 0.196, z: -0.008, tz: 0.1 }], { n: 12 }), { c: CHAR, v: 0.12, top: 0.25 }); b.part('head', join(...[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => { const a = i * 0.698; return xf(rock(mulberry32(i + 2), 0.036 + (i % 3) * 0.008, { detail: 0, cuts: 2 }), { p: [Math.sin(a) * 0.18, 0.3 + Math.cos(a) * 0.018, Math.cos(a) * 0.192 - 0.008] }); })), { c: CHAR, v: 0.14, top: 0.25 });
      // A crown that is on fire, and does not mind.
      b.part('head', tongues(ringOf(10, 0.172, 0.184, (a) => 0.3 + Math.cos(a) * 0.018), 0.23, 0.04, 5), ember_(p)); b.part('head', join(...[0, 1, 2, 3, 4, 5].map((i) => xf(jewel(0.012, 1.6), { p: [Math.sin(i * 2.2) * 0.2, 0.5 + i * 0.045, Math.cos(i * 2.2) * 0.17 - 0.05] }))), fire(p));
    },
  },
  shoulders: {
    home: 'mage', tells: ['bulk'], asks: ['hooded'],
    build(b) {
      const p = { ...b.pal, ...burnt(b.pal) }, ash = (f: Facet): string => (Math.floor(f.g / 16) === 0 ? hot(b.pal) : (f.g * 7) % 9 < 2 ? mix(p.main, '#6b5a55', 0.5) : p.main), glow = (f: Facet): number => (Math.floor(f.g / 16) === 0 ? 0.95 : 0); b.part('chest', warp(mantle({ low: -0.02, x: 0.35, z: 0.266, n: 16 }), (x, y, z) => [x, y < 0.03 ? y - bitten(6, 0.09, 1)(Math.atan2(x, z)) : y, z]), { c: ash, glow, v: 0.1 }); b.part('chest', warp(mantle({ low: 0.1, x: 0.31, z: 0.236, n: 16 }), (x, y, z) => [x, y < 0.14 ? y - bitten(7, 0.06, 2)(Math.atan2(x, z)) : y, z]), { c: (f) => (Math.floor(f.g / 16) === 0 ? hot(b.pal) : p.dark), glow: (f) => (Math.floor(f.g / 16) === 0 ? 0.8 : 0), v: 0.1 });
      for (const s of [-1, 1]) b.part('chest', xf(tongues([[0.22, 0.17, 0.09], [0.27, 0.14, 0.02], [0.27, 0.14, -0.06], [0.21, 0.17, -0.12], [0.2, 0.2, 0.0]], 0.24, 0.045, 9, { out: () => 1.3 }), { s: [s, 1, 1] }), ember_(b.pal)); if (!b.with.hooded) b.part('chest', fan({ h: 0.2, w: 0.06, lean: 0.45, open: 1.0 }), { c: (f) => (f.y > 0.42 ? hot(b.pal) : p.dark), glow: (f) => (f.y > 0.42 ? 0.7 : 0), v: 0.08 }); b.sides((s, n) => b.part(`halo${n}`, b.mir(s, join(...[0, 1, 2, 3, 4].map((i) => xf(jewel(0.01 + (i % 2) * 0.006, 1.6), { p: [0.16 + (i * 0.37) % 0.22, 0.24 + i * 0.07, -0.12 + ((i * 0.53) % 0.24)] })))), fire(b.pal)));
    },
  },
  wrists: { home: 'mage', build(b) { const p = { ...b.pal, ...burnt(b.pal) }; b.both('fore', warp(bell(0.066, 0.3, { n: 14 }), (x, y, z) => [x, y < -0.22 ? y - bitten(5, 0.07, 3)(Math.atan2(x, z + 0.03)) : y, z]), { c: (f) => (f.ny < -0.6 ? '#2a1512' : f.y < -0.26 ? hot(b.pal) : p.main), glow: (f) => (f.ny >= -0.6 && f.y < -0.26 ? 0.9 : 0), v: 0.08 }); b.both('fore', cuff([{ y: -0.26, r: b.home.fore + 0.006 }, { y: -0.2, r: b.home.fore + 0.01 }], { n: 7 }), { c: CHAR, v: 0.1 }); } },
  legs: {
    home: 'mage', hides: ['thighs'], tells: ['skirt'],
    build(b) {
      const p = { ...b.pal, ...burnt(b.pal) }, edge = (n: number, last: number): Pick<Paint, 'c' | 'glow'> => ({ c: (f) => (Math.floor(f.g / n) <= last ? hot(b.pal) : (f.g % n) % 5 === 2 ? p.dark : p.main), glow: (f) => (Math.floor(f.g / n) <= last ? 0.95 : 0) }); skirt(b, { len: 0.68, full: 0.92, n: 20, rows: 4, pleat: 0.04, pleats: 7, hem: bitten(5, 0.09, 0), paint: { ...edge(20, 0), v: 0.08, fade: [-0.7, -0.3, 0.9] } }); skirt(b, { len: 0.46, full: 1.05, g: 0.014, n: 20, rows: 3, pleat: 0.04, pleats: 7, hem: bitten(6, 0.14, 2), paint: { ...edge(20, 0), v: 0.08 } });
      const w = skirtWeights(b, 0.03, 0.24); b.part('hips', tongues([0.3, 1.0, 1.75, 2.4, 3.1, 3.9, 4.6, 5.4, 6.0].map((a): V3 => { const s = skirtAt(b.home, -0.4, 1.05); return [Math.sin(a) * (s.x + 0.012), -0.45, Math.cos(a) * (s.z + 0.012) + s.mid]; }), 0.15, 0.04, 13, { tilt: -0.3 }), ember_(b.pal), w);
    },
  },
});

const DRAKE = (p: Palette): Partial<Palette> => ({ main: mix(p.main, '#7d2a22', p.lit ? 0.45 : 0.15), dark: mix(p.dark, '#2c1416', 0.3), metal: mix(p.metal, '#b0603a', 0.35) });
/** A folded wing: fingers of bone, skin between them. On the left, root at the origin. */
const batwing = (k: number): { bones: Poly; skin: Poly } => {
  const elbowP: V3 = [0.1 * k, 0.3 * k, -0.06 * k], tips: V3[] = [[0.34 * k, 0.5 * k, -0.14 * k], [0.42 * k, 0.2 * k, -0.22 * k], [0.36 * k, -0.1 * k, -0.27 * k], [0.2 * k, -0.3 * k, -0.26 * k]], o: V3 = [0.02 * k, 0, -0.04 * k], sheet: Poly[] = []; const tri = (a: V3, c: V3, d: V3): Poly => { const t = 0.006, off = (v: V3, s: number): V3 => [v[0], v[1], v[2] + s * t], p = [off(a, 1), off(c, 1), off(d, 1), off(a, -1), off(c, -1), off(d, -1)]; return { p: p.flat() as number[], f: [0, 1, 2, 3, 5, 4, 0, 3, 4, 0, 4, 1, 1, 4, 5, 1, 5, 2, 2, 5, 3, 2, 3, 0], g: [0, 1, 2, 2, 3, 3, 4, 4] }; };
  for (let i = 0; i + 1 < tips.length; i++) { const a = tips[i]!, c = tips[i + 1]!, m: V3 = [(a[0] + c[0]) * 0.43 + elbowP[0] * 0.14, (a[1] + c[1]) * 0.43 + elbowP[1] * 0.14, (a[2] + c[2]) * 0.43 + elbowP[2] * 0.14]; sheet.push(tri(elbowP, m, a), tri(elbowP, c, m)); } sheet.push(tri(elbowP, o, tips[3]!));
  return { bones: join(tube([o, [0.03 * k, 0.17 * k, -0.02 * k], elbowP], [0.034 * k, 0.03 * k, 0.028 * k], 5), ...tips.map((t) => tube([elbowP, [(elbowP[0] + t[0]) / 2 + 0.02 * k, (elbowP[1] + t[1]) / 2 + 0.025 * k, (elbowP[2] + t[2]) / 2], t], [0.02 * k, 0.015 * k, 0.003], 4)), xf(spike(0.1 * k, 0.018 * k), { p: elbowP, r: [-0.3, 0, -0.2] })), skin: join(...sheet) };
};
export const drakescale: Family = but(dyedAll(wyrmhide, DRAKE), {
  head: plus(dyed(wyrmhide.head!, DRAKE), (b) => { b.part('head', join(...[-1, 1].flatMap((s) => [0, 1, 2].map((i) => xf(leaf(0.05, 0.13 - i * 0.02, 0.012, 0.6), { r: [-1.2 - i * 0.25, s * (1.7 + i * 0.35), 0], p: [s * (0.17 + i * 0.006), 0.17 - i * 0.055, -0.05 - i * 0.05] })))), hide_(b.pal.metal)); }),
  shoulders: {
    home: 'ranger', tells: ['bulk'],
    build(b) {
      const p = { ...b.pal, ...DRAKE(b.pal) } as Palette, w = batwing(1.05), n = 8; b.both('pad', xf(join(...([[-0.08, 0.15, 0.18], [0.0, 0.15, 0.18], [0.07, 0.11, 0.135]] as const).map(([y, rx, rz], i) => teeth(n, { y, h: 0.06, tip: 0.045, rx, rz, out: 0.026, turn: i % 2 }))), { p: [0.05, 0.03, 0], r: [0, 0, -0.3] }), hide_(scales(n, p.main, p.metal), { v: 0.08, top: 0.2 })); b.both('pad', xf(loft([{ y: -0.13, rx: 0.13, rz: 0.16 }, { y: 0.02, rx: 0.13, rz: 0.16 }, { y: 0.1, rx: 0.04, rz: 0.05 }], { n: 8 }), { p: [0.05, 0.03, 0], r: [0, 0, -0.3] }), hide_(p.dark));
      b.both('pad', xf(w.bones, { p: [0.03, 0.07, -0.03] }), hide_(p.metal)); b.both('pad', xf(w.skin, { p: [0.03, 0.07, -0.03] }), { c: (f) => (f.g % 3 ? mix(p.main, '#d8542a', 0.3) : p.main), v: 0.08, glow: b.pal.lit ? 0.12 : 0 });
    },
  },
  // Nobody has found out what else to do with the tail.
  waist: plus(dyed(wyrmhide.waist!, DRAKE), (b) => {
    if (b.with.cloak) return;
    const p = { ...b.pal, ...DRAKE(b.pal) } as Palette, path: V3[] = [[0, 0.05, 0.0], [0, -0.03, -0.09], [0.015, -0.19, -0.15], [0.05, -0.37, -0.15], [0.11, -0.52, -0.1], [0.19, -0.6, -0.04], [0.27, -0.61, 0.0]];
    b.part('skirtB', tube(path, [0.075, 0.074, 0.062, 0.049, 0.036, 0.024, 0.01], 7), hide_((f) => ((f.g * 5) % 7 < 3 ? p.dark : p.metal), { v: 0.09, top: 0.2 }));
    b.part('skirtB', join(...[1, 2, 3, 4].map((i) => xf(spike(0.085 - i * 0.011, 0.022, 0, 4), { p: [path[i]![0], path[i]![1], path[i]![2] - 0.05 + i * 0.006], r: [-1.75 - i * 0.16, 0, 0] }))), ivory);
    b.part('skirtB', xf(leaf(0.1, 0.13, 0.016, 0.7), { p: [0.25, -0.61, -0.01], r: [0, 0, 1.45] }), hide_(p.metal));
  }, { asks: ['cloak'] }),
});

const cinder = (p: Palette): Partial<Palette> => ({ metal: '#3f393d', metalDark: '#221e22', trim: '#57494a', trimDark: '#2f272a', main: '#2f2427', dark: '#1a1416', gem: hot(p), lit: true, pale: '#ffd9a0' });
/** Cracks running over a plate that faces +z, as wide as `w`. */
const cracks = (w: number, h: number, seed: number, r = 0.011): Poly => { const rng = mulberry32(seed), lines: Poly[] = []; const go = (x: number, y: number, a: number, l: number, depth: number): void => { const pts: V3[] = [[x, y, -x * x * 1.7]]; for (let i = 0; i < 3; i++) { x += Math.sin(a) * l; y += Math.cos(a) * l; a += (rng() - 0.5) * 1.5; if (Math.abs(x) > w || Math.abs(y) > h) break; pts.push([x, y, -x * x * 1.7]); if (depth > 0 && rng() > 0.35) go(x, y, a + (rng() > 0.5 ? 1 : -1) * 1.1, l * 0.8, depth - 1); } if (pts.length > 1) lines.push(tube(pts, pts.map((_, i) => r * (1 - i * 0.2)), 4)); }; for (let i = 0; i < 4; i++) go((rng() - 0.5) * w * 0.5, (rng() - 0.5) * h * 0.4, i * 1.57 + rng(), Math.min(w, h) * 0.42, 1); return join(...lines); };
export const cinderplate: Family = but(dyedAll(kingsguard, cinder), {
  head: {
    home: 'warrior', hides: ['hair', 'crown', 'beard', 'face', 'brows'],
    build(b) {
      const p = { ...b.pal, ...cinder(b.pal) } as Palette; b.part('head', loft([{ y: -0.05, rx: 0.18, rz: 0.19, z: 0.004, sq: 0.25 }, { y: 0.02, rx: 0.195, rz: 0.208, z: 0.006, sq: 0.3 }, { y: 0.28, rx: 0.19, rz: 0.202, z: 0, sq: 0.3 }, { y: 0.37, rx: 0.14, rz: 0.15, z: -0.006, sq: 0.25 }, { y: 0.385, rx: 0.1, rz: 0.11, z: -0.006 }], { n: 10 }), steel(p, true));
      // The visor is a furnace door. It is not locked.
      b.part('head', warp(dome([[-0.115, -0.11], [0.115, -0.11], [0.12, 0.09], [0.06, 0.13], [-0.06, 0.13], [-0.12, 0.09]], [{ s: 1, z: 0 }, { s: 0.96, z: 0.014 }], 0.01), (x, y, z) => [x, y + 0.115, z + 0.2 - x * x * 2.0]), ember_(b.pal)); b.part('head', join(...[-0.09, -0.045, 0, 0.045, 0.09].map((x) => xf(block(0.018, 0.25, 0.02, { bev: 0.005 }), { p: [x, 0.115, 0.224 - x * x * 2.0], r: [0, x * 3, 0] })), ...[0.0, 0.235].map((y) => warp(block(0.27, 0.034, 0.03, { bev: 0.008 }), (x, q, z) => [x, q + y, z + 0.216 - x * x * 2.0]))), steel(p));
      // Two chimneys.
      for (const s of [-1, 1]) { b.part('head', xf(loft([{ y: -0.05, r: 0.05 }, { y: 0.19, r: 0.042 }, { y: 0.2, r: 0.056 }, { y: 0.235, r: 0.056 }], { n: 7 }), { p: [s * 0.125, 0.33, -0.09], r: [-0.18, 0, -s * 0.2] }), steel(p)); b.part('head', xf(join(loft([{ y: 0, r: 0.04 }, { y: 0.004, r: 0.04 }], { n: 7 }), tongues([[0, 0, 0], [0.012, 0, 0.012]], 0.12, 0.034, s + 4)), { p: [s * 0.17, 0.56, -0.13], r: [-0.18, 0, -s * 0.2] }), ember_(b.pal)); }
    },
  },
  shoulders: {
    home: 'warrior', tells: ['bulk'],
    build(b) {
      const p = { ...b.pal, ...cinder(b.pal) } as Palette, at = { p: [0.07, 0.05, -0.01] as V3, r: [0, 0, -0.2] as V3 }; b.both('pad', xf(loft([{ y: -0.14, rx: 0.165, rz: 0.195, sq: 0.3 }, { y: 0.0, rx: 0.185, rz: 0.215, sq: 0.3 }, { y: 0.1, rx: 0.12, rz: 0.145 }, { y: 0.13, rx: 0.04, rz: 0.05 }], { n: 9 }), at), ember_(b.pal));
      // What the plate broke into. It has not gone far.
      b.both('pad', xf(join(...([[0.13, 0.08, 0.1, 0.12, 0], [0.15, 0.06, -0.09, 0.13, 1], [0.02, 0.13, 0.12, 0.1, 2], [0.03, 0.14, -0.06, 0.12, 3], [0.18, -0.06, 0.12, 0.1, 4], [0.2, -0.07, -0.02, 0.105, 5], [0.17, -0.07, -0.15, 0.1, 6], [0.06, -0.05, 0.19, 0.095, 7], [0.05, -0.05, -0.2, 0.1, 8], [0.12, 0.17, 0.02, 0.085, 9]] as const).map(([x, y, z, r, i]) => xf(rock(mulberry32(60 + i), r, { detail: 0, cuts: 5, rough: 0.12, depth: 0.55, squash: [1, 0.9, 1] }), { p: [x, y, z] }))), at), steel(p)); b.both('pad', xf(join(spike(0.17, 0.05, 0.04, 4), xf(spike(0.13, 0.04, 0.05, 4), { p: [0.02, -0.02, 0.1], r: [0.35, 0, -0.1] }), xf(spike(0.14, 0.04, 0.05, 4), { p: [0.02, -0.02, -0.11], r: [-0.35, 0, -0.1] })), { p: [0.17, 0.18, 0], r: [0, 0, -0.35] }), steel(p, true));
    },
  },
  chest: {
    home: 'warrior', hides: ['torso', 'sleeves', 'forearms'],
    build(b) {
      const p = { ...b.pal, ...cinder(b.pal) } as Palette; hauberk(b, { low: 0.16, g: 0.012, sleeve: 1.05, paint: { c: '#241f23', v: 0.1 } }); mailSleeves(b, cloth_('#241c1f'), cloth_('#241c1f'), 0.004); b.part('spine', join(...[0, 1, 2].map((i) => loft([{ y: -0.045 + i * 0.062, rx: 0.26, rz: 0.208, sq: 0.24 }, { y: 0.02 + i * 0.062, rx: 0.25, rz: 0.2, sq: 0.24 }], { n: 12 }))), steel(p, true)); b.part('chest', cuirass(b, 0.05, { keel: 0.05, wide: 0.028 }), steel(p)); b.part('chest', chestBand(b, -0.12, 0.05, 0.058, { wide: 0.028 }), ember_(b.pal));
      b.part('chest', xf(cracks(0.2, 0.15, 3), { p: [0, 0.16, 0.292], r: [-0.06, 0, 0] }), fire(b.pal)); b.part('chest', xf(cracks(0.22, 0.15, 8), { p: [0, 0.17, -0.258], r: [0.03, Math.PI, 0] }), fire(b.pal)); b.part('chest', xf(rock(mulberry32(5), 0.05, { detail: 0, cuts: 2 }), { p: [0, 0.16, 0.3] }), ember_(b.pal)); b.part('chest', gorget(b, 0.09, 0.055, { back: 0.25 }), steel(p, true)); b.part('chest', collar(b.home, [{ y: 0.0, g: 0.07 }, { y: 0.03, g: 0.075 }], { n: 10 }), fire(b.pal, 0.8));
    },
  },
  wrists: { home: 'warrior', build(b) { const p = { ...b.pal, ...cinder(b.pal) } as Palette, r = b.home.fore; b.both('fore', vambrace(b, 0.022, { flare: 0.02, n: 7 }), steel(p)); b.both('fore', elbow(0.085), steel(p, true)); b.both('fore', cuff([{ y: -0.15, r: r + 0.03 }, { y: -0.128, r: r + 0.033 }], { n: 7 }), fire(b.pal)); b.both('fore', xf(cracks(0.05, 0.07, 12, 0.008), { p: [0, -0.09, r + 0.05] }), fire(b.pal)); b.both('fore', join(xf(spike(0.11, 0.03, 0.02, 4), { p: [r + 0.03, -0.04, 0], r: [0, 0, -0.9] })), steel(p, true)); } },
  legs: plus(dyed(kingsguard.legs!, cinder), (b) => { b.both('leg', xf(cracks(0.07, 0.09, 17, 0.009), { p: [0.02, -0.15, 0.152], r: [-0.05, 0, 0] }), fire(b.pal)); }),
  feet: { home: 'warrior', hides: ['feet'], build(b) { const p = { ...b.pal, ...cinder(b.pal) } as Palette; kingsguard.feet!.build(Object.create(b, { pal: { value: p } }) as typeof b); b.both('shin', xf(cracks(0.05, 0.09, 23, 0.009), { p: [0, -0.2, b.home.shin + 0.052] }), fire(b.pal)); b.both('shin', greave(b, 0.01, { top: -0.24 }), ember_(b.pal)); } },
});

// ── The Wyrmspine ───────────────────────────────────────────────────────────────

const IVORY = '#e4d8b8', ivory: Paint = { c: (f) => (f.y > 0.35 ? '#f3ead0' : IVORY), v: 0.06, top: 0.2 }, bone: Paint = { c: IVORY, v: 0.07, top: 0.2 };
const white = (p: Palette): Partial<Palette> => ({ main: mix(p.main, '#dfe3e6', 0.6), dark: mix(p.dark, '#8794a6', 0.55), pale: '#f6f3e6', alt: mix(p.alt, '#5d6c84', 0.4), trim: mix(p.trim, IVORY, 0.4), trimDark: '#9a8a68' });
export const wyrmspeaker: Family = but(dyedAll(astral, white), {
  head: { home: 'mage', hides: [], build(b) { b.part('head', loft([{ y: 0.245, rx: 0.174, rz: 0.188, z: -0.008, tz: 0.12 }, { y: 0.288, rx: 0.178, rz: 0.192, z: -0.008, tz: 0.12 }], { n: 13 }), bone); /* Teeth, largest in front. */ b.part('head', join(...Array.from({ length: 11 }, (_, i) => { const a = (i - 5) * 0.42, l = 0.24 - Math.abs(i - 5) * 0.026; return xf(horn([[0, 0, 0], [0, l * 0.5, 0.034], [0, l, 0.0]], 0.031, 5), { r: [-0.1, a, 0], p: [Math.sin(a) * 0.176, 0.27 + Math.cos(a) * 0.022, Math.cos(a) * 0.188 - 0.008] }); })), ivory); b.part('head', xf(jewel(0.032, 1.3), { p: [0, 0.282, 0.206] }), gem_(b.pal, 1)); } },
  shoulders: {
    home: 'mage', tells: ['bulk'], asks: ['hooded'],
    build(b) {
      const p = { ...b.pal, ...white(b.pal) } as Palette, sag = (q: Poly): Poly => warp(q, (x, y, z) => [x, y - (z < 0 ? z * z * 1.3 : -z * z * 0.6), z]); for (const [i, [y, rx, rz]] of ([[0.07, 0.33, 0.25], [0.135, 0.302, 0.23], [0.2, 0.26, 0.202], [0.26, 0.19, 0.162]] as const).entries()) b.part('chest', sag(teeth(15 - i * 2, { y, h: 0.055, tip: 0.04, rx, rz, out: 0.034, turn: i % 2, sq: 0 })), { c: scales(15 - i * 2, p.main, '#c3ccd6'), v: 0.05, top: 0.2 }); b.part('chest', sag(loft([{ y: 0.03, rx: 0.33, rz: 0.248 }, { y: 0.2, rx: 0.262, rz: 0.202 }, { y: 0.32, rx: 0.128, rz: 0.12 }], { n: 12 })), cloth_(p.dark));
      // Wing bones hold the collar up; the skin between them is still on.
      const rib = (s: number, i: number): V3[] => { const a = 0.95 + i * 0.52; return [[s * Math.sin(a) * 0.15, 0.27, Math.cos(a) * 0.14], [s * Math.sin(a) * 0.27, 0.4 + i * 0.03, Math.cos(a) * 0.25 - 0.03], [s * Math.sin(a) * (0.33 + i * 0.02), 0.58 + i * 0.05, Math.cos(a) * 0.3 - 0.07 - i * 0.02]]; }; for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.part('chest', tube(rib(s, i), [0.024, 0.02, 0.004], 5), bone); if (!b.with.hooded) { const web: Poly[] = []; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const r = rib(s, i), q = rib(s, i + 1); web.push(fin([r[0]!, r[1]!, [r[2]![0] * 0.97, r[2]![1] - 0.05, r[2]![2]]], [q[0]!, q[1]!, [q[2]![0] * 0.97, q[2]![1] - 0.05, q[2]![2]]], 0.005, 0.005)); } b.part('chest', join(...web), cloth_((f) => (f.y > 0.45 ? p.main : p.alt), { glow: b.pal.lit ? 0.1 : 0 })); } b.part('chest', xf(plaque(0.05, 0.06, 0.03), { p: [0, 0.19, 0.24], r: [-0.4, 0, 0] }), bone); b.part('chest', xf(jewel(0.028, 1.2), { p: [0, 0.2, 0.272] }), gem_(b.pal, 1));
    },
  },
  chest: { home: 'mage', hides: ['torso', 'sleeves', 'forearms'], build(b) { const p = { ...b.pal, ...white(b.pal) } as Palette, f = b.home, [wx, wz] = f.waist, [x, z] = f.chest, n = 12; bodice(b, 0.014, cloth_(p.dark), cloth_(p.dark)); sleeves(b, cloth_(p.main), cloth_(p.alt), 0.01); const row = (bn: 'spine' | 'chest', y: number, rx: number, rz: number, t: number) => b.part(bn, teeth(n, { y, h: 0.045, tip: 0.034, rx: rx + 0.018, rz: rz + 0.018, out: 0.012, turn: t, z: bn === 'chest' ? 0.012 : 0 }), { c: scales(n, p.main, '#c3ccd6'), v: 0.05, top: 0.2 }); row('spine', 0.02, wx, wz, 0); row('spine', 0.085, wx * 1.05, wz * 1.04, 1); row('spine', 0.15, wx * 1.12, wz * 1.08, 0); row('chest', 0.03, x * 0.9, z * 0.95, 1); row('chest', 0.09, x * 0.99, z * 1.02, 0); row('chest', 0.15, x, z * 1.03, 1); row('chest', 0.21, x * 0.93, z * 0.95, 0); b.part('chest', join(...[-1, 1].flatMap((s) => [0.16, 0.08, 0.0].map((y) => xf(horn([[0.02, y, z + 0.05], [0.09, y + 0.02, z + 0.036], [0.17, y - 0.015, z - 0.04]], 0.018, 5), { s: [s, 1, 1] })))), bone); } },
  waist: plus(dyed(astral.waist!, white), (b) => { const w = chain([b.bone('sash0')], [0.6]); b.part('sash0', join(...[0, 1, 2, 3].map((i) => xf(horn([[0, 0, 0], [0.01, -0.04, 0], [0, -0.09, 0.01]], 0.015, 4), { p: [0.02 + (i % 2) * 0.03, -0.06 - i * 0.06, 0.03] }))), ivory, w); }),
});

const hunter = (p: Palette): Partial<Palette> => ({ main: mix(p.main, '#4a4238', 0.35), dark: mix(p.dark, '#231f1c', 0.35), pale: IVORY, metal: mix(p.metal, '#6b6152', 0.3) });
/** A dragon's skull, jaw and all, worn as a hood. Faces +z. */
const skullOf = (k: number): { bone: Poly; dark: Poly } => ({ bone: xf(join(loft([{ y: 0.0, rx: 0.19, rz: 0.2, z: -0.02 }, { y: 0.09, rx: 0.2, rz: 0.24, z: 0.02 }, { y: 0.17, rx: 0.15, rz: 0.2, z: 0.0 }, { y: 0.21, rx: 0.06, rz: 0.09, z: -0.03 }], { n: 9 }), xf(loft([{ y: 0, rx: 0.15, rz: 0.07 }, { y: 0.12, rx: 0.12, rz: 0.06, z: 0.0 }, { y: 0.21, rx: 0.075, rz: 0.042, z: 0.006 }, { y: 0.25, rx: 0.04, rz: 0.02, z: 0.002 }], { n: 7 }), { r: [Math.PI / 2 + 0.12, 0, 0], p: [0, 0.075, 0.18] }), ...[-1, 1].flatMap((s) => [horn([[s * 0.12, 0.15, 0.0], [s * 0.19, 0.24, -0.1], [s * 0.2, 0.31, -0.24], [s * 0.15, 0.42, -0.34]], 0.045, 6), horn([[s * 0.17, 0.06, -0.02], [s * 0.25, 0.08, -0.1], [s * 0.27, 0.14, -0.19]], 0.03, 5), xf(tube([[0.17, 0.0, 0.06], [0.15, -0.02, 0.2], [0.09, 0.0, 0.34]], [0.022, 0.02, 0.01], 4), { s: [s, 1, 1] })]), ...[-1, 1].flatMap((s) => [0.24, 0.29, 0.34, 0.385].map((z, i) => xf(horn([[0, 0, 0], [0, -0.03, 0.004], [0, -0.06 + i * 0.006, -0.004]], 0.013, 4), { p: [s * (0.115 - i * 0.018), 0.045 - i * 0.004, z] })))), { s: k }), dark: xf(join(...[-1, 1].flatMap((s) => [xf(dome([[-0.03, -0.012], [0.035, -0.02], [0.03, 0.022], [-0.02, 0.026]], [{ s: 1, z: 0 }, { s: 0.7, z: 0.006 }], 0.004), { r: [0, s * 0.95, 0], p: [s * 0.142, 0.1, 0.17], s: [s, 1, 1] }), xf(block(0.016, 0.03, 0.02), { p: [s * 0.03, 0.088, 0.415], r: [0.4, 0, 0] })])), { s: k }) });
export const wyrmstalker: Family = but(dyedAll(wyrmhide, hunter), {
  head: { home: 'ranger', hides: ['hair', 'crown', 'brows'], tells: ['hooded'], build(b) { const p = { ...b.pal, ...hunter(b.pal) } as Palette, sk = skullOf(0.96); b.part('head', xf(sk.bone, { p: [0, 0.215, -0.02] }), { c: (f) => ((f.g * 3) % 11 < 2 ? '#c6b78f' : IVORY), v: 0.07, top: 0.22 }); b.part('head', xf(sk.dark, { p: [0, 0.215, -0.02] }), b.pal.lit ? { c: b.pal.gem, glow: 0.9, line: 0 } : { c: '#2a2320', line: 0, v: 0 }); b.part('head', loft([{ y: -0.05, rx: 0.17, rz: 0.165, z: -0.03, open: 0.85 }, { y: 0.1, rx: 0.176, rz: 0.19, z: -0.012, open: 0.85 }, { y: 0.24, rx: 0.174, rz: 0.19, z: -0.01, open: 0.7 }], { n: 10, arc: [0.8, Math.PI * 2 - 0.8], thick: 0.02 }), hide_(p.main)); } },
  // The feet of the last two, still holding on.
  shoulders: {
    home: 'ranger', tells: ['bulk'],
    build(b) {
      const p = { ...b.pal, ...hunter(b.pal) } as Palette, at = { p: [0.045, 0.02, 0] as V3, r: [0, 0, -0.26] as V3 };
      b.both('pad', xf(loft([{ y: -0.13, rx: 0.135, rz: 0.165 }, { y: -0.02, rx: 0.148, rz: 0.178 }, { y: 0.07, rx: 0.11, rz: 0.13 }, { y: 0.1, rx: 0.045, rz: 0.055 }], { n: 9 }), at), hide_(p.main));
      const toes = [-0.62, 0, 0.62], toe = (a: number): V3[] => [[a * 0.05, 0.1, -0.15], [a * 0.12, 0.17, -0.05], [a * 0.19, 0.155, 0.075], [a * 0.22, 0.09, 0.15]];
      b.both('pad', xf(join(tube([[0, -0.04, -0.2], [0, 0.07, -0.17], [0, 0.13, -0.08]], [0.045, 0.06, 0.066], 7), ...toes.map((a) => tube(toe(a), [0.05, 0.045, 0.041, 0.032], 6))), at), { c: (f) => ((f.g * 5) % 7 < 3 ? p.dark : p.metal), v: 0.1, top: 0.24 });
      b.both('pad', xf(join(...toes.map((a) => horn([[a * 0.22, 0.1, 0.145], [a * 0.235, 0.06, 0.215], [a * 0.21, -0.03, 0.24], [a * 0.17, -0.09, 0.215]], 0.034, 5)), horn([[0, -0.03, -0.2], [0, -0.1, -0.235], [0, -0.17, -0.2]], 0.03, 5)), at), ivory);
      b.both('pad', xf(join(...toes.map((a) => xf(jewel(0.014, 1), { p: [a * 0.17, 0.2, 0.02] }))), at), gem_(b.pal, 0.9));
    },
  },
  chest: plus(dyed(wyrmhide.chest!, hunter), (b) => {
    const z = b.home.chest[1];
    b.part('chest', tube([-1.25, -0.8, -0.4, 0, 0.4, 0.8, 1.25].map((a): V3 => [Math.sin(a) * 0.135, 0.255 - Math.cos(a) * 0.085, z + 0.012 + Math.cos(a) * 0.05]), [0.009], 4), hide_('#4a3524')); b.part('chest', join(...[-1.0, -0.62, -0.3, 0, 0.3, 0.62, 1.0].map((a, i) => xf(horn([[0, 0, 0], [0.004, -0.04 - (i % 2) * 0.02, 0.014], [0, -0.075 - (i % 2) * 0.03, 0.006]], 0.017, 4), { p: [Math.sin(a) * 0.135, 0.255 - Math.cos(a) * 0.085, z + 0.018 + Math.cos(a) * 0.05] }))), ivory);
    if (!b.with.cloak) b.part('chest', join(...[-1, 1].flatMap((s) => [0.2, 0.09].map((y, i) => horn([[s * 0.05, y, -z], [s * 0.1, y + 0.05, -z - 0.09], [s * (0.13 - i * 0.02), y + 0.15 - i * 0.02, -z - 0.15 + i * 0.02]], 0.03, 5)))), ivory);
  }),
  waist: plus(dyed(wyrmhide.waist!, hunter), (b) => { b.part('hips', join(...[-1.9, -1.2, 1.2, 1.9, 2.7, 3.6].map((a) => xf(horn([[0, 0.05, 0], [0.012, 0.0, 0.035], [0.0, -0.07, 0.03]], 0.02, 5), { r: [0, a, 0], p: [Math.sin(a) * 0.212, 0.09, Math.cos(a) * 0.182] }))), ivory); }),
});

const silver = (p: Palette): Partial<Palette> => ({ metal: mix(p.metal, '#a4adbb', 0.45), metalDark: mix(p.metalDark, '#566074', 0.4), trim: '#d9cfb2', trimDark: '#a3946f', pale: '#f3ead0' });
export const wyrmbane: Family = but(dyedAll(kingsguard, silver), {
  head: plus(dyed(kingsguard.head!, silver), (b) => { for (const s of [-1, 1]) b.part('head', xf(horn([[0.17, 0.05, 0.06], [0.21, -0.04, 0.12], [0.17, -0.12, 0.2], [0.09, -0.13, 0.25]], 0.032, 5), { s: [s, 1, 1] }), bone); b.part('head', join(...[0, 1, 2, 3].map((i) => xf(spike(0.13 - i * 0.016, 0.028, 0, 4), { r: [-0.55 - i * 0.42, 0, 0], p: [0, 0.43 - i * i * 0.022, -0.03 - i * 0.065] }))), bone); }),
  shoulders: {
    home: 'warrior', tells: ['bulk'],
    build(b) {
      const p = { ...b.pal, ...silver(b.pal) } as Palette, at = { p: [0.055, 0.03, -0.01] as V3, r: [0, 0, -0.2] as V3 }; b.both('pad', xf(loft([{ y: -0.15, rx: 0.17, rz: 0.2, sq: 0.35 }, { y: -0.02, rx: 0.18, rz: 0.21, sq: 0.35 }, { y: 0.07, rx: 0.13, rz: 0.15, sq: 0.3 }, { y: 0.1, rx: 0.05, rz: 0.06 }], { n: 9 }), at), steel(p));
      // Two jaws on each shoulder, open outwards. What is in the throat is his business.
      const jaw = (up: boolean): Poly => { const s = up ? 1 : -1, lip: V3[] = [-1.2, -0.6, 0, 0.6, 1.2].map((a): V3 => [0.13 + Math.cos(a) * 0.17, s * (0.055 + Math.cos(a) * 0.055), Math.sin(a) * 0.21]); return join(warp(loft([{ y: 0, rx: 0.17, rz: 0.2 }, { y: 0.045, rx: 0.15, rz: 0.17 }, { y: 0.075, rx: 0.06, rz: 0.08 }], { n: 9 }), (x, y, z) => [x + 0.13, s * (y + 0.05 + Math.max(0, x) * 0.32), z]), tube(lip, [0.02, 0.026, 0.03, 0.026, 0.02], 5), ...[-1.05, -0.65, -0.22, 0.22, 0.65, 1.05].map((a) => xf(spike(up ? 0.09 : 0.075, 0.022, 0, 4), { r: [up ? Math.PI : 0, 0, 0], p: [0.13 + Math.cos(a) * 0.17, s * (0.06 + Math.cos(a) * 0.055), Math.sin(a) * 0.2] }))); }; b.both('pad', xf(join(jaw(true), xf(jaw(false), { p: [-0.015, 0.0, 0], s: [0.92, 1, 0.92] })), { p: [0.05, 0.07, -0.01], r: [0, 0, 0.12] }), bone); b.both('pad', xf(rock(mulberry32(3), 0.075, { detail: 1, cuts: 0, rough: 0.05, squash: [1.1, 0.7, 1.4] }), { p: [0.17, 0.085, -0.01] }), gem_(b.pal, 1)); b.both('pad', join(...[0.08, -0.03, -0.14].map((z, i) => xf(horn([[0, 0, 0], [0.02, 0.1, -0.02], [-0.02, 0.21 - i * 0.02, -0.06]], 0.03, 5), { p: [0.1, 0.18, z] }))), bone);
    },
  },
  chest: plus(dyed(kingsguard.chest!, silver), (b) => { for (const s of [-1, 1]) b.part('chest', join(...[0.24, 0.15, 0.06].map((y, i) => xf(horn([[0.075, y + 0.01, 0.298], [0.19, y + 0.035, 0.262], [0.31, y + 0.01, 0.15], [0.34 - i * 0.01, y - 0.05, 0.02]], 0.024, 5), { s: [s, 1, 1] }))), bone); }),
  waist: plus(dyed(kingsguard.waist!, silver), (b) => { b.part('hips', join(...[-1, 1].map((s) => xf(horn([[0.27, 0.09, 0.02], [0.23, 0.11, 0.16], [0.13, 0.1, 0.24]], 0.026, 5), { s: [s, 1, 1] }))), bone); }),
  wrists: plus(dyed(kingsguard.wrists!, silver), (b) => { const r = b.home.fore + 0.03; b.both('fore', join(...[0, 1, 2].map((i) => xf(spike(0.1 - i * 0.012, 0.022, 0.02, 4), { r: [0, 0, -1.0], p: [r, -0.06 - i * 0.055, 0.02] }))), bone); }),
});
