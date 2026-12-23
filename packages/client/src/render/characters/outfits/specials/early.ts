import { chain } from '../../body.ts';
import { belt, eyes } from '../../parts.ts';
import type { Family } from '../catalogue.ts';
import { bell, bodice, mantle, mitts, round, shoes, sleeves } from '../cloth/forms.ts';
import { vestment, wayfarer } from '../cloth/low.ts';
import { block, buckle, clothRow, collar, cuff, dome, feather, fin, hang, horn, jewel, join, leaf, loft, ringOf, skirt, skirtAt, stud, tube, warp, xf, type Paint, type Poly, type V3 } from '../kit.ts';
import { arms, bracer, gloves, jerkin, strap, tall, trousers } from '../leather/forms.ts';
import { scout, trapper } from '../leather/low.ts';
import { curtain, rings, skull, steel } from '../mail/forms.ts';
import { footman, wardmail } from '../mail/low.ts';
import { barnacles, but, dyed, dyedAll, plus, strands } from '../mend.ts';
import { cloth_, gem_, hide_, mix, plate_, trim_, type Palette } from '../palettes.ts';

/** The first sets with a story: the barrow, the bandits, the brood, and what came up out of the Drowned Abbey. */

// ── From the Hollow King's grave ────────────────────────────────────────────────

const SHROUD = '#b7ab8c', shroud: Paint = { c: SHROUD, v: 0.12 };
const grave = (p: Palette): Partial<Palette> => ({ alt: '#8f8468', altDark: '#5d5442', main: mix(p.main, '#6d6a50', 0.25), hide: '#4c4030', hideDark: '#30291f', trim: mix(p.trim, '#a58a4a', 0.5) });
const tattered = (cols: number, c: string): Paint => cloth_((f) => (clothRow(f.g, cols) >= 5 ? mix(c, '#3a352b', 0.35) : (f.g >> 1) % 7 === 2 ? mix(c, '#3a352b', 0.2) : c), { v: 0.1 });
export const barrow: Family = but(dyedAll(footman, grave), {
  head: {
    home: 'warrior', hides: ['hair', 'crown', 'brows'],
    build(b) {
      const { metal, metalDark, trimDark } = b.pal;
      b.part('head', skull({ y: 0.2, h: 0.21, rx: 0.17, rz: 0.184, low: 0.02 }), rings(b.pal, 10)); b.part('head', curtain({ low: -0.1, top: 0.23, out: 0.05, open: 0.75, n: 13 }), rings(b.pal, 26));
      // The crown: iron, five points, two of them gone, one bent.
      b.part('head', loft([{ y: 0.225, rx: 0.186, rz: 0.202, z: -0.006, tx: 0.04 }, { y: 0.285, rx: 0.192, rz: 0.208, z: -0.006, tx: 0.04 }], { n: 13 }), plate_(metalDark)); b.part('head', loft([{ y: 0.238, rx: 0.191, rz: 0.207, z: -0.006, tx: 0.04 }, { y: 0.25, rx: 0.191, rz: 0.207, z: -0.006, tx: 0.04 }], { n: 13 }), trim_(trimDark));
      for (const [a, h, bend] of [[0, 0.2, 0], [0.75, 0.05, 0], [1.5, 0.17, 0.3], [2.6, 0.15, 0], [3.7, 0.045, 0], [4.7, 0.18, -0.1], [5.55, 0.17, 0.05]] as const) b.part('head', xf(dome([[-0.042, 0], [0.042, 0], [0.022, h * 0.5], [h < 0.1 ? 0.02 : 0.004, h], [-0.02, h * (h < 0.1 ? 0.7 : 0.5)]], [{ s: 1, z: -0.008 }, { s: 0.6, z: 0.012 }], 0.006), { r: [-0.12, a, bend], p: [Math.sin(a) * 0.19, 0.275, Math.cos(a) * 0.206 - 0.006] }), plate_(h > 0.18 ? metal : metalDark, { v: 0.1 }));
      b.part('head', xf(jewel(0.024, 1.2), { p: [0, 0.262, 0.204] }), { ...gem_(b.pal), c: b.pal.lit ? b.pal.gem : '#9fe08a', glow: 0.7 }); eyes(b, [0, 0.194, 0.163], 0.063, 0.03, 0.014, { c: '#bff0a0', glow: 0.55 }, 0.1);
      // What is left of the shroud hangs from it behind.
      const h = b.bone('head'), t = b.bone('hat1'); for (const [x, l, w, z] of [[-0.09, 0.44, 0.075, -0.17], [0.0, 0.56, 0.09, -0.2], [0.09, 0.36, 0.07, -0.17]] as const) b.part('head', xf(loft([{ y: -l, rx: w * 0.3, rz: 0.005, tx: 1.1 }, { y: -l * 0.6, rx: w, rz: 0.007 }, { y: 0, rx: w * 0.75, rz: 0.01 }], { n: 4 }), { p: [x, 0.27, z], r: [0.05, 0, x * 0.8] }), shroud, (_x, y) => (y > 0.12 ? [[h, 1]] : [[t, 1]]));
    },
  },
  shoulders: plus(dyed(footman.shoulders!, (p) => ({ ...grave(p), alt: SHROUD })), (b) => { b.both('pad', join(...[-0.12, -0.03, 0.07, 0.15].map((z, i) => xf(loft([{ y: -0.2 - i * 0.04 + (i === 1 ? -0.06 : 0), rx: 0.02, rz: 0.004, tx: 1.4 }, { y: -0.08, rx: 0.036, rz: 0.006 }, { y: 0, rx: 0.03, rz: 0.008 }], { n: 4 }), { r: [0, 1.4, 0.12], p: [0.19 - Math.abs(z) * 0.4, -0.06, z] }))), shroud); }),
  chest: plus(dyed(footman.chest!, grave), (b) => {
    // Wound once round him, shoulder to hip. Iron ribs over the breast.
    const z = b.home.chest[1]; b.part('chest', xf(loft([{ y: -0.05, rx: 0.36, rz: 0.262, tx: 0.62, z: 0.01 }, { y: 0.06, rx: 0.36, rz: 0.262, tx: 0.62, z: 0.01 }], { n: 13 }), { p: [0, 0.12, 0], s: [0.93, 1, 0.98] }), shroud);
    for (const [y, w] of [[0.24, 0.15], [0.165, 0.18], [0.09, 0.17]] as const) for (const s of [-1, 1]) b.part('chest', xf(tube([[0.015, y, z + 0.085], [w * 0.7, y + 0.012, z + 0.06], [w * 1.35, y - 0.03, z - 0.02]], [0.018, 0.017, 0.01], 5, 0.7), { s: [s, 1, 1] }), plate_(b.pal.metalDark)); b.part('chest', xf(block(0.05, 0.24, 0.03, { bev: 0.01, tx: 1.4 }), { p: [0, 0.165, z + 0.08] }), plate_(b.pal.metalDark));
  }),
  waist: {
    home: 'warrior', asks: ['skirt'],
    build(b) {
      const { trim, hideDark, metalDark } = b.pal; belt(b, 'hips', 0.09, 0.265, 0.218, 0.09, hide_(hideDark)); b.part('hips', join(...[-1.4, -0.7, 0.7, 1.4, 2.4, 3.9].map((a) => xf(dome([[0, -0.05], [0.036, 0], [0, 0.05], [-0.036, 0]], [{ s: 1, z: 0 }, { s: 0.6, z: 0.018 }], 0.006), { p: [Math.sin(a) * 0.27, 0.09, Math.cos(a) * 0.223], r: [0, a, 0] }))), trim_(trim));
      // A skull no bigger than a fist. It was somebody's.
      b.part('hips', xf(join(loft([{ y: -0.05, rx: 0.026, rz: 0.03, z: 0.01 }, { y: -0.015, rx: 0.042, rz: 0.042 }, { y: 0.03, rx: 0.052, rz: 0.05 }, { y: 0.06, rx: 0.026, rz: 0.03 }], { n: 8 })), { p: [0, 0.09, 0.232] }), { c: '#cbbd98', v: 0.05 }); b.part('hips', join(...[-1, 1].map((s) => xf(block(0.022, 0.022, 0.012), { p: [s * 0.021, 0.096, 0.276] }))), { c: '#241c18', line: 0, v: 0 });
      for (const [s, xs] of [['F', [-0.1, 0.02, 0.13]], ['B', [-0.13, 0, 0.12]]] as const) for (const [i, x] of xs.entries()) hang(b, s, { w0: 0.11, w1: 0.12, len: 0.4 + ((i * 7 + (s === 'B' ? 3 : 0)) % 5) * 0.055, cols: 3, rows: 6, x, curl: 0, hem: (u) => 0.07 * Math.sin(u * 5 + i * 2), paint: tattered(3, SHROUD), out: 0.024 + (i % 2) * 0.012 }); b.part('hips', strands([[0.27, 0.05, 0.05], [0.268, 0.05, -0.03]], 0.2, 0.012, 5), plate_(metalDark));
    },
  },
  wrists: plus(dyed(footman.wrists!, grave), (b) => { const r = b.home.fore; b.both('fore', join(...[0, 1, 2].map((i) => cuff([{ y: -0.2 + i * 0.05, r: r * 1.02 + 0.02 + i * 0.006, tx: i % 2 ? 0.4 : -0.3 }, { y: -0.165 + i * 0.05, r: r * 1.05 + 0.021 + i * 0.006, tx: i % 2 ? 0.4 : -0.3 }], { n: 7 }))), shroud); }),
});

