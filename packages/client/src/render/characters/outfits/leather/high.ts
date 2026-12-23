import type { Family } from '../catalogue.ts';
import { belt } from '../../parts.ts';
import { bellyForm, block, buckle, chestForm, clothRow, collar, cuff, fin, hang, horn, jewel, join, leaf, loft, scales, spike, stud, teeth, warp, xf, type Paint, type Poly, type V3 } from '../kit.ts';
import { gem_, hide_, mix, plate_, trim_, type Palette } from '../palettes.ts';
import type { Tailor } from '../types.ts';
import { arms, bracer, gloves, strap, tall, trousers } from './forms.ts';

/** Overlapping bands round the trunk, each standing off a little at its lower edge. */
function banded(b: Tailor, g: number, a: string, c: string, edge: string): void {
  const f = b.home, [wx, wz] = f.waist, [cx, cz] = f.chest, H = f.rig.neckY - f.rig.chestY;
  const band = (y: number, h: number, rx: number, rz: number, z: number): Poly => loft([{ y: y - h, rx: rx + g + 0.012, rz: rz + g + 0.012, z, sq: 0.26 }, { y: y - h + 0.014, rx: rx + g + 0.012, rz: rz + g + 0.012, z, sq: 0.26 }, { y, rx: rx + g - 0.002, rz: rz + g - 0.002, z, sq: 0.26 }], { n: 12 });
  const p = (i: number): Paint => hide_((q) => (q.g < 12 ? edge : i % 2 ? c : a), { v: 0.06 });
  b.part('spine', bellyForm(f, g - 0.006, { n: 12 }), hide_(c));
  [[0.035, wx * 1.0, wz * 1.0], [0.105, wx * 1.08, wz * 1.06], [0.175, (wx + cx) * 0.5, (wz + cz) * 0.5]].forEach(([y, x, z], i) => b.part('spine', band(y!, 0.075, x!, z!, 0), p(i)));
  b.part('chest', chestForm(f, g - 0.004, { n: 12, top: 0.95 }), hide_(c));
  [[H * 0.18, cx * 0.95, cz * 1.0], [H * 0.42, cx * 1.0, cz * 1.04], [H * 0.66, cx * 0.96, cz * 0.98], [H * 0.86, cx * 0.76, cz * 0.82]].forEach(([y, x, z], i) => b.part('chest', band(y!, 0.078, x!, z!, 0.012 - i * 0.004), p(i + 1)));
}

