import type { Family } from '../catalogue.ts';
import { belt } from '../../parts.ts';
import { bellyForm, block, buckle, chestForm, collar, cuff, dome, feather, fin, hang, jewel, join, lame, leaf, loft, plaque, rowPaint, stud, tube, warp, xf, type Poly, type V3 } from '../kit.ts';
import { cloth_, gem_, hide_, mix, plate_, rune_, trim_ } from '../palettes.ts';
import { chestBand, cuirass, elbow, gauntlets, gorget, greave, hauberk, hose, knee, leather, rings, rivets, sabaton, sleeves, slit, steel, tasset, vambrace } from './forms.ts';

/** Knight with a banner of his own: fitted plate, a snouted visor, a plume, a long tabard with a border. */
export const banneret: Family = {
  head: {
    home: 'warrior', hides: ['hair', 'crown', 'beard', 'face', 'brows'],
    build(b) {
      const { trim, main, dark, alt } = b.pal;
      b.part('head', warp(loft([{ y: -0.03, rx: 0.13, rz: 0.14, z: -0.015 }, { y: 0.06, rx: 0.168, rz: 0.178, z: -0.012 }, { y: 0.2, rx: 0.176, rz: 0.192, z: -0.01 }, { y: 0.31, rx: 0.16, rz: 0.18, z: -0.014 }, { y: 0.4, rx: 0.1, rz: 0.12, z: -0.026 }, { y: 0.445, rx: 0.02, rz: 0.026, z: -0.034 }], { n: 12 }), (x, y, z) => [x, y, z]), steel(b.pal));
      // Visor: drawn out to a beak, two slits above it, breaths at the sides.
      b.part('head', loft([{ y: -0.005, rx: 0.12, rz: 0.12, z: 0.06, tz: 0.1 }, { y: 0.08, rx: 0.168, rz: 0.24, z: 0.05, tz: 0 }, { y: 0.15, rx: 0.184, rz: 0.19, z: 0.022, tz: -0.1 }, { y: 0.165, rx: 0.186, rz: 0.186, z: 0.02, tz: -0.1 }], { n: 10 }), steel(b.pal));
      b.part('head', loft([{ y: 0.205, rx: 0.187, rz: 0.2, z: 0.0 }, { y: 0.255, rx: 0.183, rz: 0.2, z: -0.002 }], { n: 10 }), trim_(trim));
      slit(b, { y: 0.186, z: 0.176, w: 0.25, h: 0.03, glow: 0.45 });
      b.fine(() => { for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.part('head', xf(block(0.012, 0.034, 0.012), { p: [s * (0.082 + i * 0.026), 0.085 - i * 0.006, 0.226 - i * 0.034], r: [0, s * 0.75, 0] }), { c: '#1d1519', v: 0, line: 0 }); });
      b.part('head', xf(stud(0.032), { p: [0.186, 0.2, 0.01], r: [0, Math.PI / 2, 0] }), trim_(trim)); b.part('head', xf(stud(0.032), { p: [-0.186, 0.2, 0.01], r: [0, -Math.PI / 2, 0] }), trim_(trim));
      // Plume: it leaves the crown backwards and flies when he runs.
      const h = b.bone('head'), one = b.bone('hat1'), two = b.bone('hat2');
      const plume = (dx: number, len: number, r: number): Poly => tube([[dx * 0.2, 0.41, -0.05], [dx * 0.6, 0.53, -0.1], [dx, 0.545, -0.2], [dx * 1.2, 0.44, -0.32 * len], [dx * 1.3, 0.24, -0.4 * len], [dx, 0.06, -0.39 * len]], [0.022, 0.05 * r, 0.062 * r, 0.064 * r, 0.05 * r, 0.004], 6, 0.75);
      const w = (_x: number, y: number, z: number) => (z > -0.12 ? [[h, 1]] as const : z > -0.24 && y > 0.4 ? [[one, 1]] as const : [[two, 1]] as const);
      b.part('head', plume(0, 1, 1.12), cloth_(main, { v: 0.11 }), w); b.part('head', plume(0.055, 0.86, 0.8), cloth_(dark, { v: 0.11 }), w); b.part('head', plume(-0.055, 0.9, 0.78), cloth_(mix(alt, main, 0.3), { v: 0.11 }), w);
      b.part('head', xf(loft([{ y: 0, r: 0.034 }, { y: 0.05, r: 0.024 }], { n: 6 }), { p: [0, 0.4, -0.04], r: [-0.5, 0, 0] }), trim_(trim));
    },
  },
  shoulders: {
    home: 'warrior', tells: ['bulk'],
    build(b) {
      const { trim, main } = b.pal, o = { sq: 0.34, n: 10 };
      b.sides((s, n) => {
        const put = (r: Parameters<typeof lame>[0], paint: ReturnType<typeof steel>) => b.part(`pad${n}`, b.mir(s, lame(r, { ...o, s: s < 0 ? 1 : 1.05 })), paint);
        // Four narrow lames, each with a bright edge, like the tail of a crayfish.
        put([{ y: -0.02, rx: 0.186, rz: 0.21 }, { y: 0.06, rx: 0.155, rz: 0.175 }, { y: 0.115, rx: 0.08, rz: 0.095, x: -0.02 }], steel(b.pal));
        put([{ y: -0.04, rx: 0.193, rz: 0.217 }, { y: -0.012, rx: 0.194, rz: 0.218 }], trim_(trim));
        put([{ y: -0.105, rx: 0.184, rz: 0.208 }, { y: -0.035, rx: 0.186, rz: 0.21 }], steel(b.pal));
        put([{ y: -0.12, rx: 0.189, rz: 0.213 }, { y: -0.097, rx: 0.19, rz: 0.214 }], trim_(trim));
        put([{ y: -0.185, rx: 0.172, rz: 0.196 }, { y: -0.115, rx: 0.18, rz: 0.204 }], steel(b.pal));
        put([{ y: -0.26, rx: 0.148, rz: 0.172 }, { y: -0.18, rx: 0.164, rz: 0.188 }], steel(b.pal, true));
        put([{ y: -0.272, rx: 0.152, rz: 0.176 }, { y: -0.25, rx: 0.155, rz: 0.179 }], trim_(trim));
        // Cloth cut into leaves under the last one.
        b.fine(() => b.part(`pad${n}`, b.mir(s, xf(join(...[-0.9, -0.3, 0.3, 0.9].map((a) => xf(leaf(0.1, 0.11, 0.008), { r: [0, 1.57 + a, 0], p: [Math.cos(a) * 0.14, -0.255, -Math.sin(a) * 0.16] }))), { p: [0.06, 0.035, -0.01], r: [0, 0, -0.3] })), cloth_(main)));
      });
      // The shield side has a wall for the neck.
      const g: V3[] = [], h: V3[] = [];
      for (let i = 0; i <= 5; i++) { const a = -1.1 + i * 0.44; g.push([-0.02 - 0.03 * Math.cos(a), 0.1, Math.sin(a) * 0.17]); h.push([-0.05 - 0.035 * Math.cos(a), 0.26 + 0.05 * Math.cos(a), Math.sin(a) * 0.2]); }
      b.part('padL', fin(g, h, 0.018, 0.012), steel(b.pal));
      b.part('padL', tube(h, h.map(() => 0.016), 5), trim_(trim));
    },
  },
  chest: {
    home: 'warrior', hides: ['torso', 'sleeves', 'forearms'],
    build(b) {
      const { trim, trimDark, main, metal, metalDark } = b.pal, f = b.home;
      hauberk(b, { low: 0.17, g: 0.014, sleeve: 0.9 });
      sleeves(b, cloth_(main), rings(b.pal, 7), 0.002);
      // Fauld: three hoops under the breastplate.
      b.part('spine', join(...[0, 1, 2].map((i) => loft([{ y: -0.045 + i * 0.062, rx: f.waist[0] + 0.052 - i * 0.004, rz: f.waist[1] + 0.05 - i * 0.004, sq: 0.24 }, { y: 0.03 + i * 0.062, rx: f.waist[0] + 0.04 + i * 0.006, rz: f.waist[1] + 0.04 + i * 0.006, sq: 0.24 }], { n: 12 }))), plate_((q) => (Math.floor(q.g / 14) % 2 ? metalDark : metal)));
      b.part('chest', cuirass(b, 0.046, { keel: 0.075, deep: 0.05 }), steel(b.pal));
      b.part('chest', chestBand(b, -0.12, 0.045, 0.053), trim_(trim));
      // Engraving: two sweeping bands from the armpits to the breastbone, a lozenge between them.
      for (const s of [-1, 1]) b.part('chest', xf(warp(block(0.235, 0.034, 0.02, { bev: 0.006, tx: 1 }), (x, y, z) => [x, y + x * x * 1.6 * 1, z - x * x * 0.55]), { p: [s * 0.135, 0.205, 0.268], r: [-0.1, s * 0.42, s * 0.42] }), trim_(trim));
      b.part('chest', xf(buckle(0.045, 0.06), { p: [0, 0.155, 0.318], r: [-0.06, 0, 0] }), gem_(b.pal));
      // Behind: a ridge down the spine, a yoke across it, and a boss where they meet.
      b.part('chest', xf(fin([[0, -0.03, 0], [0, 0.1, 0], [0, 0.23, 0], [0, 0.32, 0]], [[0, -0.035, 0.016], [0, 0.1, 0.03], [0, 0.23, 0.034], [0, 0.33, 0.02]], 0.026, 0.008), { r: [0, Math.PI, 0], p: [0, 0, -0.238] }), trim_(trim));
      for (const sd of [-1, 1]) b.part('chest', xf(warp(block(0.23, 0.05, 0.02, { bev: 0.008 }), (x, y, z) => [x, y + (sd * x + 0.115) * 0.12, z - (sd * x + 0.115) ** 2 * 0.9]), { r: [0, Math.PI, 0], p: [sd * -0.125, 0.225, -0.262] }), trim_(trim));
      b.part('chest', xf(dome([[0, -0.07], [0.055, 0], [0, 0.07], [-0.055, 0]], [{ s: 1, z: 0 }, { s: 0.7, z: 0.03 }, { s: 0.2, z: 0.042 }], 0.02), { r: [0, Math.PI, 0], p: [0, 0.235, -0.268] }), trim_(trimDark));
      b.part('chest', gorget(b, 0.085, 0.035), steel(b.pal, true)); b.part('chest', collar(f, [{ y: 0.07, g: 0.105, tz: -0.14 }, { y: 0.095, g: 0.108, tz: -0.14 }], { n: 10 }), trim_(trim));
    },
  },
  wrists: {
    home: 'warrior',
    build(b) {
      const { trim } = b.pal;
      b.both('fore', vambrace(b, 0.018, { flare: 0.012 }), steel(b.pal));
      b.both('fore', cuff([{ y: -0.055, r: b.home.fore * 1.2 + 0.034 }, { y: -0.03, r: b.home.fore * 1.2 + 0.036 }], { n: 8 }), trim_(trim));
      b.both('fore', elbow(0.085), steel(b.pal));
      // The elbow cop opens into a shell at the outer side.
      b.both('fore', xf(dome([[0, -0.1], [0.075, -0.075], [0.1, 0], [0.075, 0.075], [0, 0.1], [-0.045, 0]], [{ s: 1, z: 0 }, { s: 0.55, z: 0.026 }], 0.014), { p: [0.09, 0.005, -0.01], r: [0, Math.PI / 2 - 0.35, 0] }), trim_(trim));
      b.fine(() => b.both('fore', xf(buckle(0.026, 0.034), { p: [0, -0.13, b.home.fore + 0.036] }), trim_(trim)));
    },
  },
  hands: { home: 'warrior', hides: ['hands'], build(b) { gauntlets(b, { skin: leather(b.pal, true), plate: steel(b.pal), cuff: steel(b.pal), flare: 0.042, knuckles: trim_(b.pal.trim) }); } },
  waist: {
    home: 'warrior', asks: ['skirt'],
    build(b) {
      const { trim, main, dark, hide, pale } = b.pal, cols = 6;
      belt(b, 'hips', 0.095, 0.262, 0.216, 0.07, hide_(hide), trim_(trim));
      // The tabard: past the knee, bordered all round, his device behind.
      const paint = cloth_((f) => { const c = Math.floor(f.g / 2) % cols, r = Math.floor(f.g / 2 / cols); return r >= 7 || c === 0 || c === cols - 1 ? trim : r === 6 ? dark : main; });
      for (const s of ['F', 'B'] as const) hang(b, s, { w0: 0.27, w1: 0.36, len: s === 'F' ? 0.56 : 0.6, cols, rows: 8, thick: 0.022, belly: 0.03, curl: 0.06, flare: 0.07, hem: (u) => -0.05 * Math.abs(u) + 0.03, paint, out: 0.03 });
      b.part('skirtB', xf(plaque(0.06, 0.085, 0.012), { r: [0.05, Math.PI, 0], p: [0, -0.27, b.with.skirt ? -0.31 : -0.155] }), { c: pale, v: 0.02, line: 0.5 });
    },
  },
  legs: {
    home: 'warrior', hides: ['thighs', 'shins'],
    build(b) {
      const { trim, main } = b.pal;
      hose(b, cloth_(main), rings(b.pal, 7));
      b.both('leg', loft([{ y: -0.31, rx: 0.112, rz: 0.118 }, { y: -0.16, rx: 0.13, rz: 0.138 }, { y: -0.03, rx: 0.142, rz: 0.15 }], { n: 9 }), steel(b.pal, true));
      b.both('leg', tasset(0.17, 0.2), steel(b.pal)); b.both('leg', tasset(0.175, 0.035, { low: 0.1, d: 0.05, taper: 1 }), trim_(trim));
      knee(b, 0.09, steel(b.pal), { fan: 0.085, point: 1.15 });
      b.fine(() => b.both('shin', xf(buckle(0.028, 0.034), { p: [0, 0.012, b.home.shin * 0.82 + 0.052] }), trim_(trim)));
    },
  },
  feet: {
    home: 'warrior', hides: ['feet'],
    build(b) {
      const { trim } = b.pal;
      sabaton(b, { upper: steel(b.pal, true), sole: leather(b.pal, true), plate: steel(b.pal), cuff: trim_(trim), long: 0.1 });
      b.both('shin', greave(b, 0.022, { keel: 0.03 }), steel(b.pal));
      b.both('shin', cuff([{ y: -0.065, r: b.home.shin * 1.02 + 0.028 }, { y: -0.04, r: b.home.shin * 1.02 + 0.03 }], { n: 8 }), trim_(trim));
    },
  },
};

