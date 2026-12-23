import type { Family } from '../catalogue.ts';
import { belt } from '../../parts.ts';
import { bellyForm, block, chestForm, collar, cuff, dome, hang, hipsForm, join, limbForm, loft, mulberry32, ringOf, rock, rowPaint, skirt, tube, warp, xf, type V3 } from '../kit.ts';
import { cloth_, hide_, mix, plate_, trim_ } from '../palettes.ts';
import { chestBand, curtain, elbow, gauntlets, hauberk, hose, knee, leather, quilt, rings, rivets, sabaton, skull, sleeves, steel, vambrace } from './forms.ts';

/** Rust, padding and rope: whatever the last war left lying about. Nothing on the left matches anything on the right. */
export const scrap: Family = {
  head: {
    home: 'warrior', hides: ['crown', 'brows'],
    build(b) {
      const { metal, metalDark, hide } = b.pal, tip = { r: [0.06, 0.4, 0.1] as V3, p: [0.012, 0.005, 0] as V3 };
      // A cooking pot, worn at an angle. It still has its handle.
      b.part('head', xf(warp(loft([{ y: 0.225, rx: 0.186, rz: 0.196 }, { y: 0.33, rx: 0.19, rz: 0.2 }, { y: 0.4, rx: 0.172, rz: 0.182 }, { y: 0.43, rx: 0.12, rz: 0.13 }], { n: 11 }), (x, y, z) => (x > 0.09 && y > 0.3 && z > -0.02 ? [x - 0.035, y - 0.022, z] : [x, y, z])), tip), plate_(metal, { v: 0.12 }));
      b.part('head', xf(loft([{ y: 0.21, rx: 0.2, rz: 0.21 }, { y: 0.245, rx: 0.204, rz: 0.214 }], { n: 11 }), tip), plate_(metalDark, { v: 0.1 }));
      b.part('head', xf(tube([[-0.19, 0.36, 0.05], [-0.25, 0.37, 0.05], [-0.25, 0.27, 0.05], [-0.19, 0.27, 0.05]], [0.014, 0.017, 0.017, 0.014], 5), tip), plate_(metalDark));
      // Rag underneath, tied below the chin.
      b.part('head', curtain({ low: -0.02, top: 0.22, out: 0.0, open: 1.0, n: 9 }), cloth_(b.pal.dark, { v: 0.1 }));
      b.part('head', tube([[-0.13, 0.12, 0.09], [-0.09, -0.02, 0.1], [0, -0.035, 0.105], [0.09, -0.02, 0.1], [0.13, 0.12, 0.09]], [0.014, 0.014, 0.018, 0.014, 0.014], 4), hide_(hide));
    },
  },
  shoulders: {
    home: 'warrior',
    build(b) {
      const { metal, metalDark, main, dark, hide } = b.pal;
      // One plate, on the shield arm. The other shoulder got a rolled blanket.
      const at = { p: [0.05, 0.03, -0.01] as V3, r: [0.08, 0, -0.42] as V3 };
      b.part('padL', xf(warp(loft([{ y: -0.12, rx: 0.17, rz: 0.2, sq: 0.35 }, { y: -0.02, rx: 0.176, rz: 0.2, sq: 0.35 }, { y: 0.07, rx: 0.13, rz: 0.15, sq: 0.3 }, { y: 0.11, rx: 0.05, rz: 0.06 }], { n: 9 }), (x, y, z) => (z > 0.09 && y > -0.05 ? [x, y - 0.01, z - 0.035] : [x, y, z])), at), plate_(metal, { v: 0.13 }));
      b.part('padL', xf(rivets([[0.12, -0.075, 0.13], [0.176, -0.08, 0.0], [0.12, -0.075, -0.13]], 0.018), at), plate_(metalDark));
      b.part('chest', tube([[0.27, 0.27, 0.06], [0.12, 0.22, 0.2], [-0.1, 0.1, 0.235], [-0.26, -0.02, 0.12], [-0.25, -0.03, -0.12], [-0.05, 0.12, -0.225], [0.17, 0.26, -0.17], [0.27, 0.27, -0.06]], [0.022], 5), cloth_(mix(hide, '#b09a72', 0.55), { v: 0.12 }));
      b.part('padR', xf(warp(tube([[-0.02, 0.05, 0.17], [-0.075, 0.075, 0.09], [-0.1, 0.09, 0], [-0.075, 0.075, -0.09], [-0.02, 0.05, -0.17]], [0.055, 0.07, 0.075, 0.07, 0.055], 7), (x, y, z) => [x, y, z]), {}), cloth_(main, { v: 0.12 }));
      b.part('padR', join(...[-0.09, 0.09].map((z) => xf(loft([{ y: -0.014, r: 0.079 }, { y: 0.014, r: 0.079 }], { n: 7 }), { r: [Math.PI / 2, 0, 0], p: [-0.078, 0.076, z] }))), cloth_(dark));
    },
  },
  chest: {
    home: 'warrior', hides: ['torso', 'sleeves'], asks: ['skirt'],
    build(b) {
      const { main, dark, hide, alt, pale } = b.pal, f = b.home, linen = mix(main, pale, 0.42), p = cloth_(linen, { v: 0.09 });
      b.part('spine', quilt(bellyForm(f, 0.03, { n: 18 })), p);
      b.part('chest', quilt(chestForm(f, 0.03, { n: 18 }), 12, 0.03), p);
      b.part('chest', collar(f, [{ y: -0.05, g: 0.06 }, { y: 0.035, g: 0.05, tz: -0.2 }]), cloth_(dark));
      // Patches of rings, sewn on where somebody was hit before.
      const sheet = (w: number, h: number, n: number) => warp(loft([{ y: -h, rx: w * 0.8, rz: 0.012 }, { y: 0, rx: w, rz: 0.014 }, { y: h, rx: w * 0.86, rz: 0.012 }], { n }), (x, y, z) => [x, y, z - x * x * 1.1]);
      b.part('chest', xf(sheet(0.15, 0.12, 6), { p: [-0.09, 0.15, 0.246], r: [-0.05, -0.25, 0.12] }), rings(b.pal, 6));
      b.part('chest', xf(sheet(0.17, 0.13, 6), { p: [0.05, 0.13, -0.24], r: [0.05, Math.PI + 0.1, 0.08] }), rings(b.pal, 6));
      b.part('chest', xf(block(0.13, 0.13, 0.016, { bev: 0.004 }), { p: [0.15, 0.05, 0.232], r: [0, 0.4, -0.12] }), hide_(hide));
      b.both('arm', quilt(limbForm(0.29, f.arm + 0.026, f.arm + 0.02, { n: 12, bulge: 0.02 }), 10, 0.06), p);
      // Torn tails below the belt.
      const row = rowPaint(5, 9, linen, linen, { v: 0.1 });
      hang(b, 'F', { w0: 0.4, w1: 0.44, len: 0.22, cols: 5, rows: 3, curl: 0.1, hem: (u) => 0.05 * Math.sin(u * 9 + 1), paint: row });
      hang(b, 'B', { w0: 0.42, w1: 0.48, len: 0.27, cols: 5, rows: 3, curl: 0.1, hem: (u) => 0.06 * Math.sin(u * 7), paint: { ...row, c: (q) => ((q.g >> 1) % 5 === 1 ? alt : linen) } });
    },
  },
  wrists: {
    home: 'warrior',
    build(b) {
      const { alt, metal, hide } = b.pal, r = b.home.fore;
      b.both('fore', join(...[0, 1, 2, 3].map((i) => cuff([{ y: -0.225 + i * 0.045, r: r * 1.02 + i * 0.003, tx: i % 2 ? 0.2 : -0.16 }, { y: -0.185 + i * 0.045, r: r * 1.06 + i * 0.003, tx: i % 2 ? 0.2 : -0.16 }], { n: 7 }))), cloth_(alt, { v: 0.12 }));
      b.part('foreL', xf(block(0.055, 0.19, 0.022, { bev: 0.006 }), { p: [0.068, -0.13, 0.03], r: [0, 1.1, 0] }), plate_(metal, { v: 0.12 }));
      b.part('foreR', xf(block(0.055, 0.16, 0.022, { bev: 0.006 }), { p: [-0.066, -0.13, 0.036], r: [0, -1.0, 0.1] }), hide_(hide));
    },
  },
  hands: {
    home: 'warrior',
    build(b) {
      const { alt, hide } = b.pal, k = b.home.fist;
      // Fingerless: the hands under it stay bare.
      b.both('hand', loft([{ y: -k * 0.2, rx: k * 0.5, rz: k * 0.5, sq: 0.7 }, { y: k * 0.52, rx: k * 0.5, rz: k * 0.49, sq: 0.7 }], { n: 8 }), cloth_(alt, { v: 0.1 }));
      b.both('hand', xf(block(k * 0.7, 0.03, k * 1.05), { p: [0, k * 0.36, 0], r: [0, 0, 0.3] }), hide_(hide));
    },
  },
  waist: {
    home: 'warrior',
    build(b) {
      const { alt, metalDark, dark } = b.pal, rope = cloth_(mix(b.pal.hide, '#b8a277', 0.6), { v: 0.14 });
      const loop = (y: number, tilt: number) => tube(ringOf(15, 0.262, 0.215, (a) => y + tilt * Math.sin(a + 0.8), -Math.PI, Math.PI).concat([[0, y + tilt * Math.sin(Math.PI + 0.8), -0.215]]), [0.024], 5);
      b.part('hips', join(loop(0.105, 0.012), loop(0.062, -0.014)), rope);
      b.part('hips', join(xf(rock(mulberry32(3), 0.045, { detail: 0, cuts: 0 }), { p: [0.08, 0.085, 0.222] }), tube([[0.08, 0.08, 0.235], [0.1, -0.04, 0.25], [0.09, -0.16, 0.24]], [0.02, 0.022, 0.024], 5), tube([[0.07, 0.08, 0.235], [0.05, -0.02, 0.255], [0.055, -0.1, 0.25]], [0.02, 0.022, 0.024], 5)), rope);
      // A tin cup and a rag, tied on.
      b.part('hips', xf(loft([{ y: -0.08, r: 0.04 }, { y: 0.02, r: 0.046 }], { n: 7, capTop: true }), { p: [-0.255, -0.01, 0.07], r: [0.1, 0, 0.18] }), plate_(metalDark));
      b.part('sash0', xf(loft([{ y: -0.24, rx: 0.06, rz: 0.01, tx: 0.7 }, { y: -0.1, rx: 0.062, rz: 0.012 }, { y: 0.02, rx: 0.026, rz: 0.02 }], { n: 5 }), { r: [0, 0.9, 0], p: [0.03, 0, -0.02] }), cloth_(alt, { c: (f) => (f.y < -0.17 ? dark : alt) }));
    },
  },
  legs: {
    home: 'warrior', hides: ['thighs', 'shins'],
    build(b) {
      const { dark, main, alt } = b.pal, f = b.home;
      b.part('hips', hipsForm(f, 0.012, { sq: 0.25 }), cloth_(dark, { v: 0.09 }));
      b.both('leg', quilt(limbForm(0.36, f.thigh + 0.008, f.thigh * 0.78 + 0.012, { n: 10, bulge: 0.02 }), 8, 0.04), cloth_(dark, { v: 0.09 }));
      b.both('shin', limbForm(0.34, f.shin + 0.004, f.shin * 0.78, { bulge: 0.03 }), cloth_(dark, { v: 0.09 }));
      b.part('legR', xf(loft([{ y: -0.12, rx: 0.075, rz: 0.012 }, { y: 0, rx: 0.09, rz: 0.014 }, { y: 0.1, rx: 0.08, rz: 0.012 }], { n: 6 }), { p: [-0.075, -0.13, 0.105], r: [-0.04, -0.55, 0] }), rings(b.pal, 6));
      b.part('shinL', cuff([{ y: -0.06, r: f.shin * 1.16, tx: 0.12 }, { y: 0.07, r: f.shin * 1.2, tx: -0.1 }], { n: 7 }), cloth_(alt, { v: 0.12 }));
      b.part('shinR', cuff([{ y: -0.22, r: f.shin * 1.02, tx: 0.16 }, { y: -0.15, r: f.shin * 1.08, tx: 0.16 }], { n: 7 }), cloth_(main, { v: 0.12 }));
    },
  },
  feet: {
    home: 'warrior', hides: ['feet'],
    build(b) {
      const { hide, hideDark, alt } = b.pal, r = b.home.shin;
      sabaton(b, { upper: hide_(hide, { v: 0.12 }), sole: hide_(hideDark) });
      b.both('shin', cuff([{ y: -0.315, r: r * 0.92 }, { y: -0.2, r: r * 1.06, tx: 0.1 }, { y: -0.17, r: r * 1.12, tx: 0.1 }], { n: 7 }), hide_(hide, { v: 0.12 }));
      b.both('shin', join(...[-0.285, -0.225].map((y, i) => cuff([{ y, r: r * 1.03, tx: i ? 0.25 : -0.25 }, { y: y + 0.024, r: r * 1.06, tx: i ? 0.25 : -0.25 }], { n: 7 }))), cloth_(alt, { v: 0.12 }));
    },
  },
};

