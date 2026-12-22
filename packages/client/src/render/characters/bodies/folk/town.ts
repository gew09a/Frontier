import { blade, cloth, clothRow, dome, isBladeEdge, warp } from '../../../materials/geo/index.ts';
import { bowAnims } from '../../clips/bow.ts';
import { swordShieldAnims } from '../../clips/swordshield.ts';
import * as F from '../../clips/fidgets.ts';
import { fist, horn, limb, OUTLINES } from '../../parts.ts';
import type { CharacterDefinition } from '../../body.ts';
import type { RigSpec } from '../../rig.ts';
import { tufts } from '../beast-kit.ts';
import { band, bandage, cowl, GRIME, hood, LINEN, patch } from '../costume.ts';
import { folk, FOLK_RIG, FRIEND } from '../npcs.ts';
import { longbow } from '../ranger.ts';
import { heroSword } from '../warrior.ts';
import { apron, block, brass, bun, capeChain, gown, headscarf, hide, hideDark, iron, join, loft, mulberry32, PAL, person, rock, shaft, toGrip, tube, wood, xf, type Paint, type V3 } from './kit.ts';

/** Larkwell. Everybody here has kept something going for longer than was reasonable. */

export const reeve = person({
  look: { tunic: '#4e5560', trim: '#8c8470', sleeve: '#4e5560', legs: '#3d3a40', skin: '#c29a7c', hair: '#b9b2a6', bareHead: true, long: 0.3 },
  relax: { spRx: 0.14, chRx: 0.08, hdRx: -0.08, rx: -0.38, ry: -0.02, rz: 0.32, rp: -1.62, lx: 0.2, ly: 0.02, lz: 0.32, lh: -0.5, lp: 0, le: 0.2 },
  gait: { stride: 0.8 }, fidgets: [F.write, F.stretchBack, F.cough], height: 1.92,
  dress(b) {
    gown(b, 0.74, 0.31, { c: '#4e5560', v: 0.08, fade: [-0.76, 0, 0.74] });
    // Shawl with two generations of darning in it, and the only brass she has not sold: chain and keys.
    b.part('chest', warp(cowl(0.2, 1.02), (x, y, z) => [x, y - (y < 0.12 ? 0.14 * Math.max(0, 1 - Math.abs(x) * 3.4) : 0), z]), { c: '#7b7468', v: 0.1 });
    patch(b, 'chest', [0.17, 0.12, 0.2], [0, 0.7, 0.2], 0.09, '#5b6a66');
    b.part('chest', tube([[-0.2, 0.2, 0.16], [-0.12, 0.03, 0.25], [0, -0.03, 0.27], [0.12, 0.03, 0.25], [0.2, 0.2, 0.16]], [0.013, 0.015, 0.016, 0.015, 0.013], 5), brass); b.part('chest', xf(dome(OUTLINES.round(0.052, 8), [{ s: 1, z: 0 }, { s: 0.6, z: 0.02 }], 0.01), { p: [0, -0.07, 0.275], r: [-0.1, 0, 0] }), brass);
    b.part('hips', join(...[0, 1, 2].map((i) => tube([[-0.21, 0.02, 0.1 - i * 0.02], [-0.23 - i * 0.012, -0.12, 0.11 - i * 0.03], [-0.21, -0.17, 0.11 - i * 0.03]], [0.009, 0.011, 0.014], 4))), iron);
    // Hair pinned up since dawn, spectacles on a string.
    b.part('head', loft([{ y: 0.06, rx: 0.12, rz: 0.07, z: -0.09 }, { y: 0.18, rx: 0.16, rz: 0.13, z: -0.05 }, { y: 0.3, rx: 0.153, rz: 0.155, z: -0.015 }, { y: 0.375, rx: 0.08, rz: 0.09, z: -0.02 }], { n: 9 }), { c: '#b9b2a6', v: 0.09 }); b.part('head', bun(0.33, -0.15), { c: '#b9b2a6', v: 0.09 });
    b.part('head', join(...[-1, 1].map((s) => tube([[s * 0.03, 0.185, 0.178], [s * 0.062, 0.155, 0.176], [s * 0.096, 0.185, 0.158], [s * 0.062, 0.212, 0.17], [s * 0.03, 0.185, 0.178]], [0.006, 0.006, 0.006, 0.006, 0.006], 4))), { ...brass, line: 0.4 });
    // The ledger. Whatever burns, this does not.
    b.part('handL', xf(block(0.26, 0.07, 0.34, { bev: 0.01 }), { p: [-0.02, 0.07, 0.05], r: [0, 0, 0.3] }), { c: (f) => (Math.abs(f.nx) > 0.7 && f.x < 0 ? '#d3c6a4' : '#6b2f33'), v: 0.08 });
    shaft(b, -0.92, 0.08, 0.02); b.part('handR', toGrip(loft([{ y: 0.05, r: 0.022 }, { y: 0.09, r: 0.042 }, { y: 0.13, r: 0.022 }], { n: 6 })), brass);
  },
});