// ── A bandit captain's coat, too good for its owner ─────────────────────────────

const RED = '#a32632', REDDARK = '#6b1723';
export const redsash: Family = but(trapper, {
  head: {
    home: 'ranger', hides: ['crown', 'brows'],
    build(b) {
      const { main, trim, pale } = b.pal, cloth = cloth_(mix(main, '#241c22', 0.4));
      // A cloth tied over the hair, and on that a cocked hat with gold braid.
      b.part('head', loft([{ y: 0.21, rx: 0.166, rz: 0.178, z: -0.008 }, { y: 0.29, rx: 0.163, rz: 0.174, z: -0.01 }], { n: 10 }), cloth_(RED)); b.part('head', join(tube([[0, 0.23, -0.18], [0.03, 0.13, -0.235], [0.05, 0.0, -0.225]], [0.022, 0.034, 0.006], 4, 0.4), tube([[0, 0.23, -0.18], [-0.02, 0.15, -0.235], [-0.05, 0.05, -0.23]], [0.02, 0.03, 0.006], 4, 0.4)), cloth_(RED));
      b.part('head', loft([{ y: 0.265, rx: 0.172, rz: 0.186, z: -0.006 }, { y: 0.35, rx: 0.15, rz: 0.165, z: -0.01 }, { y: 0.395, rx: 0.07, rz: 0.08, z: -0.012 }], { n: 9 }), cloth);
      const flap = (k: number, z: number, r: number): Poly => xf(warp(dome([[-0.33, 0.0], [0.33, 0.0], [0.27, 0.075], [0.13, 0.15], [0, 0.175], [-0.13, 0.15], [-0.27, 0.075]], [{ s: 1, z: -0.008 }, { s: 0.92, z: 0.008 }], 0.006), (x, y, q) => [x, y + x * x * 0.35, q - x * x * 1.7]), { p: [0, 0.262, z], r: [r, 0, 0], s: [1, k, 1] });
      b.part('head', flap(1.05, 0.198, -0.1), cloth); b.part('head', xf(flap(1.18, 0.198, -0.12), { r: [0, Math.PI, 0], p: [0, 0, -0.014] }), cloth); const braid = (s: number): V3[] => [-0.3, -0.2, -0.1, 0, 0.1, 0.2, 0.3].map((x): V3 => [x * s, 0.262 + (0.178 - x * x * 1.0) * 1.06 + x * x * 0.1, s * (0.186 - x * x * 1.7) - (s < 0 ? 0.03 : 0)]); b.part('head', join(tube(braid(1), [0.009, 0.011, 0.011, 0.011, 0.011, 0.011, 0.009], 4), tube(braid(-1), [0.009, 0.011, 0.011, 0.011, 0.011, 0.011, 0.009], 4)), trim_(trim));
      b.part('head', xf(stud(0.03), { p: [0.1, 0.33, 0.19], r: [-0.1, 0.35, 0] }), trim_(trim)); b.part('head', xf(feather(0.36, 0.07, 0.35), { r: [-0.35, -0.5, -0.9], p: [0.11, 0.33, 0.18] }), cloth_(pale, { v: 0.1 }));
    },
  },
  shoulders: {
    home: 'ranger', tells: ['bulk'],
    build(b) {
      const { trim, trimDark, main } = b.pal; // Epaulettes: a gold plate, gold fringe. One of them is a different gold.
      b.both('pad', xf(loft([{ y: -0.02, rx: 0.13, rz: 0.115 }, { y: 0.012, rx: 0.135, rz: 0.12 }, { y: 0.03, rx: 0.1, rz: 0.09 }], { n: 10 }), { p: [0.05, 0.09, 0], r: [0, 0, -0.2] }), trim_(trim)); b.both('pad', xf(join(...Array.from({ length: 9 }, (_, i) => { const a = -1.45 + (i / 8) * 2.9; return xf(tube([[0, 0, 0], [0.012, -0.05, 0], [0.006, -0.11, 0]], [0.012, 0.015, 0.009], 4), { r: [0, -a, 0], p: [Math.cos(a) * 0.125, 0, Math.sin(a) * 0.112] }); })), { p: [0.05, 0.08, 0], r: [0, 0, -0.2] }), trim_(trimDark)); b.both('pad', xf(loft([{ y: -0.14, rx: 0.1, rz: 0.12 }, { y: 0.03, rx: 0.115, rz: 0.13 }, { y: 0.08, rx: 0.06, rz: 0.07 }], { n: 8 }), { p: [0.03, 0.0, 0], r: [0, 0, -0.2] }), cloth_(main));
      b.part('chest', loft([{ y: 0.2, rx: 0.185, rz: 0.165, z: -0.012, open: 0.55 }, { y: 0.3, rx: 0.15, rz: 0.14, z: -0.008, open: 0.6 }, { y: 0.38, rx: 0.165, rz: 0.165, z: -0.012, open: 0.95, tz: -0.35 }], { n: 9, arc: [0.55, Math.PI * 2 - 0.55], thick: 0.02 }), cloth_((f) => (f.y > 0.35 ? trim : main)));
    },
  },
  chest: {
    home: 'ranger', hides: ['torso', 'sleeves', 'forearms'], asks: ['skirt'],
    build(b) {
      const { main, dark, trim } = b.pal, z = b.home.chest[1], line = '#e4d9bf', cloth = cloth_(main);
      jerkin(b, 0.024, cloth, cloth_((q) => (q.nz > 0.5 && Math.abs(q.x) < 0.07 ? line : main))); arms(b, cloth, cloth, 0.012);
      // Lapels turned back, two rows of buttons, a neckcloth tied by somebody in a hurry.
      for (const s of [-1, 1]) { b.part('chest', xf(warp(dome([[-0.045, -0.15], [0.03, -0.15], [0.06, 0.06], [0.075, 0.13], [-0.01, 0.15]], [{ s: 1, z: 0 }, { s: 0.92, z: 0.014 }], 0.008), (x, y, q) => [x, y, q - Math.max(0, y) ** 2 * 1.6]), { p: [s * 0.1, 0.11, z + 0.032], r: [0, s * 0.35, 0], s: [s, 1, 1] }), cloth_(dark)); b.part('chest', join(...[-0.02, 0.05, 0.12, 0.19].map((y) => xf(stud(0.017), { p: [s * (0.085 + y * 0.22), y, z + 0.05 - Math.max(0, y - 0.1) * 0.35], r: [0, s * 0.35, 0] }))), trim_(trim)); }
      b.part('chest', join(xf(block(0.085, 0.05, 0.05, { bev: 0.014 }), { p: [0, 0.25, z - 0.005], r: [-0.3, 0, 0] }), xf(loft([{ y: -0.12, rx: 0.05, rz: 0.01 }, { y: 0, rx: 0.026, rz: 0.016 }], { n: 5 }), { p: [0, 0.24, z + 0.03], r: [-0.12, 0, 0.06] })), cloth_(line));
      // Skirts of the coat, to the calf behind, cut away in front.
      const p = cloth_((q) => (clothRow(q.g, 4) >= 7 ? trim : clothRow(q.g, 4) >= 6 ? dark : main)); for (const x of [-0.095, 0.095]) { hang(b, 'B', { w0: 0.2, w1: 0.25, len: 0.68, cols: 4, rows: 8, x, curl: 0.06, flare: 0.11, paint: p }); hang(b, x < 0 ? 'R' : 'L', { w0: 0.24, w1: 0.28, len: 0.6, cols: 4, rows: 8, curl: 0.05, flare: 0.07, x: -0.02, hem: (u) => (x < 0 ? -u : u) * -0.1, paint: p }); }
    },
  },
  wrists: {
    home: 'ranger',
    build(b) {
      const { trim, dark } = b.pal, r = b.home.fore; b.both('fore', cuff([{ y: -0.24, r: r + 0.03 }, { y: -0.12, r: r * 1.15 + 0.04 }, { y: -0.075, r: r * 1.22 + 0.05 }], { n: 9 }), cloth_(dark)); b.both('fore', cuff([{ y: -0.092, r: r * 1.22 + 0.054 }, { y: -0.07, r: r * 1.22 + 0.056 }], { n: 9 }), trim_(trim)); b.both('fore', join(...[-0.6, 0, 0.6].map((a) => xf(stud(0.015), { p: [Math.sin(a + 1.57) * (r + 0.06), -0.16, Math.cos(a + 1.57) * (r + 0.06)], r: [0, a + 1.57, 0] }))), trim_(trim));
      b.both('fore', join(...[0, 1, 2, 3, 4, 5].map((i) => xf(loft([{ y: -0.055, rx: 0.03, rz: 0.006, z: 0.02 }, { y: 0, rx: 0.02, rz: 0.008 }], { n: 4 }), { r: [0, i * 1.047, 0], p: [Math.sin(i * 1.047) * (r + 0.01), -0.235, Math.cos(i * 1.047) * (r + 0.01)] }))), cloth_('#e4d9bf'));
    },
  },
  hands: { home: 'ranger', hides: ['hands'], build(b) { gloves(b, hide_(b.pal.hideDark), hide_(b.pal.hide)); b.both('hand', xf(stud(0.018), { p: [0, b.home.fist * 0.53, 0.03], r: [-Math.PI / 2, 0, 0] }), trim_(b.pal.trim)); } },
  waist: {
    home: 'ranger',
    build(b) {
      const { trim, metal, hideDark } = b.pal, red = cloth_((f) => (f.ny < -0.3 ? REDDARK : RED), { v: 0.08 });
      // The sash. Red, whatever happens.
      b.part('hips', warp(loft([{ y: 0.0, rx: 0.2, rz: 0.172 }, { y: 0.05, rx: 0.212, rz: 0.184 }, { y: 0.1, rx: 0.205, rz: 0.176 }, { y: 0.155, rx: 0.2, rz: 0.17 }], { n: 13 }), (x, y, z) => [x, y - x * 0.12, z]), red); b.part('hips', xf(block(0.1, 0.11, 0.075, { bev: 0.026 }), { p: [0.2, 0.05, 0.075], r: [0, 1.1, 0.3] }), red); const w = chain([b.bone('sash0')], [0.6]); for (const [l, r, k] of [[0.58, 0.1, 1], [0.44, -0.14, 0.9]] as const) b.part('sash0', xf(loft([{ y: -l, rx: 0.085 * k, rz: 0.012, tx: 0.45 }, { y: -l * 0.94, rx: 0.082 * k, rz: 0.012, tx: 0.45 }, { y: -l * 0.4, rx: 0.062 * k, rz: 0.014 }, { y: 0, rx: 0.034, rz: 0.022 }], { n: 5 }), { r: [0, 1.0, r], p: [0.045, -0.04, 0.02 * k] }), cloth_((f) => (f.g < 5 ? trim : RED), { v: 0.08 }), w);
      const k = { p: [-0.1, 0.06, 0.18] as V3, r: [0.12, 0, -0.75] as V3 }; b.part('hips', xf(loft([{ y: -0.2, rx: 0.008, rz: 0.006 }, { y: -0.14, rx: 0.026, rz: 0.012 }, { y: 0.02, rx: 0.028, rz: 0.014 }], { n: 5 }), k), hide_(hideDark)); b.part('hips', xf(join(loft([{ y: 0.02, r: 0.016 }, { y: 0.11, r: 0.018 }], { n: 5 }), loft([{ y: 0.105, r: 0.014 }, { y: 0.13, r: 0.028 }, { y: 0.15, r: 0.012 }], { n: 6 })), k), trim_(trim)); b.part('hips', xf(block(0.09, 0.02, 0.03, { y0: 0.01 }), k), plate_(metal));
    },
  },
  legs: { home: 'ranger', hides: ['thighs', 'shins'], build(b) { const f = b.home, c = cloth_('#cbbc9c'); trousers(b, c, c); b.both('leg', join(...[0, 1, 2, 3].map((i) => xf(stud(0.012), { p: [f.thigh * (1.0 - i * 0.05) + 0.006, -0.08 - i * 0.06, 0], r: [0, Math.PI / 2, 0] }))), trim_(b.pal.trim)); } },
  feet: { home: 'ranger', hides: ['feet'], build(b) { const p = b.pal, black = '#2f2628'; tall(b, { leg: hide_(black), sole: hide_(p.hideDark), fold: hide_('#8a5a38'), top: 0.02, wide: 1.04 }); b.both('foot', xf(buckle(0.03, 0.028), { p: [0, -0.02, 0.115], r: [-0.8, 0, 0] }), trim_(p.trim)); } },
});