/** Under coloured leather, something nearly black: or the whole man is one colour. */
const night = (p: Palette): string => mix(p.hideDark, '#17131a', 0.45);
/** Night work: dark leather in plates that slide over each other, a mask, two knives crossed behind the belt. */
export const stalker: Family = {
  head: {
    home: 'ranger', hides: ['hair', 'crown', 'beard'], tells: ['hooded'],
    build(b) {
      const { main, dark, alt, trim, hideDark } = b.pal, S = Math.PI * 2 - 0.6;
      // Close-fitting, cut back over the ears, a seam like a keel from brow to nape.
      b.part('head', loft([{ y: -0.05, rx: 0.16, rz: 0.158, z: -0.028, open: 0.8 }, { y: 0.07, rx: 0.177, rz: 0.19, z: -0.006, open: 0.86 }, { y: 0.2, rx: 0.182, rz: 0.212, z: 0.0, open: 0.72 }, { y: 0.29, rx: 0.168, rz: 0.214, z: 0.004, open: 0.42, tz: 0.12 }, { y: 0.36, rx: 0.112, rz: 0.17, z: -0.018, open: 0.03, tz: 0.1 }, { y: 0.395, rx: 0.03, rz: 0.07, z: -0.05, open: 0.03 }], { n: 12, arc: [0.6, S], thick: 0.026 }), hide_((f) => (f.nx * f.x + f.nz * (f.z + 0.02) < 0 && f.y < 0.28 ? dark : main)));
      const inner: V3[] = [], outer: V3[] = [];
      for (let i = 0; i <= 6; i++) { const a = 1.0 - (i / 6) * 2.5; inner.push([0, 0.19 + Math.cos(a) * 0.185, Math.sin(a) * 0.2]); outer.push([0, 0.19 + Math.cos(a) * 0.222, Math.sin(a) * 0.236]); }
      b.part('head', fin(inner, outer, 0.02, 0.007), hide_(hideDark));
      // The mask: ridged, buckled at the side.
      b.part('head', warp(loft([{ y: -0.035, rx: 0.075, rz: 0.08, z: 0.05 }, { y: 0.03, rx: 0.122, rz: 0.142, z: 0.026 }, { y: 0.115, rx: 0.156, rz: 0.17, z: 0.016 }, { y: 0.158, rx: 0.158, rz: 0.17, z: 0.014, tz: 0.06 }], { n: 10 }), (x, y, z) => [x, y, z > 0.08 ? z + 0.034 * Math.max(0, 1 - Math.abs(x) / 0.07) : z]), hide_((f) => (f.y > 0.125 ? trim : alt)));
    },
  },
  shoulders: {
    home: 'ranger', tells: ['bulk'],
    build(b) {
      const { main, dark, trim, hideDark } = b.pal, at = { p: [0.045, 0.03, 0] as V3, r: [0, 0, -0.34] as V3 };
      b.both('pad', xf(loft([{ y: -0.06, rx: 0.13, rz: 0.158 }, { y: 0.02, rx: 0.125, rz: 0.15 }, { y: 0.075, rx: 0.08, rz: 0.1 }, { y: 0.095, rx: 0.03, rz: 0.04 }], { n: 9 }), at), hide_(main));
      // Leaves of hide, three rows, each longer than the one above.
      const row = (y: number, r: number, h: number, w: number, n: number, off: number): Poly => join(...Array.from({ length: n }, (_, i) => { const a = -1.15 + ((i + off) / (n - 1 + off * 2)) * 2.3; return xf(leaf(w, h, 0.016, 0.5), { r: [0.32, Math.PI / 2 - a, 0], p: [Math.cos(a) * r, y, Math.sin(a) * r * 1.14] }); }));
      b.both('pad', xf(row(-0.1, 0.118, 0.17, 0.115, 4, 0), at), hide_(hideDark)); b.both('pad', xf(row(-0.035, 0.128, 0.13, 0.115, 3, 0.35), at), hide_(dark)); b.both('pad', xf(row(0.03, 0.115, 0.11, 0.115, 3, 0), at), hide_(main));
      b.both('pad', xf(loft([{ y: 0.03, rx: 0.13, rz: 0.156 }, { y: 0.052, rx: 0.122, rz: 0.147 }], { n: 9 }), at), trim_(trim, { line: 0.6 }));
    },
  },
  chest: {
    home: 'ranger', hides: ['torso', 'sleeves', 'forearms'], asks: ['skirt', 'hooded'],
    build(b) {
      const { main, dark, trim, alt, hideDark } = b.pal, f = b.home, z = f.chest[1];
      banded(b, 0.018, main, dark, hideDark); arms(b, hide_(night(b.pal)), hide_(night(b.pal)), 0.003);
      b.both('arm', join(strap(-0.17, f.arm * 0.98, 0.022), strap(-0.23, f.arm * 0.95, 0.022)), hide_(hideDark));
      // Buckled off-centre, and a collar that hides the jaw.
      b.part('chest', xf(warp(block(0.05, 0.27, 0.018, { bev: 0.005 }), (x, y, q) => [x, y, q - Math.max(0, y - 0.03) ** 2 * 1.3]), { p: [0.055, 0.1, z + 0.04], r: [0, 0.2, -0.05] }), hide_(hideDark)); b.part('chest', join(...[0.01, 0.075, 0.14, 0.2].map((y) => xf(buckle(0.024, 0.02), { p: [0.055 - y * 0.05, y, z + 0.05 - Math.max(0, y - 0.13) * 0.4], r: [0, 0.2, 0] }))), trim_(trim));
      b.part('chest', collar(f, [{ y: -0.05, g: 0.05 }, { y: 0.03, g: 0.05, tz: -0.2 }, { y: b.with.hooded ? 0.04 : 0.1, g: 0.066, tz: -0.35 }], { n: 9, arc: [0.45, Math.PI * 2 - 0.45], thick: 0.018 }), hide_(alt));
      // Tails of a riding coat, split behind.
      const p = hide_((q) => (clothRow(q.g, 3) >= 5 ? alt : main));
      for (const x of [-0.088, 0.088]) { hang(b, 'B', { w0: 0.17, w1: 0.2, len: 0.56, cols: 3, rows: 6, x, curl: 0.04, flare: 0.07, hem: (u) => (x < 0 ? u : -u) * 0.07, paint: p }); hang(b, 'F', { w0: 0.13, w1: 0.12, len: 0.24, cols: 3, rows: 6, x: x * 1.05, curl: 0.04, flare: 0.03, hem: (u) => (x < 0 ? -u : u) * 0.08, paint: p }); }
    },
  },
  wrists: {
    home: 'ranger',
    build(b) {
      const { main, dark, trim, hideDark, metal } = b.pal, r = b.home.fore;
      for (const [i, y] of [-0.235, -0.17, -0.105].entries()) b.both('fore', cuff([{ y, r: r * (0.98 + i * 0.09) + 0.022 }, { y: y + 0.014, r: r * (0.98 + i * 0.09) + 0.022 }, { y: y + 0.08, r: r * (1.02 + i * 0.09) + 0.01 }], { n: 7 }), hide_((q) => (q.g < 7 ? trim : i % 2 ? dark : main)));
      // Throwing knives along the outside.
      b.fine(() => b.both('fore', join(...[-0.03, 0.008, 0.046].map((z) => xf(block(0.012, 0.13, 0.018, { tz: 0.5 }), { p: [r * 1.18 + 0.026, -0.14, z - 0.01], r: [0, 0, -0.16] }))), plate_(metal)));
    },
  },
  hands: { home: 'ranger', hides: ['hands'], build(b) { gloves(b, hide_(b.pal.dark), hide_(b.pal.alt)); } },
  waist: {
    home: 'ranger',
    build(b) {
      const { hideDark, trim, metal, alt, pale } = b.pal;
      belt(b, 'hips', 0.115, 0.188, 0.158, 0.05, hide_(hideDark), trim_(trim)); belt(b, 'hips', 0.05, 0.2, 0.17, 0.05, hide_(alt)); b.part('hips', join(...[-1.0, -0.5, 0.5, 1.0].map((a) => xf(buckle(0.022, 0.022), { p: [Math.sin(a) * 0.208, 0.05, Math.cos(a) * 0.178], r: [0, a, 0] }))), trim_(trim));
      // Two knives crossed at the small of the back, hilts out to either side.
      for (const s of [-1, 1]) { const k = { p: [0, 0.055, -0.2 - (s > 0 ? 0.018 : 0)] as V3, r: [0, 0, s * 1.12] as V3 }; b.part('hips', xf(loft([{ y: -0.2, rx: 0.008, rz: 0.006 }, { y: -0.14, rx: 0.026, rz: 0.014 }, { y: 0.09, rx: 0.03, rz: 0.016 }], { n: 5 }), k), hide_(hideDark)); b.part('hips', xf(loft([{ y: 0.09, rx: 0.036, rz: 0.02 }, { y: 0.112, rx: 0.036, rz: 0.02 }], { n: 6 }), k), plate_(metal)); b.part('hips', xf(loft([{ y: 0.11, r: 0.015 }, { y: 0.2, r: 0.017 }], { n: 5 }), k), hide_(alt)); b.part('hips', xf(loft([{ y: 0.198, r: 0.014 }, { y: 0.215, r: 0.024 }, { y: 0.232, r: 0.012 }], { n: 5 }), k), trim_(trim)); }

    },
  },
  legs: {
    home: 'ranger', hides: ['thighs', 'shins'],
    build(b) {
      const { hideDark, main, trim } = b.pal, f = b.home;
      trousers(b, hide_(night(b.pal)), hide_(night(b.pal)), 0.002);
      b.both('leg', loft([{ y: -0.29, rx: f.thigh * 0.94 + 0.012, rz: f.thigh * 0.96 + 0.014 }, { y: -0.27, rx: f.thigh * 0.95 + 0.012, rz: f.thigh * 0.98 + 0.014 }, { y: -0.12, rx: f.thigh + 0.008, rz: f.thigh * 1.04 + 0.01 }], { n: 8 }), hide_((q) => (q.g < 8 ? trim : main))); b.both('leg', join(strap(-0.24, f.thigh * 0.98 + 0.016, 0.022), strap(-0.17, f.thigh * 1.01 + 0.016, 0.022)), hide_(hideDark));
      b.both('shin', xf(leaf(0.12, 0.15, 0.03, 0.5), { p: [0, 0.085, f.shin * 0.96], r: [-0.12, 0, 0] }), hide_(main)); b.fine(() => b.both('leg', xf(buckle(0.02, 0.02), { p: [f.thigh * 1.06, -0.17, 0], r: [0, Math.PI / 2, 0] }), trim_(trim)));
    },
  },
  feet: {
    home: 'ranger', hides: ['feet'],
    build(b) {
      const { dark, hideDark, main, trim } = b.pal, r = b.home.shin;
      tall(b, { leg: hide_(night(b.pal)), sole: hide_(hideDark), top: -0.07, wide: 0.96, toeUp: 0.06 });
      for (const [i, y] of [-0.31, -0.225, -0.14].entries()) b.both('shin', cuff([{ y, r: r * (1.02 + i * 0.07) + 0.018 }, { y: y + 0.014, r: r * (1.02 + i * 0.07) + 0.018 }, { y: y + 0.095, r: r * (1.05 + i * 0.07) + 0.006 }], { n: 8 }), hide_((q) => (q.g < 8 ? hideDark : i % 2 ? dark : main))); b.both('shin', strap(-0.06, r * 1.26, 0.022), trim_(trim));
    },
  },
};