/** Mail, tabard, somebody else's spear: what the Watch has left. Shared by the sergeant and the corporal. */
function watch(b: Parameters<Parameters<typeof person>[0]['dress']>[0], tabard: string, worn: boolean): void {
  const mail: Paint = { c: (f) => (f.g % 5 === 0 ? '#6d625c' : '#8a857d'), v: 0.1, top: 0.2 };
  b.part('chest', loft([{ y: -0.02, rx: 0.215, rz: 0.17 }, { y: 0.12, rx: 0.253, rz: 0.193, z: 0.01 }, { y: 0.24, rx: 0.228, rz: 0.168 }, { y: 0.3, rx: 0.15, rz: 0.13 }], { n: 10 }), { ...mail, c: (f) => (Math.abs(f.x) < 0.11 && Math.abs(f.nz) > 0.3 ? tabard : (mail.c as (q: typeof f) => string)(f)) });
  b.sides((s, n) => { b.part(`pad${n}`, b.mir(s, xf(loft([{ y: -0.15, rx: 0.125, rz: 0.15, sq: 0.3 }, { y: -0.03, rx: 0.135, rz: 0.155, sq: 0.3 }, { y: 0.06, rx: 0.08, rz: 0.1 }], { n: 7 }), { p: [0.03, 0.02, 0], r: [0, 0, -0.35] })), mail); });
  if (worn) patch(b, 'chest', [-0.05, 0.08, 0.2], [0, -0.2, 0.15], 0.08, '#6f7468');
}
export const sergeant = person({
  look: { tunic: '#42646a', trim: '#9c9077', sleeve: '#6a6560', legs: '#4a403a', skin: '#c4926e', hair: '#8d857a', beard: '#8d857a', long: 0.4 },
  relax: { rx: -0.42, spRx: 0.08, hdRx: 0.02, lx: 0.36, ly: -0.2, lz: 0.02, lh: 1.8, lp: 0, le: 0.4 }, fidgets: [F.wipeBrow, F.stretchBack, F.lookUp], muzzle: [0, 0, 1.2],
  dress(b) {
    watch(b, '#42646a', true);
    // Kettle hat, one dent per posting. A grey plume says who gives the orders.
    b.part('head', warp(loft([{ y: 0.21, rx: 0.27, rz: 0.29 }, { y: 0.235, rx: 0.27, rz: 0.29 }, { y: 0.275, rx: 0.175, rz: 0.19 }, { y: 0.37, rx: 0.14, rz: 0.15 }, { y: 0.44, rx: 0.02, rz: 0.03 }], { n: 10 }), (x, y, z) => [x, y - (x > 0.1 && z > 0 && y > 0.3 ? 0.04 : 0), z]), iron);
    b.part('head', tube([[0, 0.42, -0.02], [0, 0.52, -0.1], [0, 0.5, -0.24], [0, 0.38, -0.33]], [0.02, 0.05, 0.045, 0.004], 5, 0.5), { c: '#9a4a42', v: 0.12 });
    b.part('foreL', bandage(-0.26, -0.06, 0.068, 4), LINEN); b.part('chest', band(0.1, 0.17, 0.25, 0.2, 0.03, -0.9, 0, 0.22), hideDark);
    // Halberd: the blade was a gate hinge once.
    shaft(b, -0.98, 1.0, 0.024); const st: Paint = { c: '#85807a', v: 0.12, top: 0.24 };
    b.part('handR', toGrip(join(warp(blade([{ y: 0.62, l: 0.02, r: -0.01, t: 0.014 }, { y: 0.7, l: 0.2, r: 0.0, t: 0.014 }, { y: 0.84, l: 0.235, r: 0.0, t: 0.012 }, { y: 0.95, l: 0.12, r: -0.01, t: 0.01 }]), (x, y, z) => [x, y, z]), horn([[0.02, 0.8, 0], [0.12, 0.83, 0], [0.19, 0.78, 0]], 0.03, 4), loft([{ y: 0.96, rx: 0.028, rz: 0.024 }, { y: 1.06, rx: 0.045, rz: 0.018 }, { y: 1.34, r: 0.003 }], { n: 4 }))), st);
  },
});

const KNIGHT_RIG: RigSpec = { ...FOLK_RIG, shoulderX: 0.28 }, knightMoves = swordShieldAnims(KNIGHT_RIG);
export const knight: CharacterDefinition = {
  ...FRIEND, rig: KNIGHT_RIG, height: 1.96, muzzle: { bone: 'handR', at: [0, 0, 1.05] }, anim: { ...knightMoves, fidgets: { clips: [F.stretchBack(KNIGHT_RIG), F.lookUp(KNIGHT_RIG)], every: 8 } },
  build(b) {
    const steel: Paint = { c: (f) => (f.g % 7 === 0 ? '#8b7c70' : '#9d9990'), v: 0.08, top: 0.2 }, red = '#8c2c35';
    folk(b, { tunic: '#54504f', trim: '#6b6256', sleeve: '#54504f', legs: '#3f3a3c', skin: '#b9866a', hair: '#a49c92', boots: '#6f6a68', long: 0.34 });
    // Old plate, beaten straight so often that nothing on it is straight.
    b.part('chest', loft([{ y: -0.05, rx: 0.225, rz: 0.18 }, { y: 0.1, rx: 0.285, rz: 0.22, z: 0.015, sq: 0.25 }, { y: 0.23, rx: 0.265, rz: 0.19, sq: 0.2 }, { y: 0.31, rx: 0.16, rz: 0.14 }], { n: 11 }), steel); b.part('spine', loft([{ y: -0.05, rx: 0.205, rz: 0.17 }, { y: 0.06, rx: 0.195, rz: 0.16 }, { y: 0.17, rx: 0.215, rz: 0.17 }], { n: 10 }), { ...steel, c: '#7d7973' });
    b.part('chest', loft([{ y: 0.26, rx: 0.17, rz: 0.15 }, { y: 0.36, rx: 0.18, rz: 0.165, tz: -0.25 }], { n: 9 }), steel); b.part('chest', tube([[0.17, 0.2, 0.17], [0.08, 0.08, 0.235], [0.1, -0.02, 0.2]], [0.005, 0.012, 0.005], 4), { c: '#5b5350', line: 0 });
    b.part('skirtF', xf(cloth({ w0: 0.24, w1: 0.26, len: 0.5, cols: 4, rows: 5, thick: 0.02, curl: 0.05, hem: (u) => 0.08 * Math.sin(u * 7) }), { p: [0, 0.02, 0.04] }), { c: (f) => (clothRow(f.g, 4) >= 4 ? '#6d2430' : red), v: 0.1, fade: [-0.56, 0, 0.75] });
    b.part('cape0', xf(cloth({ w0: 0.4, w1: 0.5, len: 0.78, cols: 6, rows: 6, thick: 0.022, curl: 0.11, pleat: 0.016, hem: (u) => 0.24 * u + 0.06 * Math.sin(u * 9) }), { r: [0, Math.PI, 0] }), { c: (f) => (clothRow(f.g, 6) >= 5 ? '#5f2029' : red), v: 0.1, fade: [-0.8, 0, 0.75] }, capeChain(b));
    // Hair cropped for the helmet; a scar that crop does not hide.
    b.part('head', tube([[-0.1, 0.29, 0.11], [-0.09, 0.18, 0.158], [-0.105, 0.08, 0.13]], [0.004, 0.011, 0.004], 4), { c: '#94534a', line: 0 });
    b.sides((s, n) => {
      const at = { p: [0.04, 0.03, 0] as V3, r: [0, 0, -0.3] as V3 };
      b.part(`pad${n}`, b.mir(s, xf(join(loft([{ y: -0.09, rx: 0.165, rz: 0.19, sq: 0.45 }, { y: 0.02, rx: 0.155, rz: 0.18, sq: 0.45 }, { y: 0.09, rx: 0.08, rz: 0.1 }], { n: 8 }), loft([{ y: -0.2, rx: 0.13, rz: 0.155, sq: 0.45 }, { y: -0.08, rx: 0.15, rz: 0.175, sq: 0.45 }], { n: 8 })), at)), steel);
      b.part(`fore${n}`, loft([{ y: -0.24, rx: 0.076, rz: 0.08 }, { y: -0.1, rx: 0.09, rz: 0.094 }, { y: 0.01, rx: 0.112, rz: 0.117 }], { n: 8 }), steel); b.part(`shin${n}`, loft([{ y: -0.3, rx: 0.092, rz: 0.098, z: 0.012 }, { y: -0.1, rx: 0.11, rz: 0.115, z: 0.012 }, { y: 0.02, rx: 0.095, rz: 0.105, z: 0.02 }], { n: 7 }), steel);
    });
    heroSword(b);
    b.part('handL', xf(dome(OUTLINES.kite(0.58, 0.9), [{ s: 0.98, z: -0.02 }, { s: 1, z: 0.02 }, { s: 0.88, z: 0.045 }, { s: 0.85, z: 0.02 }, { s: 0.35, z: 0.06 }], 0.02), { p: [0.02, 0, 0.1] }), { v: 0.1, c: (f) => (f.g < 27 ? '#8f8a82' : f.g < 37 ? (f.g % 3 ? red : '#7a2831') : PAL.woodDark) }); b.part('handL', tube([[-0.18, 0.24, 0.125], [0.02, 0.03, 0.17], [0.16, -0.2, 0.13]], [0.006, 0.016, 0.006], 4), { c: '#c5beb0', line: 0 });
  },
};