// ── Spun by the Silkmother ──────────────────────────────────────────────────────

const leg_ = (p: Palette): Paint => ({ c: mix(p.dark, '#2a2024', 0.55), v: 0.08 });
/** Thread from point to point. */
const web = (a: V3, c: V3, sag: number, r = 0.006): Poly => tube([a, [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2 - sag, (a[2] + c[2]) / 2], c], [r], 3);
export const broodsilk: Family = but(wayfarer, {
  head: {
    home: 'mage', hides: ['crown', 'hair'],
    build(b) {
      const { main, pale } = b.pal, silk = cloth_((f) => ((f.g >> 1) % 5 === 1 ? pale : main), { v: 0.05 });
      b.part('head', warp(loft([{ y: 0.24, rx: 0.17, rz: 0.184, z: -0.008 }, { y: 0.32, rx: 0.156, rz: 0.17, z: -0.012 }, { y: 0.385, rx: 0.09, rz: 0.1, z: -0.016 }, { y: 0.4, rx: 0.03, rz: 0.03, z: -0.018 }], { n: 11 }), (x, y, z) => [x, y + (z > 0.08 ? 0.02 : 0), z]), silk);
      // The veil: down the back and past the ears, open over the face, ragged below.
      const h = b.bone('head'), t = b.bone('hat1'); b.part('head', warp(loft([{ y: -0.4, rx: 0.25, rz: 0.17, z: -0.09 }, { y: -0.2, rx: 0.22, rz: 0.17, z: -0.07 }, { y: 0.05, rx: 0.19, rz: 0.19, z: -0.035 }, { y: 0.25, rx: 0.18, rz: 0.196, z: -0.012 }, { y: 0.31, rx: 0.165, rz: 0.18, z: -0.014 }], { n: 14, arc: [1.0, Math.PI * 2 - 1.0], thick: 0.01 }), (x, y, z) => [x, y < -0.35 ? y + 0.09 * Math.sin(Math.atan2(x, z) * 7) : y, z]), cloth_((f) => ((f.g >> 1) % 4 === 0 ? main : pale), { v: 0.04, fade: [-0.45, 0.1, 0.9] }), (_x, y) => { const k = Math.min(1, Math.max(0, (0.2 - y) / 0.3)); return [[h, 1 - k], [t, k]]; });
      // Four of the eight legs hold it on.
      for (const s of [-1, 1]) for (const [a, l] of [[0.55, 0.2], [1.25, 0.25]] as const) b.part('head', xf(horn([[Math.sin(a) * 0.17, 0.3, Math.cos(a) * 0.185], [Math.sin(a) * 0.235, 0.4 + l * 0.2, Math.cos(a) * 0.24], [Math.sin(a) * 0.2, 0.42 + l, Math.cos(a) * 0.16], [Math.sin(a) * 0.12, 0.44 + l * 1.05, Math.cos(a) * 0.08]], 0.02, 5), { s: [s, 1, 1] }), leg_(b.pal)); b.part('head', join(...[[0, 0.3, 0.19, 0.03], [-0.05, 0.285, 0.182, 0.02], [0.05, 0.285, 0.182, 0.02], [-0.088, 0.265, 0.166, 0.015], [0.088, 0.265, 0.166, 0.015]].map(([x, y, z, r]) => xf(jewel(r!, 0.9), { p: [x!, y!, z!] }))), { ...gem_(b.pal), c: b.pal.lit ? b.pal.gem : '#3b1f2b', glow: b.pal.lit ? 0.9 : 0.1 });
    },
  },
  shoulders: {
    home: 'mage', tells: ['bulk'],
    build(b) {
      const { main, pale } = b.pal; b.part('chest', warp(mantle({ low: 0.0, x: 0.34, z: 0.258, n: 14 }), (x, y, z) => [x, y < 0.04 ? y + 0.045 * Math.sin(Math.atan2(x, z) * 7) : y, z]), cloth_((f) => (Math.floor(f.g / 14) % 2 ? pale : main), { v: 0.05 }));
      // Legs arched over each shoulder, threads strung between them.
      const tip = (i: number): V3 => [0.3 - Math.abs(i - 1) * 0.02, 0.1 - i * 0.012, 0.19 - i * 0.19], mid = (i: number): V3 => [0.2, 0.27 - Math.abs(i - 1) * 0.03, 0.13 - i * 0.135]; for (const i of [0, 1, 2]) b.both('pad', horn([[-0.08, 0.06, 0.06 - i * 0.07], [0.03, 0.2, 0.1 - i * 0.1], mid(i), tip(i), [tip(i)[0] + 0.03, -0.06, tip(i)[2] * 1.15]], 0.026, 5), leg_(b.pal)); b.both('pad', join(web(mid(0), mid(1), 0.03), web(mid(1), mid(2), 0.03), web(tip(0), tip(1), 0.035), web(tip(1), tip(2), 0.035), web([0.09, 0.2, 0.06], [0.09, 0.2, -0.06], 0.02)), { c: pale, v: 0, line: 0.25, glow: 0.15 });
    },
  },
  chest: {
    home: 'mage', hides: ['torso', 'sleeves', 'forearms'],
    build(b) {
      const { main, pale } = b.pal, z = b.home.chest[1], bands = cloth_((f) => ((Math.floor(f.g / 12) + (f.g % 12 >> 1)) % 3 === 0 ? pale : main), { v: 0.05 }); bodice(b, 0.016, bands, bands); sleeves(b, bands, cloth_(pale), 0.01);
      // The other four close round the ribs from behind.
      for (const s of [-1, 1]) for (const y of [0.17, 0.06]) b.part('chest', xf(horn([[0.03, y + 0.05, -(z + 0.03)], [0.15, y + 0.07, -(z + 0.0)], [0.25, y + 0.03, -0.01], [0.17, y - 0.02, z + 0.03], [0.04, y - 0.05, z + 0.052]], 0.022, 5), { s: [s, 1, 1] }), leg_(b.pal)); b.part('chest', xf(loft([{ y: -0.12, rx: 0.02, rz: 0.012 }, { y: -0.03, rx: 0.06, rz: 0.03 }, { y: 0.05, rx: 0.045, rz: 0.03 }, { y: 0.1, rx: 0.012, rz: 0.01 }], { n: 7 }), { p: [0, 0.13, -(z + 0.035)] }), leg_(b.pal)); b.part('chest', xf(leaf(0.034, 0.08, 0.008, 0.5), { p: [0, 0.14, -(z + 0.066)], r: [0, Math.PI, 0] }), { ...gem_(b.pal), c: b.pal.lit ? b.pal.gem : '#a33a3a', glow: 0.35, line: 0 });
    },
  },
  wrists: { home: 'mage', build(b) { const { main, pale } = b.pal; b.both('fore', warp(bell(0.05, 0.14), (x, y, z) => [x, y < -0.2 ? y + 0.03 * Math.sin(Math.atan2(x, z) * 6) : y, z]), cloth_((f) => ((f.g % 10) % 3 === 0 ? pale : main), { v: 0.05 })); b.both('fore', strands([[0.05, -0.26, -0.08], [-0.02, -0.27, -0.12], [-0.06, -0.26, -0.06]], 0.2, 0.007, 9), { c: pale, v: 0, line: 0.3 }); } },
  hands: { home: 'mage', hides: ['hands'], build(b) { mitts(b, cloth_(b.pal.pale), leg_(b.pal)); } },
  waist: {
    home: 'mage',
    build(b) {
      const { pale, main } = b.pal; belt(b, 'hips', 0.095, 0.208, 0.182, 0.05, cloth_(pale)); b.part('hips', join(...[-1, 1].map((s) => xf(horn([[0.21, 0.1, 0.0], [0.17, 0.115, 0.14], [0.07, 0.1, 0.2], [0.015, 0.075, 0.206]], 0.018, 5), { s: [s, 1, 1] }))), leg_(b.pal));
      // Three small bundles in silk. Best not to ask.
      for (const [a, l, k] of [[1.0, 0.15, 1], [1.5, 0.22, 0.8], [-1.3, 0.17, 0.9]] as const) { const p: V3 = [Math.sin(a) * 0.235, 0, Math.cos(a) * 0.21]; b.part('hips', xf(loft([{ y: -0.075, rx: 0.012, rz: 0.012 }, { y: -0.03, rx: 0.036, rz: 0.032 }, { y: 0.03, rx: 0.032, rz: 0.028 }, { y: 0.07, rx: 0.01, rz: 0.01 }], { n: 6 }), { p: [p[0], 0.09 - l, p[2]], s: k }), cloth_((f) => (Math.floor(f.g / 6) % 2 ? main : pale), { v: 0.06 })); b.part('hips', tube([[p[0], 0.1, p[2]], [p[0], 0.15 - l, p[2]]], [0.006], 3), { c: pale, line: 0.3 }); }
    },
  },
  legs: {
    home: 'mage', hides: ['thighs'], tells: ['skirt'],
    build(b) {
      const { main, dark, pale } = b.pal, cob = (n: number, d: number, o: number) => (a: number) => d * Math.abs(Math.sin(a * n * 0.5 + o)) - d * 0.4; skirt(b, { len: 0.68, full: 0.9, n: 16, rows: 4, pleat: 0.03, pleats: 8, hem: cob(9, 0.07, 0), paint: cloth_(dark, { fade: [-0.7, -0.2, 0.9] }) }); skirt(b, { len: 0.52, full: 0.98, g: 0.014, n: 18, rows: 3, pleat: 0.035, pleats: 9, hem: cob(9, 0.13, 0.8), paint: cloth_((f) => (f.g % 18 % 3 === 1 ? pale : main), { v: 0.05 }) }); skirt(b, { len: 0.3, full: 1.06, g: 0.026, n: 18, rows: 2, pleat: 0.035, pleats: 9, hem: cob(9, 0.14, 0), paint: cloth_((f) => (f.g % 18 % 3 === 0 ? main : pale), { v: 0.05 }) });
    },
  },
  feet: { home: 'mage', hides: ['feet', 'shins'], build(b) { const { pale, main } = b.pal, r = b.home.shin; shoes(b, { upper: cloth_(main), sole: hide_(b.pal.hideDark), shin: cloth_(main), curl: 0.1 }); b.both('shin', join(...[0, 1, 2, 3].map((i) => cuff([{ y: -0.31 + i * 0.06, r: r * (0.9 + i * 0.05) + 0.004, tx: i % 2 ? 0.3 : -0.3 }, { y: -0.285 + i * 0.06, r: r * (0.92 + i * 0.05) + 0.004, tx: i % 2 ? 0.3 : -0.3 }], { n: 7 }))), { c: pale, line: 0.5, v: 0.03 }); } },
});

