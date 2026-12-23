import { PAL } from '../../../materials/palette.ts';
import { boot, fist } from '../../parts.ts';
import { bellyForm, block, chestForm, cuff, hipsForm, join, limbForm, loft, mulberry32, neckForm, rock, tube, tuft, warp, xf, type Paint, type V3 } from '../kit.ts';
import { mix } from '../palettes.ts';
import type { Region, Tailor } from '../types.ts';
import type { Person } from './person.ts';

/** A person in shirt and breeches, one region at a time, so that whatever is covered is not drawn. */

const flesh = (c: string, glow = 0): Paint => ({ c, v: 0.03, glow });

/** Skull, face and ears. Lit a little from within: hats and hoods shade it all day. */
export function face(b: Tailor, p: Person): void {
  const skin = flesh(p.skin, 0.2), w = p.jaw, red = flesh(mix(p.skin, '#a34a35', 0.22), 0.2);
  b.part('head', warp(loft([
    { y: -0.012, rx: 0.062 * w, rz: 0.06, z: 0.052 }, { y: 0.035, rx: 0.098 * w, rz: 0.112, z: 0.03 }, { y: 0.1, rx: 0.136 * w, rz: 0.146, z: 0.016 }, { y: 0.17, rx: 0.149, rz: 0.156, z: 0.008 },
    { y: 0.26, rx: 0.147, rz: 0.157, z: 0 }, { y: 0.325, rx: 0.112, rz: 0.125, z: -0.008 }, { y: 0.355, rx: 0.05, rz: 0.06, z: -0.012 },
  ], { n: 10 }), (x, y, z) => [x, y, z > 0.09 && y > 0.14 && y < 0.24 ? z - 0.012 : z]), skin);
  b.part('head', xf(block(0.05, 0.088, 0.062, { tx: 0.48, tz: 0.42, bev: 0 }), { p: [0, 0.158, 0.163] }), { ...skin, line: 0.5 });
  b.part('head', xf(block(0.062 * w, 0.016, 0.014, { tx: 0.8 }), { p: [0, 0.075, 0.154], r: [-0.12, 0, 0] }), { ...red, line: 0, v: 0 });
  for (const s of [-1, 1]) {
    b.part('head', xf(block(0.046, 0.036, 0.014, { tx: 0.86 }), { p: [s * 0.064, 0.192, 0.147], r: [0, s * 0.35, 0] }), { c: p.eyes, v: 0, line: 0, top: 0 });
    b.part('head', xf(block(0.026, 0.066, 0.046, { bev: 0.01, tz: 1.15 }), { p: [s * 0.152, 0.165, -0.008], r: [0, s * -0.3, s * -0.08] }), flesh(p.skin, 0.1));
    b.fine(() => b.part('head', xf(block(0.018, 0.013, 0.004), { p: [s * 0.058, 0.2, 0.1565], r: [0, s * 0.35, 0] }), { c: PAL.cream, v: 0, line: 0, glow: 0.4 }));
  }
}

/** A helmet sits right on them. */
function brows(b: Tailor, p: Person): void {
  for (const s of [-1, 1]) b.part('head', xf(block(0.074, 0.021, 0.026, { tx: 0.9 }), { p: [s * 0.067, 0.231, 0.147], r: [0, s * 0.35, s * (p.jaw < 0.95 ? 0.24 : 0.12)] }), { c: mix(p.hair, '#2a1d1a', 0.25), line: 0 });
}