export const magister = person({
  look: { tunic: '#55485f', trim: '#a08f74', sleeve: '#55485f', legs: '#3c3542', skin: '#c79f82', hair: '#bdb6aa', beard: '#c6bfb2', long: 0.3 },
  relax: { spRx: 0.1, hdRx: -0.02, rx: -0.42, rp: -1.55, lx: 0.24, ly: 0.02, lz: 0.4, lp: -0.4 }, fidgets: [F.lookUp, F.cough, F.pray], height: 2.62, muzzle: [0, 0, 1.0],
  dress(b) {
    const robe: Paint = { v: 0.1, fade: [-0.86, 0, 0.74], c: (f) => (f.y < -0.72 ? '#352c35' : '#55485f') };
    gown(b, 0.8, 0.32, robe); b.part('chest', cowl(0.14, 1.02), { c: '#6d5c6f', v: 0.1 }); b.part('head', loft([{ y: -0.5, r: 0.004, z: 0.14 }, { y: -0.3, rx: 0.06, rz: 0.035, z: 0.17 }, { y: -0.08, rx: 0.105, rz: 0.055, z: 0.15 }, { y: 0.04, rx: 0.12, rz: 0.06, z: 0.12 }], { n: 7 }), { c: '#c6bfb2', v: 0.09 });
    // The hat: a chimney of felt in three storeys, each at odds with the last, banded where it broke; and out of the top, faintly, smoke that forgot to leave.
    b.part('head', loft([{ y: 0.235, rx: 0.31, rz: 0.31 }, { y: 0.26, rx: 0.315, rz: 0.315 }, { y: 0.29, rx: 0.175, rz: 0.185 }, { y: 0.5, rx: 0.15, rz: 0.16, x: 0.015 }, { y: 0.52, rx: 0.165, rz: 0.175, x: 0.015 }, { y: 0.55, rx: 0.13, rz: 0.14, x: 0.03 }, { y: 0.74, rx: 0.105, rz: 0.115, x: -0.02, z: -0.03 }, { y: 0.76, rx: 0.12, rz: 0.13, x: -0.02, z: -0.03 }, { y: 0.79, rx: 0.088, rz: 0.095, x: -0.03, z: -0.04 }, { y: 0.98, rx: 0.07, rz: 0.075, x: 0.05, z: -0.09 }, { y: 1.0, rx: 0.095, rz: 0.1, x: 0.055, z: -0.09, tx: -0.3 }], { n: 11 }), { c: (f) => (f.y > 0.95 ? '#2b242c' : f.g % 11 === 4 ? '#4a3f54' : '#5b4c66'), v: 0.1, top: 0.2 });
    b.part('head', join(loft([{ y: 0.29, rx: 0.182, rz: 0.192 }, { y: 0.33, rx: 0.177, rz: 0.187 }], { n: 11 }), loft([{ y: 0.55, rx: 0.136, rz: 0.146, x: 0.03 }, { y: 0.585, rx: 0.132, rz: 0.142, x: 0.022 }], { n: 11 }), loft([{ y: 0.79, rx: 0.094, rz: 0.1, x: -0.03, z: -0.04 }, { y: 0.815, rx: 0.09, rz: 0.097, x: -0.02, z: -0.046 }], { n: 11 })), brass);
    b.part('head', join(...[[0.13, 0.42, 0.12], [-0.1, 0.66, 0.08]].map((p) => xf(block(0.055, 0.06, 0.012), { p: p as unknown as V3, r: [0, p[0]! * 5, 0.3] }))), { c: '#7c6b56', v: 0.1, line: 0.5 });
    b.part('head', xf(rock(mulberry32(5), 0.04, { detail: 0, cuts: 0 }), { p: [0.055, 1.0, -0.09] }), { c: '#c79bff', glow: 0.9, line: 0, v: 0 });
    // Fingers bandaged from the third shelf, cuffs scorched, a book on a chain.
    b.sides((_s, n) => { b.part(`fore${n}`, warp(loft([{ y: -0.25, rx: 0.12, rz: 0.15, z: -0.04 }, { y: -0.08, rx: 0.095, rz: 0.105, z: -0.01 }, { y: 0.03, rx: 0.08, rz: 0.08 }], { n: 9 }), (x, y, z) => [x, y - (y < -0.2 ? 0.05 * Math.sin(x * 60) : 0), z]), { c: (f) => (f.y < -0.19 ? '#352c35' : '#55485f'), v: 0.1 }); });
    b.part('handL', loft([{ y: -0.07, r: 0.062 }, { y: 0.05, r: 0.078 }], { n: 7 }), LINEN);
    b.part('hips', xf(block(0.14, 0.2, 0.06, { bev: 0.01 }), { p: [0.22, -0.08, 0.06], r: [0.1, 1.0, 0.1] }), { c: '#6b2f33', v: 0.08 });
    shaft(b, -0.98, 0.78, 0.026); b.part('handR', toGrip(join(...[0, 2.1, 4.2].map((a) => tube([[Math.sin(a) * 0.03, 0.74, Math.cos(a) * 0.03], [Math.sin(a) * 0.11, 0.86, Math.cos(a) * 0.11], [Math.sin(a) * 0.09, 1.0, Math.cos(a) * 0.09]], [0.024, 0.022, 0.003], 5)))), brass);
    b.part('handR', toGrip(xf(rock(mulberry32(7), 0.06, { detail: 0, cuts: 0, squash: [0.9, 1.4, 0.9] }), { p: [0, 0.9, 0] })), { c: '#b98aff', glow: 0.85, line: 0.5 });
  },
});