/** The garrison's: rings to the thigh, a kettle hat, round caps. Sound, and the same for everybody. */
export const footman: Family = {
  head: {
    home: 'warrior', hides: ['hair', 'crown', 'brows'],
    build(b) {
      const { metal, metalDark, alt } = b.pal;
      // Wide brim that sheds rain and arrows, a low crown with a comb.
      b.part('head', loft([{ y: 0.205, rx: 0.305, rz: 0.315, z: -0.005 }, { y: 0.225, rx: 0.31, rz: 0.32, z: -0.005 }, { y: 0.275, rx: 0.186, rz: 0.2, z: -0.006 }, { y: 0.27, rx: 0.15, rz: 0.16 }], { n: 14, capTop: false }), plate_((f) => (f.ny < -0.3 ? metalDark : metal)));
      b.part('head', skull({ y: 0.262, h: 0.16, rx: 0.183, rz: 0.198 }), steel(b.pal));
      b.part('head', loft([{ y: 0.268, rx: 0.192, rz: 0.207, z: -0.006 }, { y: 0.298, rx: 0.186, rz: 0.201, z: -0.006 }], { n: 12 }), steel(b.pal, true));
      b.part('head', xf(block(0.03, 0.045, 0.27, { bev: 0.012, tz: 0.6 }), { p: [0, 0.425, -0.012] }), steel(b.pal));
      // Quilted hood under it.
      b.part('head', curtain({ low: -0.075, top: 0.25, out: 0.035, open: 0.95, n: 12 }), cloth_(alt, { v: 0.08 }));
      b.part('head', tube([[-0.155, 0.1, 0.08], [-0.1, -0.02, 0.11], [0, -0.04, 0.115], [0.1, -0.02, 0.11], [0.155, 0.1, 0.08]], [0.012, 0.013, 0.016, 0.013, 0.012], 4), leather(b.pal));
    },
  },
  shoulders: {
    home: 'warrior', tells: ['bulk'],
    build(b) {
      const at = { p: [0.045, 0.02, -0.005] as V3, r: [0, 0, -0.34] as V3 };
      // Plain round caps with a rolled edge, strapped over the padding.
      b.both('pad', xf(loft([{ y: -0.1, rx: 0.168, rz: 0.19 }, { y: -0.015, rx: 0.172, rz: 0.194 }, { y: 0.065, rx: 0.135, rz: 0.155 }, { y: 0.115, rx: 0.06, rz: 0.07 }], { n: 10 }), at), steel(b.pal));
      b.both('pad', xf(loft([{ y: -0.125, rx: 0.176, rz: 0.198 }, { y: -0.092, rx: 0.183, rz: 0.206 }], { n: 10 }), at), steel(b.pal, true));
      b.both('pad', xf(dome([[0, -0.045], [0.04, -0.02], [0.04, 0.02], [0, 0.045], [-0.04, 0.02], [-0.04, -0.02]], [{ s: 1, z: 0 }, { s: 0.4, z: 0.028 }], 0.01), { p: [0.13, 0.1, 0], r: [-0.95, Math.PI / 2, 0] }), trim_(b.pal.trim));
      b.both('pad', xf(quilt(loft([{ y: -0.2, rx: 0.13, rz: 0.15 }, { y: -0.09, rx: 0.155, rz: 0.178 }], { n: 12 }), 10, 0.05), at), cloth_(b.pal.alt));
    },
  },
  chest: {
    home: 'warrior', hides: ['torso', 'sleeves', 'forearms'],
    build(b) {
      const { alt: main, altDark: dark } = b.pal, f = b.home;
      hauberk(b, { low: 0.3 });
      b.part('chest', quilt(collar(f, [{ y: -0.055, g: 0.075 }, { y: 0.02, g: 0.062 }, { y: 0.055, g: 0.058, tz: -0.2 }], { n: 12 }), 12, 0.05), cloth_(main));
      b.both('fore', quilt(limbForm(0.28, f.fore + 0.012, f.fore * 0.9 + 0.006, { n: 10 }), 8, 0.05), cloth_(main));
      // The padding is longer than the mail.
      skirt(b, { from: 0.0, len: 0.43, full: 0.62, g: -0.006, n: 14, rows: 2, pleat: 0.02, paint: cloth_(main, { c: (q) => (q.y < -0.39 ? dark : main) }) });
    },
  },
  wrists: {
    home: 'warrior',
    build(b) {
      b.both('fore', vambrace(b, 0.008, { flare: 0.006 }), leather(b.pal));
      for (const y of [-0.205, -0.115]) b.both('fore', cuff([{ y, r: b.home.fore * 1.0 + 0.016 + (y + 0.205) * 0.12 }, { y: y + 0.036, r: b.home.fore * 1.03 + 0.018 + (y + 0.205) * 0.12 }], { n: 8 }), steel(b.pal, true));
    },
  },
  hands: { home: 'warrior', hides: ['hands'], build(b) { gauntlets(b, { skin: leather(b.pal), plate: leather(b.pal, true), cuff: leather(b.pal), flare: 0.012 }); } },
  waist: {
    home: 'warrior', asks: ['skirt'],
    build(b) {
      const { hide, hideDark, trim } = b.pal;
      belt(b, 'hips', 0.085, 0.262, 0.215, 0.085, hide_(hideDark));
      b.part('hips', xf(loft([{ y: -0.006, r: 0.062 }, { y: 0.018, r: 0.055 }], { n: 9 }), { r: [Math.PI / 2, 0, 0], p: [0, 0.085, 0.222] }), trim_(trim));
      b.part('hips', xf(block(0.018, 0.09, 0.02), { p: [0, 0.085, 0.244] }), hide_(hideDark));
      // A purse, and the end of the belt hanging down.
      b.part('hips', xf(loft([{ y: -0.15, rx: 0.05, rz: 0.035 }, { y: -0.08, rx: 0.075, rz: 0.05 }, { y: 0.01, rx: 0.055, rz: 0.03 }], { n: 7 }), { p: [-0.245, 0.03, 0.07], r: [0, -1.05, 0.12] }), hide_(hide));
      b.part('skirtF', xf(block(0.062, 0.3, 0.016, { bev: 0.004 }), { p: [0.045, -0.12, b.with.skirt ? 0.24 : 0.135], r: [b.with.skirt ? -0.3 : -0.16, 0, 0.03] }), hide_(hideDark));
    },
  },
  legs: {
    home: 'warrior', hides: ['thighs', 'shins'],
    build(b) {
      hose(b, cloth_(b.pal.dark), cloth_(b.pal.dark));
      knee(b, 0.072, steel(b.pal));
      b.both('shin', cuff([{ y: -0.055, r: b.home.shin * 1.1 }, { y: -0.03, r: b.home.shin * 1.1 }], { n: 7 }), leather(b.pal));
    },
  },
  feet: {
    home: 'warrior', hides: ['feet'],
    build(b) {
      const r = b.home.shin;
      sabaton(b, { upper: leather(b.pal), sole: leather(b.pal, true), plate: steel(b.pal), cuff: leather(b.pal, true) });
      b.both('shin', cuff([{ y: -0.31, r: r * 0.92 }, { y: -0.17, r: r * 1.1 }, { y: -0.1, r: r * 1.12 }, { y: -0.075, r: r * 1.18 }], { n: 8 }), leather(b.pal));
      b.both('shin', xf(block(0.085, 0.19, 0.02, { bev: 0.006, tx: 1.15 }), { p: [0, -0.2, r * 1.1], r: [-0.07, 0, 0] }), steel(b.pal, true));
    },
  },
};