/** Trunk in rows of scales. */
function scaly(b: Tailor, g: number, a: string, c: string, under: Paint, o: { glow?: Paint } = {}): void {
  const f = b.home, [wx, wz] = f.waist, [cx, cz] = f.chest, H = f.rig.neckY - f.rig.chestY, n = 11, p: Paint = { c: scales(n, a, c), v: 0.07, top: 0.16 };
  b.part('spine', bellyForm(f, g - 0.004), o.glow ?? under); b.part('chest', chestForm(f, g - 0.004, { top: 0.95 }), o.glow ?? under);
  const row = (y: number, rx: number, rz: number, turn: number, z = 0): Poly => teeth(n, { y, h: 0.05, tip: 0.042, rx: rx + g, rz: rz + g, out: 0.013, turn, z });
  [[0.0, wx, wz], [0.07, wx * 1.03, wz * 1.02], [0.14, wx * 1.12, wz * 1.1]].forEach(([y, x, z], i) => b.part('spine', row(y!, x!, z!, i % 2), p));
  [[0.03, cx * 0.88, cz * 0.94], [H * 0.31, cx * 0.99, cz * 1.03], [H * 0.54, cx * 0.99, cz * 1.03], [H * 0.76, cx * 0.9, cz * 0.92], [H * 0.96, cx * 0.62, cz * 0.72]].forEach(([y, x, z], i) => b.part('chest', row(y!, x!, z!, (i + 1) % 2, 0.012 - i * 0.003), p));
}
/** Scales down a limb, on the joint named. */
const scalyLimb = (r0: number, r1: number, y0: number, y1: number, rows: number, n = 7): Poly[] => Array.from({ length: rows }, (_, i) => { const t = i / Math.max(1, rows - 1), y = y0 + (y1 - y0) * t, r = r0 + (r1 - r0) * t; return teeth(n, { y, h: Math.abs(y1 - y0) / rows * 0.95, tip: 0.02, rx: r, rz: r * 1.06, out: 0.006, turn: i % 2 }); });
const hem = (cols: number, last: number, a: string, c: string, e: string): Paint => hide_((q) => (clothRow(q.g, cols) >= last ? e : (Math.floor(q.g / 2) + clothRow(q.g, cols)) % 2 ? a : c), { v: 0.07 });
const pointed = (n: number, d: number) => (u: number): number => d * Math.abs(Math.sin((u + 1) * n * Math.PI * 0.5));