const HAND_Y = 1.43 - 0.57, BOW: RigSpec = { ...FOLK_RIG, extras: [...FOLK_RIG.extras!, { name: 'string', parent: 'handL', pos: [0.25, HAND_Y + 0.2, 0], drive: { k: 'string', axis: 'y', pull: 1 } }, { name: 'arrow', parent: 'handL', pos: [0.25, HAND_Y + 0.2, 0], drive: { k: 'none' } }] };
export const huntress: CharacterDefinition = {
  ...FRIEND, rig: BOW, height: 1.96, muzzle: { bone: 'handL', at: [0, -0.1, 0] }, anim: { ...bowAnims(BOW), fidgets: { clips: [F.lookUp(BOW)], every: 8 } },
  build(b) {
    const green = '#4f6350', felt = '#5f5a4a';
    folk(b, { tunic: green, trim: '#6a5a42', sleeve: '#8a7f66', legs: '#54483b', skin: '#a9764f', hair: '#4b3027', boots: '#5a4331', long: 0.26 }); longbow(b);
    b.part('chest', cowl(0.12), { c: felt, v: 0.1 }); b.part('chest', xf(hood(0.95, 0.04, 1.4), { p: [0, 0.3, -0.12], r: [-1.05, 0, 0] }), { c: felt, v: 0.1 });
    // One long braid, and a feather for each apprentice who came home.
    b.part('head', join(...[0, 1, 2, 3, 4].map((i) => xf(rock(mulberry32(i), 0.052 - i * 0.005, { detail: 0, cuts: 0, squash: [1, 1.1, 0.9] }), { p: [0.05 + i * 0.03, 0.12 - i * 0.085, -0.17 - Math.min(i, 2) * 0.02 + i * 0.05] }))), { c: '#4b3027', v: 0.1 });
    b.part('head', join(...[0, 1].map((i) => tube([[-0.15, 0.22, -0.02], [-0.2 - i * 0.02, 0.1 - i * 0.03, -0.07], [-0.19, -0.03 - i * 0.05, -0.08]], [0.008, 0.026, 0.004], 4, 0.3))), { c: (f) => (f.y < 0.02 ? '#3a3236' : '#b8ad95'), v: 0.08 });
    b.part('head', loft([{ y: 0.24, rx: 0.163, rz: 0.166 }, { y: 0.275, rx: 0.163, rz: 0.166 }], { n: 9 }), { c: '#2f7a78', v: 0.08 });
    b.part('chest', loft([{ y: -0.04, rx: 0.212, rz: 0.168 }, { y: 0.1, rx: 0.243, rz: 0.186, z: 0.01 }, { y: 0.17, rx: 0.235, rz: 0.175 }], { n: 10 }), hide); b.part('chest', band(0.1, 0.17, 0.25, 0.2, 0.03, -0.9, 0, 0.22), hideDark);
    const qv = { p: [-0.05, 0.08, -0.25] as V3, r: [0.1, 0, 0.5] as V3 }; b.part('chest', xf(loft([{ y: -0.34, rx: 0.06, rz: 0.055 }, { y: 0.2, rx: 0.09, rz: 0.078 }], { n: 7 }), qv), hide);
    for (const [x, z, h] of [[-0.035, 0.01, 0.4], [0.03, 0.02, 0.36], [0.0, -0.03, 0.43]] as const) { b.part('chest', xf(tube([[x, 0.1, z], [x * 1.4, h, z * 1.4]], [0.009, 0.009], 4), qv), { c: PAL.wood, line: 0.5 }); b.part('chest', xf(tube([[x * 1.3, h - 0.12, z * 1.3], [x * 1.4, h - 0.05, z * 1.4], [x * 1.4, h, z * 1.4]], [0.006, 0.032, 0.02], 4, 0.3), qv), { c: '#b8ad95', line: 0.5 }); }
    b.part('foreL', loft([{ y: -0.25, r: 0.066 }, { y: -0.04, r: 0.086 }], { n: 7 }), hideDark); patch(b, 'spine', [0.1, 0.06, 0.165], [0, 0.4, 0.2], 0.08, '#6a5a42');
  },
};