/** Hair that a hat would hide. */
export function crown(b: Tailor, p: Person): void {
  const hair: Paint = { c: p.hair, v: 0.09, top: 0.16 };
  switch (p.cut) {
    case 'bald': return;
    case 'knot':
      b.part('head', loft([{ y: 0.29, rx: 0.075, rz: 0.15, z: -0.03 }, { y: 0.36, rx: 0.07, rz: 0.13, z: -0.04 }, { y: 0.4, rx: 0.035, rz: 0.08, z: -0.05 }], { n: 7 }), hair);
      b.part('head', join(xf(rock(mulberry32(4), 0.06, { detail: 1, cuts: 0, rough: 0.1 }), { p: [0, 0.43, -0.1] }), tube([[0, 0.44, -0.1], [0.01, 0.47, -0.2], [0, 0.36, -0.27]], [0.045, 0.05, 0.008], 5, 0.7)), hair);
      b.part('head', loft([{ y: 0.385, r: 0.046, z: -0.09 }, { y: 0.41, r: 0.046, z: -0.095 }], { n: 6 }), { c: PAL.leather });
      return;
    case 'curls': {
      const rng = mulberry32(11);
      b.part('head', join(...Array.from({ length: 11 }, (_, i) => { const a = i * 2.4, r = 0.06 + 0.075 * Math.sqrt(i / 11); return xf(rock(mulberry32(i + 3), 0.062 + rng() * 0.018, { detail: 0, cuts: 0, rough: 0.06 }), { p: [Math.sin(a) * r, 0.335 - r * 0.32, Math.cos(a) * r * 1.05 - 0.02] }); })), hair);
      return;
    }
    case 'swept': case 'tail': case 'braid':
      // Combed back from a high forehead: ridges run front to back.
      b.part('head', warp(loft([{ y: 0.245, rx: 0.161, rz: 0.158, z: -0.02 }, { y: 0.31, rx: 0.146, rz: 0.166, z: -0.012 }, { y: 0.365, rx: 0.1, rz: 0.13, z: -0.02 }, { y: 0.392, rx: 0.045, rz: 0.07, z: -0.035 }], { n: 10 }), (x, y, z) => [x, y + (z > 0.06 ? (z - 0.06) * 0.42 : 0) + Math.abs(Math.sin(x * 34)) * 0.008, z]), hair);
      return;
    case 'long': case 'bob':
      // Parted: falls to both sides of the forehead.
      for (const s of [-1, 1]) b.part('head', warp(loft([{ y: 0.2, rx: 0.088, rz: 0.15, x: s * 0.086, z: -0.018 }, { y: 0.3, rx: 0.084, rz: 0.166, x: s * 0.07, z: -0.01 }, { y: 0.368, rx: 0.052, rz: 0.12, x: s * 0.046, z: -0.02 }, { y: 0.392, rx: 0.018, rz: 0.06, x: s * 0.02, z: -0.03 }], { n: 7 }), (x, y, z) => [x, y + (z > 0.09 ? Math.max(0, 0.05 - Math.abs(x) * 0.42) * 1.1 : 0), z]), hair);
      return;
    default: {
      // Short, and slept on.
      const rng = mulberry32(9);
      b.part('head', warp(loft([{ y: 0.24, rx: 0.156, rz: 0.158, z: -0.014 }, { y: 0.31, rx: 0.143, rz: 0.156, z: -0.01 }, { y: 0.362, rx: 0.095, rz: 0.112, z: -0.012 }, { y: 0.38, rx: 0.03, rz: 0.04, z: -0.012 }], { n: 9 }), (x, y, z) => [x, y + (z > 0.08 ? 0.034 : 0), z]), hair);
      b.part('head', join(...[-1, 0, 1].flatMap((i) => [0.085, 0.0, -0.09].map((z, k) => { const x = i * (k === 0 ? 0.072 : 0.08) + (k % 2) * 0.03; return xf(tuft(0.105 + rng() * 0.025, 0.04, 0.15), { r: [1.02 - k * 0.5, i * 0.35 + (rng() - 0.5) * 0.5, -i * 0.16], p: [x, 0.352 - x * x * 5 - z * z * 2.4, z] }); }))), hair);
    }
  }
}