// ── The Drowned Abbey ───────────────────────────────────────────────────────────

const WEED = '#4d6a3c', weed: Paint = { c: (f) => (f.g % 3 ? WEED : '#6d8748'), v: 0.12, line: 0.7 }, bone: Paint = { c: '#d8cfae', v: 0.06 }, crust: Paint = { c: (f) => (f.nz > 0.8 ? '#5c564c' : '#b9b39c'), v: 0.1, line: 0.6 };
/** Everything below the knee has stood in water for a hundred years. */
const wet = (c: string, low: string, y0: number): Paint['c'] => (f) => (f.y < y0 ? mix(c, low, 0.62) : f.y < y0 + 0.13 ? mix(c, low, 0.3) : c);
export const abbeyChoir: Family = but(vestment, {
  head: plus(vestment.head!, (b) => { b.part('head', strands(ringOf(7, 0.178, 0.19, 0.24, 1.3, 5.0), 0.2, 0.017, 3), weed); b.part('head', xf(barnacles(4, 0.05, 0.02, 7), { p: [-0.09, 0.3, 0.178], r: [-0.1, -0.5, 0] }), crust); }),
  shoulders: plus(vestment.shoulders!, (b) => { b.part('chest', strands(ringOf(13, 0.36, 0.264, (a) => 0.06 - (Math.cos(a) < 0 ? Math.cos(a) ** 2 * 0.066 : -0.03 * Math.cos(a) ** 2)), 0.13, 0.018, 11), weed); }),
  wrists: plus(vestment.wrists!, (b) => { b.both('fore', strands([[0.08, -0.26, -0.03], [0.0, -0.27, -0.13], [-0.08, -0.26, -0.05]], 0.13, 0.015, 4), weed); }),
  waist: {
    home: 'mage', asks: ['skirt'],
    build(b) {
      vestment.waist!.build(b); const at0 = skirtAt(b.home, 0.05), out = (y: number): number => { const s = skirtAt(b.home, y + 0.05); return b.with.skirt ? s.z + s.mid - at0.z + 0.125 : 0.125; };
      // Bells. They still ring, under water and above it.
      for (const x of [-0.085, 0.085]) for (const y of [-0.14, -0.28, -0.42]) b.part('skirtF', xf(join(loft([{ y: -0.042, r: 0.034 }, { y: -0.03, r: 0.028 }, { y: 0.0, r: 0.024 }, { y: 0.018, r: 0.012 }], { n: 7 }), xf(jewel(0.01, 1), { p: [0, -0.047, 0] })), { p: [x, y, out(y) + 0.02], r: [-0.2, 0, 0] }), { ...trim_('#5f9a82'), top: 0.25 });
    },
  },
  legs: {
    home: 'mage', hides: ['thighs'], tells: ['skirt'],
    build(b) {
      const { main, trim, pale, dark } = b.pal; skirt(b, { len: 0.715, full: 0.96, g: -0.012, n: 16, rows: 5, pleat: 0.06, pleats: 11, hem: (a) => 0.02 * Math.sin(a * 5), paint: cloth_(wet(pale, '#4d6152', -0.56), { v: 0.06 }) }); skirt(b, { len: 0.53, full: 1.02, g: 0.012, n: 16, rows: 4, pleat: 0.045, pleats: 6, hem: (a) => 0.08 * Math.cos(a * 4) + 0.03 * Math.sin(a * 7), paint: cloth_((f) => (f.y < -0.46 ? trim : (wet(round(f) > 2.55 ? dark : main, '#2a4038', -0.36) as (q: typeof f) => string)(f))) });
      const pts: V3[] = [0.4, 1.1, 1.9, 2.6, 3.4, 4.2, 5.0, 5.8].map((a) => { const s = skirtAt(b.home, -0.44, 1.02); return [Math.sin(a) * (s.x + 0.022), -0.43, Math.cos(a) * (s.z + 0.022) + s.mid]; }); const w = { F: b.bone('skirtF'), B: b.bone('skirtB') }; b.part('hips', strands(pts, 0.2, 0.02, 21), weed, (_x, _y, z) => [[z > 0 ? w.F : w.B, 1]]);
    },
  },
  feet: vestment.feet!,
});