/** Made by people who were told it would be needed: slabs, rivets, one great edge on each shoulder, runes along the rims. */
export const warforged: Family = {
  head: {
    home: 'warrior', hides: ['hair', 'crown', 'beard', 'face', 'brows'],
    build(b) {
      const { trimDark } = b.pal;
      // Flat-topped, square-jawed, a blade of iron running over it from brow to nape.
      b.part('head', loft([{ y: -0.045, rx: 0.15, rz: 0.165, z: 0.012, sq: 0.35 }, { y: 0.05, rx: 0.186, rz: 0.205, z: 0.012, sq: 0.42 }, { y: 0.3, rx: 0.182, rz: 0.196, z: -0.004, sq: 0.42 }, { y: 0.375, rx: 0.135, rz: 0.15, z: -0.01, sq: 0.38 }, { y: 0.392, rx: 0.1, rz: 0.11, z: -0.01, sq: 0.3 }], { n: 8 }), steel(b.pal, true));
      b.part('head', loft([{ y: 0.216, rx: 0.202, rz: 0.224, z: 0.008, sq: 0.45 }, { y: 0.275, rx: 0.198, rz: 0.218, z: 0.004, sq: 0.45 }], { n: 8 }), steel(b.pal));
      b.part('head', xf(block(0.06, 0.3, 0.05, { bev: 0.014, tx: 0.7 }), { p: [0, 0.09, 0.222], r: [-0.04, 0, 0] }), steel(b.pal));
      slit(b, { y: 0.19, z: 0.198, w: 0.27, h: 0.045, glow: b.pal.lit ? 1 : 0.5, eyes: b.pal.lit ? b.pal.gem : b.pal.pale });
      const inner: V3[] = [], outer: V3[] = [], edge: V3[] = [];
      for (let i = 0; i <= 6; i++) { const a = 1.25 - (i / 6) * 2.75, h = 0.14 + 0.06 * Math.sin((i / 6) * Math.PI); inner.push([0, 0.2 + Math.cos(a) * 0.17, Math.sin(a) * 0.19]); outer.push([0, 0.2 + Math.cos(a) * (0.2 + h), Math.sin(a) * (0.21 + h)]); edge.push([0, 0.2 + Math.cos(a) * (0.212 + h), Math.sin(a) * (0.222 + h)]); }
      b.part('head', fin(inner, outer, 0.034, 0.016), steel(b.pal)); b.part('head', tube(edge, edge.map(() => 0.013), 4), rune_(b.pal));
      // Horn stubs, sawn off level.
      for (const s of [-1, 1]) { b.part('head', xf(tube([[0.17, 0.27, 0.05], [0.25, 0.3, 0.06], [0.285, 0.37, 0.08]], [0.05, 0.044, 0.034], 6), { s: [s, 1, 1] }), trim_(trimDark)); b.part('head', xf(tube([[0.228, 0.288, 0.057], [0.243, 0.294, 0.059]], [0.052, 0.052], 6), { s: [s, 1, 1] }), trim_(b.pal.trim)); }
      b.fine(() => b.part('head', rivets([[0.12, 0.245, 0.182], [0.185, 0.245, 0.075], [-0.12, 0.245, 0.182], [-0.185, 0.245, 0.075], [0.185, 0.245, -0.09], [-0.185, 0.245, -0.09]], 0.016), trim_(b.pal.trim)));
    },
  },
  shoulders: {
    home: 'warrior', tells: ['bulk'],
    build(b) {
      const { trim } = b.pal, at = { p: [0.07, 0.05, -0.01] as V3, r: [0, 0, -0.16] as V3 };
      // Broad as a door: a square cap that runs out into an axe's edge.
      b.both('pad', xf(loft([{ y: -0.14, rx: 0.2, rz: 0.225, sq: 0.8 }, { y: 0.02, rx: 0.215, rz: 0.24, sq: 0.8 }, { y: 0.1, rx: 0.165, rz: 0.185, sq: 0.75, x: -0.012 }, { y: 0.125, rx: 0.09, rz: 0.11, sq: 0.6, x: -0.02 }], { n: 8 }), at), steel(b.pal, true));
      const inner: V3[] = [], outer: V3[] = [], rim: V3[] = [];
      for (let i = 0; i <= 6; i++) { const a = -1.2 + i * 0.4, c = Math.cos(a), s = Math.sin(a); inner.push([0.13 + 0.05 * c, 0.115 - 0.03 * (1 - c), s * 0.2]); outer.push([0.265 + 0.1 * c, 0.2 + 0.05 * c, s * 0.31]); rim.push([0.27 + 0.105 * c, 0.203 + 0.052 * c, s * 0.316]); }
      b.both('pad', xf(warp(fin(inner.map((p): V3 => [p[1], p[0], p[2]]), outer.map((p): V3 => [p[1], p[0], p[2]]), 0.03, 0.01), (x, y, z) => [y, x, z]), { p: [0.03, 0.0, -0.01], r: [0, 0, -0.1] }), steel(b.pal));
      b.both('pad', xf(tube(rim, rim.map(() => 0.012), 4), { p: [0.03, 0, -0.01], r: [0, 0, -0.1] }), trim_(trim));
      b.both('pad', xf(loft([{ y: -0.055, rx: 0.222, rz: 0.247, sq: 0.8 }, { y: 0.0, rx: 0.224, rz: 0.249, sq: 0.8 }], { n: 8 }), at), steel(b.pal));
      b.both('pad', xf(loft([{ y: -0.036, rx: 0.228, rz: 0.253, sq: 0.8 }, { y: -0.018, rx: 0.229, rz: 0.254, sq: 0.8 }], { n: 8 }), at), rune_(b.pal));
      b.both('pad', xf(loft([{ y: -0.25, rx: 0.165, rz: 0.19, sq: 0.7 }, { y: -0.13, rx: 0.19, rz: 0.215, sq: 0.75 }], { n: 8 }), at), steel(b.pal));
      b.fine(() => b.both('pad', xf(rivets([[0.15, -0.09, 0.2], [0.195, -0.09, 0.08], [0.195, -0.09, -0.08], [0.15, -0.09, -0.2]], 0.02), at), trim_(trim)));
    },
  },
  chest: {
    home: 'warrior', hides: ['torso', 'sleeves', 'forearms'],
    build(b) {
      const { trim, main, metal, metalDark } = b.pal, f = b.home;
      hauberk(b, { low: 0.2, g: 0.016, sleeve: 1.05 });
      sleeves(b, rings(b.pal, 7), rings(b.pal, 7), 0.004);
      b.part('spine', bellyForm(f, 0.045, { n: 10 }), steel(b.pal, true));
      b.part('spine', loft([{ y: 0.02, rx: f.waist[0] + 0.062, rz: f.waist[1] + 0.06, sq: 0.35 }, { y: 0.075, rx: f.waist[0] + 0.07, rz: f.waist[1] + 0.066, sq: 0.35 }], { n: 10 }), steel(b.pal));
      b.part('chest', chestForm(f, 0.055, { wide: 0.03, sq: 0.5, n: 12, top: 0.92, deep: 0.03 }), plate_((q) => (q.y < 0.05 ? metalDark : metal)));
      // Straps of iron across it, riveted at the ends; a bolted plate over the heart.
      b.part('chest', chestBand(b, 0.18, 0.05, 0.068, { wide: 0.03 }), steel(b.pal, true)); b.part('chest', chestBand(b, 0.18, 0.016, 0.073, { wide: 0.03 }), rune_(b.pal));
      b.part('chest', xf(dome([[0, -0.1], [0.085, -0.06], [0.1, 0.05], [0.05, 0.1], [-0.05, 0.1], [-0.1, 0.05], [-0.085, -0.06]], [{ s: 1, z: 0 }, { s: 0.88, z: 0.03 }, { s: 0.5, z: 0.038 }], 0.02), { p: [0, 0.2, 0.268], r: [-0.12, 0, 0] }), steel(b.pal, true));
      b.part('chest', xf(join(block(0.02, 0.12, 0.012), xf(block(0.018, 0.075, 0.012), { p: [0.022, 0.02, 0], r: [0, 0, -0.7] }), xf(block(0.018, 0.075, 0.012), { p: [-0.022, -0.012, 0], r: [0, 0, -0.7] })), { p: [0, 0.2, 0.312], r: [-0.12, 0, 0] }), rune_(b.pal));
      b.part('chest', xf(block(0.3, 0.2, 0.03, { bev: 0.012, tx: 1.15 }), { p: [0, 0.17, -0.262], r: [0.05, 0, 0] }), steel(b.pal, true));
      b.part('chest', xf(join(block(0.022, 0.13, 0.012), xf(block(0.018, 0.09, 0.012), { p: [0.05, 0, 0], r: [0, 0, 0.6] }), xf(block(0.018, 0.09, 0.012), { p: [-0.05, 0, 0], r: [0, 0, -0.6] })), { p: [0, 0.17, -0.284], r: [0.05, 0, 0] }), rune_(b.pal));
      b.fine(() => b.part('chest', rivets([[0.13, 0.245, -0.27], [-0.13, 0.245, -0.27], [0.12, 0.095, -0.275], [-0.12, 0.095, -0.275], [0.21, 0.08, 0.215], [-0.21, 0.08, 0.215]], 0.019), trim_(trim)));
      b.part('chest', gorget(b, 0.07, 0.07, { n: 8, g: 0.012 }), steel(b.pal)); b.part('chest', collar(f, [{ y: -0.05, g: 0.08 }, { y: 0.03, g: 0.06 }]), cloth_(main));
    },
  },
  wrists: {
    home: 'warrior',
    build(b) {
      const { trim } = b.pal, r = b.home.fore;
      b.both('fore', vambrace(b, 0.024, { n: 6, sq: 0.4, flare: 0.022 }), steel(b.pal, true));
      // A second edge along the outer side.
      b.both('fore', xf(fin([[0, -0.24, 0], [0, -0.14, 0], [0, -0.02, 0]], [[0, -0.23, 0.03], [0, -0.1, 0.06], [0, 0.05, 0.075]], 0.02, 0.008), { r: [0, Math.PI / 2, 0], p: [r + 0.024, 0, 0] }), steel(b.pal));
      for (const y of [-0.215, -0.085]) b.both('fore', cuff([{ y, r: r + 0.034 + (y + 0.215) * 0.24, sq: 0.4 }, { y: y + 0.036, r: r + 0.038 + (y + 0.215) * 0.24, sq: 0.4 }], { n: 6 }), steel(b.pal));
      b.both('fore', cuff([{ y: -0.15, r: r + 0.036, sq: 0.4 }, { y: -0.134, r: r + 0.038, sq: 0.4 }], { n: 6 }), rune_(b.pal));
      b.fine(() => b.both('fore', xf(stud(0.02), { p: [0, -0.066, r + 0.082] }), trim_(trim)));
    },
  },
  hands: { home: 'warrior', hides: ['hands'], build(b) { gauntlets(b, { skin: steel(b.pal, true), plate: steel(b.pal), cuff: steel(b.pal, true), flare: 0.036, knuckles: trim_(b.pal.trim), size: 1.1 }); } },
  waist: {
    home: 'warrior', asks: ['skirt'],
    build(b) {
      const { hide, main, dark, metal, metalDark } = b.pal;
      b.part('hips', loft([{ y: 0.03, rx: 0.264, rz: 0.22, sq: 0.35 }, { y: 0.06, rx: 0.278, rz: 0.232, sq: 0.35 }, { y: 0.145, rx: 0.27, rz: 0.226, sq: 0.35 }], { n: 10 }), hide_(hide));
      b.part('hips', xf(loft([{ y: -0.02, r: 0.105 }, { y: 0.02, r: 0.1 }, { y: 0.045, r: 0.07 }], { n: 8 }), { r: [Math.PI / 2, 0, 0], p: [0, 0.09, 0.226] }), steel(b.pal)); b.part('hips', xf(jewel(0.036, 1.1), { p: [0, 0.09, 0.272], r: [1.2, 0, 0] }), gem_(b.pal));
      // Slabs of iron instead of a skirt, on strips of cloth.
      for (const s of ['F', 'B'] as const) { hang(b, s, { w0: 0.24, w1: 0.28, len: 0.44, cols: 4, rows: 4, flare: 0.05, curl: 0.03, hem: (u) => 0.05 * (1 - Math.abs(u)), paint: rowPaint(4, 3, main, dark), out: 0.02 }); hang(b, s, { w0: 0.2, w1: 0.17, len: 0.2, cols: 2, rows: 2, flare: 0.03, curl: 0.01, thick: 0.035, hem: (u) => 0.05 * (1 - Math.abs(u)), paint: plate_(metal), out: 0.05 }); }
      for (const s of ['R', 'L'] as const) hang(b, s, { w0: 0.24, w1: 0.2, len: 0.25, cols: 2, rows: 2, flare: 0.03, curl: 0.02, thick: 0.035, hem: (u) => 0.05 * (1 - Math.abs(u)), paint: plate_(metalDark), out: 0.05 });
    },
  },
  legs: {
    home: 'warrior', hides: ['thighs', 'shins'],
    build(b) {
      const { trim } = b.pal;
      hose(b, rings(b.pal, 7), rings(b.pal, 7), 0.008);
      b.both('leg', loft([{ y: -0.31, rx: 0.12, rz: 0.13, sq: 0.45 }, { y: -0.17, rx: 0.145, rz: 0.154, sq: 0.45 }, { y: -0.05, rx: 0.15, rz: 0.158, sq: 0.45 }], { n: 6 }), steel(b.pal, true));
      b.both('leg', tasset(0.2, 0.2, { d: 0.055, out: 0.015 }), steel(b.pal));
      b.both('shin', xf(block(0.17, 0.17, 0.08, { bev: 0.03, tx: 0.86, n: 8 }), { p: [0, 0.015, 0.095], r: [-0.1, 0, 0] }), steel(b.pal)); b.both('shin', xf(stud(0.036), { p: [0, 0.015, 0.137], r: [-0.1, 0, 0] }), trim_(trim));
    },
  },
  feet: {
    home: 'warrior', hides: ['feet'],
    build(b) {
      const { trim, metal, metalDark } = b.pal;
      sabaton(b, { upper: plate_(metalDark), sole: plate_(mix(metalDark, '#1a1620', 0.4)), plate: plate_(metal), cuff: steel(b.pal) });
      b.both('shin', greave(b, 0.034, { n: 6, keel: 0.02, flare: 0.012 }), steel(b.pal, true));
      b.both('shin', cuff([{ y: -0.1, r: b.home.shin + 0.046 }, { y: -0.05, r: b.home.shin + 0.05 }], { n: 6 }), steel(b.pal)); b.both('shin', cuff([{ y: -0.2, r: b.home.shin + 0.04 }, { y: -0.184, r: b.home.shin + 0.042 }], { n: 6 }), rune_(b.pal));
      b.both('foot', xf(block(0.13, 0.05, 0.05, { bev: 0.015 }), { p: [0, -0.055, 0.2], r: [0.3, 0, 0] }), trim_(trim));
    },
  },
};

