import { block, buckle, dome, feather, jewel, join, plaque, stud, tube, warp, xf, type Poly, type V3 } from '../kit.ts';
import { gem_, hide_, mix } from '../palettes.ts';
import type { Piece, Tailor } from '../types.ts';
import { blade, blaze_, cord_, edged, gold_, grip, guard, inlay, iron_, left, letters, light_, oak, pommel, right, steel_, straight, strip, wire, wrap_, type Put } from './forms.ts';

/** Everything with an edge and no haft. */

export const held = (len: number, build: (b: Tailor) => void): Piece => ({ home: 'warrior', reach: { muzzle: { bone: 'handR', at: [0, 0, len] } }, build: (b) => b.own(() => build(b)) });
export const wings = (n: number, len: number, w: number, y: number, a0: number, a1: number): Poly => join(...[-1, 1].flatMap((s) => Array.from({ length: n }, (_, i) => { const t = i / Math.max(1, n - 1); return xf(xf(warp(feather(len * (1 - t * 0.4), w, 0), (x, q, z) => [x, q, z]), { r: [0, 0, -(a0 + (a1 - a0) * t)] }), { p: [0.02, y, 0], s: [s, 1, 1.5] }); })));

export const swords: readonly Piece[] = [
  held(0.95, (b) => {
    // Notched, no guard to speak of, wound with cord.
    right(b, blade([{ y: 0.03, l: 0.05, r: 0.046, t: 0.016 }, { y: 0.24, l: 0.058, r: 0.05, t: 0.017 }, { y: 0.29, l: 0.036, r: 0.05, t: 0.016 }, { y: 0.33, l: 0.056, r: 0.05, t: 0.016 }, { y: 0.55, l: 0.05, r: 0.053, t: 0.015 }, { y: 0.6, l: 0.052, r: 0.034, t: 0.015 }, { y: 0.65, l: 0.05, r: 0.05, t: 0.014 }, { y: 0.88, l: 0.046, r: 0.036, t: 0.012 }, { y: 0.93, l: 0.044, r: -0.006, t: 0.008 }]), { ...edged(b.pal, { flat: b.pal.metalDark, edge: b.pal.metal }), v: 0.12 });
    grip(b, right, -0.15, 0.06, 0.027, cord_(b.pal), wrap_(b.pal)); right(b, xf(block(0.13, 0.034, 0.04, { bev: 0.008 }), { p: [0.008, 0.066, 0], r: [0, 0, 0.1] }), iron_(b.pal));
  }),
  held(1.0, (b) => { right(b, blade(straight(0.09, 0.95, 0.056)), edged(b.pal)); right(b, guard(0.15, 0.04, 0.045), iron_(b.pal)); grip(b, right, -0.15, 0.07, 0.027, wrap_(b.pal)); right(b, pommel(-0.18, 0.042), iron_(b.pal)); }),
  held(1.04, (b) => {
    right(b, blade(straight(0.1, 1.0, 0.062, { waist: 0.94, belly: 1.04 })), edged(b.pal)); right(b, inlay(0.13, 0.58, 0.03, 0.021), { c: mix(b.pal.metalDark, '#1d1a22', 0.2), v: 0.03, line: 0.3 });
    right(b, guard(0.17, 0.042, 0.05, { sweep: 0.055, tip: 1.05 }), gold_(b.pal)); grip(b, right, -0.16, 0.07, 0.028, hide_(b.pal.main), gold_(b.pal)); right(b, pommel(-0.2, 0.05), gold_(b.pal)); right(b, xf(stud(0.026), { p: [0, -0.2, 0.034] }), steel_(b.pal));
  }),
  held(1.06, (b) => {
    // Broad, engraved, his arms on the guard.
    right(b, blade([{ y: 0.09, l: 0.078, r: 0.078, t: 0.024 }, { y: 0.2, l: 0.094, r: 0.094, t: 0.024 }, { y: 0.62, l: 0.076, r: 0.076, t: 0.022 }, { y: 0.9, l: 0.088, r: 0.088, t: 0.02 }, { y: 1.06, l: 0.052, r: 0.052, t: 0.013 }, { y: 1.18, l: 0.003, r: 0.003, t: 0.002 }]), edged(b.pal));
    right(b, inlay(0.16, 0.62, 0.02, 0.026, 0.5), gold_(b.pal)); b.fine(() => right(b, join(...[0.3, 0.42, 0.54].flatMap((y) => [1, -1].map((s) => xf(xf(buckle(0.022, 0.03), { r: [0, s > 0 ? 0 : Math.PI, 0] }), { p: [0, y, s * 0.022] })))), gold_(b.pal)));
    right(b, guard(0.19, 0.046, 0.055, { sweep: -0.03, tip: 1.3 }), gold_(b.pal)); right(b, join(xf(plaque(0.05, 0.062, 0.022), { p: [0, 0.09, 0.026] }), xf(plaque(0.05, 0.062, 0.022), { p: [0, 0.09, -0.026], r: [0, Math.PI, 0] })), steel_(b.pal)); right(b, join(xf(jewel(0.018, 1.1), { p: [0, 0.095, 0.052] }), xf(jewel(0.018, 1.1), { p: [0, 0.095, -0.052] })), gem_(b.pal)); grip(b, right, -0.17, 0.06, 0.029, hide_(b.pal.main), gold_(b.pal)); right(b, pommel(-0.215, 0.056), gold_(b.pal));
  }),
  held(1.08, (b) => {
    right(b, blade([{ y: 0.1, l: 0.066, r: 0.066, t: 0.022 }, { y: 0.26, l: 0.082, r: 0.07, t: 0.023 }, { y: 0.7, l: 0.074, r: 0.064, t: 0.021 }, { y: 0.98, l: 0.092, r: 0.058, t: 0.018 }, { y: 1.12, l: 0.056, r: 0.03, t: 0.012 }, { y: 1.24, l: 0.016, r: -0.012, t: 0.002 }]), edged(b.pal)); right(b, inlay(0.14, 0.8, 0.04, 0.0235, 0.7), { c: b.pal.dark, line: 0.2 }); right(b, letters(0.22, 0.86, 7, 0.029, 1.25), blaze_(b.pal));
    right(b, guard(0.2, 0.042, 0.05, { sweep: 0.12, tip: 0.3 }), steel_(b.pal)); right(b, xf(jewel(0.03, 1.2), { p: [0, 0.085, 0.0], s: [1, 1, 1.5] }), blaze_(b.pal)); grip(b, right, -0.17, 0.06, 0.028, hide_(b.pal.dark), light_(b.pal, 0.8)); right(b, join(pommel(-0.21, 0.044), xf(dome([[0, -0.06], [0.02, 0], [-0.02, 0]], [{ s: 1, z: -0.008 }, { s: 0.6, z: 0.008 }], 0), { p: [0, -0.24, 0] })), steel_(b.pal));
  }),
  held(1.12, (b) => {
    // Two rails of steel, and between them the light that does the cutting.
    right(b, blade([{ y: 0.12, l: 0.034, r: 0.034, t: 0.012 }, { y: 0.7, l: 0.04, r: 0.04, t: 0.013 }, { y: 1.1, l: 0.03, r: 0.03, t: 0.01 }, { y: 1.34, l: 0.002, r: 0.002, t: 0.002 }]), blaze_(b.pal));
    for (const s of [-1, 1]) right(b, xf(blade([{ y: 0.1, l: 0.026, r: 0.022, t: 0.02 }, { y: 0.34, l: 0.03, r: 0.016, t: 0.02 }, { y: 0.8, l: 0.028, r: 0.012, t: 0.018 }, { y: 1.08, l: 0.034, r: 0.008, t: 0.014 }, { y: 1.2, l: 0.002, r: -0.0, t: 0.002 }]), { p: [s * -0.056 * -1, 0, 0], s: [s, 1, 1] }), edged(b.pal, { flat: b.pal.metal }));
    right(b, wings(4, 0.25, 0.062, 0.07, 0.85, 1.75), gold_(b.pal)); right(b, xf(jewel(0.04, 1.2), { p: [0, 0.09, 0], s: [1, 1, 1.5] }), blaze_(b.pal)); grip(b, right, -0.18, 0.05, 0.028, hide_(b.pal.main), gold_(b.pal)); right(b, pommel(-0.22, 0.044), gold_(b.pal)); right(b, xf(jewel(0.02, 1.3), { p: [0, -0.275, 0] }), blaze_(b.pal));
  }),
];