/** The rest of the hair: sides, nape, tails. */
export function locks(b: Tailor, p: Person): void {
  const hair: Paint = { c: p.hair, v: 0.09 }, tie: Paint = { c: PAL.leather, line: 0.6 };
  if (p.cut === 'bald') return;
  const cap = (low: number, w = 0, back = 0): void => b.part('head', loft([{ y: low, rx: 0.1 + w * 0.7, rz: 0.055 + back * 0.6, z: -0.092 }, { y: Math.max(low + 0.04, 0.12), rx: 0.15 + w, rz: 0.1 + back, z: -0.068 }, { y: 0.27, rx: 0.159 + w * 0.7, rz: 0.136 + back, z: -0.04 }, { y: 0.335, rx: 0.13, rz: 0.13, z: -0.03 }], { n: 9 }), hair);
  /** Cut round the ear, or combed behind it. */
  const nape = (low: number, w = 0): void => b.part('head', loft([{ y: low, rx: 0.085 + w, rz: 0.04 + w, z: -0.1 }, { y: 0.13, rx: 0.13 + w, rz: 0.07 + w, z: -0.1 }, { y: 0.2, rx: 0.15 + w * 0.6, rz: 0.082 + w, z: -0.094 }, { y: 0.245, rx: 0.157, rz: 0.128, z: -0.046 }, { y: 0.335, rx: 0.13, rz: 0.13, z: -0.03 }], { n: 10 }), hair);
  const burns = (len: number, r = 1): void => { for (const s of [-1, 1]) b.part('head', xf(loft([{ y: -len, r: 0.012, z: 0.02 }, { y: -len * 0.35, rx: 0.026 * r, rz: 0.05 * r }, { y: 0.09, rx: 0.03 * r, rz: 0.06 * r }], { n: 5 }), { p: [s * 0.146, 0.2, 0.034] }), hair); };
  switch (p.cut) {
    case 'crop': nape(0.075); burns(0.05, 0.62); return;
    case 'curls': {
      cap(0.04, 0.006, 0.01);
      b.part('head', join(...Array.from({ length: 9 }, (_, i) => { const a = 1.5 + (i / 8) * 3.28; return xf(rock(mulberry32(i + 31), 0.058, { detail: 0, cuts: 0, rough: 0.08 }), { p: [Math.sin(a) * 0.15, 0.12 + (i % 2) * 0.08, Math.cos(a) * 0.145 - 0.012] }); })), hair);
      return;
    }
    case 'knot':
      // Shaved at the sides: only a shadow of hair there.
      b.part('head', loft([{ y: 0.1, rx: 0.13, rz: 0.08, z: -0.072 }, { y: 0.28, rx: 0.151, rz: 0.12, z: -0.042 }], { n: 9 }), { c: mix(p.skin, p.hair, 0.45), v: 0.03, line: 0 });
      return;
    case 'swept': nape(-0.015, 0.012); burns(0.075, 0.7); return;
    case 'tail':
      nape(0.09); burns(0.055, 0.62);
      b.part('head', join(tube([[0, 0.25, -0.17], [0, 0.26, -0.25], [0.01, 0.1, -0.29], [0.015, -0.1, -0.26], [0.0, -0.22, -0.25]], [0.036, 0.058, 0.056, 0.038, 0.004], 6, 0.8)), hair);
      b.part('head', xf(loft([{ y: -0.016, r: 0.046 }, { y: 0.016, r: 0.046 }], { n: 6 }), { r: [1.2, 0, 0], p: [0, 0.257, -0.205] }), tie);
      return;
    case 'braid': {
      nape(0.05, 0.006); burns(0.07, 0.7);
      const path: V3[] = [[0, 0.1, -0.175], [0.004, 0.025, -0.225], [-0.004, -0.055, -0.255], [0.004, -0.135, -0.268], [0, -0.21, -0.27]];
      b.part('head', join(...path.map((q, i) => xf(rock(mulberry32(i + 7), 0.056 - i * 0.005, { detail: 0, cuts: 0, squash: [1.05, 1.1, 0.8] }), { p: q })), xf(loft([{ y: -0.09, r: 0.004 }, { y: 0, r: 0.028 }], { n: 5 }), { p: [0, -0.265, -0.268] })), hair);
      b.part('head', xf(loft([{ y: -0.015, r: 0.032 }, { y: 0.015, r: 0.032 }], { n: 6 }), { p: [0, -0.255, -0.268] }), tie);
      return;
    }
    case 'bob':
      cap(-0.03, 0.014, 0.018);
      for (const s of [-1, 1]) b.part('head', xf(loft([{ y: -0.15, rx: 0.028, rz: 0.062, z: 0.012, tz: 0.2 }, { y: 0.0, rx: 0.042, rz: 0.075 }, { y: 0.13, rx: 0.036, rz: 0.075 }], { n: 6 }), { p: [s * 0.15, 0.13, 0.022] }), hair);
      return;
    case 'long':
      b.part('head', warp(loft([{ y: -0.26, rx: 0.1, rz: 0.03, z: -0.14 }, { y: -0.14, rx: 0.15, rz: 0.055, z: -0.128 }, { y: 0.03, rx: 0.155, rz: 0.085, z: -0.09 }, { y: 0.2, rx: 0.167, rz: 0.13, z: -0.05 }, { y: 0.335, rx: 0.13, rz: 0.13, z: -0.03 }], { n: 9 }), (x, y, z) => [x, y - (y < -0.2 ? Math.abs(Math.sin(x * 40)) * 0.05 : 0), z]), hair);
      for (const s of [-1, 1]) b.part('head', xf(loft([{ y: -0.3, r: 0.006, z: 0.02 }, { y: -0.12, rx: 0.03, rz: 0.055 }, { y: 0.12, rx: 0.034, rz: 0.07 }], { n: 5 }), { p: [s * 0.15, 0.14, 0.02], r: [0, 0, s * 0.05] }), hair);
  }
}