const eel = (p: Palette): Partial<Palette> => ({ main: '#2b333a', dark: '#191f25', hide: '#39434a', hideDark: '#1c2227', alt: mix(p.main, '#2a3a3a', 0.35), pale: '#d8cfae', trim: '#cfc5a2', trimDark: '#8f8768' });
/** Wet: it catches the light on every ridge. */
const slick = (c: string): Paint => ({ c, v: 0.05, top: 0.42 });
const toggles = (pts: readonly V3[]): Poly => join(...pts.map((p, i) => xf(loft([{ y: -0.045, r: 0.004 }, { y: -0.01, r: 0.013 }, { y: 0.01, r: 0.013 }, { y: 0.045, r: 0.004 }], { n: 5 }), { p, r: [0, 0, 1.4 + (i % 2) * 0.3] })));
export const abbeyEel: Family = but(dyedAll(scout, eel), {
  head: {
    home: 'ranger', hides: ['hair', 'crown', 'brows'], tells: ['hooded'],
    build(b) {
      const { main, dark } = { ...b.pal, ...eel(b.pal) } as Palette, S = Math.PI * 2 - 0.6; b.part('head', loft([{ y: -0.06, rx: 0.18, rz: 0.172, z: -0.026, open: 0.62 }, { y: 0.07, rx: 0.184, rz: 0.198, z: -0.002, open: 0.76 }, { y: 0.2, rx: 0.188, rz: 0.22, z: 0.008, open: 0.64 }, { y: 0.3, rx: 0.168, rz: 0.224, z: 0.01, open: 0.34, tz: 0.18 }, { y: 0.375, rx: 0.1, rz: 0.16, z: -0.03, open: 0.03, tz: 0.1 }, { y: 0.39, rx: 0.03, rz: 0.06, z: -0.1, open: 0.03 }], { n: 12, arc: [0.6, S], thick: 0.026 }), { c: (f) => (f.nx * f.x + f.nz * (f.z + 0.02) < 0 && f.y < 0.3 ? dark : f.nx * f.x > 0 && f.y < 0.12 ? mix(main, '#5a6a66', 0.45) : main), v: 0.05, top: 0.4 });
      // The fin was left on. It runs from the brow to the shoulders.
      const inner: V3[] = [], outer: V3[] = []; for (let i = 0; i <= 8; i++) { const a = 0.95 - (i / 8) * 2.75; inner.push([0, 0.17 + Math.cos(a) * 0.205, Math.sin(a) * 0.22]); outer.push([0, 0.17 + Math.cos(a) * (0.3 + (i % 2) * 0.025), Math.sin(a) * (0.32 + (i % 2) * 0.025) - 0.03]); } b.part('head', fin(inner, outer, 0.012, 0.004), { c: b.pal.lit ? mix(b.pal.gem, main, 0.35) : b.pal.main, v: 0.08, top: 0.3, glow: b.pal.lit ? 0.25 : 0 });
    },
  },
  shoulders: plus(dyed(scout.shoulders!, eel), (b) => { const f = (s: number): Poly => { const i: V3[] = [], o: V3[] = []; for (let k = 0; k <= 5; k++) { const a = -1.15 + k * 0.46; i.push([0, 0.1 + 0.03 * Math.cos(a), Math.sin(a) * 0.15]); o.push([0.0, 0.2 + 0.09 * Math.cos(a) + (k % 2) * 0.02, Math.sin(a) * 0.21 - 0.03]); } return xf(fin(i, o, 0.012, 0.004), { p: [s * 0.055, 0.0, 0], r: [0, 0, -s * 0.35] }); }; b.part('padL', f(1), { c: b.pal.lit ? mix(b.pal.gem, '#2b333a', 0.35) : b.pal.main, v: 0.08, glow: b.pal.lit ? 0.25 : 0 }); b.part('padR', f(-1), { c: b.pal.lit ? mix(b.pal.gem, '#2b333a', 0.35) : b.pal.main, v: 0.08, glow: b.pal.lit ? 0.25 : 0 }); }),
  chest: {
    home: 'ranger', hides: ['torso', 'sleeves', 'forearms'], asks: ['skirt', 'cloak'],
    build(b) {
      const { main, dark, alt } = { ...b.pal, ...eel(b.pal) } as Palette, z = b.home.chest[1], belly = '#7d8a80'; jerkin(b, 0.02, { ...slick(main), c: (f) => (f.nz > 0.55 ? belly : main) }, { ...slick(main), c: (f) => (f.nz > 0.55 && Math.abs(f.x) < 0.1 ? belly : main) }); arms(b, slick(main), slick(dark), 0.004); b.part('chest', collar(b.home, [{ y: -0.05, g: 0.055 }, { y: 0.03, g: 0.045, tz: -0.2 }], { n: 9 }), hide_(alt));
      b.part('chest', toggles([0.2, 0.135, 0.07, 0.005].map((y): V3 => [0.03 - y * 0.05, y, z + 0.046 - Math.max(0, y - 0.13) * 0.4])), bone); b.part('chest', join(...[-0.45, 0.45].map((r) => xf(warp(block(0.03, 0.5, 0.02), (x, y, q) => [x, y, q + z + 0.036 - y * y * 0.95]), { p: [0, 0.1, 0], r: [0, r > 0 ? 0 : Math.PI, r] }))), weed);
      if (!b.with.cloak) { const i: V3[] = [], o: V3[] = []; for (let k = 0; k <= 5; k++) { const y = 0.27 - k * 0.075; i.push([0, y, -(z + 0.02)]); o.push([0, y - 0.02, -(z + 0.07 + 0.035 * Math.sin((k / 5) * 3.1) + (k % 2) * 0.014)]); } b.part('chest', fin(i, o, 0.01, 0.004), { c: b.pal.lit ? mix(b.pal.gem, main, 0.35) : b.pal.main, v: 0.08, glow: b.pal.lit ? 0.25 : 0 }); }
      // Tail of the coat: it is a tail.
      const t = { ...slick(main), c: (f: { g: number }) => (clothRow(f.g, 4) >= 6 ? alt : Math.floor(f.g / 2) % 4 === 0 || Math.floor(f.g / 2) % 4 === 3 ? dark : main) }; hang(b, 'B', { w0: 0.27, w1: 0.2, len: 0.56, cols: 4, rows: 8, curl: 0.07, flare: 0.1, hem: (u) => 0.16 * Math.abs(u) - 0.06, paint: t }); hang(b, 'F', { w0: 0.24, w1: 0.24, len: 0.22, cols: 4, rows: 8, curl: 0.06, hem: (u) => 0.05 * Math.abs(u), paint: t });
    },
  },
  waist: plus(dyed(scout.waist!, eel), (b) => { b.part('hips', strands([[0.19, 0.06, 0.07], [0.2, 0.06, 0.02], [-0.17, 0.06, 0.1], [-0.05, 0.06, -0.175], [0.06, 0.06, -0.175]], 0.27, 0.018, 13), weed); b.part('hips', toggles([[0.0, 0.09, 0.185], [0.09, 0.09, 0.165]]), bone); }),
  wrists: { home: 'ranger', build(b) { const { dark } = { ...b.pal, ...eel(b.pal) } as Palette, r = b.home.fore; b.both('fore', bracer(b, 0.012), slick(dark)); b.both('fore', join(strap(-0.21, r + 0.02, 0.018, 0.3), strap(-0.16, r + 0.025, 0.018, -0.3), strap(-0.11, r * 1.1 + 0.026, 0.018, 0.3)), weed); const i: V3[] = [[0, -0.23, 0], [0, -0.15, 0], [0, -0.07, 0], [0, -0.01, 0]], o: V3[] = [[0, -0.22, 0.02], [0, -0.13, 0.055], [0, -0.05, 0.08], [0, 0.04, 0.075]]; b.both('fore', xf(fin(i, o, 0.01, 0.004), { r: [0, 2.1, 0], p: [r * 0.9 + 0.012, 0, -r * 0.5] }), { c: b.pal.lit ? mix(b.pal.gem, '#2b333a', 0.35) : b.pal.main, v: 0.08, glow: b.pal.lit ? 0.25 : 0 }); } },
});