const short = (put: Put, k: number): readonly ((b: Tailor) => void)[] => [
  // Whatever lay in the kitchen.
  (b) => { put(b, strip([[0.02, 0.05], [0.02, 0.2], [0.02, 0.37 * k]], [[-0.05, 0.05], [-0.052, 0.24], [0.016, 0.39 * k]], 0.008, 0.002), { ...steel_(b.pal), v: 0.1 }); put(b, block(0.044, 0.19, 0.032, { y0: -0.14, bev: 0.008 }), { c: oak(b.pal), v: 0.1 }); b.fine(() => put(b, join(...[-0.09, -0.03, 0.02].map((y) => xf(stud(0.009), { p: [0, y, 0.016] }))), iron_(b.pal))); },
  (b) => { put(b, blade([{ y: 0.06, l: 0.026, r: 0.026, t: 0.014 }, { y: 0.2, l: 0.05, r: 0.05, t: 0.014 }, { y: 0.3 * k, l: 0.04, r: 0.04, t: 0.011 }, { y: 0.44 * k, l: 0.002, r: 0.002, t: 0.002 }]), edged(b.pal)); put(b, guard(0.075, 0.03, 0.034, { y: 0.055 }), iron_(b.pal)); grip(b, put, -0.13, 0.05, 0.022, wrap_(b.pal)); put(b, pommel(-0.15, 0.03), iron_(b.pal)); },
  (b) => { put(b, blade(straight(0.06, 0.46 * k, 0.034, { tip: 0.4, t: 0.013 })), edged(b.pal)); put(b, inlay(0.08, 0.2, 0.012, 0.0135), { c: b.pal.metalDark, line: 0.3 }); put(b, guard(0.1, 0.028, 0.032, { y: 0.055, sweep: 0.03, tip: 1.1 }), gold_(b.pal)); put(b, xf(tube([0, 1, 2, 3, 4, 5].map((i): V3 => [Math.cos(i * 0.628 * 2 - 0.0) * 0.001 + 0.0, 0.055 + Math.sin((i / 5) * Math.PI) * 0.0, 0.03 + Math.sin((i / 5) * Math.PI) * 0.045]), [0.008], 4), {}), gold_(b.pal)); grip(b, put, -0.14, 0.045, 0.022, hide_(b.pal.main), gold_(b.pal)); put(b, pommel(-0.165, 0.032), gold_(b.pal)); },
  (b) => { put(b, warp(blade([0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({ y: 0.07 + i * 0.062 * k, l: i === 7 ? 0.002 : 0.042 - i * 0.003, r: i === 7 ? 0.002 : 0.042 - i * 0.003, t: 0.014 - i * 0.0012 }))), (x, y, z) => [x + 0.018 * Math.sin((y - 0.07) * 24), y, z]), edged(b.pal)); put(b, guard(0.095, 0.034, 0.038, { y: 0.06, sweep: -0.04, tip: 1.2 }), gold_(b.pal)); grip(b, put, -0.14, 0.045, 0.023, { c: b.pal.pale, v: 0.05 }, gold_(b.pal)); put(b, pommel(-0.17, 0.034), gold_(b.pal)); put(b, xf(jewel(0.022, 1.2), { p: [0, -0.215, 0] }), gem_(b.pal)); },
  (b) => { put(b, blade([{ y: 0.07, l: 0.034, r: 0.03, t: 0.015 }, { y: 0.2, l: 0.052, r: 0.034, t: 0.015 }, { y: 0.4 * k, l: 0.046, r: 0.022, t: 0.012 }, { y: 0.54 * k, l: 0.022, r: -0.018, t: 0.002 }]), edged(b.pal)); put(b, letters(0.13, 0.36 * k, 4, 0.0175, 0.95), blaze_(b.pal)); for (const s of [-1, 1]) put(b, xf(tube([[0.01, 0.055, 0], [0.075, 0.06, 0], [0.105, 0.115, 0], [0.085, 0.18, 0]], [0.018, 0.02, 0.015, 0.002], 5), { s: [s, 1, 1] }), { c: b.pal.pale, v: 0.06 }); put(b, xf(jewel(0.02, 1.2), { p: [0, 0.06, 0], s: [1, 1, 1.4] }), blaze_(b.pal)); grip(b, put, -0.14, 0.045, 0.022, hide_(b.pal.dark), light_(b.pal, 0.8)); put(b, pommel(-0.165, 0.03), steel_(b.pal)); },
  (b) => { put(b, xf(blade([{ y: 0.09, l: 0.012, r: 0.02, t: 0.014 }, { y: 0.2, l: 0.056, r: 0.03, t: 0.02 }, { y: 0.34 * k, l: 0.032, r: 0.044, t: 0.016 }, { y: 0.62 * k, l: 0.002, r: 0.0, t: 0.002 }]), {}), blaze_(b.pal)); put(b, xf(blade([{ y: 0.1, l: 0.01, r: 0.012, t: 0.01 }, { y: 0.17, l: 0.022, r: 0.02, t: 0.012 }, { y: 0.32, l: 0.001, r: 0.001, t: 0.001 }]), { p: [0.05, 0.02, 0.0], r: [0, 0, -0.3] }), blaze_(b.pal)); put(b, wings(3, 0.15, 0.045, 0.045, 0.9, 1.8), gold_(b.pal)); put(b, xf(jewel(0.026, 1.0), { p: [0, 0.062, 0], s: [1, 1, 1.4] }), gold_(b.pal)); grip(b, put, -0.14, 0.04, 0.022, hide_(b.pal.main), gold_(b.pal)); put(b, pommel(-0.17, 0.032), gold_(b.pal)); },
];
export const daggers: readonly Piece[] = short(right, 1).map((f, i) => held(0.4 + i * 0.03, f));