const BURLY: Partial<RigSpec> = { shoulderX: 0.31, hipW: 0.15 };
const smithArms = (b: Parameters<Parameters<typeof person>[0]['dress']>[0], skin: string): void => b.sides((s, n) => { b.part(`arm${n}`, limb(0.29, 0.125, 0.095, { bulge: 0.14 }), { c: skin, v: 0.05 }); b.part(`fore${n}`, limb(0.28, 0.092, 0.07, { bulge: 0.2 }), { c: skin, v: 0.05 }); b.part(`pad${n}`, xf(rock(mulberry32(3), 0.13, { detail: 1, cuts: 0, rough: 0.04 }), { p: [0, -0.02, 0] }), { c: skin, v: 0.05 }); fist(b, s, n, 0.175, { c: '#8d6450', v: 0.06 }); b.part(`fore${n}`, loft([{ y: -0.26, r: 0.082 }, { y: -0.16, r: 0.09 }], { n: 7 }), hideDark); });
export const smith = person({
  look: { tunic: '#5a4d47', trim: '#4b4140', sleeve: '#5a4d47', legs: '#3f3836', skin: '#b57e5e', hair: '#3a2e2c', beard: '#4a3a34', belly: 0.05, bareHead: true, long: 0.2 },
  rig: BURLY, relax: { rx: -0.46, ry: -0.18, rz: 0.24, rh: -0.1, rp: 0.5, lx: 0.44, ly: -0.2, lz: 0.16 }, fidgets: [(s) => F.hammer(s, 4), F.wipeBrow, (s) => F.hammer(s, 2)], every: 4, muzzle: [0, 0, 0.5],
  dress(b) {
    b.part('chest', loft([{ y: -0.03, rx: 0.24, rz: 0.2, z: 0.02 }, { y: 0.12, rx: 0.3, rz: 0.215, z: 0.02 }, { y: 0.24, rx: 0.28, rz: 0.18 }, { y: 0.32, rx: 0.14, rz: 0.13 }], { n: 11 }), { c: '#5a4d47', v: 0.08 }); smithArms(b, '#b57e5e');
    apron(b, '#4e3a30', { len: 0.56, w: 0.42, z: 0.075 });
    b.part('skirtF', join(...[[-0.09, -0.22, 0.2], [0.08, -0.34, 0.21], [0.02, -0.1, 0.205]].map((p, i) => xf(rock(mulberry32(i + 3), 0.05, { detail: 0, cuts: 0, squash: [1.1, 1, 0.12] }), { p: p as unknown as V3 }))), { ...GRIME, c: '#2c2425' });
    // Beard singed on one side; soot where the sweat was wiped; brow tied up in a rag.
    b.part('head', loft([{ y: 0.24, rx: 0.156, rz: 0.163 }, { y: 0.285, rx: 0.152, rz: 0.16 }], { n: 9 }), { c: '#8e4a3a', v: 0.1 }); b.part('head', join(xf(block(0.07, 0.035, 0.012), { p: [-0.075, 0.125, 0.15], r: [0, -0.4, 0.2] }), xf(block(0.05, 0.03, 0.012), { p: [0.05, 0.275, 0.148], r: [-0.2, 0.3, 0] })), GRIME);
    // The hammer. Head still has a little of the fire in it.
    shaft(b, -0.2, 0.42, 0.026); b.part('handR', toGrip(xf(block(0.3, 0.13, 0.13, { bev: 0.02 }), { p: [0, 0.46, 0] })), { c: (f) => (f.x < -0.12 ? '#d2653a' : '#5c565a'), glow: (f) => (f.x < -0.12 ? 0.7 : 0), v: 0.1, top: 0.24 });
    b.part('hips', join(tube([[0.2, 0.08, 0.08], [0.24, -0.1, 0.1], [0.22, -0.32, 0.12]], [0.014, 0.014, 0.01], 5), tube([[0.23, 0.08, 0.04], [0.25, -0.1, 0.09], [0.26, -0.32, 0.09]], [0.014, 0.014, 0.01], 5)), iron);
  },
});
export const armorer = person({
  look: { tunic: '#6a6358', trim: '#4f4841', sleeve: '#6a6358', legs: '#443c3c', skin: '#bb8767', hair: '#5a3b2c', belly: 0.03, bareHead: true, long: 0.24 },
  rig: { ...BURLY, shoulderX: 0.29 }, relax: { rx: -0.44, ry: -0.14, rz: 0.28, rp: 0.3, lx: 0.3, ly: -0.02, lz: 0.32, lh: 0.4 }, fidgets: [(s) => F.hammer(s, 3), F.stretchBack], every: 5, muzzle: [0, 0, 0.4],
  dress(b) {
    smithArms(b, '#bb8767'); apron(b, '#5b4636', { len: 0.52, w: 0.38, z: 0.045 }); headscarf(b, '#a4633f'); b.part('head', tube([[-0.06, 0.32, 0.13], [0.0, 0.3, 0.16], [0.07, 0.31, 0.13]], [0.03, 0.034, 0.02], 5), { c: '#5a3b2c', v: 0.1 });
    // Scales sewn along the apron: samples, stock and, twice now, the thing itself.
    b.part('chest', join(...[-1, 0, 1].flatMap((x) => [0, 1].map((y) => xf(dome([[0, -0.045], [0.034, -0.01], [0.03, 0.035], [-0.03, 0.035], [-0.034, -0.01]], [{ s: 1, z: 0 }, { s: 0.6, z: 0.012 }], 0.004), { p: [x * 0.07 + (y ? 0.035 : 0), 0.03 + y * 0.055, 0.222 - Math.abs(x) * 0.012] })))), { c: '#8c857c', v: 0.12, top: 0.26 });
    // Somebody's breastplate on her arm, with somebody's reason for bringing it in.
    const pl: Paint = { c: '#8b867e', v: 0.1, top: 0.24 }; b.part('handL', xf(loft([{ y: -0.2, rx: 0.13, rz: 0.07 }, { y: 0.0, rx: 0.17, rz: 0.1 }, { y: 0.16, rx: 0.15, rz: 0.07 }, { y: 0.2, rx: 0.08, rz: 0.04 }], { n: 9 }), { p: [0.02, -0.05, 0.13], r: [0.1, 0.2, 0.1] }), pl); b.part('handL', xf(rock(mulberry32(4), 0.045, { detail: 0, cuts: 0, squash: [0.6, 1.2, 0.2] }), { p: [0.06, -0.05, 0.232], r: [0, 0.2, 0.6] }), { c: '#1f1b1f', line: 0, v: 0 });
    shaft(b, -0.14, 0.26, 0.02); b.part('handR', toGrip(xf(join(block(0.16, 0.06, 0.06, { bev: 0.012 }), horn([[0.07, 0, 0], [0.13, 0, 0], [0.19, -0.02, 0]], 0.028, 4)), { p: [0, 0.29, 0] })), iron); b.part('chest', band(0.24, 0.05, 0.17, 0.16, 0.014, 0.6), { c: '#c9b16a', v: 0.08 });
  },
});