/** The town guard's better half: a coat of plates over rings, a nose guard, a mail curtain. */
export const wardmail: Family = {
  head: {
    home: 'warrior', hides: ['hair', 'crown', 'brows'],
    build(b) {
      const { trim } = b.pal;
      b.part('head', skull({ y: 0.21, h: 0.27, rx: 0.176, rz: 0.193, point: 0.75, n: 10, low: 0.03 }), steel(b.pal));
      // Four ribs up to the point, a brow band, a guard down the nose.
      for (const a of [0, 1.571, 3.142, 4.712]) b.part('head', xf(tube([[0, 0.23, 0.196], [0, 0.33, 0.165], [0, 0.425, 0.075], [0, 0.485, 0.0]], [0.015, 0.014, 0.012, 0.01], 4, 0.8), { r: [0, a, 0] }), trim_(trim));
      b.part('head', loft([{ y: 0.188, rx: 0.185, rz: 0.202, z: -0.006 }, { y: 0.24, rx: 0.183, rz: 0.2, z: -0.006 }], { n: 12 }), trim_(trim));
      b.part('head', xf(block(0.042, 0.15, 0.026, { bev: 0.008, tx: 1.25 }), { p: [0, 0.155, 0.203], r: [0.04, 0, 0] }), trim_(trim));
      b.part('head', xf(loft([{ y: 0, r: 0.018 }, { y: 0.05, r: 0.002 }], { n: 5 }), { p: [0, 0.475, -0.012] }), trim_(trim));
      b.part('head', warp(curtain({ low: -0.13, top: 0.21, out: 0.085, open: 0.62, n: 14 }), (x, y, z) => [x, y < -0.1 ? y + 0.03 * Math.cos(Math.atan2(x, z) * 9) : y, z]), rings(b.pal, 28));
    },
  },
  shoulders: {
    home: 'warrior', tells: ['bulk'],
    build(b) {
      const at = { p: [0.055, 0.03, -0.005] as V3, r: [0, 0, -0.26] as V3 }, ridge = (x: number, y: number, z: number): V3 => [x, y + 0.035 * Math.max(0, 1 - Math.abs(z) / 0.07) * (y > 0 ? 1 : 0), z];
      // Solid: square caps with a ridge over the top and one lame below.
      b.both('pad', xf(warp(loft([{ y: -0.1, rx: 0.19, rz: 0.215, sq: 0.62, tx: 0.1 }, { y: 0.01, rx: 0.186, rz: 0.208, sq: 0.6, tx: 0.1 }, { y: 0.09, rx: 0.13, rz: 0.15, sq: 0.5, x: -0.01 }, { y: 0.115, rx: 0.06, rz: 0.07, x: -0.02 }], { n: 8 }), ridge), at), steel(b.pal));
      b.both('pad', xf(loft([{ y: -0.128, rx: 0.198, rz: 0.223, sq: 0.62, tx: 0.1 }, { y: -0.088, rx: 0.2, rz: 0.226, sq: 0.62, tx: 0.1 }], { n: 8 }), at), trim_(b.pal.trim));
      b.both('pad', xf(loft([{ y: -0.215, rx: 0.15, rz: 0.176, sq: 0.55 }, { y: -0.115, rx: 0.18, rz: 0.205, sq: 0.6 }], { n: 8 }), at), steel(b.pal, true));
      b.fine(() => b.both('pad', xf(rivets([[0.13, -0.05, 0.165], [0.187, -0.045, 0.06], [0.187, -0.045, -0.06], [0.13, -0.05, -0.165]], 0.017), at), trim_(b.pal.trim)));
    },
  },
  chest: {
    home: 'warrior', hides: ['torso', 'sleeves', 'forearms'],
    build(b) {
      const { main, metal, metalDark, dark } = b.pal, f = b.home, N = 14;
      hauberk(b, { low: 0.24, g: 0.02 });
      // Small plates in rows on a cloth coat, like bricks in a wall.
      const coat = (row0: number) => plate_((q) => { const row = Math.floor(q.g / N) + row0, col = q.g % N; return (row + (col >> 1)) % 2 ? metal : (col + row) % 3 ? mix(metal, metalDark, 0.5) : metalDark; }, { v: 0.08 });
      const h = f.rig.neckY - f.rig.chestY, [x, z] = f.chest, g = 0.05;
      b.part('spine', loft([{ y: -0.02, rx: f.waist[0] + g, rz: f.waist[1] + g, sq: 0.24 }, { y: 0.06, rx: f.waist[0] + g + 0.012, rz: f.waist[1] + g + 0.01, sq: 0.24 }, { y: 0.13, rx: x * 0.76 + g, rz: z * 0.84 + g, sq: 0.26 }, { y: 0.2, rx: x * 0.84 + g, rz: z * 0.9 + g, sq: 0.28 }], { n: N }), coat(0));
      b.part('chest', loft([{ y: 0.02, rx: x * 0.88 + g, rz: z * 0.95 + g, z: 0.01, sq: 0.3 }, { y: h * 0.26, rx: x * 0.98 + g, rz: z * 1.02 + g, z: 0.014, sq: 0.32 }, { y: h * 0.48, rx: x * 1.0 + g, rz: z * 1.04 + g, z: 0.014, sq: 0.32 }, { y: h * 0.7, rx: x * 0.94 + g, rz: z * 0.95 + g, z: 0.004, sq: 0.28 }, { y: h * 0.88, rx: x * 0.72 + g, rz: z * 0.78 + g, z: -0.004, sq: 0.2 }], { n: N }), coat(1));
      b.part('chest', join(chestBand(b, 0.86, 0.03, 0.058, { wide: -0.06 })), cloth_(dark));
      b.part('spine', loft([{ y: -0.055, rx: f.waist[0] + g + 0.008, rz: f.waist[1] + g + 0.008, sq: 0.24 }, { y: -0.015, rx: f.waist[0] + g + 0.006, rz: f.waist[1] + g + 0.006, sq: 0.24 }], { n: N }), cloth_(main));
      sleeves(b, cloth_(main), cloth_(main));
      b.both('arm', loft([{ y: -0.255, rx: f.arm + 0.032, rz: f.arm + 0.038 }, { y: -0.12, rx: f.arm + 0.022, rz: f.arm + 0.028 }, { y: 0.03, rx: f.arm + 0.014, rz: f.arm + 0.018 }], { n: 10 }), rings(b.pal, 10));
      b.part('chest', collar(f, [{ y: -0.06, g: 0.08 }, { y: 0.045, g: 0.062, tz: -0.18 }], { n: 12 }), rings(b.pal, 12));
    },
  },
  wrists: {
    home: 'warrior',
    build(b) {
      const r = b.home.fore;
      b.both('fore', vambrace(b, 0.01, { flare: 0.012 }), leather(b.pal, true));
      // Splints side by side, held by two straps.
      b.both('fore', join(...[-1.9, -0.95, 0, 0.95, 1.9].map((a) => xf(block(0.036, 0.19, 0.016, { bev: 0.005, tx: 1.35 }), { p: [Math.sin(a) * (r + 0.021), -0.125, Math.cos(a) * (r + 0.026)], r: [-0.12 * Math.cos(a), a, 0] }))), steel(b.pal));
      b.both('fore', elbow(0.07), steel(b.pal));
      b.both('fore', join(...[-0.2, -0.075].map((y) => cuff([{ y, r: r + 0.03 + (y + 0.2) * 0.13 }, { y: y + 0.022, r: r + 0.032 + (y + 0.2) * 0.13 }], { n: 8 }))), trim_(b.pal.trimDark));
    },
  },
  hands: { home: 'warrior', hides: ['hands'], build(b) { gauntlets(b, { skin: leather(b.pal), plate: steel(b.pal), cuff: leather(b.pal, true), flare: 0.02, knuckles: trim_(b.pal.trim) }); } },
  waist: {
    home: 'warrior', asks: ['skirt'],
    build(b) {
      const { trim, main, dark, hide } = b.pal;
      belt(b, 'hips', 0.09, 0.268, 0.222, 0.08, hide_(hide));
      b.part('hips', join(...[-1.25, -0.62, 0, 0.62, 1.25, 2.2, 3.14, 4.08].map((a) => xf(dome([[-0.035, -0.042], [0.035, -0.042], [0.035, 0.042], [-0.035, 0.042]], [{ s: 1, z: 0 }, { s: 0.7, z: 0.014 }], 0.006), { p: [Math.sin(a) * 0.272, 0.09, Math.cos(a) * 0.226], r: [0, a, 0] }))), trim_(trim));
      // Short tabard, cut like a swallow's tail.
      const tail = (u: number) => -0.1 * (1 - Math.abs(u)) + 0.02, paint = rowPaint(4, 3, main, dark);
      for (const s of ['F', 'B'] as const) {
        hang(b, s, { w0: 0.23, w1: 0.3, len: 0.42, thick: 0.02, curl: 0.03, hem: tail, paint, out: 0.045 });
        hang(b, s, { w0: 0.05, w1: 0.06, len: 0.3, cols: 2, thick: 0.02, curl: 0, paint: cloth_(trim), out: 0.062, rows: 3 });
      }
    },
  },
  legs: {
    home: 'warrior', hides: ['thighs', 'shins'],
    build(b) {
      hose(b, rings(b.pal, 7), rings(b.pal, 7));
      b.both('leg', xf(block(0.13, 0.25, 0.03, { bev: 0.012, tx: 0.9 }), { p: [0.055, -0.17, 0.108], r: [-0.08, 0.42, 0] }), steel(b.pal));
      b.both('leg', xf(block(0.1, 0.23, 0.028, { bev: 0.012, tx: 0.9 }), { p: [0.13, -0.16, 0.02], r: [-0.02, 1.4, 0.05] }), steel(b.pal, true));
      knee(b, 0.08, steel(b.pal), { fan: 0.055 });
      b.both('shin', cuff([{ y: -0.05, r: b.home.shin * 1.12 }, { y: -0.025, r: b.home.shin * 1.12 }], { n: 7 }), leather(b.pal));
    },
  },
  feet: {
    home: 'warrior', hides: ['feet'],
    build(b) {
      const r = b.home.shin;
      sabaton(b, { upper: leather(b.pal), sole: leather(b.pal, true), plate: steel(b.pal), cuff: trim_(b.pal.trimDark) });
      b.both('shin', cuff([{ y: -0.31, r: r * 0.94 }, { y: -0.15, r: r * 1.12 }, { y: -0.075, r: r * 1.1 }], { n: 8 }), leather(b.pal));
      b.both('shin', join(...[-1.0, -0.33, 0.33, 1.0].map((a) => xf(block(0.05, 0.21, 0.018, { bev: 0.006, tx: 1.2 }), { p: [Math.sin(a) * (r * 1.1), -0.19, Math.cos(a) * (r * 1.16)], r: [-0.06 * Math.cos(a), a, 0] }))), steel(b.pal));
      b.both('shin', join(...[-0.27, -0.12].map((y) => cuff([{ y, r: r * 1.14 + (y + 0.27) * 0.1 }, { y: y + 0.022, r: r * 1.15 + (y + 0.27) * 0.1 }], { n: 8 }))), trim_(b.pal.trimDark));
    },
  },
};
