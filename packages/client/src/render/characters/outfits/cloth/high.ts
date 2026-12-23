import { chain } from '../../body.ts';
import { belt } from '../../parts.ts';
import type { Family } from '../catalogue.ts';
import { block, buckle, clothRow, collar, cuff, dome, feather, hang, jewel, join, leaf, loft, plaque, ringOf, skirt, skirtAt, skirtWeights, stud, tube, warp, xf, type Facet, type Poly, type V3 } from '../kit.ts';
import { cloth_, gem_, hide_, mix, plate_, rune_, trim_ } from '../palettes.ts';
import { bell, bodice, cowl, fan, glyphs, inside, linen, mantle, mitts, round, shoes, sleeves } from './forms.ts';

/** Holds a chair at some university: long coat with clasps, a collar like a wall, a hat with an opinion. */
export const magister: Family = {
  head: {
    home: 'mage', hides: ['crown'],
    build(b) {
      const { main, dark, trim, alt } = b.pal;
      // Tall, stiff and pointed, the brim flat as a table; the tip has given way.
      const R = 0.37, wave = (x: number, y: number, z: number): V3 => { const d = Math.hypot(x, z), a = Math.atan2(x, z); return [x, y + (d > 0.24 ? 0.026 * Math.sin(a * 2 + 0.5) - 0.03 * Math.cos(a) : 0), z]; };
      b.part('head', warp(loft([{ y: 0.268, rx: R * 0.45, rz: R * 0.47 }, { y: 0.262, rx: R * 0.97, rz: R }, { y: 0.284, rx: R, rz: R * 1.03 }, { y: 0.3, rx: R * 0.46, rz: R * 0.48 }], { n: 16 }), wave), cloth_((f) => (Math.hypot(f.x, f.z) > R * 0.94 ? trim : f.ny < 0 ? dark : main)));
      const h = b.bone('head'), one = b.bone('hat1'), two = b.bone('hat2');
      b.part('head', loft([{ y: 0.28, rx: 0.176, rz: 0.19 }, { y: 0.42, rx: 0.142, rz: 0.152, z: -0.012 }, { y: 0.54, rx: 0.104, rz: 0.112, z: -0.028 }, { y: 0.66, rx: 0.07, rz: 0.075, z: -0.062 }, { y: 0.76, rx: 0.042, rz: 0.045, z: -0.12, tz: 0.4 }, { y: 0.8, rx: 0.02, rz: 0.022, z: -0.2, tz: 0.8 }, { y: 0.76, rx: 0.004, rz: 0.004, z: -0.265 }], { n: 10 }), cloth_((f) => (Math.floor(f.g / 10) === 2 ? dark : main), { v: 0.07 }), (_x, y, z) => (y < 0.5 ? [[h, 1]] : z > -0.1 ? [[one, 1]] : [[two, 1]]));
      b.part('head', loft([{ y: 0.298, rx: 0.186, rz: 0.2 }, { y: 0.362, rx: 0.171, rz: 0.184, z: -0.004 }], { n: 10 }), cloth_(alt)); b.part('head', loft([{ y: 0.358, rx: 0.173, rz: 0.186, z: -0.004 }, { y: 0.374, rx: 0.17, rz: 0.183, z: -0.005 }], { n: 10 }), trim_(trim));
      b.part('head', xf(join(xf(block(0.075, 0.016, 0.018), { p: [0, 0.036, 0] }), xf(block(0.075, 0.016, 0.018), { p: [0, -0.036, 0] }), xf(block(0.016, 0.086, 0.018), { p: [0.034, 0, 0] }), xf(block(0.016, 0.086, 0.018), { p: [-0.034, 0, 0] })), { p: [0, 0.33, 0.196], r: [-0.2, 0, 0] }), trim_(trim));
    },
  },
  shoulders: {
    home: 'mage', tells: ['bulk'], asks: ['hooded'],
    build(b) {
      const { main, dark, trim, alt } = b.pal;
      b.part('chest', mantle({ low: 0.075, x: 0.33, z: 0.25, dip: 0.02 }), cloth_((f) => (f.g < 13 ? trim : dark)));
      // The mantle proper stands off the shoulder on a wire.
      b.both('pad', xf(warp(loft([{ y: -0.05, rx: 0.17, rz: 0.2, sq: 0.25, tx: 0.62 }, { y: -0.02, rx: 0.168, rz: 0.198, sq: 0.25, tx: 0.62 }, { y: 0.055, rx: 0.11, rz: 0.14, sq: 0.2, x: -0.02, tx: 0.5 }, { y: 0.075, rx: 0.04, rz: 0.06, x: -0.05 }], { n: 9 }), (x, y, z) => [x, y + Math.max(0, x) * 0.14, z]), { p: [0.075, 0.045, 0] }), cloth_((f) => (f.g < 9 ? trim : f.ny < -0.5 ? alt : main)));
      b.both('pad', xf(loft([{ y: -0.12, rx: 0.12, rz: 0.15 }, { y: -0.02, rx: 0.125, rz: 0.155 }], { n: 9 }), { p: [0.05, 0.02, 0], r: [0, 0, -0.2] }), cloth_(dark));
      if (!b.with.hooded) { b.part('chest', fan({ h: 0.23, w: 0.075, lean: 0.42, open: 0.7 }), cloth_((f) => (f.nz * f.z < 0 ? alt : main), { v: 0.04 })); const rim = ringOf(8, 0.247, 0.25, (a) => 0.49 - Math.cos(a) * 0.105, 0.72, Math.PI * 2 - 0.72); b.part('chest', tube(rim, rim.map(() => 0.013), 4), trim_(trim)); }
      b.part('chest', xf(plaque(0.036, 0.044, 0.02), { p: [0, 0.2, 0.226], r: [-0.45, 0, 0] }), trim_(trim)); b.part('chest', xf(jewel(0.02, 1.1), { p: [0, 0.205, 0.248], r: [-0.45, 0, 0] }), gem_(b.pal));
    },
  },
  chest: {
    home: 'mage', hides: ['torso', 'sleeves', 'forearms'],
    build(b) {
      const { main, dark, trim, alt } = b.pal, z = b.home.chest[1];
      bodice(b, 0.02, cloth_(main), cloth_((q) => (q.nz > 0.55 && Math.abs(q.x) < 0.075 ? alt : main))); sleeves(b, cloth_(main), cloth_(main), 0.012);
      // Edges of the coat, and a ladder of clasps from throat to belt.
      for (const s of [-1, 1]) { b.part('chest', xf(warp(block(0.036, 0.33, 0.018, { bev: 0.004 }), (x, y, q) => [x, y, q - Math.max(0, y - 0.02) ** 2 * 1.5]), { p: [s * 0.085, 0.1, z + 0.034], r: [0, s * 0.35, s * 0.05] }), cloth_(dark)); }
      for (const y of [-0.035, 0.03, 0.095, 0.16]) { b.part('chest', xf(block(0.15 - Math.abs(y - 0.06) * 0.2, 0.017, 0.014, { bev: 0.004 }), { p: [0, y, z + 0.042 - Math.max(0, y - 0.12) * 0.32] }), trim_(trim)); b.fine(() => b.part('chest', xf(stud(0.015), { p: [0, y, z + 0.05 - Math.max(0, y - 0.12) * 0.32] }), trim_(trim))); }
      b.part('chest', xf(block(0.03, 0.31, 0.014, { bev: 0.004 }), { p: [0, 0.1, -(z + 0.026)], r: [0.03, 0, 0] }), trim_(trim)); b.both('arm', cuff([{ y: -0.15, r: 0.108 }, { y: -0.125, r: 0.109 }], { n: 7 }), trim_(trim));
    },
  },
  wrists: {
    home: 'mage',
    build(b) {
      const { alt, trim } = b.pal, r = b.home.fore;
      // Cuffs folded back to the elbow, buttoned.
      b.both('fore', cuff([{ y: -0.245, r: r * 1.0 + 0.022 }, { y: -0.12, r: r * 1.16 + 0.03 }, { y: -0.055, r: r * 1.3 + 0.042 }], { n: 9 }), cloth_((f) => (f.ny > 0.6 ? trim : alt))); b.both('fore', cuff([{ y: -0.072, r: r * 1.3 + 0.045 }, { y: -0.05, r: r * 1.3 + 0.048 }], { n: 9 }), trim_(trim));
      b.fine(() => b.both('fore', join(...[-0.2, -0.155, -0.11].map((y) => xf(stud(0.014), { p: [r + 0.034 + (y + 0.2) * 0.2, y, 0], r: [0, Math.PI / 2, 0] }))), trim_(trim))); b.both('fore', cuff([{ y: -0.275, r: r * 0.95 }, { y: -0.235, r: r }], { n: 7 }), linen(b.pal.pale));
    },
  },
  hands: { home: 'mage', hides: ['hands'], build(b) { mitts(b, hide_(b.pal.hideDark), cloth_(b.pal.alt)); } },
  waist: {
    home: 'mage',
    build(b) {
      const { hide, hideDark, trim, pale, altDark } = b.pal;
      belt(b, 'hips', 0.095, 0.213, 0.187, 0.07, hide_(hideDark), trim_(trim));
      // Books on a chain, a seal, three stoppered bottles.
      const bk = (p: V3, r: V3, c: string, k: number) => { b.part('hips', xf(join(xf(block(0.02, 0.22, 0.17, { bev: 0.006 }), { p: [0.04, 0, 0] }), xf(block(0.02, 0.22, 0.17, { bev: 0.006 }), { p: [-0.04, 0, 0] }), xf(block(0.09, 0.22, 0.02, { bev: 0.006 }), { p: [0, 0, -0.08] })), { p, r, s: k }), hide_(c)); b.part('hips', xf(block(0.066, 0.2, 0.15), { p, r, s: k }), cloth_(pale)); b.part('hips', xf(block(0.108, 0.026, 0.18), { p, r, s: k }), trim_(trim)); };
      bk([-0.24, -0.045, 0.06], [0.05, -0.15, -0.14], altDark, 1); bk([-0.235, -0.03, -0.1], [-0.05, 0.4, -0.1], hide, 0.8);
      for (const [i, a] of [1.0, 1.4, 1.8].entries()) { const t = { p: [Math.sin(a) * 0.232, 0.02, Math.cos(a) * 0.205] as V3 }; b.part('hips', xf(loft([{ y: -0.055, r: 0.018 }, { y: -0.045, r: 0.024 }, { y: 0.01, r: 0.024 }, { y: 0.03, r: 0.011 }, { y: 0.05, r: 0.013 }], { n: 6 }), t), { c: [b.pal.gem, trim, pale][i]!, glow: i === 0 ? 0.35 : 0, v: 0.08 }); }
    },
  },
  legs: {
    home: 'mage', hides: ['thighs'], tells: ['skirt'],
    build(b) {
      const { main, dark, trim, alt, pale } = b.pal;
      // Robe inside, coat outside, the coat open a hand's breadth in front and weighted at the hem.
      skirt(b, { len: 0.7, full: 0.94, g: -0.01, n: 16, rows: 4, pleat: 0.05, pleats: 9, paint: cloth_((f) => (f.y < -0.645 ? trim : round(f) < 0.2 ? pale : alt)) });
      skirt(b, { len: 0.68, full: 1.1, g: 0.012, n: 16, rows: 5, pleat: 0.04, pleats: 5, open: [0.5, Math.PI * 2 - 0.5], thick: 0.024, hem: (a) => -0.05 * Math.cos(a), paint: cloth_((f) => (f.y < -0.61 ? trim : round(f) < 0.72 ? dark : round(f) > 2.86 ? alt : round(f) > 2.45 ? dark : main), { fade: [-0.68, -0.1, 0.76] }) });
    },
  },
  feet: { home: 'mage', hides: ['feet', 'shins'], build(b) { const { hide, hideDark, trim } = b.pal; shoes(b, { upper: hide_(hide), sole: hide_(hideDark), toe: hide_(hideDark), cuff: trim_(trim), curl: 0.05 }); b.both('foot', xf(buckle(0.026, 0.028), { p: [0, -0.02, 0.115], r: [-0.8, 0, 0] }), trim_(trim)); } },
};