export const innkeeper = person({
  look: { tunic: '#8a4f3a', trim: '#cbb98f', sleeve: '#c4b594', legs: '#4a3a34', skin: '#cf9d7c', hair: '#6a3a28', belly: 0.075, bareHead: true, long: 0.3 },
  relax: { rx: -0.34, ry: -0.04, rz: 0.36, rp: -0.9, rh: 0.4, re: 0.3, lx: 0.4, ly: -0.18, lz: 0.02, lh: 2.0, le: 0.5 }, gait: { sway: 1.8 }, fidgets: [F.wipeBrow, F.lookUp, F.hitch], height: 1.92,
  dress(b) {
    // The one warm colour in Larkwell, and the reason people come in.
    gown(b, 0.72, 0.36, { c: '#8a4f3a', v: 0.08, fade: [-0.74, 0, 0.78] }); apron(b, '#c4b594', { len: 0.56, w: 0.48, z: 0.1 });
    b.part('skirtF', join(...[[0.1, -0.3, 0.25], [-0.08, -0.42, 0.26]].map((p, i) => xf(rock(mulberry32(i + 3), 0.045, { detail: 0, cuts: 0, squash: [1.2, 1, 0.12] }), { p: p as unknown as V3 }))), { c: '#a08560', line: 0, v: 0.06 });
    b.part('head', loft([{ y: 0.06, rx: 0.125, rz: 0.08, z: -0.085 }, { y: 0.18, rx: 0.163, rz: 0.135, z: -0.045 }, { y: 0.3, rx: 0.156, rz: 0.16, z: -0.01 }, { y: 0.38, rx: 0.08, rz: 0.09, z: -0.02 }], { n: 9 }), { c: '#6a3a28', v: 0.1 }); b.part('head', bun(0.42, -0.04, 0.09), { c: '#6a3a28', v: 0.1 }); b.part('head', tube([[-0.12, 0.46, -0.06], [0.12, 0.4, -0.02]], [0.007, 0.007], 4), { c: PAL.wood });
    b.sides((_s, n) => b.part(`fore${n}`, loft([{ y: -0.12, r: 0.086 }, { y: -0.04, r: 0.1 }, { y: 0.03, r: 0.085 }], { n: 8 }), { c: '#c4b594', v: 0.08 }));
    // Ladle, tasted from; ring of cellar keys; dish towel over the shoulder.
    b.part('handR', toGrip(tube([[0, -0.12, 0], [0, 0.42, 0], [0, 0.5, 0.05]], [0.012, 0.012, 0.012], 5)), iron); b.part('handR', toGrip(xf(loft([{ y: -0.05, r: 0.03 }, { y: 0, r: 0.062 }, { y: 0.03, r: 0.066 }], { n: 8 }), { p: [0, 0.52, 0.08], r: [1.2, 0, 0] })), iron);
    b.part('chest', xf(cloth({ w0: 0.13, w1: 0.12, len: 0.24, cols: 2, rows: 3, thick: 0.016 }), { p: [0.17, 0.31, 0.11], r: [-0.12, 0.25, 0] }), { c: '#d6cab0', v: 0.08 }); b.part('chest', xf(cloth({ w0: 0.13, w1: 0.12, len: 0.2, cols: 2, rows: 3, thick: 0.016 }), { p: [0.17, 0.31, -0.09], r: [0.15, Math.PI, 0] }), { c: '#d6cab0', v: 0.08 });
  },
});
export const grocer = person({
  look: { tunic: '#6d6a4c', trim: '#5a4a38', sleeve: '#8d8162', legs: '#463d38', skin: '#c49374', hair: '#8a7c6c', bareHead: true, belly: 0.03, long: 0.3 },
  relax: { rx: -0.3, ry: -0.02, rz: 0.36, rp: 0, rh: 0.5, re: 0.2, lx: 0.3, ly: -0.02, lz: 0.36, lh: -0.5, le: 0.2 }, fidgets: [F.hitch, F.shiver, F.lookUp], height: 1.9,
  dress(b) {
    gown(b, 0.72, 0.31, { c: '#6d6a4c', v: 0.09, fade: [-0.74, 0, 0.75] }); apron(b, '#7d7460', { len: 0.46, bib: false, w: 0.4, z: 0.03 }); headscarf(b, '#b0873d'); b.part('chest', cowl(0.13, 1.0), { c: '#5b5048', v: 0.1 }); patch(b, 'hips', [0.14, -0.24, 0.24], [0, 0.4, 0.1], 0.12, '#8d6a48');
    // Basket held against the hip, and everything the season has: three turnips and an opinion.
    b.part('handR', xf(join(loft([{ y: -0.13, rx: 0.15, rz: 0.12 }, { y: 0.02, rx: 0.2, rz: 0.16 }, { y: 0.04, rx: 0.21, rz: 0.17 }], { n: 10 }), tube([[-0.18, 0.03, 0], [-0.13, 0.2, 0], [0, 0.26, 0], [0.13, 0.2, 0], [0.18, 0.03, 0]], [0.013, 0.014, 0.014, 0.014, 0.013], 5)), { p: [0.2, -0.02, 0.1] }), { c: (f) => (f.g % 2 ? '#8a6d45' : '#745937'), v: 0.12 });
    b.part('handR', join(...[[0.12, 0.06, 0.12], [0.24, 0.07, 0.06], [0.25, 0.06, 0.17]].map((p, i) => join(xf(rock(mulberry32(i + 2), 0.065, { detail: 1, cuts: 0, rough: 0.06 }), { p: p as unknown as V3 }), tube([[p[0]!, p[1]! + 0.05, p[2]!], [p[0]! + 0.02, p[1]! + 0.13, p[2]! - 0.02]], [0.014, 0.004], 4)))), { c: (f) => (f.ny > 0.35 ? '#8a5a78' : '#cdbf9d'), v: 0.1 });
    b.part('hips', xf(rock(mulberry32(6), 0.06, { detail: 1, cuts: 0, squash: [1, 1.1, 0.8] }), { p: [0.23, 0.0, 0.1] }), hide);
  },
});
export const priestess = person({
  look: { tunic: '#a39d8f', trim: '#5f6e5c', sleeve: '#a39d8f', legs: '#57524d', skin: '#b98a6c', hair: '#4e4038', bareHead: true, long: 0.36 },
  relax: { rx: -0.24, ry: 0.02, rz: 0.4, rp: -1.1, re: 0.3, lx: 0.24, ly: 0.0, lz: 0.4, lh: -0.3, lp: -0.3, le: 0.2, hdRx: 0.1 }, fidgets: [F.pray, F.wipeBrow], height: 1.94,
  dress(b) {
    gown(b, 0.8, 0.29, { v: 0.07, fade: [-0.82, 0, 0.76], c: (f) => (f.y < -0.66 ? '#7d7466' : '#a39d8f') });
    b.part('skirtF', xf(cloth({ w0: 0.19, w1: 0.23, len: 0.72, cols: 3, rows: 5, thick: 0.016, curl: 0.03, flare: 0.09 }), { p: [0, 0.03, 0.055] }), { c: (f) => (clothRow(f.g, 3) >= 4 ? '#8d7a4e' : '#5f6e5c'), v: 0.09 });
    // Veil over the hair, washed grey. The hem carries what the sick-room leaves.
    b.part('head', loft([{ y: -0.06, rx: 0.175, rz: 0.15, z: -0.05, open: 0.75 }, { y: 0.12, rx: 0.178, rz: 0.17, z: -0.02, open: 0.8 }, { y: 0.27, rx: 0.17, rz: 0.178, z: -0.005, open: 0.62 }, { y: 0.36, rx: 0.12, rz: 0.13, z: -0.015, open: 0.2 }, { y: 0.4, rx: 0.03, rz: 0.04, z: -0.02, open: 0.05 }], { n: 11, arc: [0.7, 5.58], thick: 0.02 }), { c: '#bdb6a5', v: 0.06 }); b.part('head', loft([{ y: 0.255, rx: 0.163, rz: 0.168 }, { y: 0.29, rx: 0.16, rz: 0.166 }], { n: 9 }), { c: '#d6cfbd', v: 0.04 });
    b.part('cape0', xf(cloth({ w0: 0.3, w1: 0.46, len: 0.55, cols: 5, rows: 4, thick: 0.016, curl: 0.12, pleat: 0.012 }), { r: [0, Math.PI, 0] }), { c: '#bdb6a5', v: 0.07 }, capeChain(b, 0.3, 0.3)); b.sides((_s, n) => b.part(`fore${n}`, bandage(-0.24, -0.1, 0.064, 2), LINEN));
    // Herbs: a tied bunch in the hand, more at the belt, all of them bitter.
    const sprig = (n: number, k: number) => join(...Array.from({ length: n }, (_, i) => { const a = i * 2.4, r = 0.05 + (i % 3) * 0.022; return tube([[0, -0.1 * k, 0], [Math.sin(a) * r * 0.5, 0.08 * k, Math.cos(a) * r * 0.5], [Math.sin(a) * r, (0.2 + (i % 2) * 0.05) * k, Math.cos(a) * r]], [0.006, 0.02, 0.005], 4); }));
    b.part('handR', toGrip(sprig(9, 1.1)), { c: (f) => (f.y > 0.13 ? '#9fb06a' : '#5f7a4c'), v: 0.14 }); b.part('hips', join(...[-0.2, 0.2].map((x) => xf(sprig(6, 0.8), { p: [x, -0.04, 0.12], r: [Math.PI, 0, 0] }))), { c: '#7d8a58', v: 0.14 });
    b.part('handL', xf(join(loft([{ y: -0.05, r: 0.05 }, { y: 0.0, r: 0.078 }, { y: 0.05, r: 0.085 }], { n: 9 }), xf(tube([[0.02, 0.02, 0], [0.07, 0.17, 0.02]], [0.018, 0.014], 5), {})), { p: [0, 0.1, 0.02] }), { c: '#7d7670', v: 0.1, top: 0.2 });
  },
});