/** Blades made for the left hand. */
export const offblades: readonly Piece[] = ([
  // Half a pair of shears.
  (b) => { left(b, blade([{ y: 0.04, l: 0.02, r: 0.024, t: 0.012 }, { y: 0.16, l: 0.044, r: 0.02, t: 0.012 }, { y: 0.46, l: 0.012, r: 0.014, t: 0.008 }]), { ...edged(b.pal), v: 0.1 }); left(b, block(0.03, 0.12, 0.024, { y0: -0.08, bev: 0.006 }), iron_(b.pal)); left(b, tube([[0.0, -0.06, 0], [0.045, -0.09, 0], [0.05, -0.16, 0], [0, -0.19, 0], [-0.045, -0.15, 0], [-0.03, -0.08, 0]], [0.011], 5), iron_(b.pal)); },
  // Curved, with a knuckle bow.
  (b) => { left(b, warp(blade(straight(0.06, 0.44, 0.036, { tip: 0.3, t: 0.013 })), (x, y, z) => [x - y * y * 0.32, y, z]), edged(b.pal)); left(b, tube([[-0.02, 0.05, 0], [-0.085, 0.03, 0], [-0.1, -0.05, 0], [-0.075, -0.12, 0], [-0.01, -0.145, 0]], [0.013, 0.015, 0.015, 0.014, 0.012], 5), iron_(b.pal)); grip(b, left, -0.14, 0.05, 0.022, wrap_(b.pal)); },
  (b) => { left(b, blade(straight(0.06, 0.52, 0.03, { tip: 0.5, t: 0.014 })), edged(b.pal)); left(b, guard(0.17, 0.028, 0.034, { y: 0.055, sweep: 0.03, tip: 1.3 }), gold_(b.pal)); left(b, xf(dome([[-0.05, -0.05], [0.05, -0.05], [0.06, 0.05], [-0.06, 0.05]], [{ s: 1, z: 0 }, { s: 0.7, z: 0.028 }], 0.01), { p: [-0.045, 0.0, 0], r: [0, -Math.PI / 2, 0] }), steel_(b.pal)); grip(b, left, -0.14, 0.045, 0.022, hide_(b.pal.main), gold_(b.pal)); left(b, pommel(-0.165, 0.032), gold_(b.pal)); },
  // Toothed on one side, to catch a sword and break it.
  (b) => { left(b, blade(straight(0.06, 0.54, 0.036, { tip: 0.22, t: 0.016 })), edged(b.pal)); left(b, join(...[0, 1, 2, 3, 4].map((i) => xf(block(0.05, 0.034, 0.02, { tx: 1, bev: 0.004 }), { p: [0.05, 0.14 + i * 0.066, 0], r: [0, 0, 0.35] }))), steel_(b.pal)); left(b, guard(0.12, 0.034, 0.04, { y: 0.055, sweep: 0.045, tip: 1.1 }), gold_(b.pal)); grip(b, left, -0.14, 0.045, 0.023, hide_(b.pal.main), gold_(b.pal)); left(b, pommel(-0.17, 0.034), gold_(b.pal)); left(b, xf(jewel(0.018, 1), { p: [0, -0.21, 0] }), gem_(b.pal)); },
  // Springs open into three.
  (b) => { left(b, blade(straight(0.07, 0.56, 0.028, { tip: 0.4, t: 0.013 })), edged(b.pal)); for (const s of [-1, 1]) left(b, xf(blade(straight(0, 0.36, 0.022, { tip: 0.4, t: 0.011 })), { r: [0, 0, s * 0.42], p: [s * -0.03, 0.09, 0] }), edged(b.pal)); left(b, letters(0.15, 0.42, 4, 0.0155, 0.8), blaze_(b.pal)); left(b, xf(jewel(0.032, 1), { p: [0, 0.075, 0], s: [1, 1, 1.3] }), blaze_(b.pal)); left(b, guard(0.075, 0.03, 0.036, { y: 0.05, sweep: -0.03 }), steel_(b.pal)); grip(b, left, -0.14, 0.04, 0.022, hide_(b.pal.dark), light_(b.pal, 0.8)); left(b, pommel(-0.165, 0.03), steel_(b.pal)); },
  (b) => { left(b, blade([{ y: 0.08, l: 0.04, r: 0.04, t: 0.014 }, { y: 0.4, l: 0.046, r: 0.046, t: 0.014 }, { y: 0.66, l: 0.03, r: 0.03, t: 0.01 }, { y: 0.8, l: 0.002, r: 0.002, t: 0.002 }]), blaze_(b.pal)); left(b, wire([[-0.052, 0.09], [-0.062, 0.4], [-0.044, 0.67]], 0.009), gold_(b.pal)); left(b, wire([[0.052, 0.09], [0.062, 0.4], [0.044, 0.67]], 0.009), gold_(b.pal)); left(b, wings(3, 0.17, 0.05, 0.05, 0.95, 1.75), gold_(b.pal)); grip(b, left, -0.14, 0.04, 0.022, hide_(b.pal.main), gold_(b.pal)); left(b, pommel(-0.17, 0.032), gold_(b.pal)); },
] as readonly ((b: Tailor) => void)[]).map((f): Piece => ({ home: 'warrior', build: (b) => b.own(() => f(b)) }));

