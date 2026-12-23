import { belt, boot, fist, limb } from '../../parts.ts';
import type { Family } from '../catalogue.ts';
import { block, cuff, hang, join, loft, rowPaint, warp, xf } from '../kit.ts';
import { cloth_, hide_, trim_ } from '../palettes.ts';

/** Peaked hood, a cowl thrown over one shoulder, one good pauldron: the ranger as he was. `fine` false: before anybody paid him. */
export const classicLeather = (fine: boolean): Family => ({
  head: {
    home: 'ranger', hides: ['hair', 'crown'], tells: ['hooded'],
    build(b) {
      const { main, dark, alt } = b.pal, S = Math.PI * 2 - 0.6;
      // Peaked and drooping behind; the lower face goes into a scarf.
      const hood = [
        { y: -0.03, rx: 0.172, rz: 0.17, z: -0.02, open: 0.5 }, { y: 0.09, rx: 0.194, rz: 0.208, z: 0.005, open: 0.62 }, { y: 0.21, rx: 0.194, rz: 0.228, z: 0.01, open: 0.6 },
        { y: 0.31, rx: 0.17, rz: 0.24, z: 0, open: 0.26, tz: 0.1 }, { y: 0.385, rx: 0.105, rz: 0.2, z: -0.05, open: 0.03, tz: 0.12 }, { y: 0.43, rx: 0.04, rz: 0.1, z: -0.17, open: 0.03, tz: 0.18 }, { y: 0.42, rx: 0.008, rz: 0.02, z: -0.33, open: 0.03 },
      ];
      b.part('head', loft(fine ? hood : hood.map((r) => ({ ...r, z: r.z > -0.1 ? r.z : r.z * 0.62 })), { n: 12, arc: [0.6, S], thick: 0.03 }), cloth_((f) => (f.nx * f.x + f.nz * (f.z + 0.02) < 0 && f.y < 0.3 ? dark : main), { v: 0.07 }));
      if (fine) b.part('head', loft([{ y: -0.03, rx: 0.13, rz: 0.13, z: 0.01 }, { y: 0.03, rx: 0.146, rz: 0.162, z: 0.02 }, { y: 0.125, rx: 0.148, rz: 0.168, z: 0.022, tz: -0.15 }], { n: 9 }), cloth_(alt));
    },
  },
  shoulders: {
    home: 'ranger',
    build(b) {
      const { main, hide, trim, hideDark } = b.pal;
      const fall = fine ? 0.42 : 0.12;
      b.part('chest', warp(loft([{ y: 0.02, rx: 0.32, rz: 0.24, z: -0.02 }, { y: 0.16, rx: 0.29, rz: 0.215, z: -0.01 }, { y: 0.27, rx: 0.19, rz: 0.16 }, { y: 0.34, rx: 0.1, rz: 0.1 }].map((r, i) => (fine ? r : { ...r, y: r.y + [0.07, 0.03, 0, 0][i]! })), { n: 11 }), (x, y, z) => [x, y - x * fall * (y < 0.2 ? 1 : 0.4), z]), cloth_(main, { v: 0.07 }));
      b.part('chest', xf(block(0.075, 0.075, 0.04, { bev: 0.018 }), { p: [-0.12, 0.23, 0.165], r: [-0.4, -0.3, 0.8] }), trim_(trim));
      // One proper pauldron, on the bow arm only.
      const at = { p: [0.05, 0.02, 0] as const, r: [0, 0, -0.45] as const, s: fine ? 1 : 0.85 };
      b.part('padL', xf(loft([{ y: -0.15, rx: 0.12, rz: 0.15 }, { y: -0.04, rx: 0.135, rz: 0.165 }, { y: 0.07, rx: 0.1, rz: 0.12 }, { y: 0.11, rx: 0.04, rz: 0.05 }], { n: 7 }), at), hide_(hide));
      b.part('padL', xf(loft([{ y: -0.175, rx: 0.122, rz: 0.153 }, { y: -0.135, rx: 0.138, rz: 0.17 }], { n: 7 }), at), fine ? trim_(trim) : hide_(hideDark));
    },
  },
  chest: {
    home: 'ranger', hides: ['torso', 'sleeves', 'forearms'],
    build(b) {
      const { hide, hideDark, trim, pale, main } = b.pal;
      b.part('spine', loft([{ y: -0.04, rx: 0.155, rz: 0.125 }, { y: 0.08, rx: 0.16, rz: 0.13 }, { y: 0.18, rx: 0.185, rz: 0.145 }], { n: 9 }), hide_(hide));
      b.part('chest', loft([{ y: -0.02, rx: 0.182, rz: 0.146 }, { y: 0.12, rx: 0.215, rz: 0.17, z: 0.01 }, { y: 0.23, rx: 0.195, rz: 0.145 }, { y: 0.3, rx: 0.09, rz: 0.09 }], { n: 9 }), hide_(hide));
      // Bandolier: one strap, one diagonal, does most of the asymmetry work on the front.
      b.part('chest', xf(warp(block(0.075, 0.5, 0.03, { bev: 0.008 }), (x, y, z) => [x, y, z + 0.182 - y * y * 0.8]), { p: [0, 0.08, 0], r: [0, 0, 0.72] }), hide_(hideDark));
      if (fine) b.part('chest', xf(block(0.07, 0.07, 0.04, { bev: 0.015 }), { p: [0.05, 0.12, 0.208], r: [0, 0, 0.72] }), trim_(trim));
      b.both('arm', limb(0.29, 0.078, 0.066), cloth_(pale));
      b.both('fore', limb(0.28, 0.064, 0.054), cloth_(pale));
      // Split tunic below the belt, longer at the back.
      const p = rowPaint(4, 2, main, b.pal.trimDark, { v: 0.06 });
      hang(b, 'F', { w0: 0.2, w1: 0.25, len: 0.24, rows: 3, flare: 0.04, hem: (u) => 0.05 * u + 0.05, paint: p, out: -0.012 });
      hang(b, 'B', { w0: 0.24, w1: 0.32, len: 0.34, rows: 3, curl: 0.06, flare: 0.04, hem: (u) => 0.07 * Math.abs(u), paint: p, out: -0.012 });
    },
    asks: ['skirt'],
  },
  wrists: {
    home: 'ranger',
    build(b) {
      const { hide, trim, hideDark } = b.pal;
      b.both('fore', loft([{ y: -0.25, r: 0.066 }, { y: -0.04, rx: 0.087, rz: 0.092 }, { y: -0.02, rx: 0.08, rz: 0.082 }], { n: 7 }), hide_(hide));
      b.both('fore', join(loft([{ y: -0.225, r: 0.072 }, { y: -0.195, r: 0.075 }], { n: 7 }), loft([{ y: -0.09, rx: 0.085, rz: 0.09 }, { y: -0.06, rx: 0.089, rz: 0.094 }], { n: 7 })), fine ? trim_(trim) : hide_(hideDark));
    },
  },
  hands: { home: 'ranger', hides: ['hands'], build(b) { b.sides((s, n) => fist(b, s, n, 0.135, hide_(b.pal.hide), hide_(b.pal.hideDark))); } },
  waist: {
    home: 'ranger',
    build(b) {
      const { hide, hideDark, trim } = b.pal;
      belt(b, 'hips', 0.09, 0.17, 0.142, 0.07, hide_(hideDark), trim_(trim));
      // Pouch and dagger.
      b.part('hips', xf(block(0.1, 0.11, 0.07, { bev: 0.02, tx: 0.85 }), { p: [-0.178, 0.03, 0.05], r: [0, -0.9, 0.05] }), hide_(hide));
      b.part('hips', xf(loft([{ y: -0.3, r: 0.008 }, { y: -0.22, rx: 0.022, rz: 0.03 }, { y: 0, rx: 0.026, rz: 0.034 }], { n: 5 }), { p: [0.195, 0.05, -0.02], r: [0.35, 0, 0.1] }), hide_(hideDark));
      b.part('hips', xf(block(0.035, 0.12, 0.035, { bev: 0.01 }), { p: [0.185, 0.1, -0.04], r: [0.35, 0, 0.1] }), trim_(trim));
    },
  },
  legs: {
    home: 'ranger', hides: ['thighs', 'shins'],
    build(b) {
      const { hideDark, hide } = b.pal;
      b.part('hips', loft([{ y: -0.15, rx: 0.1, rz: 0.1 }, { y: -0.04, rx: 0.168, rz: 0.138, sq: 0.2 }, { y: 0.14, rx: 0.153, rz: 0.123 }], { n: 9 }), hide_(hideDark));
      b.both('leg', limb(0.4, 0.107, 0.078), hide_(hideDark));
      b.both('shin', limb(0.38, 0.076, 0.062), hide_(hide));
    },
  },
  feet: {
    home: 'ranger', hides: ['feet', 'shins'],
    build(b) {
      const { hide, hideDark, main } = b.pal;
      b.both('shin', limb(0.38, 0.076, 0.062), hide_(hide));
      b.both('shin', loft([{ y: -0.3, r: 0.078 }, { y: -0.03, rx: 0.098, rz: 0.102 }, { y: 0.02, rx: 0.108, rz: 0.115, tz: 0.25 }], { n: 7 }), hide_(hide));
      b.both('shin', cuff([{ y: -0.02, r: 0.107, tz: 0.15 }, { y: 0.03, r: 0.114, tz: 0.25 }], { n: 7 }), cloth_(fine ? main : hideDark));
      b.sides((_s, n) => boot(b, n, { ankle: 0.12, w: 0.08, len: 0.23, upper: hide_(hide), sole: hide_(hideDark), cuff: hide_(hideDark), toeUp: 0.04 }));
    },
  },
});
