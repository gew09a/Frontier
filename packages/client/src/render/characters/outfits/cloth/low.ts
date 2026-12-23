import { chain } from '../../body.ts';
import { belt } from '../../parts.ts';
import type { Family } from '../catalogue.ts';
import { block, buckle, clothRow, collar, cuff, dome, hang, hipsForm, join, limbForm, loft, mulberry32, ringOf, rock, skirt, stud, tube, warp, xf, type Facet, type V3 } from '../kit.ts';
import { cloth_, hide_, mix, plate_, trim_ } from '../palettes.ts';
import { bell, bodice, cowl, inside, linen, mantle, mitts, round, shoes, sleeves } from './forms.ts';

const tatter = (k: number, d: number) => (a: number): number => d * (0.5 * Math.sin(a * k + 1) + 0.5 * Math.sin(a * (k * 2 + 1) + 2));

/** Whatever was left when the others had chosen. One patch holds another. */
export const rags: Family = {
  head: {
    home: 'mage', hides: ['crown', 'hair'], tells: ['hooded'],
    build(b) {
      const { main, dark, alt } = b.pal;
      // A cowl that has been slept in: slumped to one side.
      b.part('head', warp(cowl({ tail: 0.05, low: -0.09, wide: 0.012, n: 11 }), (x, y, z) => [x + Math.max(0, y - 0.25) * 0.28 + Math.max(0, -z - 0.1) * 0.22, y - Math.max(0, y - 0.32) * 0.5 - Math.max(0, x) * 0.08, z]), cloth_((f) => (inside(f) ? dark : main), { v: 0.1 }));
      b.part('head', xf(block(0.1, 0.09, 0.014, { bev: 0.003 }), { p: [0.13, 0.24, -0.17], r: [0.1, 2.5, 0.2] }), cloth_(alt, { v: 0.1 }));
    },
  },
  shoulders: {
    home: 'mage',
    build(b) {
      const { alt, main } = b.pal, sack = cloth_(mix(alt, '#b09a72', 0.4), { v: 0.13 });
      // A scrap of sacking, longer on the left, tied with a bit of string.
      b.part('chest', warp(loft([{ y: 0.06, rx: 0.31, rz: 0.225, z: -0.01 }, { y: 0.17, rx: 0.282, rz: 0.208 }, { y: 0.28, rx: 0.165, rz: 0.145 }, { y: 0.32, rx: 0.12, rz: 0.115 }], { n: 11 }), (x, y, z) => { const a = Math.atan2(x, z); return [x, y - (y < 0.1 ? 0.045 * Math.sin(a * 5 + 1) + Math.max(0, x) * 0.42 : Math.max(0, x) * 0.12), z]; }), sack);
      b.part('chest', join(xf(rock(mulberry32(4), 0.026, { detail: 0, cuts: 0 }), { p: [0.06, 0.22, 0.17] }), tube([[0.06, 0.22, 0.18], [0.04, 0.15, 0.212], [0.045, 0.09, 0.21]], [0.009], 4), tube([[0.065, 0.22, 0.18], [0.085, 0.16, 0.205], [0.08, 0.12, 0.21]], [0.009], 4)), cloth_(main, { v: 0.1 }));
      b.part('chest', xf(block(0.09, 0.08, 0.012, { bev: 0.003 }), { p: [-0.13, 0.14, -0.215], r: [0.5, Math.PI + 0.4, 0.2] }), cloth_(main, { v: 0.1 }));
    },
  },
  chest: {
    home: 'mage', hides: ['torso', 'sleeves'],
    build(b) {
      const { main, dark, alt, pale } = b.pal, f = b.home, z = f.chest[1], p = cloth_(main, { v: 0.1 }), sew = (at: V3, r: V3, w: number, h: number, c: string) => b.part('chest', xf(warp(block(w, h, 0.012, { bev: 0.003 }), (x, y, q) => [x, y, q - x * x * 1.6]), { p: at, r }), cloth_(c, { v: 0.12 }));
      bodice(b, 0.016, p, cloth_((q) => (q.nz > 0.4 && q.y > 0.19 && Math.abs(q.x) < 0.07 ? pale : main), { v: 0.1 }));
      sew([-0.08, 0.1, z + 0.028], [0, -0.3, 0.12], 0.1, 0.11, alt); sew([0.07, 0.03, -(z + 0.022)], [0, Math.PI - 0.2, -0.1], 0.13, 0.11, alt); sew([0.03, 0.17, -(z + 0.01)], [0.12, Math.PI, 0.2], 0.08, 0.07, dark);
      // Sleeves torn off below the elbow, not at the same place.
      b.both('arm', limbForm(0.28, f.arm + 0.016, f.arm + 0.012), p);
      b.part('foreL', cuff([{ y: -0.12, r: 0.092, tx: 0.3 }, { y: 0.02, r: 0.082 }], { n: 8 }), p); b.part('foreR', cuff([{ y: -0.07, r: 0.09, tx: -0.35 }, { y: 0.02, r: 0.082 }], { n: 8 }), p); b.part('armR', cuff([{ y: -0.2, r: f.arm + 0.018 }, { y: -0.11, r: f.arm + 0.021 }], { n: 8 }), cloth_(alt, { v: 0.12 }));
    },
  },
  wrists: {
    home: 'mage',
    build(b) {
      const { pale, alt } = b.pal, r = b.home.fore;
      b.both('fore', join(...[0, 1, 2, 3].map((i) => cuff([{ y: -0.24 + i * 0.042, r: r * 0.94 + 0.006 + i * 0.002, tx: i % 2 ? 0.24 : -0.2 }, { y: -0.2 + i * 0.042, r: r * 0.98 + 0.006 + i * 0.002, tx: i % 2 ? 0.24 : -0.2 }], { n: 7 }))), cloth_(pale, { v: 0.12 }));
      // The end has come loose.
      b.both('fore', xf(loft([{ y: -0.12, rx: 0.018, rz: 0.004, tx: 0.6 }, { y: 0, rx: 0.02, rz: 0.006 }], { n: 4 }), { p: [r + 0.004, -0.2, 0.01], r: [0.3, 1.2, 0.2] }), cloth_(alt, { v: 0.12 }));
    },
  },
  hands: { home: 'mage', build(b) { const k = b.home.fist; b.both('hand', loft([{ y: -k * 0.22, rx: k * 0.51, rz: k * 0.51, sq: 0.7 }, { y: k * 0.52, rx: k * 0.5, rz: k * 0.49, sq: 0.7 }], { n: 8 }), cloth_(b.pal.pale, { v: 0.12 })); } },
  waist: {
    home: 'mage',
    build(b) {
      const rope = cloth_(mix(b.pal.pale, '#a88f60', 0.55), { v: 0.13 }), ring = (y: number, t: number) => tube([...ringOf(13, 0.2, 0.172, (a) => y + t * Math.sin(a + 2), -Math.PI, Math.PI), [0, y + t * Math.sin(Math.PI + 2), -0.172] as V3], [0.018], 5);
      b.part('hips', join(ring(0.1, 0.01), ring(0.066, -0.012)), rope);
      b.part('sash0', join(tube([[-0.03, 0, 0.03], [-0.02, -0.14, 0.05], [-0.03, -0.32, 0.03]], [0.016, 0.018, 0.02], 5), xf(rock(mulberry32(8), 0.03, { detail: 0, cuts: 0 }), { p: [-0.03, 0, 0.03] }), xf(rock(mulberry32(9), 0.024, { detail: 0, cuts: 0 }), { p: [-0.03, -0.32, 0.03] }), tube([[-0.045, 0, 0.03], [-0.06, -0.1, 0.045], [-0.055, -0.2, 0.035]], [0.015, 0.016, 0.018], 5)), rope, chain([b.bone('sash0')], [0.4]));
      // A bundle with everything he owns.
      b.part('hips', xf(rock(mulberry32(21), 0.075, { detail: 1, cuts: 2, rough: 0.12, squash: [1, 1.1, 0.8] }), { p: [-0.225, -0.01, 0.02] }), cloth_(b.pal.alt, { v: 0.12 })); b.part('hips', xf(loft([{ y: 0, r: 0.018 }, { y: 0.05, r: 0.036 }], { n: 6 }), { p: [-0.222, 0.06, 0.02], r: [0, 0, 0.1] }), cloth_(b.pal.alt, { v: 0.12 }));
    },
  },
  legs: {
    home: 'mage', hides: ['thighs'], tells: ['skirt'],
    build(b) {
      const { main, dark, alt, pale } = b.pal, patchy = (f: Facet): string => { const c = f.g % 14, r = Math.floor(f.g / 14); return (c === 2 && r >= 2 && r < 4) || (c === 10 && r >= 1 && r < 3) || (c === 7 && r === 3) ? alt : c === 5 && r === 2 ? pale : r < 1 ? dark : main; };
      b.part('hips', hipsForm(b.home, 0.006), cloth_(dark));
      skirt(b, { len: 0.42, full: 0.8, n: 14, rows: 4, pleat: 0.05, pleats: 6, hem: tatter(5, 0.075), paint: cloth_(patchy, { v: 0.1, fade: [-0.42, 0, 0.8] }) });
      // Hose under it, with a hole in one knee.
      b.both('leg', limbForm(0.36, b.home.thigh, b.home.thigh * 0.8), cloth_(dark, { v: 0.09 }));
    },
  },
  feet: {
    home: 'mage', hides: ['feet', 'shins'],
    build(b) {
      const { pale, alt, hide } = b.pal, r = b.home.shin;
      shoes(b, { upper: hide_(hide, { v: 0.12 }), sole: hide_(b.pal.hideDark), shin: cloth_(b.pal.dark, { v: 0.1 }), curl: 0.02 });
      b.both('shin', join(...[0, 1, 2, 3, 4].map((i) => cuff([{ y: -0.32 + i * 0.05, r: r * (0.88 + i * 0.045) + 0.006, tx: i % 2 ? 0.26 : -0.22 }, { y: -0.275 + i * 0.05, r: r * (0.93 + i * 0.045) + 0.006, tx: i % 2 ? 0.26 : -0.22 }], { n: 7 }))), cloth_((f) => (Math.floor(f.g / 9) % 3 === 1 ? alt : pale), { v: 0.12 }));
    },
  },
};