/** The runes do most of the work; the wearer only has to stay inside. */
export const runeweave: Family = {
  head: {
    home: 'mage', hides: ['crown', 'hair'], tells: ['hooded'],
    build(b) {
      const { main, dark, metal } = b.pal;
      b.part('head', cowl({ deep: 0.075, tail: 0.2, peak: 0.055, low: -0.08, wide: 0.012 }), cloth_((f) => (inside(f) ? mix(dark, '#15101c', 0.5) : main), { v: 0.06 }));
      // A brow of metal comes to a point between the eyes and runs back over the crown.
      b.part('head', warp(loft([{ y: 0.245, rx: 0.212, rz: 0.29, z: 0.012 }, { y: 0.3, rx: 0.198, rz: 0.29, z: 0.014, tz: 0.12 }], { n: 9, arc: [-1.35, 1.35], thick: 0.022 }), (x, y, z) => [x, y - (y < 0.27 ? 0.075 * Math.max(0, 1 - Math.abs(x) / 0.07) : 0) + (y > 0.28 ? 0.04 * Math.max(0, 1 - Math.abs(x) / 0.1) : 0), z]), plate_(metal));
      b.part('head', xf(jewel(0.03, 1.5), { p: [0, 0.27, 0.32], r: [-0.1, 0, 0] }), gem_(b.pal, 1)); b.part('head', tube([[0, 0.355, 0.29], [0, 0.42, 0.17], [0, 0.45, 0.02], [0, 0.46, -0.12]], [0.017, 0.019, 0.017, 0.008], 5, 0.7), plate_(metal));
      for (const s of [-1, 1]) b.part('head', tube([[s * 0.2, 0.275, 0.08], [s * 0.205, 0.16, 0.1], [s * 0.19, 0.03, 0.1], [s * 0.165, -0.07, 0.11]], [0.012, 0.012, 0.012, 0.01], 4), rune_(b.pal));
    },
  },
  shoulders: {
    home: 'mage', tells: ['bulk'],
    build(b) {
      const { main, dark, metal } = b.pal;
      // Roofs over the shoulders: broad, turned up at the corners, a line of light along the eaves.
      const roof = (k: number, y0: number): Poly => warp(loft([{ y: -0.055, rx: 0.2, rz: 0.2, sq: 0.55, x: 0.03 }, { y: -0.025, rx: 0.2, rz: 0.2, sq: 0.55, x: 0.03 }, { y: 0.055, rx: 0.115, rz: 0.125, sq: 0.35, x: -0.02 }, { y: 0.09, rx: 0.04, rz: 0.05, x: -0.05 }], { n: 8 }), (x, y, z) => { const o = Math.max(0, x - 0.02) * 4; return [(x + o * o * 0.07) * k, (y + o * o * 0.085) * k + y0, z * (1 - o * 0.28) * k]; });
      b.both('pad', xf(roof(0.94, -0.085), { p: [0.05, 0.02, 0] }), cloth_(dark)); b.both('pad', xf(roof(1.14, 0.015), { p: [0.05, 0.03, 0] }), cloth_((f) => (f.g < 8 ? metal : main)));
      const eave: V3[] = [-1, -0.5, 0, 0.5, 1].map((t): V3 => { const x = 0.23 - Math.abs(t) ** 2 * 0.2, o = Math.max(0, x - 0.02) * 4; return [(x + o * o * 0.07) * 1.14 + 0.062, (-0.04 + o * o * 0.085) * 1.14 + 0.045, t * 0.2 * (1 - o * 0.1) * 1.14]; }); b.both('pad', tube(eave, eave.map(() => 0.013), 4), rune_(b.pal, 1));
      b.part('chest', mantle({ low: 0.09, x: 0.31, z: 0.246, back: 1.6 }), cloth_((f) => (f.g < 13 ? metal : dark)));
      // The back carries the first line of the text.
      b.part('chest', xf(leaf(0.17, 0.27, 0.02, 0.5), { p: [0, 0.255, -0.212], r: [0.32, Math.PI, 0] }), plate_(metal)); b.part('chest', xf(join(xf(glyphs(1, () => ({ p: [0, 0.07, 0], r: [0, 0, 0] }), 1.6, 1), {}), xf(glyphs(1, () => ({ p: [0, -0.02, 0], r: [0, 0, 0] }), 1.6, 2), {})), { p: [0, 0.13, -0.274], r: [0.32, Math.PI, 0] }), rune_(b.pal, 1));
    },
  },
  chest: {
    home: 'mage', hides: ['torso', 'sleeves', 'forearms'],
    build(b) {
      const { main, dark, metal, alt } = b.pal, z = b.home.chest[1];
      bodice(b, 0.022, cloth_(main), cloth_((q) => (q.nz > 0.6 && Math.abs(q.x) < 0.07 ? dark : main))); sleeves(b, cloth_(main), cloth_(dark), 0.016);
      b.part('chest', xf(warp(dome([[0, -0.15], [0.085, -0.04], [0.11, 0.1], [0, 0.15], [-0.11, 0.1], [-0.085, -0.04]], [{ s: 1, z: 0 }, { s: 0.86, z: 0.022 }], 0.02), (x, y, q) => [x, y, q - x * x * 1.6]), { p: [0, 0.07, z + 0.036], r: [-0.05, 0, 0] }), plate_(metal)); b.part('chest', xf(glyphs(1, () => ({ p: [0, 0, 0], r: [0, 0, 0] }), 2.0, 0), { p: [0, 0.075, z + 0.064] }), rune_(b.pal, 1));
      b.both('arm', cuff([{ y: -0.2, r: 0.112 }, { y: -0.182, r: 0.113 }], { n: 7 }), rune_(b.pal, 1)); b.part('chest', collar(b.home, [{ y: -0.05, g: 0.06 }, { y: 0.04, g: 0.05, tz: -0.2 }], { n: 9 }), cloth_(alt));
    },
  },
  wrists: {
    home: 'mage',
    build(b) {
      const { main, dark, metal } = b.pal;
      b.both('fore', bell(0.074, 0.12), cloth_((f) => (f.ny < -0.7 ? dark : f.y < -0.24 ? metal : main))); b.both('fore', warp(cuff([{ y: -0.215, r: 0.127, z: -0.03 }, { y: -0.198, r: 0.122, z: -0.028 }], { n: 10 }), (x, y, z) => [x, y - Math.max(0, -z - 0.03) * 0.78, z]), rune_(b.pal, 1));
      b.both('fore', cuff([{ y: -0.27, r: b.home.fore * 0.95 + 0.004 }, { y: -0.16, r: b.home.fore * 1.05 + 0.006 }], { n: 7 }), plate_(metal));
    },
  },
  hands: { home: 'mage', hides: ['hands'], build(b) { mitts(b, cloth_(b.pal.dark), plate_(b.pal.metal)); b.both('hand', xf(jewel(0.018, 0.8), { p: [0, b.home.fist * 0.54, 0] }), gem_(b.pal, 1)); } },
  waist: {
    home: 'mage', asks: ['skirt'],
    build(b) {
      const { metal, dark } = b.pal, cols = 4;
      b.part('hips', loft([{ y: 0.04, rx: 0.214, rz: 0.19 }, { y: 0.09, rx: 0.222, rz: 0.196 }, { y: 0.15, rx: 0.212, rz: 0.186 }], { n: 11 }), cloth_(dark)); b.part('hips', join(...[0.046, 0.144].map((y) => loft([{ y: y - 0.01, rx: 0.226, rz: 0.2 }, { y: y + 0.01, rx: 0.226, rz: 0.2 }], { n: 11 }))), plate_(metal));
      b.part('hips', xf(plaque(0.06, 0.075, 0.03), { p: [0, 0.09, 0.2] }), plate_(metal)); b.part('hips', xf(jewel(0.03, 1.2), { p: [0, 0.095, 0.243] }), gem_(b.pal, 1));
      // Long panels fore and aft with the text running down them.
      for (const s of ['F', 'B'] as const) { hang(b, s, { w0: 0.17, w1: 0.22, len: 0.63, cols, rows: 7, curl: 0.02, hem: (u) => 0.06 * (1 - Math.abs(u)), paint: cloth_((f) => { const c = Math.floor(f.g / 2) % cols; return c === 0 || c === cols - 1 || clothRow(f.g, cols) >= 6 ? metal : dark; }), out: 0.024 }); const at = skirtAt(b.home, -0.02), lift = b.with.skirt ? 1 : 0.35; b.part(`skirt${s}`, xf(join(...[0, 1, 2, 3].map((i) => { const y = -0.12 - i * 0.115, r = skirtAt(b.home, y + 0.05); return xf(glyphs(1, () => ({ p: [0, 0, 0], r: [0, 0, 0] }), 1.9, i), { p: [0, y, 0.105 + (r.z - (s === 'F' ? r.mid * -1 : r.mid) - at.z) * lift], r: [-0.3 * lift, 0, 0] }); })), { r: [0, s === 'F' ? 0 : Math.PI, 0] }), rune_(b.pal, 1)); }
    },
  },
  legs: {
    home: 'mage', hides: ['thighs'], tells: ['skirt'],
    build(b) {
      const { main, dark, metal } = b.pal;
      skirt(b, { len: 0.715, full: 1.12, n: 18, rows: 5, pleat: 0.07, pleats: 6, paint: cloth_((f) => (f.y < -0.66 ? metal : Math.sin(Math.atan2(f.x, f.z) * 6) < -0.35 ? dark : main), { fade: [-0.7, -0.1, 0.74] }), bands: [{ y: -0.6, h: 0.02, paint: rune_(b.pal, 1), g: 0.01 }, { y: -0.45, h: 0.012, paint: rune_(b.pal, 1), g: 0.009 }] });
    },
  },
  feet: { home: 'mage', hides: ['feet', 'shins'], build(b) { const { dark, metal, main } = b.pal; shoes(b, { upper: cloth_(dark), sole: hide_(b.pal.hideDark), toe: plate_(metal), cuff: plate_(metal), shin: cloth_(main), curl: 0.09 }); } },
};

