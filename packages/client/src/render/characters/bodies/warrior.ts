import { PAL } from '../../materials/palette.ts';
import { blade, block, cloth, clothRow, dome, fin, isBladeEdge, join, loft, warp, xf, type V3 } from '../../materials/geo/index.ts';
import { chain, toGrip, type Body, type CharacterDefinition } from '../body.ts';
import { swordShieldAnims } from '../clips/swordshield.ts';
import { carryPack } from './carry.ts';
import { belt, boot, castGlow, fist, limb, OUTLINES } from '../parts.ts';
import type { RigSpec } from '../rig.ts';

/** Broad brass-trimmed plate, crimson horsehair crest, kite shield. A walking wall. */

export const HERO_RIG: RigSpec = {
  hipY: 0.86, hipW: 0.15, thigh: 0.36, shin: 0.34, ankle: 0.13, toe: 0.17, heel: 0.08,
  spineY: 1.0, chestY: 1.17, neckY: 1.53, shoulderX: 0.34, shoulderY: 1.43, upperArm: 0.29, foreArm: 0.28,
  extras: [
    { name: 'carry', parent: 'chest', pos: [0, 1.42, -0.26], drive: { k: 'glow' } },
    { name: 'skirtF', parent: 'hips', pos: [0, 0.9, 0.17], drive: { k: 'skirt', face: 'F', amount: 0.85 } },
    { name: 'skirtB', parent: 'hips', pos: [0, 0.9, -0.17], drive: { k: 'skirt', face: 'B', amount: 0.85 } },
    { name: 'cape0', parent: 'chest', pos: [0, 1.44, -0.24], drive: { k: 'cloth', stiff: 55, lift: 0.062, back: 0.1, min: 0.04, max: 1.1 } },
    { name: 'cape1', parent: 'cape0', pos: [0, 1.06, -0.24], drive: { k: 'cloth', stiff: 38, lift: 0.03, back: 0.03, min: -0.2, max: 0.8 } },
  ],
};

const steel = { c: PAL.steel, v: 0.05, top: 0.16 };
const steelDark = { c: PAL.steelDark, v: 0.06 };
const brass = { c: PAL.brass, v: 0.05, top: 0.2 };
const cloth_ = { c: PAL.crimson, v: 0.05 };
const leather = { c: PAL.leather, v: 0.06 };

export function heroSword(b: Body): void {
  const st = [
    { y: 0.1, l: 0.07, r: 0.07, t: 0.022 }, { y: 0.24, l: 0.082, r: 0.082, t: 0.024 }, { y: 0.62, l: 0.072, r: 0.072, t: 0.022 },
    { y: 0.95, l: 0.092, r: 0.092, t: 0.02 }, { y: 1.12, l: 0.06, r: 0.06, t: 0.014 }, { y: 1.25, l: 0.004, r: 0.004, t: 0.003 },
  ];
  b.part('handR', toGrip(blade(st)), { c: (f) => (isBladeEdge(f.g) ? PAL.cream : PAL.steelBlue), v: 0.03, top: 0.05 });
  // Swept guard, wrapped grip, disc pommel.
  b.part('handR', toGrip(join(
    xf(block(0.17, 0.06, 0.075, { bev: 0.015, tx: 0.85 }), { p: [0.085, 0.085, 0], r: [0, 0, 0.32] }),
    xf(block(0.17, 0.06, 0.075, { bev: 0.015, tx: 0.85 }), { p: [-0.085, 0.085, 0], r: [0, 0, -0.32] }),
    xf(block(0.085, 0.1, 0.09, { bev: 0.02 }), { p: [0, 0.085, 0] }),
    loft([{ y: -0.25, r: 0.03 }, { y: -0.215, r: 0.055 }, { y: -0.17, r: 0.05 }, { y: -0.155, r: 0.025 }], { n: 6 }),
  )), brass);
  b.part('handR', toGrip(loft([{ y: -0.17, r: 0.027 }, { y: 0.06, r: 0.03 }], { n: 6 })), { c: PAL.leatherDark });
}

