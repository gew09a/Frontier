import type { Family } from '../catalogue.ts';
import { belt } from '../../parts.ts';
import { bellyForm, block, buckle, chestForm, clothRow, collar, cuff, feather, hang, join, leaf, loft, ringOf, stud, tube, warp, xf, type Poly, type V3 } from '../kit.ts';
import { cloth_, fur_, hide_, mix, plate_, trim_ } from '../palettes.ts';
import { arms, bracer, gloves, jerkin, lacing, pelt, pouch, skin_, strap, strapping, tall, trousers } from './forms.ts';

/** Skins of whatever died last, tied on with cord. */
export const hide: Family = {
  head: {
    home: 'ranger', hides: ['crown'],
    build(b) {
      const { fur, main, dark } = b.pal;
      // Cap with a fur brim, flaps over the ears, and the tail left on.
      b.part('head', loft([{ y: 0.24, rx: 0.168, rz: 0.18, z: -0.008 }, { y: 0.33, rx: 0.16, rz: 0.17, z: -0.012 }, { y: 0.405, rx: 0.11, rz: 0.12, z: -0.016 }, { y: 0.435, rx: 0.03, rz: 0.035, z: -0.02 }], { n: 9 }), skin_(b.pal));
      b.part('head', loft([{ y: 0.225, rx: 0.186, rz: 0.2, z: -0.008 }, { y: 0.27, rx: 0.2, rz: 0.214, z: -0.008 }, { y: 0.305, rx: 0.178, rz: 0.19, z: -0.01 }], { n: 11 }), fur_(fur));
      b.part('head', pelt(ringOf(13, 0.196, 0.21, 0.27, 0, Math.PI * 2, -0.008), 0.075, 0.03, { lie: 0.35, seed: 3 }), fur_(fur));
      for (const s of [-1, 1]) { b.part('head', xf(loft([{ y: -0.19, rx: 0.018, rz: 0.05, x: 0.012 }, { y: -0.13, rx: 0.026, rz: 0.075, x: 0.008 }, { y: 0.02, rx: 0.026, rz: 0.08 }], { n: 7 }), { p: [s * 0.168, 0.21, 0.0], r: [0, 0, s * 0.05] }), skin_(b.pal, true)); b.part('head', tube([[s * 0.172, 0.03, 0.01], [s * 0.176, -0.05, 0.02], [s * 0.165, -0.11, 0.03]], [0.008, 0.008, 0.012], 4), cloth_(b.pal.pale)); }
      const w = b.bone('head'), t = b.bone('hat1');
      b.part('head', tube([[0.03, 0.3, -0.19], [0.05, 0.2, -0.27], [0.055, 0.03, -0.28], [0.04, -0.12, -0.25]], [0.04, 0.05, 0.05, 0.008], 6), fur_((f) => (Math.floor(f.g / 6) % 2 ? dark : mix(fur, main, 0.3))), (_x, y) => (y > 0.25 ? [[w, 1]] : [[t, 1]]));
    },
  },
  shoulders: {
    home: 'ranger',
    build(b) {
      const { fur, hide: h } = b.pal;
      // A whole skin over the left shoulder, legs and all, held by a cord.
      b.part('chest', warp(loft([{ y: 0.03, rx: 0.3, rz: 0.215, z: -0.012, open: 0.1 }, { y: 0.17, rx: 0.268, rz: 0.2, z: -0.006, open: 0.1 }, { y: 0.27, rx: 0.17, rz: 0.15, open: 0.1 }, { y: 0.325, rx: 0.1, rz: 0.1, open: 0.1 }], { n: 9, arc: [0.1, Math.PI + 0.5], thick: 0.02 }), (x, y, z) => [x, y - Math.max(0, x) * 0.42 * (y < 0.22 ? 1 : 0.3) + Math.max(0, -x) * 0.2, z]), skin_(b.pal));
      b.part('chest', pelt(ringOf(12, 0.3, 0.215, (a) => 0.035 - Math.max(0, Math.sin(a)) * 0.126, 0.1, Math.PI + 0.4, -0.012), 0.1, 0.034, { lie: 0.3, seed: 8 }), fur_(fur));
      b.part('chest', pelt(ringOf(9, 0.13, 0.125, 0.3, 0.2, Math.PI * 1.2, 0), 0.085, 0.032, { lie: 1.0, seed: 5, up: true }), fur_(fur));
      b.part('chest', tube([[0.05, 0.28, 0.13], [-0.06, 0.2, 0.18], [-0.17, 0.08, 0.15], [-0.215, 0.02, 0.02], [-0.17, 0.06, -0.14], [-0.03, 0.2, -0.17]], [0.012], 4), hide_(mix(h, '#b8a277', 0.5)));
    },
  },
  chest: {
    home: 'ranger', hides: ['torso'], asks: ['skirt'],
    build(b) {
      const { alt, fur, pale, dark, main } = b.pal, f = b.home, H = 0.29, z = f.chest[1];
      const open = (q: { x: number; y: number; nz: number }) => q.nz > 0.5 && Math.abs(q.x) < 0.045 + Math.max(0, q.y) * 0.1;
      b.part('spine', bellyForm(f, 0.014), skin_(b.pal)); b.part('chest', chestForm(f, 0.014, { n: 13, top: 0.94 }), hide_((q) => (open(q) ? pale : q.x > 0.02 && q.z < 0 ? alt : main), { v: 0.09 }));
      b.part('chest', lacing(0.0, H * 0.72, 4, 0.05, (y) => z * 1.04 + 0.03 - Math.max(0, y - 0.15) * 0.25), hide_(mix(dark, '#b8a277', 0.5), { line: 0.4 }));
      for (const s of [-1, 1]) b.part('chest', pelt([0, 1, 2, 3, 4].map((i): V3 => [s * (0.055 + i * 0.008), 0.0 + i * 0.055, z * 1.02 + 0.016 - i * i * 0.0035]), 0.055, 0.02, { lie: 0.9, seed: 11 + s }), fur_(fur));
      // Armholes with the fur left on: the shirt comes out of them.
      b.both('arm', pelt(ringOf(9, f.arm * 1.05, f.arm * 1.1, 0.0), 0.07, 0.024, { lie: 0.5, seed: 21 }), fur_(fur));
      const row = { ...skin_(b.pal), c: (q: { g: number }) => ((q.g >> 1) % 5 === 3 ? alt : main) };
      hang(b, 'F', { w0: 0.27, w1: 0.32, len: 0.17, cols: 5, rows: 2, curl: 0.08, hem: (u) => 0.05 * Math.sin(u * 6 + 2), paint: row }); hang(b, 'B', { w0: 0.28, w1: 0.34, len: 0.23, cols: 5, rows: 2, curl: 0.08, hem: (u) => 0.06 * Math.sin(u * 8), paint: row });

    },
  },
  wrists: {
    home: 'ranger',
    build(b) {
      const { fur, pale } = b.pal, r = b.home.fore;
      b.both('fore', bracer(b, 0.012), skin_(b.pal, true)); b.both('fore', pelt(ringOf(8, r * 1.2, r * 1.28, -0.045), 0.06, 0.022, { lie: 0.75, seed: 4, up: true }), fur_(fur));
      b.both('fore', join(strap(-0.2, r + 0.018, 0.016, 0.2), strap(-0.16, r + 0.022, 0.016, -0.2), strap(-0.12, r + 0.027, 0.016, 0.2)), hide_(mix(pale, b.pal.hide, 0.4), { line: 0.5 }));
    },
  },
  hands: { home: 'ranger', hides: ['hands'], build(b) { gloves(b, skin_(b.pal), skin_(b.pal, true), 1.08); } },
  waist: {
    home: 'ranger', asks: ['skirt'],
    build(b) {
      const { fur, pale, main } = b.pal, cord = hide_(mix(b.pal.hide, '#b8a277', 0.5), { v: 0.12 });
      b.part('hips', join(...[0.112, 0.075].map((y, i) => tube([...ringOf(13, 0.186, 0.156, (a) => y + (i ? -0.01 : 0.01) * Math.sin(a + 1), -Math.PI, Math.PI), [0, y, -0.156] as V3], [0.017], 5))), cord);
      // Loincloth of fur, a tooth for a toggle, one paw left hanging.
      const p = fur_((f) => (clothRow(f.g, 4) >= 3 ? main : fur));
      hang(b, 'F', { w0: 0.19, w1: 0.17, len: 0.3, rows: 4, hem: (u) => 0.07 * (1 - u * u), paint: p, out: 0.018 }); hang(b, 'B', { w0: 0.24, w1: 0.23, len: 0.34, rows: 4, hem: (u) => 0.08 * (1 - u * u), paint: p, out: 0.018 });
      b.part('hips', xf(loft([{ y: -0.05, r: 0.004 }, { y: 0.0, r: 0.017 }, { y: 0.05, r: 0.012 }], { n: 5 }), { p: [0.03, 0.095, 0.182], r: [0, 0, 1.2] }), cloth_(pale));
      b.part('sash0', join(tube([[0, 0, 0], [0.02, -0.12, 0.01], [0.015, -0.22, 0]], [0.018, 0.026, 0.034], 5)), fur_(fur));
    },
  },
  legs: {
    home: 'ranger', hides: ['thighs', 'shins'],
    build(b) {
      const { alt, dark } = b.pal, f = b.home;
      trousers(b, skin_(b.pal, true), skin_(b.pal, true), 0.008);
      // Mended with whatever there was.
      b.part('legR', xf(warp(block(0.11, 0.13, 0.014, { bev: 0.004 }), (x, y, z) => [x, y, z - x * x * 3]), { p: [-0.03, -0.17, f.thigh + 0.008], r: [-0.05, -0.2, 0.15] }), hide_(alt)); b.part('legL', xf(warp(block(0.1, 0.1, 0.014, { bev: 0.004 }), (x, y, z) => [x, y, z - x * x * 3]), { p: [0.05, -0.1, f.thigh * 0.95 + 0.006], r: [0, 0.5, -0.1] }), hide_(b.pal.hide));
      b.part('shinL', cuff([{ y: -0.05, r: f.shin * 1.14, tx: 0.1 }, { y: 0.06, r: f.shin * 1.2, tx: -0.08 }], { n: 7 }), hide_(alt)); b.both('leg', strap(-0.33, f.thigh * 0.9, 0.02, 0.1), hide_(mix(dark, '#b8a277', 0.4)));
    },
  },
  feet: {
    home: 'ranger', hides: ['feet'],
    build(b) {
      const { fur, hideDark, pale } = b.pal, r = b.home.shin;
      tall(b, { leg: skin_(b.pal), sole: hide_(hideDark), top: -0.12, wide: 1.06 });
      b.both('shin', pelt(ringOf(9, r * 1.2, r * 1.26, -0.13), 0.085, 0.03, { lie: 0.55, seed: 6, up: false }), fur_(fur)); b.both('shin', pelt(ringOf(9, r * 1.12, r * 1.18, -0.125), 0.06, 0.026, { lie: 0.4, seed: 9, up: true }), fur_(fur));
      b.both('shin', join(strap(-0.32, r * 1.08, 0.016, 0.3), strap(-0.27, r * 1.14, 0.016, -0.3)), hide_(mix(pale, b.pal.hide, 0.4), { line: 0.5 }));
    },
  },
};