/** Something with a great many scales died for this, slowly. */
export const scaled: Family = {
  head: {
    home: 'ranger', hides: ['hair', 'crown', 'beard'], tells: ['hooded'],
    build(b) {
      const { metal, metalDark, pale, main, trim } = b.pal, n = 9, p: Paint = { c: scales(n, metal, metalDark), v: 0.07, top: 0.16 };
      b.part('head', loft([{ y: 0.0, rx: 0.165, rz: 0.168, z: -0.02, open: 0.86 }, { y: 0.12, rx: 0.174, rz: 0.19, z: -0.006, open: 0.8 }, { y: 0.24, rx: 0.17, rz: 0.19, z: -0.004, open: 0.5 }, { y: 0.34, rx: 0.13, rz: 0.15, z: -0.012, open: 0.03 }, { y: 0.4, rx: 0.03, rz: 0.04, z: -0.02, open: 0.03 }], { n: 11, arc: [0.8, Math.PI * 2 - 0.8], thick: 0.022 }), hide_(main));
      for (const [i, [y, rx, rz]] of ([[0.4, 0.05, 0.06], [0.345, 0.122, 0.142], [0.275, 0.162, 0.182]] as const).entries()) b.part('head', teeth(n, { y, h: 0.055, tip: 0.036, rx: rx + 0.004, rz: rz + 0.004, out: 0.024, z: -0.012, turn: i % 2 }), p);
      for (const [i, y] of [0.16, 0.08, 0.0].entries()) b.part('head', warp(loft([{ y: y - 0.07, rx: 0.194 + i * 0.006, rz: 0.2 + i * 0.004, z: -0.016 }, { y: y + 0.01, rx: 0.176, rz: 0.19, z: -0.012 }], { n: 9, arc: [0.92, Math.PI * 2 - 0.92], thick: 0.012 }), (x, y2, z) => [x, y2 - (y2 < y - 0.03 ? 0.022 * Math.cos(Math.atan2(x, z) * 12) : 0), z]), { c: (q) => ((q.g >> 1) % 2 ? metal : metalDark), v: 0.07 });
      // Brow of horn: two plates that meet over the nose and run back into spurs.
      for (const s of [-1, 1]) b.part('head', xf(horn([[0.0, 0.235, 0.21], [0.075, 0.262, 0.198], [0.165, 0.285, 0.11], [0.215, 0.34, -0.02], [0.225, 0.43, -0.15], [0.195, 0.53, -0.22]], 0.044, 6), { s: [s, 1, 1] }), trim_(pale));
      b.part('head', xf(leaf(0.075, 0.14, 0.03, 0.5), { p: [0, 0.29, 0.2], r: [0.1, 0, 0] }), trim_(pale)); b.part('head', xf(jewel(0.02, 1.2), { p: [0, 0.245, 0.236] }), gem_(b.pal));
    },
  },
  shoulders: {
    home: 'ranger', tells: ['bulk'],
    build(b) {
      const { metal, metalDark, pale, main } = b.pal, n = 8, at = { p: [0.05, 0.03, 0] as V3, r: [0, 0, -0.34] as V3 }, p: Paint = { c: scales(n, metal, metalDark), v: 0.07, top: 0.18 };
      b.both('pad', xf(loft([{ y: -0.12, rx: 0.135, rz: 0.165 }, { y: -0.01, rx: 0.145, rz: 0.172 }, { y: 0.07, rx: 0.1, rz: 0.12 }, { y: 0.1, rx: 0.03, rz: 0.04 }], { n: 9 }), at), hide_(main));
      for (const [i, [y, rx, rz]] of ([[-0.075, 0.142, 0.17], [-0.01, 0.146, 0.174], [0.05, 0.12, 0.144], [0.1, 0.05, 0.065]] as const).entries()) b.both('pad', xf(teeth(n, { y, h: 0.062, tip: 0.045, rx, rz, out: 0.028, turn: i % 2 }), at), p);
      // Three spurs along the ridge, front to back.
      for (const [z, l] of [[0.09, 0.13], [0.0, 0.18], [-0.095, 0.145]] as const) b.both('pad', xf(xf(spike(l, 0.036, 0.05), { r: [-z * 2.2, 0, -0.4] }), { p: [0.085, 0.085 - Math.abs(z) * 0.3, z] }), trim_(pale));
    },
  },
  chest: { home: 'ranger', hides: ['torso', 'sleeves', 'forearms'], asks: ['skirt'],
    build(b) {
      const { metal, metalDark, main, dark, alt, trim } = b.pal, f = b.home;
      scaly(b, 0.02, metal, metalDark, hide_(main)); arms(b, hide_(main), hide_(dark), 0.003);
      for (const p of scalyLimb(f.arm + 0.006, f.arm * 0.94 + 0.008, -0.02, -0.2, 3)) b.both('arm', p, { c: scales(7, metal, metalDark), v: 0.07 });
      b.part('chest', collar(f, [{ y: -0.05, g: 0.062 }, { y: 0.035, g: 0.052, tz: -0.2 }], { n: 9 }), hide_(alt));
      b.part('chest', xf(warp(block(0.06, 0.5, 0.022, { bev: 0.006 }), (x, y, z) => [x, y, z + f.chest[1] + 0.054 - y * y * 0.95]), { p: [0, 0.08, 0], r: [0, 0, -0.7] }), hide_(b.pal.hideDark)); b.part('chest', xf(stud(0.034), { p: [-0.02, 0.09, f.chest[1] + 0.066] }), trim_(trim));
      const p = hem(6, 4, metal, metalDark, dark);
      hang(b, 'B', { w0: 0.27, w1: 0.34, len: 0.32, cols: 6, rows: 5, curl: 0.09, hem: pointed(3, 0.06), paint: p }); hang(b, 'F', { w0: 0.24, w1: 0.28, len: 0.22, cols: 6, rows: 5, curl: 0.07, hem: pointed(3, 0.05), paint: p });
    },
  },
  wrists: {
    home: 'ranger',
    build(b) {
      const { metal, metalDark, pale, main, trim } = b.pal, r = b.home.fore;
      b.both('fore', bracer(b, 0.012), hide_(main)); for (const p of scalyLimb(r * 1.2 + 0.016, r * 0.98 + 0.014, -0.02, -0.19, 3)) b.both('fore', p, { c: scales(7, metal, metalDark), v: 0.07 });
      for (const [y, l] of [[-0.06, 0.09], [-0.13, 0.07]] as const) b.both('fore', xf(spike(l, 0.022, 0.02, 4), { r: [0, 0, -1.1], p: [r * 1.1 + 0.02, y, -0.02] }), trim_(pale)); b.both('fore', strap(-0.235, r + 0.02, 0.026), trim_(trim));
    },
  },
  hands: {
    home: 'ranger', hides: ['hands'],
    build(b) {
      const k = b.home.fist; gloves(b, hide_(b.pal.dark), plate_(b.pal.metalDark), 1.04);
      // Claws where the knuckles are.
      for (const z of [-0.32, 0, 0.32]) b.both('hand', xf(horn([[0, 0, 0], [0.012, -0.045, 0.012], [0.006, -0.085, 0.04]], 0.019, 4), { p: [0, -k * 0.42, z * k] }), trim_(b.pal.pale));
    },
  },
  waist: {
    home: 'ranger', asks: ['skirt'],
    build(b) {
      const { hideDark, trim, metal, metalDark, pale, alt } = b.pal;
      belt(b, 'hips', 0.09, 0.2, 0.17, 0.075, hide_(hideDark)); b.part('hips', join(...[-2.4, -1.6, -0.8, 0.8, 1.6, 2.4].map((a) => xf(leaf(0.055, 0.075, 0.018), { p: [Math.sin(a) * 0.212, 0.125, Math.cos(a) * 0.182], r: [0, a, 0] }))), plate_(metal));
      b.part('hips', xf(leaf(0.12, 0.14, 0.035, 0.45), { p: [0, 0.155, 0.178] }), trim_(trim)); b.part('hips', xf(jewel(0.024, 1.2), { p: [0, 0.095, 0.218] }), gem_(b.pal));
      for (const s of ['R', 'L'] as const) hang(b, s, { w0: 0.2, w1: 0.23, len: 0.3, cols: 6, rows: 5, curl: 0.05, hem: pointed(3, 0.055), paint: hem(6, 4, metal, metalDark, alt), out: 0.012 });
      b.part('sash0', join(...[0, 1, 2].map((i) => xf(horn([[0, 0, 0], [0.012, -0.05, 0.0], [0.0, -0.1, 0.01]], 0.015, 4), { p: [0.01 + i * 0.03, -0.05 - i * 0.02, 0.015 - i * 0.02] }))), trim_(pale));
    },
  },
  legs: {
    home: 'ranger', hides: ['thighs', 'shins'],
    build(b) {
      const { main, dark, metal, metalDark, pale } = b.pal, f = b.home;
      trousers(b, hide_(main), hide_(dark)); for (const p of scalyLimb(f.thigh + 0.014, f.thigh * 0.88 + 0.012, -0.05, -0.26, 4, 8)) b.both('leg', p, { c: scales(8, metal, metalDark), v: 0.07 });
      b.both('shin', xf(leaf(0.13, 0.15, 0.036, 0.5), { p: [0, 0.09, f.shin * 0.98], r: [-0.12, 0, 0] }), trim_(pale));
    },
  },
  feet: {
    home: 'ranger', hides: ['feet'],
    build(b) {
      const { main, hideDark, metal, metalDark, pale } = b.pal, r = b.home.shin, { len, ankle, w } = b.home.foot;
      tall(b, { leg: hide_(main), sole: hide_(hideDark), top: -0.07 }); for (const p of scalyLimb(r * 1.24, r * 1.02, -0.06, -0.27, 4, 8)) b.both('shin', p, { c: scales(8, metal, metalDark), v: 0.07 });
      for (const x of [-0.6, 0, 0.6]) b.both('foot', xf(horn([[0, 0, 0], [0, 0.012, 0.045], [0, -0.012, 0.09]], 0.021, 4), { p: [x * w, -ankle * 0.62, len * 0.86 - Math.abs(x) * 0.03] }), trim_(pale));
    },
  },
};

