import { mulberry32 } from '@frontier/shared';
import { PAL } from '../../../materials/palette.ts';
import { block, join, loft, rock, tube, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import type { CharacterDefinition } from '../../body.ts';
import { catAnims, hyenaAnims } from '../../clips/monsters/prowl.ts';
import { eyes, horn } from '../../parts.ts';
import { planSpec, type BeastPlan } from '../../plans.ts';
import type { ExtraBone } from '../../rig.ts';
import { beastLeg, bigHead, coat, ear, hideWeights, onHead, SCAR, trunk, tufts, weals } from '../beast-kit.ts';

/** The steppe's two opinions on supper. */

const HH = 1.3, HHEAD = [1.1, 0.68] as const;
const HP: BeastPlan = {
  k: 'beast', hips: [0.76, -0.42], spine: [0.86, -0.04], neck: [0.97, 0.38], head: HHEAD,
  hind: { x: 0.13, z: -0.44, a: 0.25, b: 0.26, c: 0.2, ball: 0.05, lean: 0.4 }, fore: { x: 0.14, z: 0.32, a: 0.28, b: 0.36, c: 0.14, ball: 0.05, lean: 0.16 },
};
/** Built downhill: all shoulder and jaw in front, and behind that whatever was left over. */
export const hyena: CharacterDefinition = {
  rig: planSpec(HP, [
    { name: 'jaw', parent: 'head', pos: onHead(HHEAD, HH, 0, -0.05, 0.04), drive: { k: 'jaw' } }, { name: 'earR', parent: 'head', pos: onHead(HHEAD, HH, -0.09, 0.09, -0.03), drive: { k: 'ear', side: -1, back: 0.7 } }, { name: 'earL', parent: 'head', pos: onHead(HHEAD, HH, 0.09, 0.09, -0.03), drive: { k: 'ear', side: 1, back: 0.7 } },
    { name: 'tail0', parent: 'hips', pos: [0, 0.8, -0.62], drive: { k: 'cloth', stiff: 50, lift: 0.06, back: 0.3, min: 0.1, max: 1.3, wag: 0.2 } }, { name: 'tail1', parent: 'tail0', pos: [0, 0.62, -0.62], drive: { k: 'cloth', stiff: 34, lift: 0, back: 0.1, min: -0.5, max: 0.8, flutter: 1.4, wag: 0.16 } },
  ]),
  anim: hyenaAnims({ k: 0.94, crouch: 0.09, thick: 0.18, tall: 0.72 }), height: 1.4, radius: 0.55, rim: '#ffe6b8', rimStrength: 0.7, muzzle: { bone: 'head', at: [0, 0, 0.3] }, glows: [],
  build(body) {
    const b = bigHead(body, HH), back = '#7a5f40', flank = '#b08f5c', belly = '#cdb283', dark = '#3a2b27', hide = hideWeights(b, [['hips', -0.38], ['spine', 0.06], ['spine', 0.24], ['chest', 0.46]]), fur = coat(back, flank, belly, { up: 0.55 });
    b.part('root', trunk([{ z: -0.62, y: 0.76, w: 0.07, h: 0.09 }, { z: -0.54, y: 0.75, w: 0.14, h: 0.15 }, { z: -0.36, y: 0.78, w: 0.165, h: 0.185 }, { z: -0.12, y: 0.84, w: 0.15, h: 0.18 }, { z: 0.1, y: 0.86, w: 0.19, h: 0.235 }, { z: 0.3, y: 0.92, w: 0.21, h: 0.27 }, { z: 0.44, y: 0.98, w: 0.175, h: 0.23, lean: -0.3 }, { z: 0.52, y: 1.03, w: 0.13, h: 0.17, lean: -0.4 }], 10), fur, hide);
    b.part('root', trunk([{ z: 0.3, y: 0.98, w: 0.18, h: 0.24, lean: -0.3 }, { z: 0.5, y: 1.05, w: 0.165, h: 0.2, lean: -0.3 }, { z: 0.66, y: 1.1, w: 0.14, h: 0.155 }], 9), fur, hideWeights(b, [['spine', 0.3], ['chest', 0.46], ['chest', 0.56], ['head', 0.68]]));
    // Spots: no two evenings of paint the same.
    const r = mulberry32(6), at = (z: number): readonly [number, number, number] => { const t = Math.min(1, Math.max(0, (z + 0.54) / 0.84)); return [0.755 + t * 0.165, 0.145 + t * 0.06, 0.155 + t * 0.11]; };
    b.part('root', join(...Array.from({ length: 24 }, (_, i) => { const s = i % 2 ? 1 : -1, z = -0.5 + r() * 0.82, [cy, w, h] = at(z), a = -0.35 + r() * 1.35, q = 0.026 + r() * 0.02; return xf(rock(r, q, { detail: 0, cuts: 0, rough: 0.2, squash: [0.3, 1, 1.2] }), { p: [s * w * Math.cos(a) * 0.97, cy + Math.sin(a) * h * 0.97, z], r: [0, 0, s * a] }); })), { c: dark, v: 0.1, line: 0 }, hide);
    const crest: [V3, V3, number][] = []; for (let i = 0; i < 9; i++) { const t = i / 8; crest.push([[(i % 2 ? 1 : -1) * 0.02, 1.24 - t * 0.24 + (t < 0.4 ? 0.03 : 0), 0.56 - t * 0.78], [(i % 2 ? 1 : -1) * 0.05, 1.42 - t * 0.32, 0.42 - t * 0.86], 0.05]); } b.part('root', tufts(crest), { c: (f) => (f.g % 3 ? dark : '#6a4c36'), v: 0.12 }, hideWeights(b, [['hips', -0.38], ['spine', 0.06], ['spine', 0.24], ['chest', 0.4], ['chest', 0.6]]));
    b.part('head', trunk([{ z: -0.09, y: 0.02, w: 0.1, h: 0.1 }, { z: 0.0, y: 0.03, w: 0.135, h: 0.12 }, { z: 0.1, y: 0.015, w: 0.12, h: 0.1 }, { z: 0.16, y: -0.005, w: 0.09, h: 0.078 }], 9), { ...fur, c: (f) => (f.ny > 0.4 ? back : flank) }); b.part('head', trunk([{ z: 0.12, y: -0.005, w: 0.085, h: 0.07, sq: 0.4 }, { z: 0.22, y: -0.015, w: 0.072, h: 0.056, sq: 0.45 }, { z: 0.29, y: -0.018, w: 0.062, h: 0.048, sq: 0.45 }], 8), { c: dark, v: 0.08, top: 0.2 }); b.part('head', xf(block(0.08, 0.05, 0.045, { bev: 0.014, tx: 0.8 }), { p: [0, 0.015, 0.295] }), { c: '#1b1518', v: 0, top: 0.3 });
    for (const s of [-1, 1]) { b.part('head', xf(block(0.08, 0.026, 0.05, { bev: 0.008 }), { p: [s * 0.066, 0.09, 0.115], r: [0.25, s * 0.35, s * 0.34] }), { c: dark, v: 0.08 }); b.part('head', tufts([[[s * 0.1, 0, 0.0], [s * 0.17, -0.07, -0.1], 0.05]]), { c: belly, v: 0.1 }); }
    eyes(b, [0, 0.062, 0.146], 0.064, 0.042, 0.024, { c: '#ffcf5a', glow: 0.75 }, 0.34); b.part('head', weals([-0.02, 0.1, 0.12], [-0.09, 0.0, 0.14], [0.03, 0, 0], 2, 0.011), SCAR);
    const teeth: Paint = { c: PAL.cream, v: 0.03, line: 0.4 }; b.part('head', join(...[-1, 1].flatMap((s) => [horn([[s * 0.05, -0.05, 0.27], [s * 0.052, -0.08, 0.275], [s * 0.05, -0.11, 0.27]], 0.018, 4), ...[0.23, 0.19, 0.15].map((z) => xf(block(0.02, 0.03, 0.026, { bev: 0.004, tx: 0.6 }), { p: [s * 0.058, -0.065, z] }))])), teeth);
    b.part('jaw', trunk([{ z: -0.03, y: -0.03, w: 0.09, h: 0.055, sq: 0.4 }, { z: 0.1, y: -0.03, w: 0.072, h: 0.036, sq: 0.4 }, { z: 0.22, y: -0.02, w: 0.05, h: 0.026, sq: 0.4 }], 8), { c: dark, v: 0.08 }); b.part('jaw', xf(block(0.075, 0.012, 0.2), { p: [0, 0.004, 0.1] }), { c: '#a34a50', v: 0.04, line: 0 }); b.part('jaw', join(...[-1, 1].flatMap((s) => [horn([[s * 0.042, -0.01, 0.2], [s * 0.044, 0.02, 0.206], [s * 0.042, 0.055, 0.2]], 0.016, 4), xf(block(0.018, 0.026, 0.09, { bev: 0.004 }), { p: [s * 0.055, 0.012, 0.1] })])), teeth);
    b.sides((s, n) => {
      const e = ear(0.15, s > 0 ? 0.17 : 0.14, false), tilt = { r: [-0.1, s * 0.35, -s * 0.34] as V3 }; b.part(`ear${n}`, xf(e.outer, tilt), { c: back, v: 0.08 }); b.part(`ear${n}`, xf(e.inner, tilt), { c: '#4a3431', v: 0.05, line: 0 });
      const paw: Paint = { c: dark, v: 0.08 }, leg = (y: number): Paint => ({ v: 0.09, c: (f) => (f.y < y ? dark : flank) });
      beastLeg(b, n, false, HP.hind, { top: [0.1, 0.15], knee: [0.06, 0.08], hock: [0.036, 0.048], low: [0.036, 0.038], upper: leg(-0.24), lower: leg(-0.08), paw, claw: { c: '#1b1518', line: 0.6 }, foot: [0.13, 0.08, 0.16], rise: 0.07 });
      beastLeg(b, n, true, HP.fore, { top: [0.105, 0.15], knee: [0.068, 0.08], hock: [0.05, 0.052], low: [0.046, 0.048], upper: leg(-0.26), lower: leg(-0.18), paw, claw: { c: '#1b1518', line: 0.6 }, foot: [0.145, 0.085, 0.17], rise: 0.14 });
    });
    b.part('tail0', loft([{ y: -0.2, r: 0.032 }, { y: 0.03, r: 0.036 }], { n: 6 }), { c: flank, v: 0.1 }); b.part('tail1', loft([{ y: -0.26, r: 0.004 }, { y: -0.1, r: 0.062 }, { y: 0.03, r: 0.036 }], { n: 6 }), { c: dark, v: 0.1 });
  },
};

const QH = 1.24, QHEAD = [1.36, 0.82] as const;
const QP: BeastPlan = {
  k: 'beast', hips: [1.06, -0.52], spine: [1.08, -0.04], neck: [1.14, 0.48], head: QHEAD,
  hind: { x: 0.17, z: -0.56, a: 0.36, b: 0.36, c: 0.26, ball: 0.06, lean: 0.36 }, fore: { x: 0.18, z: 0.4, a: 0.34, b: 0.4, c: 0.14, ball: 0.06, lean: 0.16 },
};
const FANS: readonly ExtraBone[] = ([['fanT', 0, 0.2, 0.06, 0.9], ['fanR', -0.13, 0.08, 0.04, 0.8], ['fanL', 0.13, 0.08, 0.04, 0.8], ['fanM', 0, 0.16, -0.2, 0.7]] as const).map(([name, x, y, z, k]): ExtraBone => ({ name, parent: name === 'fanM' ? 'spine' : 'chest', pos: [x, (name === 'fanM' ? 1.24 : 1.14) + y, (name === 'fanM' ? 0.3 : 0.48) + z], drive: { k: 'curl', rest: -0.05, strike: k * 0.75, dead: -0.1, sway: 0.03 } }));
/** Quillmane. When the mane lies flat it has not seen you. When you hear it rattle, it has, and it is not a warning. */
export const quillmane: CharacterDefinition = {
  rig: planSpec(QP, [
    { name: 'jaw', parent: 'head', pos: onHead(QHEAD, QH, 0, -0.05, 0.05), drive: { k: 'jaw' } }, { name: 'earR', parent: 'head', pos: onHead(QHEAD, QH, -0.1, 0.11, -0.02), drive: { k: 'ear', side: -1, back: 0.9 } }, { name: 'earL', parent: 'head', pos: onHead(QHEAD, QH, 0.1, 0.11, -0.02), drive: { k: 'ear', side: 1, back: 0.9 } }, ...FANS,
    ...[0, 1, 2, 3].map((i): ExtraBone => ({ name: `tail${i}`, parent: i ? `tail${i - 1}` : 'hips', pos: [0, 1.12 - i * 0.24, -0.82], drive: { k: 'cloth', stiff: 54 - i * 8, lift: i ? -0.02 : 0.06, back: i ? -0.24 : 0.85, min: i ? -0.8 : 0.3, max: 1.4, flutter: 0.6, wag: 0.14 + i * 0.07 } })),
  ]),
  anim: catAnims({ k: 1.24, crouch: 0.12, thick: 0.24, tall: 0.92 }), height: 1.75, radius: 0.8, rim: '#ffe2ae', rimStrength: 0.75, muzzle: { bone: 'head', at: [0, 0, 0.3] }, glows: [],
  build(body) {
    const b = bigHead(body, QH), back = '#a4703a', flank = '#c9945a', belly = '#e6cfa0', dark = '#4b2f26', hide = hideWeights(b, [['hips', -0.46], ['spine', 0.06], ['spine', 0.3], ['chest', 0.58]]), fur = coat(back, flank, belly, { up: 0.5 });
    b.part('root', trunk([{ z: -0.8, y: 1.08, w: 0.08, h: 0.1 }, { z: -0.7, y: 1.06, w: 0.18, h: 0.19 }, { z: -0.5, y: 1.05, w: 0.215, h: 0.23 }, { z: -0.2, y: 1.06, w: 0.18, h: 0.19 }, { z: 0.08, y: 1.05, w: 0.215, h: 0.245 }, { z: 0.36, y: 1.07, w: 0.245, h: 0.29 }, { z: 0.54, y: 1.13, w: 0.2, h: 0.24, lean: -0.2 }, { z: 0.64, y: 1.2, w: 0.15, h: 0.18, lean: -0.3 }], 11), fur, hide);
    b.part('root', trunk([{ z: 0.42, y: 1.16, w: 0.2, h: 0.25, lean: -0.3 }, { z: 0.62, y: 1.26, w: 0.175, h: 0.2, lean: -0.3 }, { z: 0.8, y: 1.35, w: 0.15, h: 0.16 }], 9), fur, hideWeights(b, [['spine', 0.4], ['chest', 0.56], ['chest', 0.66], ['head', 0.84]]));
    // Quills, banded like a wasp. They lie back along the neck until they do not.
    const quills = (n: number, spread: number, len: number, tilt: number, seed: number): Poly => { const r = mulberry32(seed); return join(...Array.from({ length: n }, (_, i) => { const u = n === 1 ? 0 : (i / (n - 1)) * 2 - 1, l = len * (0.8 + r() * 0.35), a = u * spread + tilt; return tube([[Math.sin(a) * 0.03, 0, 0], [Math.sin(a) * l * 0.35, Math.cos(a) * l * 0.16, -l * 0.36], [Math.sin(a) * l * 0.66, Math.cos(a) * l * 0.3, -l * 0.7], [Math.sin(a) * l * 0.82, Math.cos(a) * l * 0.42, -l]], [0.02, 0.021, 0.015, 0.002], 4); })); };
    const quill: Paint = { v: 0.06, line: 0.8, c: (f) => { const k = f.g % 14; return k < 4 ? '#e9ddc0' : k < 8 ? '#35262a' : '#f3ead2'; } };
    b.part('fanT', quills(9, 0.9, 0.62, 0, 3), quill); b.part('fanR', quills(8, 0.7, 0.56, -1.5, 5), quill); b.part('fanL', quills(8, 0.7, 0.56, 1.5, 7), quill); b.part('fanM', quills(8, 1.1, 0.5, 0, 9), quill); b.part('chest', tufts([[[0.1, -0.1, 0.12], [0.16, -0.36, 0.1], 0.08], [[-0.1, -0.1, 0.12], [-0.16, -0.36, 0.1], 0.08], [[0, -0.14, 0.16], [0, -0.42, 0.14], 0.09]]), { c: dark, v: 0.12 });
    b.part('head', trunk([{ z: -0.1, y: 0.02, w: 0.1, h: 0.11 }, { z: 0.0, y: 0.03, w: 0.15, h: 0.13 }, { z: 0.1, y: 0.02, w: 0.14, h: 0.115 }, { z: 0.17, y: -0.005, w: 0.1, h: 0.085 }], 9), coat(back, flank, belly, { up: 0.4 })); b.part('head', trunk([{ z: 0.13, y: -0.01, w: 0.092, h: 0.076, sq: 0.3 }, { z: 0.22, y: -0.02, w: 0.084, h: 0.064, sq: 0.35 }, { z: 0.27, y: -0.022, w: 0.066, h: 0.05, sq: 0.35 }], 8), { c: (f) => (f.ny > 0.5 ? flank : belly), v: 0.06 }); b.part('head', xf(loft([{ y: 0, rx: 0.036, rz: 0.02 }, { y: 0.036, rx: 0.05, rz: 0.024 }], { n: 5 }), { p: [0, 0.0, 0.272] }), { c: '#5b2f30', v: 0, top: 0.3 });
    for (const s of [-1, 1]) { b.part('head', xf(block(0.09, 0.026, 0.055, { bev: 0.008 }), { p: [s * 0.072, 0.1, 0.12], r: [0.25, s * 0.3, s * 0.4] }), { c: dark, v: 0.08 }); b.part('head', tube([[s * 0.06, 0.06, 0.165], [s * 0.09, -0.02, 0.17], [s * 0.1, -0.09, 0.14]], [0.006, 0.013, 0.005], 4), { c: dark, line: 0 }); b.part('head', tufts([[[s * 0.11, -0.01, 0.02], [s * 0.2, -0.08, -0.08], 0.055]]), { c: belly, v: 0.1 }); }
    eyes(b, [0, 0.07, 0.156], 0.07, 0.05, 0.028, { c: '#c6f06a', glow: 0.8 }, 0.36);
    const teeth: Paint = { c: PAL.cream, v: 0.03, line: 0.5, top: 0.1 }; b.part('head', join(...[-1, 1].map((s) => tube([[s * 0.05, -0.05, 0.245], [s * 0.056, -0.14, 0.265], [s * 0.052, -0.24, 0.24]], [0.024, 0.02, 0.002], 5))), teeth); b.part('jaw', trunk([{ z: -0.02, y: -0.03, w: 0.085, h: 0.045, sq: 0.35 }, { z: 0.12, y: -0.03, w: 0.066, h: 0.034, sq: 0.35 }, { z: 0.2, y: -0.022, w: 0.046, h: 0.026, sq: 0.35 }], 8), { c: belly, v: 0.06 }); b.part('jaw', xf(block(0.066, 0.012, 0.17), { p: [0, 0.004, 0.09] }), { c: '#a34a50', v: 0.04, line: 0 });
    b.sides((s, n) => {
      const e = ear(0.12, 0.11, false), tilt = { r: [-0.1, s * 0.35, -s * 0.5] as V3 }; b.part(`ear${n}`, xf(e.outer, tilt), { c: dark, v: 0.08 }); b.part(`ear${n}`, xf(e.inner, tilt), { c: belly, v: 0.05, line: 0 });
      const paw: Paint = { c: belly, v: 0.07 }, claw: Paint = { c: '#2a2022', line: 0.6 }, leg: Paint = { c: (f) => (f.nz < -0.4 ? back : flank), v: 0.09 };
      beastLeg(b, n, false, QP.hind, { top: [0.13, 0.22], knee: [0.08, 0.11], hock: [0.05, 0.066], low: [0.05, 0.052], upper: leg, lower: leg, paw, claw, foot: [0.18, 0.1, 0.22], rise: 0.09 }); beastLeg(b, n, true, QP.fore, { top: [0.14, 0.19], knee: [0.09, 0.1], hock: [0.07, 0.072], low: [0.066, 0.068], upper: leg, lower: leg, paw, claw, foot: [0.2, 0.11, 0.23], rise: 0.16 });
      b.part(`fore${n}`, join(...[-0.1, -0.2].map((y) => tube([[s * 0.078, y, 0.03], [s * 0.05, y - 0.02, -0.066], [-s * 0.03, y - 0.01, -0.08]], [0.012, 0.016, 0.006], 4))), { c: dark, line: 0 });
    });
    for (let i = 0; i < 4; i++) b.part(`tail${i}`, loft([{ y: -0.27, r: 0.03 - i * 0.002 }, { y: -0.12, r: 0.035 - i * 0.002 }, { y: 0.03, r: 0.036 - i * 0.002 }], { n: 6 }), { c: i > 2 ? dark : flank, v: 0.09 }); b.part('tail3', xf(quills(7, 3, 0.24, 0, 11), { r: [-1.4, 0, 0], p: [0, -0.2, 0] }), quill);
  },
};