export const warrior: CharacterDefinition = {
  rig: HERO_RIG,
  anim: swordShieldAnims(HERO_RIG),
  height: 2.16,
  headScale: 1.12,
  rim: '#ffe6bd',
  muzzle: { bone: 'handR', at: [0, 0, 1.05] },
  build(b) {
    // Hips, belly, breastplate. The torso is an inverted wedge: all mass up at the shoulders.
    b.part('hips', loft([{ y: -0.16, rx: 0.14, rz: 0.13, sq: 0.3 }, { y: -0.04, rx: 0.225, rz: 0.175, sq: 0.3 }, { y: 0.13, rx: 0.21, rz: 0.165, sq: 0.25 }], { n: 10 }), { c: PAL.leatherDark });
    b.part('spine', loft([{ y: -0.04, rx: 0.2, rz: 0.155, sq: 0.2 }, { y: 0.08, rx: 0.215, rz: 0.165, sq: 0.25 }, { y: 0.2, rx: 0.25, rz: 0.18, sq: 0.25 }], { n: 10 }), steelDark);
    belt(b, 'hips', 0.09, 0.235, 0.185, 0.095, leather, brass);

    const keel = (x: number, y: number, z: number): V3 => [x, y, z > 0.05 ? z + 0.07 * Math.max(0, 1 - Math.abs(x) * 5) : z];
    b.part('chest', warp(loft([
      { y: -0.05, rx: 0.235, rz: 0.185, z: 0.01, sq: 0.3 }, { y: 0.03, rx: 0.3, rz: 0.225, z: 0.02, sq: 0.35 }, { y: 0.16, rx: 0.355, rz: 0.245, z: 0.02, sq: 0.35 },
      { y: 0.27, rx: 0.33, rz: 0.215, z: 0, sq: 0.3 }, { y: 0.36, rx: 0.19, rz: 0.16, z: -0.01, sq: 0.1 },
    ], { n: 12 }), keel), { ...steel, c: (f) => (f.y < 0.02 || (Math.abs(f.x) > 0.24 && f.y < 0.2) ? PAL.steelDark : PAL.steel) });
    // Brass lower lip and a chevron that points the eye at the face.
    b.part('chest', loft([{ y: -0.075, rx: 0.25, rz: 0.2, z: 0.012, sq: 0.3 }, { y: -0.03, rx: 0.272, rz: 0.215, z: 0.015, sq: 0.3 }], { n: 12 }), brass);
    for (const s of [-1, 1]) b.part('chest', xf(block(0.2, 0.05, 0.03, { bev: 0.01 }), { p: [s * 0.085, 0.17, 0.288], r: [-0.05, s * 0.28, s * 0.5] }), brass);
    // Gorget: a flared collar the helm sits in.
    b.part('chest', loft([{ y: 0.3, rx: 0.21, rz: 0.18, z: -0.005 }, { y: 0.38, rx: 0.19, rz: 0.17, z: 0, tz: -0.12 }, { y: 0.43, rx: 0.215, rz: 0.195, z: 0.005, tz: -0.2 }], { n: 10 }), steelDark);

    // Tabard, front and back.
    const hem = (u: number) => 0.1 * (1 - Math.abs(u));
    const tab = { w0: 0.25, w1: 0.3, len: 0.44, cols: 4, rows: 4, thick: 0.022, belly: 0.02, flare: 0.05, curl: 0.045, hem };
    const tabPaint = { ...cloth_, c: (f: { g: number }) => (clothRow(f.g, 4) >= 3 ? PAL.cream : PAL.crimson) };
    b.part('skirtF', cloth(tab), tabPaint);
    b.part('skirtB', xf(cloth(tab), { r: [0, Math.PI, 0] }), tabPaint);

    // Short campaign cape: what the player looks at for the whole game, so it carries the emblem.
    const [c0, c1] = [b.bone('cape0'), b.bone('cape1')];
    const cape = xf(cloth({ w0: 0.46, w1: 0.72, len: 0.78, cols: 6, rows: 6, thick: 0.024, curl: 0.12, flare: 0.05, pleat: 0.014, hem: (u) => 0.07 * Math.cos(u * 9) - 0.05 * u }), { r: [0, Math.PI, 0] });
    b.part('cape0', cape, { v: 0.05, c: (f) => (clothRow(f.g, 6) >= 5 ? PAL.brassDark : PAL.crimson), fade: [-0.8, 0.0, 0.8] }, chain([c0, c1], [0.38, 0.4]));
    const sun = join(
      xf(dome(OUTLINES.round(0.085, 8), [{ s: 1, z: 0 }, { s: 0.6, z: 0.018 }], 0.01), {}),
      ...Array.from({ length: 6 }, (_, i) => { const a = -0.35 + (i / 5) * (Math.PI + 0.7); return xf(block(0.03, 0.075, 0.014, { tx: 0.35 }), { p: [Math.cos(a) * 0.14, Math.sin(a) * 0.14, 0], r: [0, 0, a - Math.PI / 2] }); }),
    );
    b.part('cape0', xf(sun, { r: [0, Math.PI, 0], p: [0, -0.27, -0.055] }), { c: PAL.cream, v: 0.02, line: 0 });

    // Helm: barrel with a cheek flare, T-slit, brass brow, tall crest.
    b.part('head', loft([
      { y: -0.02, rx: 0.135, rz: 0.15, z: 0.01 }, { y: 0.05, rx: 0.175, rz: 0.19, z: 0.015, tz: -0.1 }, { y: 0.17, rx: 0.17, rz: 0.19, z: 0.01 },
      { y: 0.27, rx: 0.16, rz: 0.18, z: 0 }, { y: 0.37, rx: 0.11, rz: 0.125, z: -0.01 }, { y: 0.42, rx: 0.04, rz: 0.05, z: -0.01 },
    ], { n: 10 }), steel);
    b.part('head', loft([{ y: 0.215, rx: 0.178, rz: 0.2, z: 0.005 }, { y: 0.265, rx: 0.172, rz: 0.192, z: 0.003 }], { n: 10 }), brass);
    b.part('head', join(xf(block(0.21, 0.055, 0.05), { p: [0, 0.178, 0.178] }), xf(block(0.05, 0.2, 0.05), { p: [0, 0.08, 0.19] })), { c: '#241a1c', v: 0, line: 0 });
    for (const s of [-1, 1]) b.part('head', xf(block(0.045, 0.02, 0.012), { p: [s * 0.055, 0.18, 0.205], r: [0, 0, s * 0.2] }), { c: PAL.cream, glow: 0.8, v: 0, line: 0 });
    const inner: V3[] = [], outer: V3[] = [];
    for (let i = 0; i <= 7; i++) {
      const t = i / 7, a = 1.35 - t * 3.0, h = 0.1 + 0.2 * Math.sin(Math.PI * (0.16 + t * 0.7)) + (i % 2) * 0.016;
      inner.push([0, 0.2 + Math.cos(a - 0.35) * 0.2, Math.sin(a) * 0.185]); outer.push([0, 0.2 + Math.cos(a - 0.35) * (0.22 + h), Math.sin(a) * (0.2 + h * 0.95) - t * 0.06]);
    }
    b.part('head', fin(inner, outer, 0.028, 0.05), { c: PAL.crimson, v: 0.09, top: 0.2 });

    b.sides((s, n) => {
      // Pauldrons: a flared upper lame over two shorter ones. Square section and an upswept outer
      // edge keep them reading as plate, not as balls; the right one also carries a raised guard.
      const big = s < 0 ? 1.1 : 1.02, pt = { p: [0.06, 0.035, -0.01] as V3, r: [0, 0, -0.3] as V3, s: big };
      const lame = (rings: { y: number; rx: number; rz: number; x?: number }[]) => b.mir(s, xf(loft(rings.map((q) => ({ ...q, sq: 0.5, tx: 0.14 })), { n: 8 }), pt));
      b.part(`pad${n}`, lame([{ y: -0.08, rx: 0.205, rz: 0.235 }, { y: 0.0, rx: 0.195, rz: 0.22 }, { y: 0.085, rx: 0.14, rz: 0.165, x: -0.015 }, { y: 0.12, rx: 0.06, rz: 0.08, x: -0.03 }]), steel);
      b.part(`pad${n}`, lame([{ y: -0.115, rx: 0.212, rz: 0.243 }, { y: -0.07, rx: 0.218, rz: 0.249 }]), brass);
      b.part(`pad${n}`, lame([{ y: -0.2, rx: 0.165, rz: 0.195 }, { y: -0.09, rx: 0.19, rz: 0.22 }]), steel);
      b.part(`pad${n}`, lame([{ y: -0.28, rx: 0.135, rz: 0.165 }, { y: -0.18, rx: 0.155, rz: 0.185 }]), steelDark);
      if (s < 0) {
        const g: V3[] = [], h: V3[] = [];
        for (let i = 0; i <= 4; i++) { const a = -0.9 + i * 0.45; g.push([0, 0.1 + 0.02 * Math.cos(a), Math.sin(a) * 0.16]); h.push([0, 0.25 + 0.06 * Math.cos(a), Math.sin(a) * 0.2]); }
        b.part('padR', xf(fin(g, h, 0.022, 0.014), { p: [0.03, 0.0, 0], r: [0, 0, -0.12] }), brass);
      } else b.part('padL', xf(dome(OUTLINES.round(0.06, 6), [{ s: 1, z: 0 }, { s: 0.3, z: 0.045 }], 0.02), { p: [0.2, 0.05, 0], r: [-0.5, Math.PI / 2, 0] }), brass);

      b.part(`arm${n}`, limb(0.29, 0.09, 0.075), { c: PAL.crimsonDark });
      b.part(`fore${n}`, limb(0.27, 0.078, 0.072), steelDark);
      b.part(`fore${n}`, loft([{ y: -0.235, rx: 0.078, rz: 0.082 }, { y: -0.12, rx: 0.088, rz: 0.092 }, { y: -0.03, rx: 0.12, rz: 0.125 }, { y: 0.0, rx: 0.115, rz: 0.12 }], { n: 8 }), steel);
      b.part(`fore${n}`, loft([{ y: -0.035, rx: 0.126, rz: 0.131 }, { y: 0.005, rx: 0.13, rz: 0.135 }], { n: 8 }), brass);
      fist(b, s, n, 0.17, leather, steel);

      b.part(`leg${n}`, limb(0.35, 0.128, 0.095, { bulge: 0.02 }), { c: PAL.leatherDark });
      // Hanging tasset over each thigh.
      b.part(`leg${n}`, b.mir(s, xf(block(0.17, 0.24, 0.05, { bev: 0.02, tx: 0.84 }), { p: [0.085, -0.08, 0.06], r: [-0.14, 0.75, 0.1] })), steel);
      b.part(`shin${n}`, limb(0.33, 0.098, 0.08), steelDark);
      b.part(`shin${n}`, loft([{ y: -0.3, rx: 0.095, rz: 0.1, z: 0.012 }, { y: -0.12, rx: 0.112, rz: 0.118, z: 0.012 }, { y: -0.02, rx: 0.1, rz: 0.105, z: 0.014 }], { n: 8 }), steel);
      b.part(`shin${n}`, xf(dome([[0, -0.085], [0.075, -0.03], [0.07, 0.06], [0, 0.09], [-0.07, 0.06], [-0.075, -0.03]], [{ s: 1, z: 0 }, { s: 0.7, z: 0.04 }, { s: 0.15, z: 0.055 }], 0.05), { p: [0, 0.01, 0.085], r: [-0.1, 0, 0] }), brass);
      boot(b, n, { ankle: 0.13, w: 0.1, len: 0.25, upper: leather, sole: { c: PAL.leatherDark }, toe: steel, cuff: brass });
      castGlow(b, `glow${n}`, 0.09);
    });

    heroSword(b);
    carryPack(b);

    // Kite shield: brass rim, sunk crimson field, cream chevrons, domed boss.
    const outline = OUTLINES.kite(0.66, 1.02);
    const bend = (x: number, y: number, z: number): V3 => [x, y, z - x * x * 0.55];
    const sh = { p: [0.02, 0.0, 0.1] as V3 };
    b.part('handL', xf(warp(dome(outline, [{ s: 0.98, z: -0.02 }, { s: 1, z: 0.02 }, { s: 0.88, z: 0.045 }, { s: 0.85, z: 0.02 }, { s: 0.35, z: 0.06 }], 0.02), bend), sh), { v: 0.04, top: 0.08, c: (f) => (f.g < outline.length * 3 ? PAL.brass : f.g < outline.length * 4 + 1 ? PAL.crimson : PAL.woodDark) });
    for (const y of [0.04, -0.13]) for (const s of [-1, 1]) b.part('handL', xf(warp(xf(block(0.27, 0.07, 0.02, { bev: 0.004 }), { p: [s * 0.115, y - 0.02, 0.088], r: [0, 0, s * 0.45] }), bend), sh), { c: PAL.cream, v: 0.02, line: 0 });
    b.part('handL', xf(dome(OUTLINES.round(0.085, 8), [{ s: 1, z: 0 }, { s: 0.85, z: 0.045 }, { s: 0.3, z: 0.075 }], 0.01), { p: [0.02, 0.2, 0.158] }), brass);
  },
};