/** On the road more than under a roof: hood, short cape, a robe split so that one can walk in it. */
export const wayfarer: Family = {
  head: {
    home: 'mage', hides: ['crown', 'hair'], tells: ['hooded'],
    build(b) {
      const { main, dark, trim } = b.pal;
      b.part('head', cowl({ deep: 0.05, tail: 0.17, peak: 0.02, low: -0.05 }), cloth_((f) => (inside(f) ? dark : main), { v: 0.06 }));
      // Turned-back edge round the face.
      const edge = (s: number): V3[] => ([[-0.05, 0.46, 0.186, 0.19], [0.07, 0.7, 0.186, 0.222], [0.2, 0.6, 0.194, 0.262], [0.312, 0.3, 0.166, 0.29], [0.35, 0, 0.12, 0.262]] as const).map(([y, a, x, z]): V3 => [s * Math.sin(a) * x, y + (y > 0.3 ? 0.035 * Math.cos(a) : 0), Math.cos(a) * z + 0.006]);
      b.part('head', tube([...edge(-1), ...edge(1).reverse().slice(1)], [0.014, 0.017, 0.018, 0.018, 0.018, 0.018, 0.018, 0.017, 0.014], 5), cloth_(mix(main, trim, 0.55)));
    },
  },
  shoulders: {
    home: 'mage',
    build(b) {
      const { main, dark, trim, metal } = b.pal;
      // Short cape with a scalloped edge and the hood's collar lying on it.
      b.part('chest', mantle({ low: -0.015, x: 0.345, z: 0.262, dip: 0.12 }), cloth_((f) => (f.g < 13 ? mix(main, trim, 0.55) : main)));
      b.part('chest', loft([{ y: 0.22, rx: 0.2, rz: 0.178, z: -0.012, tz: 0.14 }, { y: 0.29, rx: 0.19, rz: 0.172, z: -0.012, tz: 0.1 }, { y: 0.34, rx: 0.135, rz: 0.128, z: 0 }], { n: 11 }), cloth_(dark));
      b.part('chest', xf(loft([{ y: -0.008, r: 0.04 }, { y: 0.014, r: 0.034 }], { n: 8 }), { r: [Math.PI / 2 - 0.5, 0, 0], p: [0, 0.225, 0.205] }), plate_(metal)); b.part('chest', xf(block(0.012, 0.1, 0.012), { p: [0, 0.225, 0.222], r: [-0.5, 0, 0.6] }), plate_(metal));
    },
  },
  chest: {
    home: 'mage', hides: ['torso', 'sleeves', 'forearms'],
    build(b) {
      const { main, alt, pale, dark } = b.pal, z = b.home.chest[1];
      bodice(b, 0.018, cloth_(main), cloth_((q) => (q.nz > 0.5 && Math.abs(q.x) < 0.055 ? pale : main))); sleeves(b, cloth_(main), cloth_(alt));
      // Crossed over in front like a coat, edges turned.
      for (const s of [-1, 1]) b.part('chest', xf(warp(block(0.045, 0.32, 0.016, { bev: 0.004 }), (x, y, q) => [x, y, q - Math.max(0, y - 0.02) ** 2 * 1.5]), { p: [s * 0.052, 0.1, z + 0.036 + (s > 0 ? 0.006 : 0)], r: [0, s * 0.25, s * -0.3] }), cloth_(dark));
      b.both('fore', cuff([{ y: -0.075, r: 0.092 }, { y: -0.05, r: 0.096 }, { y: 0.02, r: 0.088 }], { n: 9 }), cloth_(main));
    },
  },
  wrists: {
    home: 'mage',
    build(b) {
      const { hide, hideDark, trim } = b.pal, r = b.home.fore;
      b.both('fore', cuff([{ y: -0.26, r: r + 0.008 }, { y: -0.13, r: r * 1.1 + 0.014 }, { y: -0.075, r: r * 1.24 + 0.02 }], { n: 8 }), hide_(hide)); b.both('fore', join(cuff([{ y: -0.235, r: r + 0.016 }, { y: -0.212, r: r + 0.018 }], { n: 8 }), cuff([{ y: -0.15, r: r * 1.08 + 0.02 }, { y: -0.127, r: r * 1.1 + 0.022 }], { n: 8 })), hide_(hideDark)); b.fine(() => b.both('fore', join(...[-0.223, -0.138].map((y) => xf(buckle(0.016, 0.016), { p: [0, y, r + 0.03 + (y + 0.22) * 0.1] }))), trim_(trim)));
    },
  },
  hands: { home: 'mage', hides: ['hands'], build(b) { mitts(b, hide_(b.pal.hide), hide_(b.pal.hideDark)); } },
  waist: {
    home: 'mage', asks: ['skirt'],
    build(b) {
      const { hide, hideDark, trim, pale, alt } = b.pal;
      belt(b, 'hips', 0.095, 0.21, 0.182, 0.075, hide_(hide), trim_(trim));
      b.part('skirtF', xf(block(0.05, 0.26, 0.014, { bev: 0.004 }), { p: [0.05, -0.1, b.with.skirt ? 0.21 : 0.13], r: [b.with.skirt ? -0.32 : -0.1, 0, 0.04] }), hide_(hide));
      // Satchel at the hip, a rolled map through its strap, a water skin.
      const t = { p: [-0.245, -0.03, 0.03] as V3, r: [0.03, -1.35, 0.08] as V3 };
      b.part('hips', xf(block(0.17, 0.15, 0.075, { bev: 0.02 }), t), hide_(hide)); b.part('hips', xf(xf(block(0.178, 0.09, 0.086, { bev: 0.012 }), { p: [0, 0.042, 0] }), t), hide_(hideDark)); b.part('hips', xf(xf(buckle(0.018, 0.022), { p: [0, 0.0, 0.043] }), t), trim_(trim));
      b.part('hips', xf(xf(loft([{ y: -0.12, r: 0.022 }, { y: 0.12, r: 0.022 }], { n: 7 }), { r: [0, 0, Math.PI / 2 + 0.12], p: [0, 0.105, 0] }), t), cloth_(pale)); b.part('hips', xf(loft([{ y: -0.13, rx: 0.02, rz: 0.018 }, { y: -0.08, rx: 0.052, rz: 0.036 }, { y: 0, rx: 0.044, rz: 0.03 }, { y: 0.035, r: 0.014 }, { y: 0.055, r: 0.017 }], { n: 7 }), { p: [0.225, 0.02, -0.03], r: [0.1, 1.4, -0.08] }), hide_(alt));
    },
  },
  legs: {
    home: 'mage', hides: ['thighs', 'shins'], tells: ['skirt'],
    build(b) {
      const { main, dark, trim, alt } = b.pal, f = b.home;
      b.part('hips', hipsForm(f, 0.01), cloth_(dark)); b.both('leg', limbForm(0.36, f.thigh + 0.004, f.thigh * 0.82 + 0.004), cloth_(alt)); b.both('shin', limbForm(0.34, f.shin + 0.004, f.shin * 0.8), cloth_(alt));
      // Open in front from the knee up: there are legs in it.
      skirt(b, { len: 0.6, full: 0.86, n: 15, rows: 5, pleat: 0.045, pleats: 7, open: [0.3, Math.PI * 2 - 0.3], thick: 0.022, hem: (a) => 0.05 * Math.cos(a) * -1, paint: cloth_((q) => (q.y < -0.53 ? mix(main, trim, 0.55) : round(q) > 1.25 && round(q) < 1.75 ? dark : main), { fade: [-0.6, -0.1, 0.78] }) });
    },
  },
  feet: {
    home: 'mage', hides: ['feet', 'shins'],
    build(b) {
      const { hide, hideDark } = b.pal, r = b.home.shin;
      shoes(b, { upper: hide_(hide), sole: hide_(hideDark), cuff: hide_(hideDark), curl: 0.03 }); b.both('shin', cuff([{ y: -0.31, r: r * 0.9 }, { y: -0.15, r: r * 1.12 }, { y: -0.06, r: r * 1.16, tz: 0.1 }], { n: 8 }), hide_(hide)); b.both('shin', cuff([{ y: -0.1, r: r * 1.3, tz: 0.1 }, { y: -0.045, r: r * 1.25, tz: 0.1 }], { n: 8 }), hide_(hideDark));
    },
  },
};