export function beard(b: Tailor, p: Person): void {
  const hair: Paint = { c: p.hair, v: 0.07 }, lip = (): void => { for (const s of [-1, 1]) b.part('head', xf(loft([{ y: -0.055, r: 0.004, z: 0.0 }, { y: -0.01, rx: 0.016, rz: 0.014 }, { y: 0.034, rx: 0.012, rz: 0.012 }], { n: 5 }), { p: [s * 0.036, 0.096, 0.166], r: [0, 0, s * 0.95] }), { ...hair, line: 0.5 }); };
  if (p.beard === 'none') return;
  if (p.beard === 'stubble') { b.part('head', loft([{ y: -0.017, rx: 0.064 * p.jaw, rz: 0.062, z: 0.053 }, { y: 0.035, rx: 0.101 * p.jaw, rz: 0.115, z: 0.03 }, { y: 0.088, rx: 0.133 * p.jaw, rz: 0.144, z: 0.016, tz: -0.12 }], { n: 10 }), { c: mix(p.skin, p.hair, 0.42), v: 0.02, line: 0, glow: 0.12 }); return; }
  lip();
  if (p.beard === 'moustache') return;
  if (p.beard === 'goatee') { b.part('head', loft([{ y: -0.085, r: 0.006, z: 0.135 }, { y: -0.02, rx: 0.038, rz: 0.034, z: 0.12 }, { y: 0.045, rx: 0.048, rz: 0.03, z: 0.125 }], { n: 6 }), hair); return; }
  const long = p.beard === 'long' ? 1 : 0;
  b.part('head', warp(loft([{ y: -0.09 - long * 0.17, rx: 0.02, rz: 0.018, z: 0.12 }, { y: -0.055 - long * 0.06, rx: 0.082, rz: 0.055, z: 0.105 }, { y: 0.03, rx: 0.128, rz: 0.106, z: 0.052 }, { y: 0.105, rx: 0.147, rz: 0.12, z: 0.028, tz: -0.22 }], { n: 9 }), (x, y, z) => [x, y, y > 0.05 && Math.abs(x) < 0.07 && z > 0.1 ? z - 0.016 : z]), hair);
}

const LINEN = (p: Person): Paint => ({ c: p.shirt, v: 0.06 }), BREECHES: Paint = { c: '#6b563f', v: 0.07 };