const CHILD: RigSpec = {
  hipY: 0.48, hipW: 0.09, thigh: 0.2, shin: 0.18, ankle: 0.09, toe: 0.11, heel: 0.05, spineY: 0.56, chestY: 0.68, neckY: 0.92, shoulderX: 0.17, shoulderY: 0.86, upperArm: 0.18, foreArm: 0.17,
  extras: [{ name: 'skirtF', parent: 'hips', pos: [0, 0.52, 0.1], drive: { k: 'skirt', face: 'F', amount: 0.7 } }, { name: 'skirtB', parent: 'hips', pos: [0, 0.52, -0.1], drive: { k: 'skirt', face: 'B', amount: 0.7 } }],
};
const pipMoves = swordShieldAnims(CHILD);
export const child: CharacterDefinition = {
  ...FRIEND, rig: CHILD, height: 1.34, radius: 0.4, muzzle: { bone: 'handR', at: [0, 0, 0.4] },
  anim: { ...pipMoves, gait: { ...pipMoves.gait, stride: 1.2, lift: 1.5, bob: 0.14, twist: 0.5 }, idle: { breath: 1.2, rate: 2.8, sway: 2 }, fidgets: { clips: [F.hop(CHILD), F.lookUp(CHILD), F.hop(CHILD)], every: 3.5 } },
  build(b) {
    const skin: Paint = { c: '#cf9f7e', v: 0.03 }, coat: Paint = { c: '#6b5b4b', v: 0.1 }, hair: Paint = { c: '#a5713f', v: 0.12 };
    b.part('hips', loft([{ y: -0.08, rx: 0.08, rz: 0.08 }, { y: 0.05, rx: 0.12, rz: 0.1 }], { n: 8 }), { c: '#4b4240' });
    // A grown man's coat with the sleeves turned back four times. Nobody has asked whose.
    b.part('spine', loft([{ y: -0.08, rx: 0.15, rz: 0.13 }, { y: 0.12, rx: 0.14, rz: 0.115 }], { n: 9 }), coat); b.part('chest', loft([{ y: -0.02, rx: 0.142, rz: 0.118 }, { y: 0.12, rx: 0.165, rz: 0.125 }, { y: 0.21, rx: 0.09, rz: 0.085 }], { n: 9 }), coat);
    for (const [bone, r] of [['skirtF', 0], ['skirtB', Math.PI]] as const) b.part(bone, xf(cloth({ w0: 0.26, w1: 0.33, len: 0.3, cols: 4, rows: 3, thick: 0.02, curl: 0.07, flare: 0.04, hem: (u) => 0.03 * Math.sin(u * 8) }), { r: [0, r, 0] }), { ...coat, fade: [-0.34, 0, 0.75] });
    b.part('chest', loft([{ y: 0.15, rx: 0.125, rz: 0.12 }, { y: 0.24, rx: 0.115, rz: 0.11, tz: -0.2 }], { n: 8 }), { c: '#b5453c', v: 0.1 }); b.part('hips', loft([{ y: 0.04, rx: 0.15, rz: 0.13 }, { y: 0.08, rx: 0.15, rz: 0.13 }], { n: 9 }), { c: '#9c8a63', v: 0.1 });
    // Big head, bigger eyes, hair like a dropped nest, a smudge on the nose.
    b.part('head', loft([{ y: -0.01, rx: 0.07, rz: 0.075 }, { y: 0.06, rx: 0.12, rz: 0.125, z: 0.015 }, { y: 0.15, rx: 0.145, rz: 0.15, z: 0.01 }, { y: 0.26, rx: 0.14, rz: 0.145 }, { y: 0.33, rx: 0.08, rz: 0.09 }], { n: 9 }), { ...skin, glow: 0.2 }); b.part('head', xf(block(0.04, 0.045, 0.04, { bev: 0.01 }), { p: [0, 0.13, 0.155] }), { ...skin, glow: 0.2 });
    for (const s of [-1, 1]) { b.part('head', xf(block(0.042, 0.052, 0.014, { bev: 0.01 }), { p: [s * 0.06, 0.165, 0.146], r: [0, s * 0.35, 0] }), { c: '#2b2027', v: 0, line: 0 }); b.part('head', xf(block(0.05, 0.014, 0.02), { p: [s * 0.06, 0.213, 0.144], r: [0, s * 0.35, -s * 0.12] }), { ...hair, line: 0 }); b.part('head', xf(block(0.03, 0.055, 0.04, { bev: 0.01 }), { p: [s * 0.146, 0.14, 0] }), skin); }
    b.part('head', loft([{ y: 0.09, rx: 0.13, rz: 0.08, z: -0.075 }, { y: 0.2, rx: 0.155, rz: 0.13, z: -0.04 }, { y: 0.3, rx: 0.148, rz: 0.15, z: -0.01 }, { y: 0.365, rx: 0.07, rz: 0.08 }], { n: 8 }), hair); b.part('head', tufts([[[0.03, 0.33, 0.05], [0.06, 0.43, 0.09], 0.045], [[-0.05, 0.33, 0.02], [-0.1, 0.44, 0.03], 0.045], [[0.0, 0.34, -0.05], [0.03, 0.43, -0.12], 0.045], [[-0.04, 0.29, 0.12], [-0.07, 0.24, 0.18], 0.04], [[0.12, 0.27, -0.03], [0.2, 0.3, -0.07], 0.04]]), hair); b.part('head', xf(block(0.05, 0.02, 0.01), { p: [-0.05, 0.105, 0.138], r: [0, -0.4, 0.3] }), GRIME);
    b.sides((s, n) => {
      b.part(`arm${n}`, limb(0.18, 0.062, 0.058), coat); b.part(`fore${n}`, limb(0.17, 0.045, 0.036), skin); b.part(`fore${n}`, join(loft([{ y: -0.1, r: 0.07 }, { y: -0.02, r: 0.074 }], { n: 7 }), loft([{ y: -0.055, r: 0.076 }, { y: 0.02, r: 0.07 }], { n: 7 })), { c: '#857158', v: 0.1 }); fist(b, s, n, 0.095, skin);
      b.part(`leg${n}`, limb(0.2, 0.065, 0.05), { c: '#4b4240' }); b.part(`shin${n}`, limb(0.18, 0.048, 0.036), skin); b.part(`foot${n}`, loft([{ y: -0.09, rx: 0.045, rz: 0.08, z: 0.03, sq: 0.4 }, { y: -0.03, rx: 0.042, rz: 0.06, z: 0.02 }, { y: 0.03, r: 0.036 }], { n: 7 }), { c: '#b98c6e', v: 0.05 });
    });
    b.part('shinR', bandage(-0.05, 0.03, 0.054, 2), LINEN); b.part('padL', xf(cloth({ w0: 0.07, w1: 0.07, len: 0.08, cols: 2, rows: 2, thick: 0.012 }), { p: [0.06, 0.02, 0.03], r: [0, 1.1, 0.3] }), { c: '#5d6f72', v: 0.1 });
    // Sword (a lath) and shield (a pot lid): in training.
    b.part('handR', toGrip(blade([{ y: 0.04, l: 0.022, r: 0.022, t: 0.01 }, { y: 0.42, l: 0.026, r: 0.024, t: 0.01 }, { y: 0.5, l: 0.004, r: 0.01, t: 0.006 }])), { c: (f) => (isBladeEdge(f.g) ? '#a8875a' : '#8d6c43'), v: 0.1 }); b.part('handR', toGrip(xf(block(0.13, 0.03, 0.03), { p: [0, 0.04, 0], r: [0, 0, 0.12] })), wood);
    b.part('handL', xf(dome(OUTLINES.round(0.15, 10), [{ s: 1, z: 0 }, { s: 0.92, z: 0.02 }, { s: 0.3, z: 0.04 }], 0.01), { p: [0.02, 0, 0.055] }), { c: '#6f6865', v: 0.12, top: 0.24 }); b.part('handL', xf(rock(mulberry32(3), 0.024, { detail: 0, cuts: 0 }), { p: [0.02, 0, 0.105] }), iron);
  },
};