export const greatswords: readonly Piece[] = [
  held(1.4, (b) => { right(b, blade([{ y: 0.06, l: 0.062, r: 0.06, t: 0.022 }, { y: 0.4, l: 0.074, r: 0.066, t: 0.022 }, { y: 0.46, l: 0.05, r: 0.066, t: 0.022 }, { y: 0.52, l: 0.074, r: 0.066, t: 0.022 }, { y: 1.0, l: 0.076, r: 0.062, t: 0.02 }, { y: 1.06, l: 0.074, r: 0.04, t: 0.02 }, { y: 1.12, l: 0.076, r: 0.062, t: 0.02 }, { y: 1.42, l: 0.074, r: 0.02, t: 0.016 }, { y: 1.5, l: 0.06, r: -0.05, t: 0.008 }]), { ...edged(b.pal, { flat: b.pal.metalDark, edge: b.pal.metal }), v: 0.11 }); right(b, join(xf(block(0.2, 0.04, 0.05, { bev: 0.01 }), { p: [0, 0.07, 0], r: [0, 0, -0.08] })), iron_(b.pal)); grip(b, right, -0.42, 0.06, 0.03, cord_(b.pal), wrap_(b.pal)); }),
  held(1.45, (b) => { right(b, blade(straight(0.1, 1.45, 0.066, { t: 0.024, tip: 0.12 })), edged(b.pal)); right(b, guard(0.24, 0.045, 0.052), iron_(b.pal)); grip(b, right, -0.4, 0.08, 0.03, wrap_(b.pal)); right(b, pommel(-0.44, 0.05), iron_(b.pal)); }),
  held(1.5, (b) => {
    right(b, blade(straight(0.1, 1.5, 0.074, { t: 0.025, waist: 0.92, belly: 1.05, tip: 0.13 })), edged(b.pal)); right(b, inlay(0.14, 0.9, 0.034, 0.0265), { c: mix(b.pal.metalDark, '#1d1a22', 0.2), line: 0.3 }); right(b, guard(0.26, 0.046, 0.055, { sweep: 0.05, tip: 1.1 }), gold_(b.pal));
    // Rings at the sides of the guard, for a finger one is fond of.
    right(b, join(...[-1, 1].map((s) => xf(tube([0, 1, 2, 3, 4, 5, 6].map((i): V3 => [Math.cos((i / 6) * Math.PI) * 0.055, 0.0, Math.sin((i / 6) * Math.PI) * 0.055]), [0.01], 4), { r: [0, s > 0 ? 0 : Math.PI, 0], p: [0, 0.085, s * 0.026] }))), gold_(b.pal)); grip(b, right, -0.42, 0.07, 0.03, hide_(b.pal.main), gold_(b.pal)); right(b, pommel(-0.47, 0.058), gold_(b.pal));
  }),
  held(1.52, (b) => {
    right(b, blade([{ y: 0.1, l: 0.066, r: 0.066, t: 0.028 }, { y: 0.32, l: 0.07, r: 0.07, t: 0.028 }, { y: 0.36, l: 0.118, r: 0.118, t: 0.028 }, { y: 0.95, l: 0.1, r: 0.1, t: 0.025 }, { y: 1.35, l: 0.112, r: 0.112, t: 0.022 }, { y: 1.52, l: 0.06, r: 0.06, t: 0.014 }, { y: 1.66, l: 0.003, r: 0.003, t: 0.002 }]), edged(b.pal)); right(b, inlay(0.4, 0.86, 0.03, 0.0285, 0.45), gold_(b.pal)); right(b, join(...[0.12, 0.2, 0.28].map((y) => block(0.142, 0.016, 0.062, { y0: y }))), gold_(b.pal));
    right(b, guard(0.27, 0.052, 0.06, { sweep: -0.05, tip: 1.35 }), gold_(b.pal)); right(b, join(xf(plaque(0.066, 0.08, 0.026), { p: [0, 0.09, 0.03] }), xf(plaque(0.066, 0.08, 0.026), { p: [0, 0.09, -0.03], r: [0, Math.PI, 0] })), steel_(b.pal)); right(b, join(xf(jewel(0.024, 1.1), { p: [0, 0.095, 0.06] }), xf(jewel(0.024, 1.1), { p: [0, 0.095, -0.06] })), gem_(b.pal)); grip(b, right, -0.44, 0.06, 0.031, hide_(b.pal.main), gold_(b.pal)); right(b, pommel(-0.49, 0.062), gold_(b.pal));
  }),
  held(1.55, (b) => {
    // Flame-edged, written on from guard to point.
    right(b, blade([...Array.from({ length: 11 }, (_, i) => { const w = 0.086 + (i % 2 ? 0.016 : -0.008) - i * 0.0015; return { y: 0.1 + i * 0.128, l: w, r: w - 0.004 + (i % 2 ? -0.012 : 0.01), t: 0.026 - i * 0.0008 }; }), { y: 1.52, l: 0.05, r: 0.05, t: 0.014 }, { y: 1.68, l: 0.003, r: 0.003, t: 0.002 }]), edged(b.pal)); right(b, inlay(0.14, 1.2, 0.05, 0.027, 0.7), { c: b.pal.dark, line: 0.2 }); right(b, letters(0.24, 1.28, 9, 0.033, 1.5), blaze_(b.pal)); for (const s of [-1, 1]) right(b, xf(tube([[0.02, 0.08, 0], [0.13, 0.07, 0], [0.23, 0.12, 0], [0.27, 0.23, 0]], [0.034, 0.03, 0.022, 0.003], 5), { s: [s, 1, 1] }), steel_(b.pal)); right(b, xf(jewel(0.042, 1.1), { p: [0, 0.09, 0], s: [1, 1, 1.4] }), blaze_(b.pal)); grip(b, right, -0.44, 0.05, 0.03, hide_(b.pal.dark), light_(b.pal, 0.8)); right(b, pommel(-0.48, 0.05), steel_(b.pal)); right(b, xf(jewel(0.026, 1.4), { p: [0, -0.55, 0] }), blaze_(b.pal));
  }),
  held(1.62, (b) => {
    // Split down the middle. What is in the gap is not metal.
    right(b, blade([{ y: 0.14, l: 0.03, r: 0.03, t: 0.014 }, { y: 0.8, l: 0.036, r: 0.036, t: 0.015 }, { y: 1.45, l: 0.024, r: 0.024, t: 0.012 }, { y: 1.8, l: 0.002, r: 0.002, t: 0.002 }]), blaze_(b.pal)); for (const s of [-1, 1]) right(b, xf(blade([{ y: 0.12, l: 0.05, r: 0.016, t: 0.026 }, { y: 0.4, l: 0.074, r: 0.012, t: 0.026 }, { y: 0.52, l: 0.05, r: 0.012, t: 0.026 }, { y: 1.1, l: 0.062, r: 0.006, t: 0.022 }, { y: 1.42, l: 0.084, r: 0.0, t: 0.018 }, { y: 1.66, l: 0.002, r: 0.0, t: 0.002 }]), { p: [s * 0.054, 0, 0], s: [-s, 1, 1] }), edged(b.pal)); right(b, wings(5, 0.36, 0.085, 0.08, 0.7, 1.8), gold_(b.pal)); right(b, xf(jewel(0.055, 1.15), { p: [0, 0.1, 0], s: [1, 1, 1.4] }), blaze_(b.pal)); grip(b, right, -0.46, 0.05, 0.031, hide_(b.pal.main), gold_(b.pal)); right(b, pommel(-0.51, 0.052), gold_(b.pal)); right(b, xf(jewel(0.028, 1.4), { p: [0, -0.585, 0] }), blaze_(b.pal));
  }),
];
