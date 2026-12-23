import { chain } from '../../body.ts';
import { belt, boot, fist, limb } from '../../parts.ts';
import type { Family } from '../catalogue.ts';
import { bellyForm, block, dome, hipsForm, join, limbForm, loft, skirtWeights, tube, warp, xf, type Facet, type V3 } from '../kit.ts';
import { cloth_, gem_, hide_, trim_ } from '../palettes.ts';

/** Layered robe, floppy wide-brimmed hat, bell sleeves: the mage as she was. `fine` false: her first year, no gold yet. */
const N = 16;
const pleat = (x: number, y: number, z: number): V3 => { const k = 1 + 0.045 * Math.sin(Math.atan2(x, z) * 8) * Math.min(1, Math.max(0, -y * 1.6)); return [x * k, y, z * k]; };

export const classicCloth = (fine: boolean): Family => ({
  head: {
    home: 'mage', hides: ['crown'],
    build(b) {
      const { main, dark, alt, trim } = b.pal, W = fine ? 0.4 : 0.33;
      // Brim dips at the brow and kicks up at the back; the point flops over on two bones.
      const brim = (y: number, dy: number, k: number) => ({ y: y + dy, rx: W * k, rz: W * k, z: -0.01, tz: -0.05 });
      const wav = (x: number, y: number, z: number): V3 => { const d = Math.hypot(x, z); return [x, y + (d > 0.25 ? Math.sin(Math.atan2(x, z) * 2 + 0.7) * 0.035 + Math.sin(Math.atan2(x, z) * 3) * 0.02 : 0) - (z < -0.2 ? (z + 0.2) * 0.16 : 0), z]; };
      b.part('head', warp(loft([{ ...brim(0.285, -0.015, 0.45) }, brim(0.285, -0.02, 0.98), brim(0.285, 0, 1), brim(0.285, 0.03, 0.45)], { n: 14 }), wav), cloth_((f) => (Math.hypot(f.x, f.z) > W * 0.96 ? (fine ? trim : dark) : f.ny < 0 ? dark : main)));
      const hb = [b.bone('head'), b.bone('hat1'), b.bone('hat2')] as const, t = fine ? 1 : 0.86;
      b.part('head', loft([
        { y: 0.29, rx: 0.185, rz: 0.195, z: 0 }, { y: 0.42 * t + 0.03 * (1 - t), rx: 0.155, rz: 0.165, z: -0.01 }, { y: 0.55 * t, rx: 0.115, rz: 0.12, z: -0.045, x: 0.01 }, { y: 0.66 * t, rx: 0.08, rz: 0.08, z: -0.12, x: 0.03 }, { y: 0.72 * t, rx: 0.045, rz: 0.045, z: -0.23, x: 0.06, tz: 0.6 }, { y: 0.69 * t, rx: 0.006, rz: 0.006, z: -0.33, x: 0.09 },
      ], { n: 9 }), cloth_(main, { v: 0.07 }), (_x, y, z) => (y < 0.5 * t ? [[hb[0], 1]] : z > -0.17 ? [[hb[1], 1]] : [[hb[2], 1]]));
      b.part('head', loft([{ y: 0.305, rx: 0.192, rz: 0.202 }, { y: 0.375, rx: 0.176, rz: 0.186, z: -0.004 }], { n: 9 }), cloth_(fine ? alt : b.pal.altDark));
      if (fine) b.part('head', xf(dome([[0, -0.055], [0.05, 0], [0, 0.055], [-0.05, 0]], [{ s: 1, z: 0 }, { s: 0.7, z: 0.025 }], 0.03), { p: [0.03, 0.35, 0.185], r: [-0.2, 0.1, 0] }), trim_(trim));
    },
  },
  shoulders: {
    home: 'mage',
    build(b) {
      const { main, dark, pale, trim } = b.pal;
      // A short stiff capelet with an edge.
      const mantle = [{ y: 0.02, rx: 0.36, rz: 0.27, z: -0.01, tx: 0 }, { y: 0.06, rx: 0.355, rz: 0.265, z: -0.01 }, { y: 0.2, rx: 0.29, rz: 0.21, z: 0 }, { y: 0.32, rx: 0.13, rz: 0.12, z: 0 }];
      const k = fine ? 1 : 0.94;
      b.part('chest', warp(loft(mantle.map((r) => ({ ...r, rx: r.rx * k, rz: r.rz * k })), { n: 12 }), (x, y, z) => [x, y - (z < 0 ? z * z * 1.3 : -z * z * 0.6), z]), cloth_((f) => (f.g < 12 ? (fine ? trim : main) : dark)));
      if (!fine) { b.part('chest', loft([{ y: 0.27, rx: 0.135, rz: 0.125 }, { y: 0.36, rx: 0.13, rz: 0.12, tz: -0.2 }], { n: 9 }), cloth_(main)); return; }
      // Crescent and star on its back, and a high collar behind the hat.
      const moon = tube([0, 1, 2, 3, 4, 5, 6].map((i): V3 => { const a = 0.9 + i * 0.75; return [Math.cos(a) * 0.066, Math.sin(a) * 0.066, 0]; }), [0.004, 0.017, 0.024, 0.027, 0.024, 0.017, 0.004], 4, 0.6);
      b.part('chest', xf(join(moon, xf(dome([[0, -0.034], [0.026, 0], [0, 0.034], [-0.026, 0]], [{ s: 1, z: -0.008 }, { s: 0.6, z: 0.012 }], 0), { p: [0.022, 0.012, 0] })), { p: [0, 0.128, -0.205], r: [-0.62, Math.PI, 0] }), { c: pale, v: 0.02, line: 0 });
      if (!b.with.hooded) b.part('chest', loft([{ y: 0.26, rx: 0.15, rz: 0.14, z: 0 }, { y: 0.36, rx: 0.19, rz: 0.19, z: 0, tz: -0.35 }, { y: 0.44, rx: 0.235, rz: 0.24, z: 0, tz: -0.55 }], { n: 9, arc: [0.75, Math.PI * 2 - 0.75], thick: 0.022 }), cloth_((f) => (f.nz * f.z < 0 ? pale : main), { v: 0.04 }));
      b.part('chest', xf(dome([[0, -0.05], [0.045, 0], [0, 0.05], [-0.045, 0]], [{ s: 1, z: 0 }, { s: 0.6, z: 0.03 }], 0.01), { p: [0, 0.2, 0.225], r: [-0.4, 0, 0] }), gem_(b.pal));
    },
    asks: ['hooded'],
  },
  chest: {
    home: 'mage', hides: ['torso', 'sleeves', 'forearms'],
    build(b) {
      const { main, pale } = b.pal, f = b.home;
      b.part('spine', bellyForm(f, 0.016), cloth_(main));
      b.part('chest', loft([{ y: -0.03, rx: 0.2, rz: 0.165 }, { y: 0.12, rx: 0.235, rz: 0.19, z: 0.01 }, { y: 0.24, rx: 0.21, rz: 0.16 }, { y: 0.31, rx: 0.1, rz: 0.1 }], { n: 10 }), cloth_((q) => (q.nz > 0.8 && Math.abs(q.x) < 0.1 ? pale : main)));
      b.part('hips', hipsForm(f, 0.012, { low: 0.08 }), cloth_(main));
      b.both('arm', limb(0.28, 0.095, 0.08), cloth_(main));
      b.both('fore', limbForm(0.27, 0.074, 0.058), cloth_(main));
    },
  },
  wrists: {
    home: 'mage',
    build(b) {
      const { main, pale, trim, dark } = b.pal;
      // Bell sleeve: narrow at the elbow, swallowing the wrist. The lining shows from the front.
      const k = fine ? 1 : 0.8;
      b.both('fore', loft([{ y: -0.285, rx: 0.135 * k, rz: 0.17 * k, z: -0.045, tz: 0.18 }, { y: -0.255, rx: 0.135 * k, rz: 0.168 * k, z: -0.042, tz: 0.18 }, { y: -0.12, rx: 0.1, rz: 0.11, z: -0.015 }, { y: 0.02, rx: 0.08, rz: 0.08 }], { n: 9 }), cloth_((f) => (f.ny < -0.8 ? pale : f.y < -0.255 ? (fine ? trim : dark) : main)));
      b.both('fore', xf(limb(0.17, 0.046, 0.046), { p: [0, -0.1, 0] }), cloth_(pale));
    },
  },
  hands: { home: 'mage', hides: ['hands'], build(b) { b.sides((s, n) => fist(b, s, n, 0.148, hide_(b.pal.hide), hide_(fine ? b.pal.alt : b.pal.hideDark))); } },
  waist: {
    home: 'mage',
    build(b) {
      const { alt, altDark, pale, trim } = b.pal, red = cloth_(alt, { v: 0.07 });
      belt(b, 'hips', 0.1, 0.207, 0.183, 0.11, red);
      b.part('hips', xf(block(0.1, 0.1, 0.08, { bev: 0.025 }), { p: [0.18, 0.1, 0.11], r: [0, 0.8, 0.4] }), red);
      const sash = chain([b.bone('sash0')], [0.5]);
      for (const [w, l, r] of [[0.1, 0.46, 0.1], [0.085, 0.36, -0.16]] as const) b.part('sash0', xf(loft([{ y: -l, rx: w * 0.62, rz: 0.012, tx: 0.5 }, { y: -l * 0.5, rx: w * 0.55, rz: 0.014 }, { y: 0.02, rx: w * 0.38, rz: 0.018 }], { n: 4 }), { r: [0, 0.75, r] }), red, sash);
      // Spellbook on the right hip: fat, clasped, cream page block.
      const bk = { p: [-0.235, -0.02, 0.05] as V3, r: [0.05, -0.12, -0.14] as V3 };
      b.part('hips', xf(join(xf(block(0.022, 0.26, 0.2, { bev: 0.006 }), { p: [0.045, 0, 0] }), xf(block(0.022, 0.26, 0.2, { bev: 0.006 }), { p: [-0.045, 0, 0] }), xf(block(0.1, 0.26, 0.02, { bev: 0.006 }), { p: [0, 0, -0.095] })), bk), hide_(altDark));
      b.part('hips', xf(block(0.075, 0.235, 0.175), bk), cloth_(pale));
      b.part('hips', xf(join(block(0.125, 0.03, 0.212), xf(block(0.012, 0.09, 0.09, { bev: 0.004 }), { p: [-0.06, 0, 0] })), bk), trim_(trim));
    },
  },
  legs: {
    home: 'mage', hides: ['thighs'], tells: ['skirt'],
    build(b) {
      const { main, dark, pale, trim } = b.pal;
      const rings = [
        { y: 0.16, rx: 0.175, rz: 0.145 }, { y: 0.02, rx: 0.2, rz: 0.175 }, { y: -0.22, rx: 0.265, rz: 0.25, z: -0.005 },
        { y: -0.5, rx: 0.34, rz: 0.345, z: -0.02 }, { y: -0.645, rx: 0.385, rz: 0.4, z: -0.03 }, { y: -0.7, rx: 0.4, rz: 0.42, z: -0.035 },
      ].reverse();
      // Coat open over a pale under-robe. Colour is chosen per facet by angle.
      const coat = (f: Facet): string => {
        const a = Math.abs(Math.atan2(f.x, f.z)), hem = fine ? trim : dark;
        if (f.ny < -0.7) return dark;
        if (a < 0.36) return pale;
        if (a < 0.62 || f.y < -0.645) return hem;
        // Darker gores down the sides and a pale train behind keep the view of the back alive.
        if (fine && a > 2.95) return pale;
        if (a > 2.6) return dark;
        return a > 1.2 && a < 1.75 ? dark : main;
      };
      b.part('hips', warp(loft(rings, { n: N }), pleat), cloth_(coat, { fade: [-0.7, -0.1, 0.72] }), skirtWeights(b, 0.02, 0.24));
      b.both('leg', limb(0.36, 0.1, 0.085), cloth_(b.pal.altDark));
    },
  },
  feet: {
    home: 'mage', hides: ['feet', 'shins'],
    build(b) {
      b.both('shin', limb(0.34, 0.085, 0.07), hide_(b.pal.hide));
      b.sides((_s, n) => boot(b, n, { ankle: 0.12, w: 0.085, len: 0.23, upper: hide_(b.pal.hide), sole: hide_(b.pal.hideDark), cuff: fine ? trim_(b.pal.trim) : hide_(b.pal.hideDark), toeUp: 0.06 }));
    },
  },
});