export const REGIONS: Readonly<Record<Region, (b: Tailor, p: Person) => void>> = {
  face, brows, crown, hair: locks, beard,
  neck(b, p) { b.part('chest', neckForm(b.home), flesh(p.skin, 0.06)); },
  torso(b, p) {
    const f = b.home, shirt = LINEN(p), h = f.rig.neckY - f.rig.chestY, [wx, wz] = f.waist;
    b.part('spine', bellyForm(f, 0.012), shirt);
    b.part('chest', chestForm(f, 0.012), shirt);
    // Open at the throat, laced where the opening ends.
    const cz = f.chest[1], front = (y: number): number => { const k = y / h; return (k < 0.75 ? cz * (1.04 - ((k - 0.44) / 0.31) * 0.12) + 0.014 * (1 - (k - 0.44) / 0.31) : cz * (0.92 - ((k - 0.75) / 0.25) * 0.26) - 0.008 * ((k - 0.75) / 0.25)) + 0.015; };
    const rows = [0.98, 0.86, 0.74, 0.62, 0.5].map((k, i) => ({ y: h * k, w: 0.066 * (1 - i / 4) + 0.004, z: front(h * k) })), side = (s: number): V3[] => rows.map((r) => [s * r.w, r.y, r.z]);
    b.part('chest', { p: rows.flatMap((r) => [-r.w, r.y, r.z, r.w, r.y, r.z]), f: rows.slice(1).flatMap((_, i) => [i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3]), g: rows.slice(1).flatMap((_, i) => [i, i]) }, { ...flesh(p.skin, 0.06), line: 0 });
    b.part('chest', join(tube(side(-1), [0.013], 4), tube(side(1), [0.013], 4)), { ...shirt, c: mix(p.shirt, '#3b3226', 0.22), line: 0.5 });
    b.fine(() => b.part('chest', join(...[1, 2].flatMap((i) => [-1, 1].map((s) => tube([[s * (rows[i]!.w + 0.008), rows[i]!.y, rows[i]!.z + 0.012], [-s * (rows[i + 1]!.w + 0.008), rows[i + 1]!.y, rows[i + 1]!.z + 0.014]], [0.0055], 4)))), { c: PAL.leatherDark, line: 0.3 }));
    // Shirt over the breeches, tied with a cord.
    b.part('hips', loft([{ y: -0.1, rx: f.hip[0] + 0.045, rz: f.hip[1] + 0.045 }, { y: 0.0, rx: f.hip[0] + 0.022, rz: f.hip[1] + 0.024 }, { y: 0.09, rx: wx + 0.012, rz: wz + 0.012 }], { n: 12, capTop: false, capBot: false }), shirt);
    b.part('hips', loft([{ y: 0.068, rx: wx + 0.022, rz: wz + 0.022 }, { y: 0.108, rx: wx + 0.022, rz: wz + 0.022 }], { n: 11 }), { c: PAL.leatherDark, line: 0.8 });
  },
  sleeves(b, p) {
    const f = b.home, a = f.arm * 1.06;
    b.both('arm', limbForm(f.rig.upperArm, a, a * 0.92, { bulge: 0.04 }), LINEN(p));
  },
  forearms(b, p) {
    const f = b.home, L = f.rig.foreArm;
    b.both('fore', limbForm(L, f.fore, f.fore * 0.8, { bulge: 0.12, at: 0.3 }), flesh(p.skin));
    // Sleeve rolled up over the elbow.
    b.both('fore', cuff([{ y: -L * 0.24, r: f.fore * 1.26 }, { y: -L * 0.13, r: f.fore * 1.36 }, { y: 0.03, r: f.fore * 1.2 }], { n: 7 }), { ...LINEN(p), c: p.shirt });
  },
  hands(b, p) { b.sides((s, n) => fist(b, s, n, b.home.fist, flesh(p.skin))); },
  thighs(b) {
    const f = b.home;
    b.part('hips', hipsForm(f, 0.004), BREECHES);
    b.both('leg', limbForm(f.rig.thigh, f.thigh, f.thigh * 0.78, { bulge: 0.03 }), BREECHES);
  },
  shins(b, p) {
    const f = b.home, L = f.rig.shin;
    b.both('shin', limbForm(L, f.shin * 0.86, f.shin * 0.62, { bulge: 0.16, at: 0.36 }), flesh(p.skin));
    // Breeches tied below the knee.
    b.both('shin', cuff([{ y: -L * 0.42, r: f.shin * 1.0 }, { y: -L * 0.34, r: f.shin * 1.1 }, { y: 0.02, r: f.shin * 1.08 }], { n: 7 }), BREECHES);
    b.fine(() => b.both('shin', cuff([{ y: -L * 0.41, r: f.shin * 1.06 }, { y: -L * 0.36, r: f.shin * 1.1 }], { n: 7 }), { c: PAL.leatherDark, line: 0.5 }));
  },
  feet(b, p) {
    const { w, len, ankle } = b.home.foot;
    // Bare, wrapped at the instep.
    b.sides((_s, n) => boot(b, n, { ankle, w: w * 0.84, len: len * 0.94, upper: flesh(p.skin), sole: flesh(mix(p.skin, '#5b3b2a', 0.4)) }));
    b.both('foot', cuff([{ y: -ankle * 0.42, r: w * 0.94, z: 0.02, tz: -0.25 }, { y: ankle * 0.2, r: w * 0.8, tz: -0.1 }], { n: 7 }), { c: '#a08d6d', v: 0.1 });
  },
};
