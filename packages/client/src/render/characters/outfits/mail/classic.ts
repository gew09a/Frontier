import { boot, belt, fist, limb } from '../../parts.ts';
import { block, dome, fin, join, lame, loft, stud, warp, xf, type V3 } from '../kit.ts';
import { cloth_, hide_, plate_, trim_ } from '../palettes.ts';
import { bellyForm, hang, hipsForm, rowPaint } from '../kit.ts';
import type { Family } from '../catalogue.ts';

/**
 * Broad brass-trimmed plate and a crimson crest: the warrior as he was before he owned anything
 * else. `fine` false is the same man on his first day, in what the garrison could spare.
 */
const keel = (x: number, y: number, z: number): V3 => [x, y, z > 0.05 ? z + 0.07 * Math.max(0, 1 - Math.abs(x) * 5) : z];

export const classicMail = (fine: boolean): Family => ({
  head: {
    home: 'warrior', hides: fine ? ['hair', 'crown', 'beard', 'face', 'brows'] : ['crown', 'hair', 'brows'],
    build(b) {
      const { metal, trim, main } = b.pal;
      if (!fine) {
        // An open pot with a nose guard: one still sees who it is.
        b.part('head', loft([{ y: 0.2, rx: 0.176, rz: 0.19, z: -0.006 }, { y: 0.29, rx: 0.17, rz: 0.186, z: -0.008 }, { y: 0.375, rx: 0.118, rz: 0.135, z: -0.012 }, { y: 0.43, rx: 0.03, rz: 0.035, z: -0.014 }], { n: 10 }), plate_(metal));
        b.part('head', loft([{ y: 0.19, rx: 0.184, rz: 0.198, z: -0.006 }, { y: 0.232, rx: 0.183, rz: 0.198, z: -0.006 }], { n: 10 }), trim_(b.pal.metalDark));
        b.part('head', xf(block(0.036, 0.13, 0.03, { bev: 0.008, tx: 1.3 }), { p: [0, 0.17, 0.198], r: [0.05, 0, 0] }), trim_(b.pal.metalDark));
        // Neck guard and cheeks of boiled leather.
        b.part('head', loft([{ y: 0.03, rx: 0.17, rz: 0.17, z: -0.022 }, { y: 0.21, rx: 0.176, rz: 0.186, z: -0.008 }], { n: 9, arc: [1.05, Math.PI * 2 - 1.05], thick: 0.02 }), hide_(b.pal.hide));
        b.part('head', xf(stud(0.03), { p: [0, 0.425, -0.014], r: [-Math.PI / 2, 0, 0] }), trim_(b.pal.trim));
        return;
      }
      // Barrel with a cheek flare, T-slit, brass brow, tall crest.
      b.part('head', loft([
        { y: -0.02, rx: 0.135, rz: 0.15, z: 0.01 }, { y: 0.05, rx: 0.175, rz: 0.19, z: 0.015, tz: -0.1 }, { y: 0.17, rx: 0.17, rz: 0.19, z: 0.01 },
        { y: 0.27, rx: 0.16, rz: 0.18, z: 0 }, { y: 0.37, rx: 0.11, rz: 0.125, z: -0.01 }, { y: 0.42, rx: 0.04, rz: 0.05, z: -0.01 },
      ], { n: 10 }), plate_(metal));
      b.part('head', loft([{ y: 0.215, rx: 0.178, rz: 0.2, z: 0.005 }, { y: 0.265, rx: 0.172, rz: 0.192, z: 0.003 }], { n: 10 }), trim_(trim));
      b.part('head', join(xf(block(0.21, 0.055, 0.05), { p: [0, 0.178, 0.178] }), xf(block(0.05, 0.2, 0.05), { p: [0, 0.08, 0.19] })), { c: '#241a1c', v: 0, line: 0 });
      for (const s of [-1, 1]) b.part('head', xf(block(0.045, 0.02, 0.012), { p: [s * 0.055, 0.18, 0.205], r: [0, 0, s * 0.2] }), { c: b.pal.pale, glow: 0.8, v: 0, line: 0 });
      const inner: V3[] = [], outer: V3[] = [];
      for (let i = 0; i <= 7; i++) {
        const t = i / 7, a = 1.35 - t * 3.0, h = 0.1 + 0.2 * Math.sin(Math.PI * (0.16 + t * 0.7)) + (i % 2) * 0.016;
        inner.push([0, 0.2 + Math.cos(a - 0.35) * 0.2, Math.sin(a) * 0.185]); outer.push([0, 0.2 + Math.cos(a - 0.35) * (0.22 + h), Math.sin(a) * (0.2 + h * 0.95) - t * 0.06]);
      }
      b.part('head', fin(inner, outer, 0.028, 0.05), { c: main, v: 0.09, top: 0.2 });
    },
  },
  shoulders: {
    home: 'warrior', tells: ['bulk'],
    build(b) {
      const { metal, metalDark, trim } = b.pal;
      b.sides((s, n) => {
        const o = { s: s < 0 && fine ? 1.1 : fine ? 1.02 : 0.9 }, put = (r: Parameters<typeof lame>[0], c: string, edge = false) => b.part(`pad${n}`, b.mir(s, lame(r, o)), edge ? trim_(c) : plate_(c));
        // A flared upper lame over two shorter ones. The square section keeps it plate, not a ball.
        put([{ y: -0.08, rx: 0.205, rz: 0.235 }, { y: 0.0, rx: 0.195, rz: 0.22 }, { y: 0.085, rx: 0.14, rz: 0.165, x: -0.015 }, { y: 0.12, rx: 0.06, rz: 0.08, x: -0.03 }], metal);
        put([{ y: -0.115, rx: 0.212, rz: 0.243 }, { y: -0.07, rx: 0.218, rz: 0.249 }], fine ? trim : metalDark, true);
        put([{ y: -0.2, rx: 0.165, rz: 0.195 }, { y: -0.09, rx: 0.19, rz: 0.22 }], fine ? metal : metalDark);
        if (!fine) return;
        put([{ y: -0.28, rx: 0.135, rz: 0.165 }, { y: -0.18, rx: 0.155, rz: 0.185 }], metalDark);
        if (s < 0) {
          const g: V3[] = [], h: V3[] = [];
          for (let i = 0; i <= 4; i++) { const a = -0.9 + i * 0.45; g.push([0, 0.1 + 0.02 * Math.cos(a), Math.sin(a) * 0.16]); h.push([0, 0.25 + 0.06 * Math.cos(a), Math.sin(a) * 0.2]); }
          b.part('padR', xf(fin(g, h, 0.022, 0.014), { p: [0.03, 0, 0], r: [0, 0, -0.12] }), trim_(trim));
        } else b.part('padL', xf(stud(0.06), { p: [0.2, 0.05, 0], r: [-0.5, Math.PI / 2, 0] }), trim_(trim));
      });
    },
  },
  chest: {
    home: 'warrior', hides: ['torso', 'sleeves', 'forearms'],
    build(b) {
      const { metal, metalDark, trim, main, dark } = b.pal, f = b.home;
      b.part('spine', bellyForm(f, 0.012), plate_(metalDark));
      b.part('chest', warp(loft([
        { y: -0.05, rx: 0.235, rz: 0.185, z: 0.01, sq: 0.3 }, { y: 0.03, rx: 0.3, rz: 0.225, z: 0.02, sq: 0.35 }, { y: 0.16, rx: 0.355, rz: 0.245, z: 0.02, sq: 0.35 },
        { y: 0.27, rx: 0.33, rz: 0.215, z: 0, sq: 0.3 }, { y: 0.36, rx: 0.19, rz: 0.16, z: -0.01, sq: 0.1 },
      ], { n: 12 }), keel), plate_((q) => (q.y < 0.02 || (Math.abs(q.x) > 0.24 && q.y < 0.2) ? metalDark : metal)));
      b.part('chest', loft([{ y: -0.075, rx: 0.25, rz: 0.2, z: 0.012, sq: 0.3 }, { y: -0.03, rx: 0.272, rz: 0.215, z: 0.015, sq: 0.3 }], { n: 12 }), trim_(fine ? trim : metalDark));
      if (fine) {
        // A chevron that points the eye at the face, and a gorget the helm sits in.
        for (const s of [-1, 1]) b.part('chest', xf(block(0.2, 0.05, 0.03, { bev: 0.01 }), { p: [s * 0.085, 0.17, 0.288], r: [-0.05, s * 0.28, s * 0.5] }), trim_(trim));
        b.part('chest', loft([{ y: 0.3, rx: 0.21, rz: 0.18, z: -0.005 }, { y: 0.38, rx: 0.19, rz: 0.17, z: 0, tz: -0.12 }, { y: 0.43, rx: 0.215, rz: 0.195, z: 0.005, tz: -0.2 }], { n: 10 }), plate_(metalDark));
      } else {
        // Padding shows at the throat; two straps hold front and back together.
        b.part('chest', loft([{ y: 0.31, rx: 0.17, rz: 0.15, z: -0.005 }, { y: 0.4, rx: 0.15, rz: 0.14, z: 0, tz: -0.1 }], { n: 10 }), cloth_(main));
        for (const s of [-1, 1]) b.part('chest', xf(block(0.055, 0.15, 0.024, { bev: 0.006 }), { p: [s * 0.19, 0.285, 0.165], r: [-1.0, s * 0.25, s * 0.1] }), hide_(b.pal.hide));
      }
      b.both('arm', limb(0.29, 0.096, 0.082), cloth_(dark));
      b.both('fore', limb(0.27, 0.078, 0.07), fine ? plate_(metalDark) : cloth_(dark));
    },
  },
  wrists: {
    home: 'warrior',
    build(b) {
      const { metal, trim, metalDark, hide } = b.pal;
      b.both('fore', loft([{ y: -0.235, rx: 0.08, rz: 0.084 }, { y: -0.12, rx: 0.09, rz: 0.094 }, { y: -0.03, rx: 0.12, rz: 0.125 }, { y: 0.0, rx: 0.115, rz: 0.12 }], { n: 8 }), plate_(fine ? metal : metalDark));
      b.both('fore', loft([{ y: -0.035, rx: 0.126, rz: 0.131 }, { y: 0.005, rx: 0.13, rz: 0.135 }], { n: 8 }), fine ? trim_(trim) : hide_(hide));
      if (!fine) b.both('fore', loft([{ y: -0.2, rx: 0.088, rz: 0.092 }, { y: -0.165, rx: 0.092, rz: 0.096 }], { n: 8 }), hide_(hide));
    },
  },
  hands: {
    home: 'warrior', hides: ['hands'],
    build(b) { b.sides((s, n) => fist(b, s, n, 0.17, hide_(b.pal.hide), fine ? plate_(b.pal.metal) : hide_(b.pal.hideDark))); },
  },
  waist: {
    home: 'warrior', asks: ['skirt'],
    build(b) {
      const { hide, trim, main, alt } = b.pal, hem = (u: number) => (fine ? 0.1 * (1 - Math.abs(u)) : 0.02), len = fine ? 0.44 : 0.3;
      belt(b, 'hips', 0.09, 0.235, 0.185, 0.095, hide_(hide), trim_(trim));
      const paint = rowPaint(4, 3, main, fine ? alt : b.pal.dark);
      for (const side of ['F', 'B'] as const) hang(b, side, { w0: 0.25, w1: 0.3, len, thick: 0.022, belly: 0.02, curl: 0.045, hem, paint, out: -0.02 });
    },
  },
  legs: {
    home: 'warrior', hides: ['thighs', 'shins'],
    build(b) {
      const { hideDark, metal, metalDark, trim } = b.pal, f = b.home;
      b.part('hips', hipsForm(f, 0.01, { sq: 0.3 }), hide_(hideDark));
      b.both('leg', limb(0.35, 0.128, 0.095, { bulge: 0.02 }), hide_(hideDark));
      b.both('leg', xf(block(0.17, 0.24, 0.05, { bev: 0.02, tx: 0.84 }), { p: [0.085, -0.08, 0.06], r: [-0.14, 0.75, 0.1] }), plate_(fine ? metal : metalDark));
      b.both('shin', limb(0.33, 0.098, 0.08), fine ? plate_(metalDark) : hide_(hideDark));
      b.both('shin', xf(dome([[0, -0.085], [0.075, -0.03], [0.07, 0.06], [0, 0.09], [-0.07, 0.06], [-0.075, -0.03]], [{ s: 1, z: 0 }, { s: 0.7, z: 0.04 }, { s: 0.15, z: 0.055 }], 0.05), { p: [0, 0.01, 0.085], r: [-0.1, 0, 0] }), fine ? trim_(trim) : plate_(metalDark));
    },
  },
  feet: {
    home: 'warrior', hides: ['feet'],
    build(b) {
      const { hide, hideDark, metal, trim } = b.pal;
      if (fine) b.both('shin', loft([{ y: -0.3, rx: 0.095, rz: 0.1, z: 0.012 }, { y: -0.12, rx: 0.112, rz: 0.118, z: 0.012 }, { y: -0.055, rx: 0.106, rz: 0.112, z: 0.014 }], { n: 8 }), plate_(metal));
      else b.both('shin', loft([{ y: -0.31, rx: 0.09, rz: 0.096, z: 0.004 }, { y: -0.13, rx: 0.108, rz: 0.114, z: 0.004 }, { y: -0.1, rx: 0.106, rz: 0.11, z: 0.004 }], { n: 8 }), hide_(hide));
      b.sides((_s, n) => boot(b, n, { ankle: 0.13, w: 0.1, len: 0.25, upper: hide_(hide), sole: hide_(hideDark), ...(fine ? { toe: plate_(metal), cuff: trim_(trim) } : { cuff: hide_(hideDark) }) }));
    },
  },
});