/** A sheet of long feathers, folded or half open: `n` of them fanned from angle `a` to `c`, on the left. */
const plumage = (n: number, len: number, w: number, a: number, c: number, o: { shrink?: number; bend?: number } = {}): Poly => join(...Array.from({ length: n }, (_, i) => { const t = i / Math.max(1, n - 1), l = len * (1 - t * (o.shrink ?? 0.4)); return xf(warp(feather(l, w, o.bend ?? 0.08), (x, y, z) => [x + (y / l) ** 2 * l * 0.16, y, z]), { r: [0, 0, -(a + (c - a) * t)], p: [0, 0, t * 0.03] }); }));

/** Night sky, cut and sewn. There is light in every seam and it is not for reading by. */
export const astral: Family = {
  head: {
    home: 'mage', hides: [],
    build(b) {
      const { trim } = b.pal;
      // A thin crown, wide enough behind for a full head of hair; over it, touching nothing, a broken ring of light.
      b.part('head', loft([{ y: 0.252, rx: 0.18, rz: 0.204, z: -0.026, tz: 0.1 }, { y: 0.282, rx: 0.182, rz: 0.206, z: -0.026, tz: 0.1 }], { n: 14 }), trim_(trim));
      b.part('head', join(...[-2, -1, 0, 1, 2].map((i) => { const a = i * 0.42, h = 0.15 - Math.abs(i) * 0.036; return xf(dome([[0, 0], [0.018, 0.03], [0, h], [-0.018, 0.03]], [{ s: 1, z: -0.006 }, { s: 0.5, z: 0.01 }], 0.004), { r: [-0.1, a, 0], p: [Math.sin(a) * 0.18, 0.268 + Math.cos(a) * 0.022, Math.cos(a) * 0.206 - 0.024] }); })), trim_(trim)); b.part('head', xf(jewel(0.026, 1.5), { p: [0, 0.285, 0.197] }), gem_(b.pal, 1));
      const arc = (a: number, c: number, r: number) => { const p = ringOf(6, r, r, 0, a, c); return tube(p, p.map((_, i) => (i === 0 || i === 5 ? 0.004 : 0.014)), 4); };
      b.part('head', xf(join(arc(-0.9, 0.9, 0.23), arc(1.25, 2.8, 0.23), arc(-2.8, -1.25, 0.23)), { p: [0, 0.31, -0.15], r: [-1.25, 0, 0] }), { ...gem_(b.pal, 1), line: 0 });
      b.part('head', join(...[-2, -1, 0, 1, 2].map((i) => xf(jewel(0.022 - Math.abs(i) * 0.003, 2.2), { r: [0, 0, -i * 0.55], p: [Math.sin(i * 0.55) * 0.305, 0.31 + Math.cos(i * 0.55) * 0.29, -0.245] }))), gem_(b.pal, 1));
    },
  },
  shoulders: {
    home: 'mage', tells: ['bulk'], asks: ['hooded'],
    build(b) {
      const { main, dark, trim, pale } = b.pal, tone = (f: Facet): string => (f.g % 6 < 2 ? trim : f.g % 5 < 2 ? pale : main);
      b.part('chest', mantle({ low: 0.09, x: 0.3, z: 0.236, back: 1.5 }), cloth_((f) => (f.g < 13 ? trim : dark)));
      // Wings laid together over each shoulder, tips behind and above.
      b.both('pad', xf(plumage(5, 0.46, 0.12, 0.35, 1.75, { shrink: 0.42 }), { r: [0.35, -0.55, 0], p: [0.01, 0.03, -0.07] }), cloth_(tone, { v: 0.06 })); b.both('pad', xf(plumage(4, 0.3, 0.115, 0.75, 1.95, { shrink: 0.3 }), { r: [0.05, -0.2, 0], p: [0.0, 0.04, 0.03] }), cloth_((f) => (f.g % 6 < 2 ? trim : main), { v: 0.06 }));
      b.both('pad', xf(loft([{ y: -0.05, rx: 0.115, rz: 0.15 }, { y: 0.02, rx: 0.11, rz: 0.14 }, { y: 0.08, rx: 0.05, rz: 0.07 }], { n: 8 }), { p: [0.03, 0.02, 0], r: [0, 0, -0.3] }), trim_(trim)); b.both('pad', xf(jewel(0.034, 1.25), { p: [0.08, 0.075, 0.075], r: [0.5, 0, -0.5] }), gem_(b.pal, 1));
      // Splinters that keep him company.
      b.sides((s, n) => b.part(`halo${n}`, b.mir(s, join(xf(jewel(0.026, 2.4), { p: [0.27, 0.31, -0.06], r: [0, 0, -0.35] }), xf(jewel(0.017, 2.4), { p: [0.35, 0.2, 0.03], r: [0, 0, -0.7] }), xf(jewel(0.015, 2.2), { p: [0.18, 0.42, -0.11], r: [0, 0, -0.1] }))), gem_(b.pal, 1)));
      if (!b.with.hooded) b.part('chest', fan({ h: 0.2, w: 0.05, lean: 0.5, open: 1.1 }), cloth_((f) => (f.nz * f.z < 0 ? pale : dark), { v: 0.04 }));
    },
  },
  chest: {
    home: 'mage', hides: ['torso', 'sleeves', 'forearms'],
    build(b) {
      const { main, dark, trim } = b.pal, z = b.home.chest[1], seam = (p: V3[]) => tube(p, p.map(() => 0.009), 4);
      bodice(b, 0.016, cloth_(dark), cloth_((q) => (Math.abs(q.x) < 0.09 ? dark : main))); sleeves(b, cloth_(main), cloth_(dark), 0.01);
      // Seams: from the throat out over the ribs and down to the belt, front and back.
      for (const s of [-1, 1]) { b.part('chest', seam([[s * 0.03, 0.27, z - 0.02], [s * 0.085, 0.16, z + 0.02], [s * 0.1, 0.05, z + 0.026], [s * 0.05, -0.05, z + 0.024]]), rune_(b.pal, 1)); b.part('chest', seam([[s * 0.04, 0.27, -(z - 0.024)], [s * 0.11, 0.16, -(z + 0.006)], [s * 0.1, 0.05, -(z + 0.016)], [s * 0.04, -0.05, -(z + 0.016)]]), rune_(b.pal, 1)); b.part('spine', seam([[s * 0.05, 0.12, z + 0.012], [s * 0.022, -0.04, z - 0.0]]), rune_(b.pal, 1)); }
      b.part('chest', xf(dome([[0, -0.1], [0.055, 0.0], [0.04, 0.07], [0, 0.05], [-0.04, 0.07], [-0.055, 0.0]], [{ s: 1, z: 0 }, { s: 0.7, z: 0.024 }], 0.02), { p: [0, 0.1, z + 0.03] }), trim_(trim)); b.part('chest', xf(jewel(0.03, 1.4), { p: [0, 0.1, z + 0.06] }), gem_(b.pal, 1)); b.both('arm', cuff([{ y: -0.12, r: 0.097 }, { y: -0.1, r: 0.099 }], { n: 7 }), trim_(trim));
    },
  },
  wrists: {
    home: 'mage',
    build(b) {
      const { main, dark, trim, pale } = b.pal, r = b.home.fore;
      // Sleeves that reach the knee when the arm hangs.
      b.both('fore', bell(0.066, 0.34, { n: 12 }), cloth_((f) => (f.ny < -0.7 ? dark : f.y < -0.25 ? (f.z < -0.1 ? pale : trim) : main), { fade: [-0.6, -0.1, 1.12] })); b.both('fore', join(cuff([{ y: -0.27, r: r * 0.95 + 0.006 }, { y: -0.245, r: r + 0.006 }], { n: 7 }), cuff([{ y: -0.215, r: r + 0.008 }, { y: -0.19, r: r + 0.01 }], { n: 7 })), trim_(trim)); b.both('fore', cuff([{ y: -0.24, r: r + 0.004 }, { y: -0.218, r: r + 0.006 }], { n: 7 }), rune_(b.pal, 1));
    },
  },
  hands: { home: 'mage', hides: ['hands'], build(b) { mitts(b, cloth_(b.pal.dark), trim_(b.pal.trim)); const k = b.home.fist; b.fine(() => { for (const z of [-0.3, 0, 0.3]) b.both('hand', xf(jewel(0.011, 1), { p: [0, -k * 0.54, z * k] }), gem_(b.pal, 1)); }); } },
  waist: {
    home: 'mage', asks: ['skirt'],
    build(b) {
      const { trim, main, pale, dark } = b.pal;
      b.part('hips', warp(loft([{ y: 0.06, rx: 0.206, rz: 0.182 }, { y: 0.12, rx: 0.202, rz: 0.177 }], { n: 13 }), (x, y, z) => [x, y - (z > 0 ? 0.075 * Math.max(0, 1 - Math.abs(x) / 0.16) : 0.03 * Math.max(0, 1 - Math.abs(x) / 0.16)), z]), trim_(trim)); b.part('hips', xf(leaf(0.1, 0.13, 0.03, 0.5), { p: [0, 0.11, 0.182] }), trim_(trim)); b.part('hips', xf(jewel(0.03, 1.4), { p: [0, 0.055, 0.224] }), gem_(b.pal, 1));
      // Streamers, thin as breath, off both hips.
      const w = chain([b.bone('sash0')], [0.6]); for (const [l, c, r, d] of [[0.62, main, 0.12, 0], [0.5, pale, -0.05, 0.03]] as const) b.part('sash0', xf(loft([{ y: -l, rx: 0.02, rz: 0.006, tx: 0.8 }, { y: -l * 0.6, rx: 0.052, rz: 0.008 }, { y: 0.02, rx: 0.03, rz: 0.014 }], { n: 4 }), { r: [0, 0.75, r], p: [0.03 + d, 0, d] }), cloth_(c, { v: 0.05 }), w);
      for (const s of ['R', 'L'] as const) hang(b, s, { w0: 0.1, w1: 0.16, len: 0.6, cols: 3, rows: 6, curl: 0.02, hem: (u) => 0.12 * (1 - Math.abs(u)), paint: cloth_((f) => (clothRow(f.g, 3) >= 5 ? trim : Math.floor(f.g / 2) % 3 === 1 ? dark : main)), out: 0.02 });
    },
  },
  legs: {
    home: 'mage', hides: ['thighs'], tells: ['skirt'],
    build(b) {
      const { main, dark, trim, pale } = b.pal, glow = rune_(b.pal, 1), w = skirtWeights(b, 0.03, 0.24);
      // Four long leaves of cloth over a dark one, a line of light where they part.
      skirt(b, { len: 0.68, full: 0.92, n: 16, rows: 4, pleat: 0.03, pleats: 8, paint: cloth_((f) => (f.y < -0.62 ? pale : dark), { fade: [-0.7, -0.2, 0.86] }) });
      for (const [a, c, len] of [[0.12, 1.45, 0.7], [Math.PI * 2 - 1.45, Math.PI * 2 - 0.12, 0.7], [1.62, 3.02, 0.78], [3.26, 4.66, 0.78]] as const) skirt(b, { len, full: 1.12, g: 0.018, n: 7, rows: 5, pleat: 0.03, pleats: 8, open: [a, c], thick: 0.02, hem: (q) => { const m = q < 0 ? q + Math.PI * 2 : q, t = (m - a) / (c - a); return -0.12 * (Math.abs(t - 0.5) * 2) ** 1.6; }, paint: cloth_((f) => (f.y < -0.55 ? trim : main), { fade: [-0.75, -0.1, 0.8] }) });
      for (const a of [0, Math.PI, 1.535, -1.535]) { const line: V3[] = [0.02, -0.15, -0.32, -0.49, -0.64].map((y): V3 => { const q = skirtAt(b.home, y, 0.92); return [Math.sin(a) * (q.x + 0.008), y, Math.cos(a) * (q.z + 0.008) + q.mid]; }); b.part('hips', tube(line, [0.008, 0.011, 0.012, 0.012, 0.004], 4), glow, w); }
    },
  },
  feet: { home: 'mage', hides: ['feet', 'shins'], build(b) { const { main, trim, dark } = b.pal; shoes(b, { upper: cloth_(main), sole: hide_(b.pal.hideDark), cuff: trim_(trim), shin: cloth_(dark), curl: 0.16 }); b.both('foot', xf(jewel(0.018, 1.2), { p: [0, -0.02, 0.13] }), gem_(b.pal, 1)); } },
};