/** One wing: blades fanned out from a root, longest first. Drawn on the left, in the plane across the body. */
export function wing(n: number, len: number, w: number, o: { from: number; to: number; shrink?: number; bend?: number }): Poly {
  return join(...Array.from({ length: n }, (_, i) => { const t = n > 1 ? i / (n - 1) : 0, a = o.from + (o.to - o.from) * t, l = len * (1 - t * (o.shrink ?? 0.45)); return xf(warp(feather(l, w * (1 - t * 0.25), o.bend ?? 0.1), (x, y, z) => [x + (y / l) ** 2 * l * 0.12, y, z]), { r: [0, 0, -a], p: [0, 0, -t * 0.02] }); }));
}

/** The household guard of a king who is long dead: plate like a cathedral, wings on the helm, light in the joints. */
export const kingsguard: Family = {
  head: {
    home: 'warrior', hides: ['hair', 'crown', 'beard', 'face', 'brows'],
    build(b) {
      const { trim } = b.pal;
      b.part('head', loft([{ y: -0.045, rx: 0.11, rz: 0.15, z: 0.02 }, { y: 0.045, rx: 0.17, rz: 0.19, z: 0.016, tz: -0.12 }, { y: 0.17, rx: 0.176, rz: 0.194, z: 0.006 }, { y: 0.29, rx: 0.166, rz: 0.184, z: 0 }, { y: 0.39, rx: 0.115, rz: 0.13, z: -0.01 }, { y: 0.44, rx: 0.03, rz: 0.036, z: -0.012 }], { n: 12 }), steel(b.pal));
      // Y-shaped opening, lit.
      slit(b, { y: 0.182, z: 0.178, w: 0.22, h: 0.04, glow: 1, eyes: b.pal.gem });
      b.part('head', xf(block(0.03, 0.16, 0.03), { p: [0, 0.075, 0.196], r: [-0.1, 0, 0] }), { c: '#1d1519', v: 0, line: 0 });
      for (const s of [-1, 1]) b.part('head', xf(block(0.03, 0.2, 0.026, { bev: 0.008, tx: 0.6 }), { p: [s * 0.035, 0.075, 0.206], r: [-0.1, s * 0.2, s * 0.06] }), trim_(trim));
      // Crown: seven points on a band, the middle one tallest, a stone in it.
      b.part('head', loft([{ y: 0.225, rx: 0.187, rz: 0.206, z: 0.004 }, { y: 0.275, rx: 0.19, rz: 0.21, z: 0.002, tz: 0.05 }], { n: 14 }), trim_(trim));
      b.part('head', join(...[-3, -2, -1, 0, 1, 2, 3].map((i) => { const a = i * 0.42, h = 0.17 - Math.abs(i) * 0.024; return xf(dome([[0, 0], [0.036, 0.03], [0.02, h * 0.55], [0, h], [-0.02, h * 0.55], [-0.036, 0.03]], [{ s: 1, z: -0.008 }, { s: 0.55, z: 0.014 }], 0.004), { r: [-0.16, a, 0], p: [Math.sin(a) * 0.186, 0.262, Math.cos(a) * 0.206] }); })), trim_(trim));
      b.part('head', xf(jewel(0.03, 1.4), { p: [0, 0.27, 0.216] }), gem_(b.pal, 1));
      // Wings swept up and back.
      for (const s of [-1, 1]) b.part('head', xf(xf(wing(5, 0.44, 0.095, { from: 0.1, to: 1.5, shrink: 0.5 }), { r: [0, -1.05, 0], p: [0.178, 0.16, -0.03] }), { s: [s, 1, 1] }), trim_((f) => (f.g % 6 < 2 ? trim : mix(trim, b.pal.metal, 0.45))));
    },
  },
  shoulders: {
    home: 'warrior', tells: ['bulk'],
    build(b) {
      const { trim } = b.pal, tier = (y: number, k: number): Poly => xf(loft([{ y: -0.085, rx: 0.205, rz: 0.235, sq: 0.45, tx: 0.42 }, { y: 0.0, rx: 0.19, rz: 0.215, sq: 0.45, tx: 0.42 }, { y: 0.07, rx: 0.13, rz: 0.155, sq: 0.35, x: -0.02, tx: 0.3 }], { n: 8 }), { p: [0.055, 0.035 + y, -0.01], r: [0, 0, -0.18], s: k });
      const rim = (y: number, k: number): Poly => xf(loft([{ y: -0.115, rx: 0.212, rz: 0.242, sq: 0.45, tx: 0.42 }, { y: -0.08, rx: 0.216, rz: 0.246, sq: 0.45, tx: 0.42 }], { n: 8 }), { p: [0.055, 0.035 + y, -0.01], r: [0, 0, -0.18], s: k });
      const seam = (y: number, k: number): Poly => xf(loft([{ y: -0.135, rx: 0.19, rz: 0.22, sq: 0.45, tx: 0.42 }, { y: -0.115, rx: 0.195, rz: 0.225, sq: 0.45, tx: 0.42 }], { n: 8 }), { p: [0.055, 0.035 + y, -0.01], r: [0, 0, -0.18], s: k });
      // Three roofs, one above the other, light coming out from under each.
      for (const [y, k] of [[-0.1, 0.9], [0.0, 1.06], [0.105, 0.84]] as const) { b.both('pad', tier(y, k), steel(b.pal)); b.both('pad', rim(y, k), trim_(trim)); b.both('pad', seam(y, k), rune_(b.pal, 1)); }
      // And the blades of a wing standing up from the topmost.
      b.both('pad', xf(xf(wing(4, 0.33, 0.1, { from: -0.15, to: 0.95, shrink: 0.35, bend: -0.05 }), { r: [0, -0.35, 0] }), { p: [0.06, 0.12, -0.03] }), trim_((f) => (f.g % 6 < 2 ? trim : mix(trim, b.pal.metal, 0.5))));
      b.both('pad', xf(jewel(0.036, 1.2), { p: [0.2, 0.08, 0.14], r: [0.3, 0, -0.5] }), gem_(b.pal, 1));
    },
  },
  chest: {
    home: 'warrior', hides: ['torso', 'sleeves', 'forearms'],
    build(b) {
      const { trim, main, metal, metalDark } = b.pal, f = b.home;
      hauberk(b, { low: 0.16, g: 0.012, sleeve: 1.05 });
      sleeves(b, cloth_(main), rings(b.pal, 7), 0.004);
      b.part('spine', join(...[0, 1, 2].map((i) => loft([{ y: -0.045 + i * 0.062, rx: f.waist[0] + 0.054 - i * 0.004, rz: f.waist[1] + 0.052 - i * 0.004, sq: 0.24 }, { y: 0.025 + i * 0.062, rx: f.waist[0] + 0.04 + i * 0.006, rz: f.waist[1] + 0.04 + i * 0.006, sq: 0.24 }], { n: 12 }))), plate_((q) => (Math.floor(q.g / 14) % 2 ? metalDark : metal)));
      b.part('chest', cuirass(b, 0.05, { keel: 0.06, wide: 0.028 }), steel(b.pal));
      b.part('chest', chestBand(b, -0.12, 0.05, 0.058, { wide: 0.028 }), trim_(trim)); b.part('chest', chestBand(b, -0.06, 0.014, 0.06, { wide: 0.028 }), rune_(b.pal, 1));
      // A sun over the heart. Its rays lie on the plate, long and short by turns.
      const lie = (x: number, y: number, z: number): V3 => [x, y, z - x * x * 1.15 - Math.max(0, y) ** 2 * 1.1 - Math.max(0, -y) * 0.12];
      b.part('chest', xf(warp(join(...Array.from({ length: 12 }, (_, i) => { const l = i % 2 ? 0.075 : 0.13; return xf(block(0.034, l, 0.016, { y0: 0.05, tx: 0.2, bev: 0.003 }), { r: [0, 0, (i / 12) * Math.PI * 2] }); })), lie), { p: [0, 0.16, 0.297], r: [-0.06, 0, 0] }), trim_(trim));
      b.part('chest', xf(dome(Array.from({ length: 9 }, (_, i): [number, number] => [Math.cos((i / 9) * 6.283) * 0.064, Math.sin((i / 9) * 6.283) * 0.064]), [{ s: 1, z: 0 }, { s: 0.8, z: 0.022 }], 0.03), { p: [0, 0.16, 0.302], r: [-0.06, 0, 0] }), trim_(trim)); b.part('chest', xf(jewel(0.04, 1.15), { p: [0, 0.16, 0.322] }), gem_(b.pal, 1));
      // Behind: two folded wings and the light between them, for those who follow him.
      for (const sd of [-1, 1]) b.part('chest', xf(xf(wing(4, 0.27, 0.075, { from: 2.45, to: 1.35, shrink: 0.25, bend: 0.04 }), { p: [0.03, 0.27, 0.25] }), { r: [0.05, Math.PI, 0], s: [sd, 1, 1] }), trim_((f) => (f.g % 6 < 2 ? trim : mix(trim, metal, 0.55))));
      b.part('chest', xf(dome([[0, -0.15], [0.03, 0], [0, 0.07], [-0.03, 0]], [{ s: 1, z: 0 }, { s: 0.5, z: 0.024 }], 0.02), { r: [0.05, Math.PI, 0], p: [0, 0.22, -0.268] }), rune_(b.pal, 1));
      b.part('chest', gorget(b, 0.1, 0.055, { back: 0.3 }), steel(b.pal)); b.part('chest', collar(f, [{ y: 0.086, g: 0.126, tz: -0.3 }, { y: 0.112, g: 0.13, tz: -0.3 }], { n: 10 }), trim_(trim));
    },
  },
  wrists: {
    home: 'warrior',
    build(b) {
      const { trim, metal } = b.pal, r = b.home.fore;
      b.both('fore', vambrace(b, 0.02, { flare: 0.018 }), steel(b.pal)); b.both('fore', cuff([{ y: -0.052, r: r * 1.2 + 0.042 }, { y: -0.022, r: r * 1.2 + 0.046 }], { n: 8 }), trim_(trim)); b.both('fore', cuff([{ y: -0.15, r: r + 0.028 }, { y: -0.136, r: r + 0.03 }], { n: 8 }), rune_(b.pal, 1));
      b.both('fore', xf(xf(wing(3, 0.2, 0.07, { from: 0.0, to: 0.7, shrink: 0.4 }), { r: [0, -0.9, 0] }), { p: [r + 0.026, -0.05, -0.02], r: [0, 0, -0.12] }), trim_((f) => (f.g % 6 < 2 ? trim : mix(trim, metal, 0.5))));
    },
  },
  hands: { home: 'warrior', hides: ['hands'], build(b) { gauntlets(b, { skin: steel(b.pal, true), plate: steel(b.pal), cuff: trim_(b.pal.trim), flare: 0.045, knuckles: gem_(b.pal, 1), size: 1.05 }); } },
  waist: {
    home: 'warrior', asks: ['skirt'],
    build(b) {
      const { trim, main, dark, metal } = b.pal, cols = 6;
      belt(b, 'hips', 0.095, 0.27, 0.224, 0.09, trim_(trim)); b.part('hips', xf(plaque(0.085, 0.1, 0.04), { p: [0, 0.08, 0.226] }), steel(b.pal)); b.part('hips', xf(jewel(0.036, 1.3), { p: [0, 0.085, 0.284] }), gem_(b.pal, 1));
      const paint = cloth_((f) => { const c = Math.floor(f.g / 2) % cols, r = Math.floor(f.g / 2 / cols); return c === 0 || c === cols - 1 || r >= 8 ? trim : c === 2 || c === 3 ? dark : main; });
      for (const s of ['F', 'B'] as const) hang(b, s, { w0: 0.24, w1: 0.36, len: 0.62, cols, rows: 9, thick: 0.022, belly: 0.03, curl: 0.05, flare: 0.09, hem: (u) => 0.08 * (1 - Math.abs(u)), paint, out: 0.03 });
      // Plates between the panels, one under the other.
      for (const s of ['R', 'L'] as const) for (const [i, w, l] of [[1, 0.2, 0.34], [0, 0.24, 0.2]] as const) hang(b, s, { w0: w, w1: w * 1.08, len: l, cols: 4, rows: 3, thick: 0.026, curl: 0.05, flare: 0.05, belly: 0.02, hem: (u) => 0.05 * (1 - Math.abs(u)), paint: plate_((f) => (Math.floor(f.g / 8) >= 2 ? trim : metal)), out: 0.035 + (1 - i) * 0.03 });
    },
  },
  legs: {
    home: 'warrior', hides: ['thighs', 'shins'],
    build(b) {
      const { trim } = b.pal;
      hose(b, rings(b.pal, 7), rings(b.pal, 7));
      b.both('leg', loft([{ y: -0.31, rx: 0.114, rz: 0.122 }, { y: -0.16, rx: 0.134, rz: 0.142 }, { y: -0.03, rx: 0.144, rz: 0.152 }], { n: 9 }), steel(b.pal)); b.both('leg', loft([{ y: -0.315, rx: 0.12, rz: 0.128 }, { y: -0.285, rx: 0.123, rz: 0.131 }], { n: 9 }), trim_(trim)); b.both('leg', loft([{ y: -0.268, rx: 0.121, rz: 0.129 }, { y: -0.254, rx: 0.123, rz: 0.131 }], { n: 9 }), rune_(b.pal, 1));
      knee(b, 0.096, trim_(trim), { fan: 0.095, point: 1.25 }); b.both('shin', xf(jewel(0.026, 1.2), { p: [0, 0.02, 0.15] }), gem_(b.pal, 1));
    },
  },
  feet: {
    home: 'warrior', hides: ['feet'],
    build(b) {
      const { trim } = b.pal;
      sabaton(b, { upper: steel(b.pal, true), sole: leather(b.pal, true), plate: steel(b.pal), cuff: trim_(trim), long: 0.12 }); b.both('shin', greave(b, 0.024, { keel: 0.035, flare: 0.01 }), steel(b.pal)); b.both('shin', cuff([{ y: -0.075, r: b.home.shin + 0.036 }, { y: -0.042, r: b.home.shin + 0.04 }], { n: 8 }), trim_(trim));
      b.both('shin', xf(block(0.016, 0.2, 0.012), { p: [0, -0.2, b.home.shin * 1.1 + 0.055], r: [-0.04, 0, 0] }), rune_(b.pal, 1)); b.both('foot', xf(xf(wing(3, 0.15, 0.055, { from: -0.2, to: 0.6, shrink: 0.4 }), { r: [0, -1.2, 0] }), { p: [0.09, 0.0, -0.04] }), trim_(trim));
    },
  },
};