/** Somebody who lives off the woods and does not go hungry: a slouch hat, a fur collar, more pockets than he needs. */
export const trapper: Family = {
  head: {
    home: 'ranger', hides: ['crown'],
    build(b) {
      const { main, dark, hideDark, pale, alt } = b.pal;
      // Brim pinned up on the left, pulled down over the right eye.
      const bend = (x: number, y: number, z: number): V3 => { const d = Math.hypot(x, z); return d < 0.2 ? [x, y, z] : [x > 0.12 ? x - (d - 0.2) * 0.62 : x, y + (x > 0.05 ? (d - 0.18) * 1.15 * Math.min(1, (x - 0.05) * 9) : 0) - Math.max(0, z - 0.1) * 0.24 - Math.max(0, -z - 0.12) * 0.22 - Math.max(0, -x - 0.1) * 0.16, z]; };
      const R = 0.35, brim = (y: number, k: number) => ({ y, rx: R * k * 0.95, rz: R * k * 1.02, z: -0.01 });
      b.part('head', warp(loft([brim(0.262, 0.44), brim(0.258, 0.97), brim(0.272, 1), brim(0.29, 0.45)], { n: 16 }), bend), hide_((f) => (f.ny < -0.2 ? dark : main), { v: 0.06 }));
      b.part('head', warp(loft([{ y: 0.265, rx: 0.176, rz: 0.19 }, { y: 0.36, rx: 0.158, rz: 0.18, z: -0.004 }, { y: 0.425, rx: 0.12, rz: 0.155, z: -0.01 }, { y: 0.43, rx: 0.05, rz: 0.11, z: -0.012 }], { n: 10 }), (x, y, z) => [x, y - (y > 0.41 ? 0.028 * (1 - Math.min(1, Math.abs(x) / 0.07)) : 0), z]), hide_(main, { v: 0.06 }));
      b.part('head', loft([{ y: 0.285, rx: 0.183, rz: 0.197 }, { y: 0.322, rx: 0.177, rz: 0.192 }], { n: 10 }), hide_(hideDark));
      // Two feathers, one long, one broken.
      const at = (a: number, len: number, w: number, c: string) => b.part('head', xf(feather(len, w, 0.25), { r: [-0.9, 0.35 + a, -0.35 - a], p: [0.18, 0.3, 0.02] }), cloth_(c, { v: 0.1 }));
      at(0, 0.44, 0.066, pale); at(0.35, 0.26, 0.055, alt);
      b.part('head', xf(stud(0.026), { p: [0.186, 0.305, 0.03], r: [0, 1.4, 0] }), trim_(b.pal.trim));
    },
  },
  shoulders: {
    home: 'ranger', tells: ['bulk'],
    build(b) {
      const { fur, main } = b.pal, dip = (a: number) => 0.24 - 0.09 * Math.abs(Math.sin(a)) - 0.02 * Math.max(0, Math.cos(a));
      // A thick collar of fur, lying on a short yoke.
      b.part('chest', warp(loft([{ y: 0.1, rx: 0.3, rz: 0.212, z: -0.008 }, { y: 0.19, rx: 0.27, rz: 0.196, z: -0.004 }, { y: 0.3, rx: 0.13, rz: 0.125 }], { n: 12 }), (x, y, z) => [x, y - Math.abs(x) * 0.18, z]), skin_(b.pal));
      b.part('chest', pelt(ringOf(15, 0.245, 0.182, dip), 0.13, 0.05, { lie: 0.72, seed: 2 }), fur_(fur)); b.part('chest', pelt(ringOf(13, 0.18, 0.15, (a) => dip(a) + 0.055, 0.2, Math.PI * 2 + 0.2), 0.115, 0.046, { lie: 0.95, seed: 7 }), fur_(mix(fur, main, 0.22)));
      b.part('chest', pelt(ringOf(10, 0.13, 0.125, 0.3, 0.7, Math.PI * 2 - 0.7), 0.1, 0.042, { lie: 0.75, seed: 12, up: true }), fur_(fur));
      b.part('chest', xf(buckle(0.03, 0.034), { p: [0, 0.2, 0.196], r: [-0.4, 0, 0] }), trim_(b.pal.trim));
    },
  },
  chest: {
    home: 'ranger', hides: ['torso', 'sleeves', 'forearms'], asks: ['skirt'],
    build(b) {
      const { main, alt, hideDark, trim, pale, dark } = b.pal, f = b.home, z = f.chest[1], seam = hide_(pale, { line: 0.3 });
      jerkin(b, 0.02, skin_(b.pal), hide_((q) => (Math.abs(q.x) > 0.15 && q.y < 0.18 ? dark : main), { v: 0.075 }));
      arms(b, cloth_(alt), cloth_(alt), 0.006);
      // Two belts crossed over the breast, pouches on one of them, stitches down the front.
      for (const s of [-1, 1]) b.part('chest', xf(warp(block(0.058, 0.52, 0.024, { bev: 0.007 }), (x, y, q) => [x, y, q + z + 0.044 - y * y * 0.95]), { p: [0, 0.075, s * 0.004], r: [0, 0, s * 0.66] }), hide_(hideDark));
      for (const s of [-1, 1]) b.part('chest', xf(warp(block(0.058, 0.5, 0.024, { bev: 0.007 }), (x, y, q) => [x, y, q + z + 0.03 - y * y * 0.95]), { p: [0, 0.075, 0], r: [0, Math.PI, s * 0.66] }), hide_(hideDark));
      b.part('chest', xf(stud(0.036), { p: [0, 0.075, z + 0.062] }), trim_(trim));
      for (const [px, py] of [[0.1, -0.005], [0.155, -0.055]] as const) { const q = pouch(0.062, 0.07, 0.036), t = { p: [px, py, z + 0.05 - px * px * 2.4] as V3, r: [0, px * 2.6, 0.66] as V3 }; b.part('chest', xf(q.bag, t), hide_(b.pal.hide)); b.part('chest', xf(q.flap, t), hide_(hideDark)); }
      b.fine(() => b.part('chest', join(...[0.13, 0.17, 0.21].map((y) => xf(block(0.06, 0.01, 0.008), { p: [0, y, z + 0.036 - (y - 0.12) * 0.2] }))), seam));
      const p = { ...skin_(b.pal), c: (q: { g: number }) => (clothRow(q.g, 5) >= 3 ? dark : main) };
      hang(b, 'F', { w0: 0.28, w1: 0.34, len: 0.24, cols: 5, rows: 4, curl: 0.09, hem: () => 0, paint: p }); hang(b, 'B', { w0: 0.29, w1: 0.36, len: 0.27, cols: 5, rows: 4, curl: 0.09, paint: p });
    },
  },
  wrists: {
    home: 'ranger',
    build(b) {
      const { pale, hideDark } = b.pal, r = b.home.fore;
      b.both('fore', bracer(b, 0.014, { flare: 0.014 }), hide_(b.pal.hide)); b.both('fore', join(strap(-0.235, r + 0.018, 0.026), strap(-0.045, r * 1.24 + 0.026, 0.026)), hide_(hideDark));
      b.both('fore', xf(lacing(-0.215, -0.065, 4, 0.03, (y) => r + 0.03 + (y + 0.215) * 0.14, 0.006), { r: [0, 0.6, 0] }), hide_(pale, { line: 0.3 }));
    },
  },
  hands: { home: 'ranger', hides: ['hands'], build(b) { gloves(b, hide_(b.pal.hide), hide_(b.pal.hideDark)); } },
  waist: {
    home: 'ranger',
    build(b) {
      const { hide: h, hideDark, trim, metal, pale } = b.pal;
      belt(b, 'hips', 0.09, 0.196, 0.166, 0.07, hide_(hideDark), trim_(trim));
      for (const [a, w, k] of [[-0.95, 0.09, 1.1], [-1.75, 0.08, 1], [2.45, 0.1, 1.2], [3.6, 0.085, 1]] as const) { const q = pouch(w, 0.1 * k, 0.058), t = { p: [Math.sin(a) * 0.212, 0.035, Math.cos(a) * 0.182] as V3, r: [0, a, 0] as V3 }; b.part('hips', xf(q.bag, t), hide_(h)); b.part('hips', xf(q.flap, t), hide_(mix(h, hideDark, 0.6))); b.fine(() => b.part('hips', xf(stud(0.012), { p: [t.p[0] * 1.17, 0.045, t.p[2] * 1.2], r: t.r }), trim_(trim))); }
      // Skinning knife, a snare rolled up.
      const k = { p: [0.21, 0.06, 0.03] as V3, r: [0.25, 0, 0.12] as V3 };
      b.part('hips', xf(loft([{ y: -0.27, r: 0.008 }, { y: -0.18, rx: 0.018, rz: 0.034 }, { y: 0.01, rx: 0.02, rz: 0.036 }], { n: 5 }), k), hide_(hideDark)); b.part('hips', xf(loft([{ y: 0.0, r: 0.017 }, { y: 0.07, r: 0.019 }, { y: 0.11, r: 0.024 }], { n: 5 }), k), cloth_(pale)); b.part('hips', xf(block(0.05, 0.018, 0.05), { p: [0.21, 0.066, 0.031], r: [0.25, 0, 0.12] }), plate_(metal));
    },
  },
  legs: {
    home: 'ranger', hides: ['thighs', 'shins'],
    build(b) {
      const { dark, hide: h } = b.pal, f = b.home;
      trousers(b, hide_(dark), hide_(dark));
      b.both('shin', xf(loft([{ y: -0.075, rx: 0.052, rz: 0.012 }, { y: 0, rx: 0.066, rz: 0.018 }, { y: 0.075, rx: 0.05, rz: 0.012 }], { n: 7 }), { p: [0, 0.012, f.shin * 1.02], r: [-0.08, 0, 0] }), hide_(h));
      b.both('leg', xf(warp(block(0.075, 0.27, 0.014, { bev: 0.004 }), (x, y, z) => [x, y, z - x * x * 2]), { p: [f.thigh * 0.9, -0.18, 0], r: [0, Math.PI / 2, 0.08] }), hide_(h));
    },
  },
  feet: {
    home: 'ranger', hides: ['feet'],
    build(b) {
      const { hide: h, hideDark, pale, fur } = b.pal, r = b.home.shin;
      tall(b, { leg: hide_(h), sole: hide_(hideDark), fold: hide_(hideDark), top: -0.05 });
      b.both('shin', lacing(-0.33, -0.13, 4, 0.036, (y) => r * 1.06 + 0.012 + (y + 0.33) * 0.12, 0.006), hide_(pale, { line: 0.3 })); b.both('shin', pelt(ringOf(8, r * 1.24, r * 1.3, -0.045), 0.045, 0.022, { lie: 0.35, seed: 3, up: true }), fur_(fur));
    },
  },
};