const sunk = (p: Palette): Partial<Palette> => ({ metal: mix(p.metal, '#7d8a74', 0.4), metalDark: mix(p.metalDark, '#3a4a42', 0.4), hide: '#5a4a36', hideDark: '#38301f', trim: mix(p.trim, '#a08a4a', 0.4), alt: '#5d6b58' });
export const abbeyWarden: Family = but(dyedAll(wardmail, sunk), {
  head: {
    home: 'warrior', hides: ['hair', 'crown', 'beard', 'face', 'brows'],
    build(b) {
      const { trim } = { ...b.pal, ...sunk(b.pal) } as Palette, B2 = Object.create(b, { pal: { value: { ...b.pal, ...sunk(b.pal) } } }) as typeof b;
      // Round as a buoy, a grille in front, somebody's light still on inside.
      b.part('head', loft([{ y: -0.04, rx: 0.17, rz: 0.17, z: -0.004 }, { y: 0.04, rx: 0.205, rz: 0.21, z: 0 }, { y: 0.19, rx: 0.225, rz: 0.23, z: 0 }, { y: 0.32, rx: 0.19, rz: 0.196, z: -0.004 }, { y: 0.4, rx: 0.1, rz: 0.106, z: -0.008 }, { y: 0.42, rx: 0.04, rz: 0.04, z: -0.008 }], { n: 12 }), steel(B2.pal)); b.part('head', join(loft([{ y: -0.062, rx: 0.19, rz: 0.19 }, { y: -0.02, rx: 0.192, rz: 0.192 }], { n: 12 }), xf(loft([{ y: 0, r: 0.03 }, { y: 0.045, r: 0.026 }], { n: 7 }), { p: [0, 0.415, -0.008] })), trim_(trim));
      b.part('head', xf(loft([{ y: 0, r: 0.13 }, { y: 0.04, r: 0.124 }], { n: 12 }), { r: [Math.PI / 2, 0, 0], p: [0, 0.165, 0.182] }), trim_(trim)); b.part('head', xf(loft([{ y: 0, r: 0.104 }, { y: 0.012, r: 0.104 }], { n: 12 }), { r: [Math.PI / 2, 0, 0], p: [0, 0.165, 0.214] }), { c: '#16211f', v: 0, line: 0 }); b.part('head', join(...[-0.052, 0, 0.052].map((x) => xf(block(0.017, 0.2, 0.014), { p: [x, 0.165, 0.234] })), ...[-0.045, 0.045].map((y) => xf(block(0.2, 0.017, 0.014), { p: [0, 0.165 + y, 0.23] }))), steel(B2.pal, true)); eyes(b, [0, 0.175, 0.228], 0.028, 0.03, 0.026, { c: b.pal.lit ? b.pal.gem : '#a9e6c0', glow: 1 }, 0.1);
      b.part('head', xf(barnacles(7, 0.075, 0.026, 3), { p: [0.15, 0.28, 0.13], r: [-0.5, 0.85, 0] }), crust); b.part('head', xf(barnacles(5, 0.06, 0.024, 5), { p: [-0.08, 0.3, -0.18], r: [0.5, 3.5, 0] }), crust); b.part('head', strands([[-0.21, 0.13, 0.05], [-0.19, 0.12, -0.1], [-0.05, 0.1, -0.215], [0.08, 0.12, -0.21]], 0.26, 0.018, 6), weed);
    },
  },
  shoulders: plus(dyed(wardmail.shoulders!, sunk), (b) => { b.part('padL', xf(barnacles(8, 0.085, 0.03, 9), { p: [0.13, 0.11, 0.06], r: [-0.95, 0.9, 0] }), crust); b.part('padR', xf(barnacles(5, 0.06, 0.028, 12), { p: [-0.18, 0.06, -0.06], r: [-0.5, -1.9, 0] }), crust); b.both('pad', strands([[0.19, -0.12, 0.1], [0.22, -0.12, 0.0], [0.18, -0.12, -0.12]], 0.18, 0.018, 8), weed); }),
  chest: plus(dyed(wardmail.chest!, sunk), (b) => { b.part('chest', xf(barnacles(6, 0.07, 0.026, 21), { p: [0.13, 0.12, 0.275], r: [0, 0.35, 0] }), crust); b.part('chest', xf(barnacles(7, 0.085, 0.028, 23), { p: [-0.1, 0.2, -0.255], r: [0.1, Math.PI + 0.2, 0] }), crust); }),
  waist: plus(dyed(wardmail.waist!, sunk), (b) => {
    // A lantern at the belt. Nobody has filled it since, and it burns.
    const at: V3 = [0.29, -0.13, 0.06], light = b.pal.lit ? b.pal.gem : '#9fe8c0'; b.part('hips', xf(join(loft([{ y: 0.075, r: 0.066 }, { y: 0.13, r: 0.02 }], { n: 6 }), loft([{ y: -0.085, r: 0.06 }, { y: -0.055, r: 0.064 }], { n: 6 }), ...[0, 1, 2, 3].map((i) => xf(block(0.012, 0.14, 0.012), { p: [Math.sin(i * 1.571 + 0.78) * 0.054, 0.01, Math.cos(i * 1.571 + 0.78) * 0.054] })), tube([[0, 0.12, 0], [-0.015, 0.19, 0], [-0.03, 0.22, 0]], [0.01], 4)), { p: at }), trim_('#7d7a56')); b.part('hips', xf(jewel(0.042, 1.3), { p: [at[0], at[1] + 0.01, at[2]] }), { c: light, glow: 1, line: 0 }); b.part('hips', strands([[-0.25, 0.05, 0.09], [-0.27, 0.05, 0.02], [0.1, 0.05, -0.225]], 0.26, 0.02, 14), weed);
  }),
  feet: plus(dyed(wardmail.feet!, sunk), (b) => { b.part('shinR', xf(barnacles(5, 0.05, 0.024, 31), { p: [-0.06, -0.15, 0.115], r: [0, -0.5, 0] }), crust); b.part('shinL', xf(barnacles(4, 0.045, 0.022, 33), { p: [0.1, -0.24, 0.06], r: [0, 1.0, 0] }), crust); }),
});