/** Spines in a row, tallest in the middle, along `at`. */
const crest = (at: readonly { p: V3; r: V3; l: number }[], r: number): Poly => join(...at.map((q) => xf(warp(spike(q.l, r, 0, 4), (x, y, z) => [x * 0.5, y, z * 1.25]), { r: q.r, p: q.p })));
const cracks = (p: Palette): Paint => (p.lit ? { c: p.gem, glow: 0.85, v: 0.05, line: 0 } : hide_(p.dark));

/** A dragon, more or less. The heat of it has not gone out yet. */
export const wyrmhide: Family = {
  head: {
    home: 'ranger', hides: ['hair', 'crown', 'beard'], tells: ['hooded'],
    build(b) {
      const { main, dark, metal, pale, trim } = b.pal, S = Math.PI * 2 - 0.7;
      b.part('head', loft([{ y: -0.05, rx: 0.19, rz: 0.175, z: -0.03, open: 0.72 }, { y: 0.08, rx: 0.186, rz: 0.2, z: -0.006, open: 0.8 }, { y: 0.2, rx: 0.19, rz: 0.225, z: 0.008, open: 0.66 }, { y: 0.3, rx: 0.168, rz: 0.23, z: 0.012, open: 0.36, tz: 0.18 }, { y: 0.375, rx: 0.1, rz: 0.16, z: -0.02, open: 0.03, tz: 0.12 }, { y: 0.405, rx: 0.03, rz: 0.06, z: -0.06, open: 0.03 }], { n: 12, arc: [0.7, S], thick: 0.028 }), hide_((f) => (f.nx * f.x + f.nz * (f.z + 0.02) < 0 && f.y < 0.3 ? '#1c161c' : (f.g >> 1) % 3 ? main : dark)));
      // The upper jaw comes down over his brow, teeth and all.
      b.part('head', warp(loft([{ y: 0.225, rx: 0.165, rz: 0.15, z: 0.1 }, { y: 0.285, rx: 0.175, rz: 0.17, z: 0.085, tz: 0.1 }, { y: 0.335, rx: 0.13, rz: 0.15, z: 0.06, tz: 0.2 }], { n: 9 }), (x, y, z) => [x * (z > 0.2 ? 0.72 : 1), y - (z > 0.2 ? 0.03 : 0), z]), hide_(metal)); b.part('head', join(...[-0.1, -0.055, 0.055, 0.1].map((x) => xf(horn([[0, 0, 0], [0, -0.035, 0.004], [0, -0.066, -0.006]], 0.015, 4), { p: [x, 0.225, 0.236 - Math.abs(x) * 0.35] }))), trim_(pale));
      // Horns: out, back, and up again at the tips.
      for (const s of [-1, 1]) { b.part('head', xf(horn([[0.12, 0.31, 0.02], [0.2, 0.375, -0.04], [0.262, 0.42, -0.17], [0.27, 0.45, -0.31], [0.235, 0.545, -0.41]], 0.055, 7), { s: [s, 1, 1] }), trim_((f) => (Math.floor(f.g / 7) % 2 ? pale : trim))); b.part('head', xf(horn([[0.165, 0.2, -0.05], [0.235, 0.21, -0.12], [0.27, 0.25, -0.21]], 0.034, 5), { s: [s, 1, 1] }), trim_(pale)); b.part('head', xf(block(0.05, 0.016, 0.012), { p: [s * 0.062, 0.192, 0.157], r: [0, s * 0.3, s * 0.25] }), { c: b.pal.gem, glow: b.pal.lit ? 1 : 0.4, line: 0, v: 0 }); }
      b.part('head', crest([{ p: [0, 0.375, 0.05], r: [-0.5, 0, 0], l: 0.09 }, { p: [0, 0.39, -0.04], r: [-0.85, 0, 0], l: 0.13 }, { p: [0, 0.35, -0.13], r: [-1.3, 0, 0], l: 0.14 }, { p: [0, 0.26, -0.2], r: [-1.7, 0, 0], l: 0.12 }], 0.032), trim_(pale));
    },
  },
  shoulders: {
    home: 'ranger', tells: ['bulk'],
    build(b) {
      const { main, dark, metal, pale } = b.pal, at = { p: [0.055, 0.04, 0] as V3, r: [0, 0, -0.26] as V3 }, n = 8;
      b.both('pad', xf(loft([{ y: -0.13, rx: 0.15, rz: 0.185 }, { y: -0.01, rx: 0.165, rz: 0.2 }, { y: 0.075, rx: 0.12, rz: 0.15 }, { y: 0.11, rx: 0.04, rz: 0.06 }], { n: 10 }), at), cracks(b.pal));
      // Great scales, the light showing between them.
      for (const [i, [y, rx, rz, c]] of ([[-0.085, 0.157, 0.192, dark], [0.0, 0.17, 0.205, main], [0.075, 0.135, 0.165, metal], [0.118, 0.055, 0.075, main]] as const).entries()) b.both('pad', xf(teeth(n, { y, h: 0.058, tip: 0.05, rx, rz, out: 0.034, turn: i % 2 }), at), hide_(scales(n, c, mix(c, dark, 0.5)), { v: 0.08, top: 0.18 }));
      b.both('pad', xf(crest([{ p: [0.12, 0.05, 0.14], r: [0.55, 0, -0.75], l: 0.17 }, { p: [0.13, 0.085, 0.05], r: [0.18, 0, -0.62], l: 0.25 }, { p: [0.125, 0.09, -0.05], r: [-0.2, 0, -0.56], l: 0.28 }, { p: [0.105, 0.065, -0.145], r: [-0.6, 0, -0.62], l: 0.21 }], 0.045), { p: [0.02, 0.0, 0] }), trim_((f) => (f.y > 0.2 ? pale : mix(pale, dark, 0.35))));
    },
  },
  chest: {
    home: 'ranger', hides: ['torso', 'sleeves', 'forearms'], asks: ['skirt', 'cloak'],
    build(b) {
      const { main, dark, metal, pale, alt } = b.pal, f = b.home, z = f.chest[1], H = 0.29;
      scaly(b, 0.022, main, mix(main, dark, 0.7), hide_(dark), { glow: cracks(b.pal) }); arms(b, hide_(dark), hide_(dark), 0.003);
      for (const p of scalyLimb(f.arm + 0.008, f.arm * 0.94 + 0.01, -0.02, -0.2, 3)) b.both('arm', p, { c: scales(7, main, dark), v: 0.08 });
      // Belly plates in front, spines down the back: one can tell which way it lay.
      for (const [i, y] of [0.2, 0.13, 0.06, -0.01].entries()) b.part('chest', xf(warp(block(0.2 - i * 0.012, 0.075, 0.026, { bev: 0.01, tx: 1.08 }), (x, y2, q) => [x, y2, q - x * x * 1.6]), { p: [0, y, z + 0.052 - Math.max(0, y - 0.12) * 0.3], r: [-0.14, 0, 0] }), hide_(metal));
      if (!b.with.cloak) b.part('chest', crest([0, 1, 2, 3].map((i) => ({ p: [0, H * 0.9 - i * 0.078, -(z + 0.025 + (i === 0 ? -0.02 : 0.01))] as V3, r: [-1.95 - i * 0.12, 0, 0] as V3, l: [0.13, 0.17, 0.15, 0.11][i]! })), 0.036), trim_(pale));
      b.part('chest', collar(f, [{ y: -0.05, g: 0.07 }, { y: 0.045, g: 0.062, tz: -0.25 }], { n: 9 }), hide_(alt));
      const p = hem(6, 5, main, dark, metal);
      hang(b, 'B', { w0: 0.28, w1: 0.34, len: 0.5, cols: 6, rows: 7, curl: 0.09, flare: 0.08, hem: (u) => 0.14 * (1 - Math.abs(u)) + pointed(3, 0.04)(u), paint: p }); hang(b, 'F', { w0: 0.2, w1: 0.2, len: 0.3, cols: 6, rows: 7, curl: 0.05, hem: (u) => 0.1 * (1 - Math.abs(u)) + pointed(3, 0.03)(u), paint: p });
      if (!b.with.skirt) b.part('skirtB', crest([0, 1, 2, 3].map((i) => ({ p: [0, -0.04 - i * 0.1, -0.075 - i * 0.012] as V3, r: [-2.1, 0, 0] as V3, l: 0.12 - i * 0.02 })), 0.03), trim_(pale));
    },
  },
  wrists: {
    home: 'ranger',
    build(b) {
      const { main, dark, pale } = b.pal, r = b.home.fore;
      b.both('fore', bracer(b, 0.012), cracks(b.pal)); for (const p of scalyLimb(r * 1.24 + 0.018, r * 0.98 + 0.016, -0.02, -0.19, 3)) b.both('fore', p, { c: scales(7, main, dark), v: 0.08 });
      b.both('fore', xf(crest([{ p: [0, -0.02, 0], r: [0.5, 0, 0], l: 0.15 }, { p: [0, -0.085, 0], r: [0.75, 0, 0], l: 0.13 }, { p: [0, -0.145, 0], r: [1.0, 0, 0], l: 0.1 }], 0.028), { r: [0, 2.0, 0], p: [r * 0.95, 0, -r * 0.6] }), trim_(pale));
    },
  },
  hands: {
    home: 'ranger', hides: ['hands'],
    build(b) { const k = b.home.fist; gloves(b, hide_(b.pal.dark), hide_(b.pal.main), 1.08); for (const z of [-0.34, 0, 0.34]) b.both('hand', xf(horn([[0, 0, 0], [0.016, -0.055, 0.012], [0.006, -0.11, 0.048]], 0.024, 5), { p: [0, -k * 0.44, z * k] }), trim_(b.pal.pale)); },
  },
  waist: {
    home: 'ranger', asks: ['skirt'],
    build(b) {
      const { hideDark, trim, pale, main, dark, metal } = b.pal;
      belt(b, 'hips', 0.09, 0.205, 0.175, 0.08, hide_(hideDark)); b.part('hips', loft([{ y: 0.115, rx: 0.212, rz: 0.182 }, { y: 0.135, rx: 0.212, rz: 0.182 }], { n: 11 }), trim_(trim));
      // A claw for a buckle, closed round a stone.
      b.part('hips', join(...[-0.7, 0, 0.7].map((a) => xf(horn([[0, 0.075, -0.01], [0, 0.05, 0.05], [0, -0.01, 0.055], [0, -0.05, 0.02]], 0.022, 5), { r: [0, 0, a], p: [0, 0.09, 0.182] }))), trim_(pale)); b.part('hips', xf(jewel(0.034, 1.0), { p: [0, 0.09, 0.2] }), gem_(b.pal, 1));
      for (const s of ['R', 'L'] as const) for (const [k, l, w] of [[1, 0.38, 0.2], [0, 0.23, 0.22]] as const) hang(b, s, { w0: w, w1: w * 1.12, len: l, cols: 4, rows: 4, curl: 0.05, flare: 0.06, hem: (u) => 0.09 * (1 - Math.abs(u)), paint: hem(4, 3, k ? dark : main, mix(main, dark, 0.6), metal), out: 0.01 + (1 - k) * 0.024 });
    },
  },
  legs: {
    home: 'ranger', hides: ['thighs', 'shins'],
    build(b) {
      const { main, dark, pale } = b.pal, f = b.home;
      trousers(b, hide_(dark), hide_(dark)); for (const p of scalyLimb(f.thigh + 0.016, f.thigh * 0.88 + 0.014, -0.05, -0.26, 4, 8)) b.both('leg', p, { c: scales(8, main, dark), v: 0.08 });
      b.both('shin', xf(leaf(0.14, 0.16, 0.045, 0.5), { p: [0, 0.095, f.shin * 0.98], r: [-0.12, 0, 0] }), hide_(main)); b.both('shin', xf(spike(0.1, 0.028, 0, 4), { r: [1.25, 0, 0], p: [0, 0.035, f.shin + 0.03] }), trim_(pale));
    },
  },
  feet: {
    home: 'ranger', hides: ['feet'],
    build(b) {
      const { main, hideDark, dark, pale } = b.pal, r = b.home.shin, { len, ankle, w } = b.home.foot;
      tall(b, { leg: b.pal.lit ? cracks(b.pal) : hide_(dark), foot: hide_(main), sole: hide_(hideDark), top: -0.07 }); for (const p of scalyLimb(r * 1.28, r * 1.04, -0.06, -0.27, 4, 8)) b.both('shin', p, { c: scales(8, main, dark), v: 0.08 });
      for (const x of [-0.62, 0, 0.62]) b.both('foot', xf(horn([[0, 0, 0], [0, 0.02, 0.055], [0, -0.012, 0.115]], 0.027, 5), { p: [x * w, -ankle * 0.6, len * 0.84 - Math.abs(x) * 0.03] }), trim_(pale)); b.both('shin', xf(crest([{ p: [0, -0.1, 0], r: [-0.7, 0, 0], l: 0.1 }, { p: [0, -0.18, 0], r: [-0.8, 0, 0], l: 0.08 }], 0.024), { p: [0, 0, -r * 1.15] }), trim_(pale));
    },
  },
};