/** Boiled leather and studs, everything heavy on the bow arm, a hood that comes to a point. */
export const scout: Family = {
  head: {
    home: 'ranger', hides: ['hair', 'crown'], tells: ['hooded'],
    build(b) {
      const { main, dark, trim } = b.pal, S = Math.PI * 2 - 0.6;
      const rings = [
        { y: -0.05, rx: 0.2, rz: 0.19, z: -0.02, open: 0.55 }, { y: 0.07, rx: 0.186, rz: 0.2, z: 0.0, open: 0.72 }, { y: 0.2, rx: 0.19, rz: 0.222, z: 0.012, open: 0.62 },
        { y: 0.3, rx: 0.168, rz: 0.238, z: 0.012, open: 0.3, tz: 0.22 }, { y: 0.37, rx: 0.11, rz: 0.2, z: -0.03, open: 0.03, tz: 0.24 }, { y: 0.44, rx: 0.062, rz: 0.12, z: -0.14, open: 0.03, tz: 0.1 }, { y: 0.47, rx: 0.028, rz: 0.05, z: -0.27, open: 0.03 }, { y: 0.45, rx: 0.004, rz: 0.01, z: -0.39, open: 0.03 },
      ];
      b.part('head', loft(rings, { n: 12, arc: [0.6, S], thick: 0.028 }), hide_((f) => (f.nx * f.x + f.nz * (f.z + 0.02) < 0 && f.y < 0.3 ? dark : main)));
      // A leather brow that keeps rain off the eyes, studded.
      b.part('head', loft([{ y: 0.235, rx: 0.2, rz: 0.245, z: 0.012 }, { y: 0.285, rx: 0.186, rz: 0.25, z: 0.014, tz: 0.14 }], { n: 8, arc: [-1.15, 1.15], thick: 0.022 }), hide_(b.pal.hideDark));
      b.fine(() => { for (const a of [-0.8, -0.4, 0, 0.4, 0.8]) b.part('head', xf(stud(0.013), { p: [Math.sin(a) * 0.196, 0.268 + Math.cos(a) * 0.02, 0.014 + Math.cos(a) * 0.25], r: [0, a, 0] }), trim_(trim)); });
    },
  },
  shoulders: {
    home: 'ranger', tells: ['bulk'],
    build(b) {
      const { trim, main, hideDark } = b.pal, at = { p: [0.052, 0.03, 0] as V3, r: [0, 0, -0.36] as V3 };
      const plate = (y: number, k: number): Poly => xf(loft([{ y: -0.085, rx: 0.15, rz: 0.178, sq: 0.35 }, { y: -0.01, rx: 0.15, rz: 0.176, sq: 0.35 }, { y: 0.06, rx: 0.115, rz: 0.135, sq: 0.3 }, { y: 0.09, rx: 0.05, rz: 0.06 }], { n: 9 }), { p: [0.052, 0.03 + y, 0], r: [0, 0, -0.36], s: k });
      // Three layers on the left. The right makes do with a strap and a cap.
      b.part('padL', plate(-0.11, 0.86), hide_(hideDark)); b.part('padL', plate(-0.045, 1.0), hide_(main)); b.part('padL', plate(0.04, 1.08), hide_(b.pal.hide));
      b.part('padL', join(...[-0.125, -0.04, 0.0].map((y, i) => xf(loft([{ y: -0.095, rx: 0.156, rz: 0.184, sq: 0.35 }, { y: -0.075, rx: 0.158, rz: 0.186, sq: 0.35 }], { n: 9 }), { p: [0.052, 0.03 + [-0.11, -0.045, 0.04][i]! + y * 0, 0], r: [0, 0, -0.36], s: [0.86, 1, 1.08][i]! }))), hide_(hideDark, { line: 0.6 }));
      b.part('padL', join(...[-1.1, -0.55, 0, 0.55, 1.1].map((a) => xf(xf(stud(0.02), { r: [0, Math.PI / 2 - a, 0], p: [Math.cos(a) * 0.17, 0.02, Math.sin(a) * 0.198] }), at))), trim_(trim));
      b.part('padR', xf(loft([{ y: -0.12, rx: 0.115, rz: 0.14 }, { y: -0.02, rx: 0.12, rz: 0.145 }, { y: 0.07, rx: 0.075, rz: 0.09 }, { y: 0.09, rx: 0.03, rz: 0.04 }], { n: 8 }), { p: [-0.04, 0.02, 0], r: [0, 0, 0.4] }), hide_(main)); b.part('padR', xf(loft([{ y: -0.135, rx: 0.119, rz: 0.144 }, { y: -0.1, rx: 0.123, rz: 0.148 }], { n: 8 }), { p: [-0.04, 0.02, 0], r: [0, 0, 0.4] }), hide_(hideDark));
      b.part('chest', xf(warp(block(0.055, 0.5, 0.022, { bev: 0.006 }), (x, y, z) => [x, y, z + 0.196 - y * y * 0.8]), { p: [0, 0.12, 0], r: [0, 0, -0.95] }), hide_(hideDark)); b.part('chest', xf(warp(block(0.055, 0.5, 0.022, { bev: 0.006 }), (x, y, z) => [x, y, z + 0.186 - y * y * 0.8]), { p: [0, 0.12, 0], r: [0, Math.PI, 0.95] }), hide_(hideDark));
    },
  },
  chest: {
    home: 'ranger', hides: ['torso', 'sleeves', 'forearms'], asks: ['skirt'],
    build(b) {
      const { main, dark, trim, alt, hide: h } = b.pal, f = b.home, z = f.chest[1];
      jerkin(b, 0.018, skin_(b.pal, true), skin_(b.pal), { n: 12 }); arms(b, cloth_(alt), cloth_(alt), 0.005);
      // Breastplate of boiled hide, moulded, laced at the sides.
      b.part('chest', warp(loft([{ y: -0.045, rx: 0.15, rz: 0.165, z: 0.018, sq: 0.35 }, { y: 0.09, rx: 0.185, rz: 0.186, z: 0.02, sq: 0.4 }, { y: 0.2, rx: 0.165, rz: 0.166, z: 0.014, sq: 0.35 }, { y: 0.245, rx: 0.12, rz: 0.14, z: 0.004, sq: 0.2 }], { n: 10 }), (x, y, c) => [x, y, c > 0.05 ? c + 0.018 * Math.max(0, 1 - Math.abs(Math.abs(x) - 0.075) / 0.06) : c]), hide_(h));
      b.part('chest', loft([{ y: -0.062, rx: 0.153, rz: 0.168, z: 0.018, sq: 0.35 }, { y: -0.03, rx: 0.158, rz: 0.172, z: 0.018, sq: 0.35 }], { n: 10 }), hide_(b.pal.hideDark));
      b.part('chest', join(...[-0.11, -0.055, 0, 0.055, 0.11].flatMap((x) => [xf(stud(0.013), { p: [x, 0.205, z + 0.044 - x * x * 1.6] }), xf(stud(0.013), { p: [x, 0.02, z + 0.052 - x * x * 1.6] })])), trim_(trim));
      b.part('chest', join(...[-0.12, -0.04, 0.04, 0.12].flatMap((x) => [0.05, 0.14].map((y) => xf(stud(0.013), { p: [x, y, -(z + 0.034 - x * x * 1.6)], r: [0, Math.PI, 0] })))), trim_(trim)); b.part('chest', collar(f, [{ y: -0.05, g: 0.055 }, { y: 0.02, g: 0.042, tz: -0.2 }], { n: 9 }), cloth_(alt));
      // Studded strips instead of a skirt.
      const strip = hide_((q) => ((q.g >> 1) >= 4 ? trim : main));
      for (const [sd, xs] of [['F', [-0.095, 0, 0.095]], ['B', [-0.1, 0, 0.1]]] as const) for (const x of xs) hang(b, sd, { w0: 0.086, w1: 0.092, len: sd === 'F' ? 0.23 : 0.27, cols: 2, rows: 3, curl: 0.0, x, hem: (u) => 0.03 * (1 - Math.abs(u)), paint: strip }); for (const sd of ['R', 'L'] as const) for (const x of [-0.05, 0.05]) hang(b, sd, { w0: 0.086, w1: 0.092, len: 0.24, cols: 2, rows: 3, curl: 0, x, hem: (u) => 0.03 * (1 - Math.abs(u)), paint: { ...strip, c: (q) => ((q.g >> 1) >= 4 ? trim : dark) } });
    },
  },
  wrists: {
    home: 'ranger',
    build(b) {
      const { hide: h, hideDark, trim, main } = b.pal, r = b.home.fore;
      b.both('fore', bracer(b, 0.014, { flare: 0.016 }), hide_(main));
      // The bow arm needs more: a plate from wrist to elbow.
      b.part('foreL', xf(warp(block(0.09, 0.23, 0.022, { bev: 0.008, tx: 1.35 }), (x, y, z) => [x, y, z - x * x * 4]), { p: [0.0, -0.135, r + 0.03], r: [-0.13, 0, 0] }), hide_(h)); b.part('foreL', join(...[-0.2, -0.135, -0.07].map((y) => xf(stud(0.014), { p: [0, y, r + 0.046 + (y + 0.2) * 0.13] }))), trim_(trim));
      b.both('fore', join(strap(-0.22, r + 0.02, 0.024), strap(-0.1, r * 1.12 + 0.026, 0.024)), hide_(hideDark));
    },
  },
  hands: { home: 'ranger', hides: ['hands'], build(b) { gloves(b, hide_(b.pal.hideDark), hide_(b.pal.main)); } },
  waist: {
    home: 'ranger',
    build(b) {
      const { hideDark, trim, main, metal } = b.pal;
      belt(b, 'hips', 0.09, 0.19, 0.16, 0.065, hide_(hideDark), trim_(trim));
      // A second belt slung low, and the long knife it carries.
      b.part('hips', warp(loft([{ y: 0.0, rx: 0.198, rz: 0.17 }, { y: 0.045, rx: 0.194, rz: 0.166 }], { n: 12 }), (x, y, z) => [x, y + x * -0.28 - 0.01, z]), hide_(main));
      const k = { p: [0.215, 0.0, 0.0] as V3, r: [0.45, 0, 0.1] as V3 };
      b.part('hips', xf(loft([{ y: -0.38, r: 0.008 }, { y: -0.28, rx: 0.02, rz: 0.036 }, { y: 0.0, rx: 0.024, rz: 0.04 }], { n: 6 }), k), hide_(hideDark)); b.part('hips', xf(loft([{ y: -0.02, rx: 0.028, rz: 0.045 }, { y: 0.02, rx: 0.028, rz: 0.045 }], { n: 6 }), k), trim_(trim)); b.part('hips', xf(join(block(0.026, 0.12, 0.03, { y0: 0.03, bev: 0.008 }), block(0.034, 0.022, 0.095, { y0: 0.02 })), k), plate_(metal)); b.part('hips', xf(loft([{ y: 0.15, r: 0.012 }, { y: 0.17, r: 0.024 }, { y: 0.19, r: 0.014 }], { n: 6 }), k), trim_(trim));
      const q = pouch(0.09, 0.1, 0.06), t = { p: [-0.198, 0.055, 0.04] as V3, r: [0, -1.2, 0] as V3 }; b.part('hips', xf(q.bag, t), hide_(b.pal.hide)); b.part('hips', xf(q.flap, t), hide_(hideDark));
    },
  },
  legs: {
    home: 'ranger', hides: ['thighs', 'shins'],
    build(b) {
      const { dark, main, trim, hideDark } = b.pal, f = b.home;
      trousers(b, cloth_(dark), cloth_(dark));
      b.both('leg', xf(warp(block(0.14, 0.24, 0.022, { bev: 0.008, tx: 1.1 }), (x, y, z) => [x, y, z - x * x * 3]), { p: [0.03, -0.17, f.thigh + 0.012], r: [-0.1, 0.25, 0] }), hide_(main)); b.both('leg', join(strap(-0.24, f.thigh * 0.95 + 0.012, 0.024), strap(-0.1, f.thigh * 1.03 + 0.012, 0.024)), hide_(hideDark));
      b.both('shin', xf(leaf(0.13, 0.15, 0.03), { p: [0, 0.08, f.shin * 1.0], r: [-0.12, 0, 0] }), hide_(b.pal.hide)); b.both('shin', xf(stud(0.016), { p: [0, 0.03, f.shin + 0.04] }), trim_(trim));
    },
  },
  feet: {
    home: 'ranger', hides: ['feet'],
    build(b) {
      const { hide: h, hideDark, trim, main } = b.pal, r = b.home.shin;
      tall(b, { leg: hide_(h), sole: hide_(hideDark), toe: hide_(hideDark), cuff: hide_(hideDark), top: -0.055 });
      b.both('shin', xf(warp(block(0.1, 0.24, 0.02, { bev: 0.008, tx: 1.25 }), (x, y, z) => [x, y, z - x * x * 4]), { p: [0, -0.2, r * 1.12 + 0.01], r: [-0.08, 0, 0] }), hide_(main)); b.both('shin', join(strap(-0.29, r * 1.12, 0.024), strap(-0.19, r * 1.2, 0.024), strap(-0.09, r * 1.26, 0.024)), hide_(hideDark)); b.fine(() => b.both('shin', join(...[-0.29, -0.19, -0.09].map((y) => xf(buckle(0.018, 0.02), { p: [r * 1.2, y, 0], r: [0, Math.PI / 2, 0] }))), trim_(trim)));
    },
  },
};