/** For standing before other people in: two layers, a stole, cuffs that have never carried anything. */
export const vestment: Family = {
  head: {
    home: 'mage', hides: ['crown'],
    build(b) {
      const { main, dark, trim, pale } = b.pal;
      // A low mitre: two shields leaning against each other, ribbons behind.
      const half = () => warp(dome([[-0.16, 0], [0.16, 0], [0.178, 0.1], [0.1, 0.2], [0, 0.27], [-0.1, 0.2], [-0.178, 0.1]], [{ s: 1, z: 0 }, { s: 0.86, z: 0.018 }], 0.03), (x, y, z) => [x, y + 0.268, (0.185 - x * x * 3.6 + z - Math.max(0, y - 0.04) * 0.42)]);
      b.part('head', half(), cloth_((f) => (f.g < 7 ? trim : main))); b.part('head', xf(half(), { r: [0, Math.PI, 0], p: [0, 0, -0.012] }), cloth_((f) => (f.g < 7 ? trim : main)));
      b.part('head', loft([{ y: 0.225, rx: 0.176, rz: 0.19, z: -0.006 }, { y: 0.285, rx: 0.178, rz: 0.192, z: -0.006 }], { n: 13 }), trim_(trim)); b.part('head', loft([{ y: 0.28, rx: 0.15, rz: 0.165, z: -0.006 }, { y: 0.4, rx: 0.13, rz: 0.075, z: -0.006 }], { n: 11 }), cloth_(dark));
      b.part('head', xf(join(...[0, 1, 2, 3].map((i) => xf(block(0.034, i % 2 ? 0.1 : 0.17, 0.012, { tx: 0.12, y0: 0 }), { r: [0, 0, (i * Math.PI) / 2] })), ...[0, 1, 2, 3].map((i) => xf(block(0.022, 0.06, 0.012, { tx: 0.12, y0: 0 }), { r: [0, 0, ((i + 0.5) * Math.PI) / 2] }))), { p: [0, 0.37, 0.172], r: [-0.42, 0, 0], s: 0.62 }), cloth_(pale, { line: 0.4 }));
      const h = b.bone('head'), t = b.bone('hat1'); for (const s of [-1, 1]) b.part('head', xf(loft([{ y: -0.34, rx: 0.036, rz: 0.008 }, { y: -0.3, rx: 0.036, rz: 0.008 }, { y: 0, rx: 0.026, rz: 0.009 }], { n: 4 }), { p: [s * 0.05, 0.25, -0.2], r: [-0.12, 0, s * 0.08] }), cloth_((f) => (f.g < 4 ? trim : main)), (_x, y) => (y > 0.18 ? [[h, 1]] : [[t, 1]]));
    },
  },
  shoulders: {
    home: 'mage',
    build(b) {
      const { main, trim, pale, dark } = b.pal;
      // Round collar in three rings, wider than the shoulders under it.
      b.part('chest', mantle({ low: 0.055, x: 0.365, z: 0.268, back: 0.9 }), cloth_((f) => (f.g < 13 ? trim : f.g < 26 ? main : dark)));
      b.part('chest', loft([{ y: 0.175, rx: 0.292, rz: 0.222, z: -0.004 }, { y: 0.2, rx: 0.272, rz: 0.208, z: -0.004 }], { n: 13 }), trim_(trim)); b.part('chest', loft([{ y: 0.26, rx: 0.17, rz: 0.156 }, { y: 0.36, rx: 0.128, rz: 0.122, tz: -0.2 }], { n: 10 }), cloth_(pale));
      b.fine(() => b.part('chest', join(...ringOf(12, 0.322, 0.243, 0.125).map((p) => xf(stud(0.017), { p: [p[0], p[1] - (p[2] < 0 ? p[2] * p[2] * 0.5 : -p[2] * p[2] * 0.25), p[2]], r: [-0.5, Math.atan2(p[0], p[2]), 0] }))), trim_(trim)));
    },
  },
  chest: {
    home: 'mage', hides: ['torso', 'sleeves', 'forearms'],
    build(b) { const { main, dark } = b.pal; bodice(b, 0.02, cloth_(main), cloth_(main)); sleeves(b, cloth_(main), cloth_(dark), 0.014); b.part('chest', collar(b.home, [{ y: -0.05, g: 0.05 }, { y: 0.03, g: 0.04, tz: -0.2 }], { n: 9 }), cloth_(b.pal.pale)); },
  },
  wrists: {
    home: 'mage',
    build(b) {
      const { main, trim, pale } = b.pal;
      // Wide cuffs, bordered, their lining turned out.
      b.both('fore', bell(0.058, 0.05), cloth_((f) => (f.ny < -0.7 ? pale : f.y < -0.225 ? trim : main))); b.both('fore', cuff([{ y: -0.275, r: b.home.fore * 0.95 }, { y: -0.18, r: b.home.fore * 1.02 }], { n: 7 }), linen(pale));
    },
  },
  hands: { home: 'mage', hides: ['hands'], build(b) { mitts(b, cloth_(b.pal.pale), cloth_(b.pal.main)); b.both('hand', xf(stud(0.024), { p: [0, b.home.fist * 0.53, 0], r: [-Math.PI / 2, 0, 0] }), trim_(b.pal.trim)); } },
  waist: {
    home: 'mage', asks: ['skirt'],
    build(b) {
      const { alt, trim, main, pale } = b.pal, cols = 3;
      belt(b, 'hips', 0.1, 0.212, 0.186, 0.105, cloth_(alt)); b.part('hips', join(...[0.056, 0.144].map((y) => loft([{ y: y - 0.009, rx: 0.219, rz: 0.193 }, { y: y + 0.009, rx: 0.219, rz: 0.193 }], { n: 11 }))), trim_(trim));
      // The stole: two bands down the front, crosses near the ends.
      const paint = cloth_((f) => { const c = Math.floor(f.g / 2) % cols, r = clothRow(f.g, cols); return r >= 7 || r === 5 ? trim : c === 1 ? pale : mix(pale, main, 0.2); });
      for (const x of [-0.085, 0.085]) hang(b, 'F', { w0: 0.09, w1: 0.115, len: 0.62, cols, rows: 8, x, curl: 0.0, paint, out: 0.02, thick: 0.018 });
      for (const s of [-1, 1]) b.part('chest', xf(warp(block(0.085, 0.4, 0.016, { bev: 0.004 }), (x, y, z) => [x, y, z - Math.max(0, y - 0.0) ** 2 * 1.7]), { p: [s * 0.085, 0.1, b.home.chest[1] + 0.05], r: [0.02, s * 0.35, s * -0.04] }), cloth_(pale));
    },
  },
  legs: {
    home: 'mage', hides: ['thighs'], tells: ['skirt'],
    build(b) {
      const { main, dark, trim, pale } = b.pal;
      // Under-robe to the ground, the coloured one ends a hand above it.
      skirt(b, { len: 0.715, full: 1.0, g: -0.012, n: 16, rows: 5, pleat: 0.05, pleats: 11, paint: linen(pale) }); skirt(b, { len: 0.52, full: 1.08, g: 0.014, n: 16, rows: 4, pleat: 0.035, pleats: 6, hem: (a) => 0.06 * Math.cos(a * 4), paint: cloth_((f) => (f.y < -0.44 ? trim : round(f) > 2.55 ? dark : main), { fade: [-0.52, -0.05, 0.8] }) });
    },
  },
  feet: { home: 'mage', hides: ['feet', 'shins'], build(b) { const { alt, trim, pale } = b.pal; shoes(b, { upper: cloth_(alt), sole: hide_(b.pal.hideDark), cuff: trim_(trim), shin: cloth_(pale), curl: 0.1 }); b.both('foot', xf(stud(0.026), { p: [0, -0.025, 0.12], r: [-0.9, 0, 0] }), trim_(trim));} },
};
