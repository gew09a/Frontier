import { mulberry32 } from '@frontier/shared';
import { PAL } from '../../materials/palette.ts';
import { blade, block, cloth, clothRow, isBladeEdge, join, loft, rock, tube, warp, xf, type Paint, type V3 } from '../../materials/geo/index.ts';
import { chain, toGrip, type Body, type CharacterDefinition } from '../body.ts';
import { bowAnims } from '../clips/bow.ts';
import { dualBladeAnims } from '../clips/dual.ts';
import { sabreAnims } from '../clips/sabre.ts';
import { belt, horn, limb } from '../parts.ts';
import type { ExtraBone, RigSpec } from '../rig.ts';
import { tufts } from './beast-kit.ts';
import { band, bandage, cowl, hood, LINEN, patch } from './costume.ts';
import { folk, FOLK_RIG } from './npcs.ts';
import { longbow } from './ranger.ts';

/** The Red Sashes: deserters, most of them, in what is left of a uniform. The sash is the only thing they wash. */

const RED: Paint = { c: '#b3262e', v: 0.1, top: 0.2 }, RED_DARK = '#7b1a24';
const TAILS: readonly ExtraBone[] = [
  { name: 'sash0', parent: 'hips', pos: [0.19, 0.95, 0.04], drive: { k: 'cloth', stiff: 34, lift: 0.1, back: 0.06, min: -0.4, max: 1.2, side: 0.1, flutter: 1.6 } },
  { name: 'sash1', parent: 'sash0', pos: [0.19, 0.7, 0.04], drive: { k: 'cloth', stiff: 24, lift: 0.06, back: 0.05, min: -0.4, max: 0.9, flutter: 2 } },
];
/** Waist and shoulder in one, tails at the left hip. */
function redSash(b: Body, o: { shoulder?: boolean; fat?: number } = {}): void {
  const f = o.fat ?? 0;
  b.part('hips', join(band(0.09, 0.012, 0.215 + f, 0.18 + f, 0.055), band(0.12, -0.02, 0.21 + f, 0.176 + f, 0.045, 2)), RED);
  if (o.shoulder !== false) b.part('chest', band(0.1, 0.19, 0.245 + f, 0.2 + f, 0.055, -0.9, 0, 0.24), RED);
  b.part('hips', xf(rock(mulberry32(4), 0.06, { detail: 0, cuts: 0 }), { p: [0.2 + f, 0.09, 0.05] }), RED);
  b.part('sash0', cloth({ w0: 0.08, w1: 0.15, len: 0.52, cols: 3, rows: 5, thick: 0.02, pleat: 0.012, hem: (u) => 0.07 * Math.sin(u * 9) }), { v: 0.12, c: (q) => (clothRow(q.g, 3) >= 4 ? RED_DARK : RED.c as string) }, chain([b.bone('sash0'), b.bone('sash1')], [0.25, 0.3]));
}

const rig = (more: readonly ExtraBone[] = []): RigSpec => ({ ...FOLK_RIG, extras: [...FOLK_RIG.extras!.filter((e) => e.name !== 'lamp'), ...TAILS, ...more] });
const FOE = { rim: '#ffd9c4', rimStrength: 0.6, headScale: 1.1, glows: [] as string[] };

/** Broad single-edged knife, notched. */
const knife = (b: Body, bone: string, len: number): void => {
  b.part(bone, toGrip(blade([{ y: 0.05, l: 0.03, r: 0.03, t: 0.014 }, { y: len * 0.3, l: 0.05, r: 0.028, t: 0.015 }, { y: len * 0.42, l: 0.034, r: 0.028, t: 0.014 }, { y: len * 0.5, l: 0.055, r: 0.026, t: 0.014 }, { y: len * 0.82, l: 0.056, r: 0.014, t: 0.01 }, { y: len, l: -0.012, r: 0.018, t: 0.002 }])), { c: (f) => (isBladeEdge(f.g) ? PAL.cream : '#77777c'), v: 0.06, top: 0.08 });
  b.part(bone, toGrip(join(xf(block(0.11, 0.03, 0.045, { bev: 0.008 }), { p: [0, 0.055, 0] }), loft([{ y: -0.12, r: 0.026 }, { y: -0.08, r: 0.02 }, { y: 0.05, r: 0.022 }], { n: 5 }))), { c: PAL.leatherDark, v: 0.08 });
};

const CUT_RIG = rig();
export const cutthroat: CharacterDefinition = {
  ...FOE, rig: CUT_RIG, height: 1.92, muzzle: { bone: 'handR', at: [0, 0, 0.5] },
  anim: { ...dualBladeAnims(CUT_RIG, { sp: 0.24, ch: 0.14, hd: -0.32, crouch: 0.13 }), idle: { breath: 1.1, rate: 2.2, sway: 1.3 } },
  build(b) {
    const hide: Paint = { c: '#5b4636', v: 0.1 }, wool = '#5f5c58';
    folk(b, { tunic: '#6a5a4a', trim: '#463a34', sleeve: '#7a6c5a', legs: '#473d3a', skin: '#b98a68', hair: '#2f2628', boots: '#4c382c', long: 0.24, bareHead: true });
    // Boiled leather over the tunic, laced where a sword once went in.
    b.part('chest', loft([{ y: -0.03, rx: 0.215, rz: 0.17 }, { y: 0.12, rx: 0.247, rz: 0.19, z: 0.01 }, { y: 0.24, rx: 0.215, rz: 0.158 }, { y: 0.29, rx: 0.14, rz: 0.125 }], { n: 10 }), hide);
    b.part('chest', join(...[0, 1, 2].map((i) => xf(block(0.06, 0.012, 0.012), { p: [-0.09, 0.0 + i * 0.035, 0.186 + i * 0.004], r: [0, -0.4, i % 2 ? 0.4 : -0.4] }))), { c: PAL.creamShade, line: 0 });
    redSash(b);
    b.part('head', hood(1, 0.06), { c: (f) => (f.nx * f.x + f.nz * f.z < 0 && f.y < 0.3 ? '#34302f' : wool), v: 0.09 });
    b.part('chest', cowl(0.1), { c: wool, v: 0.09 });
    // Red scarf over the lower half of the face; what shows above it has not slept.
    b.part('head', loft([{ y: -0.03, rx: 0.13, rz: 0.135, z: 0.01 }, { y: 0.05, rx: 0.14, rz: 0.17, z: 0.02 }, { y: 0.145, rx: 0.15, rz: 0.178, z: 0.018, tz: -0.12 }], { n: 9 }), RED);
    for (const s of [-1, 1]) b.part('head', xf(block(0.032, 0.014, 0.01), { p: [s * 0.062, 0.19, 0.164], r: [0, s * 0.3, s * 0.2] }), { c: '#e9dcc0', v: 0, line: 0, glow: 0.35 });
    b.sides((s, n) => {
      knife(b, `hand${n}`, s < 0 ? 0.62 : 0.52);
      b.part(`fore${n}`, bandage(-0.25, -0.12, 0.068), LINEN);
      if (s > 0) b.part('padL', xf(loft([{ y: -0.13, rx: 0.12, rz: 0.14 }, { y: -0.02, rx: 0.125, rz: 0.145 }, { y: 0.07, rx: 0.07, rz: 0.09 }], { n: 7 }), { p: [0.03, 0.02, 0], r: [0, 0, -0.4] }), hide);
    });
    // Purses. None of them his.
    b.part('hips', join(...[[-0.19, 0.0, 0.1, 0.055], [-0.22, -0.02, -0.01, 0.045]].map(([x, y, z, r]) => xf(rock(mulberry32(7), r!, { detail: 1, cuts: 0, squash: [1, 1.15, 0.9] }), { p: [x!, y!, z!] }))), { c: PAL.leather, v: 0.1 });
    patch(b, 'spine', [-0.1, 0.05, 0.165], [0, -0.35, 0.1], 0.09, '#4a4644');
  },
};

const HAND_Y = 1.43 - 0.29 - 0.28;
// Order matters: the string drive also places the bone right after it (the arrow).
const BOW_RIG = rig([{ name: 'string', parent: 'handL', pos: [0.25, HAND_Y + 0.2, 0], drive: { k: 'string', axis: 'y', pull: 1 } }, { name: 'arrow', parent: 'handL', pos: [0.25, HAND_Y + 0.2, 0], drive: { k: 'none' } }]);
const shots = bowAnims(BOW_RIG);
export const poacher: CharacterDefinition = {
  ...FOE, rig: BOW_RIG, height: 1.98, muzzle: { bone: 'handL', at: [0, -0.1, 0] },
  // Up close the bow is a stick to push you away with.
  anim: { ...shots, clips: { ...shots.clips, attack: shots.clips.bash! }, idle: { breath: 0.9, rate: 1.8, sway: 1.2 } },
  build(b) {
    folk(b, { tunic: '#6b6446', trim: '#4a4232', sleeve: '#81765a', legs: '#544638', skin: '#c09370', hair: '#4a3a30', boots: '#54402f', beard: '#5a463a', long: 0.26 });
    longbow(b);
    redSash(b, { shoulder: false });
    b.part('chest', band(0.1, 0.17, 0.235, 0.19, 0.03, -0.9, 0, 0.24), { c: PAL.leatherDark });
    // A wolf, or the outside of one: mask over the shoulder, paws knotted at the throat.
    const pelt: Paint = { c: (f) => (f.ny > 0.3 ? '#57504f' : '#7a7068'), v: 0.13, top: 0.2 };
    b.part('cape0', xf(cloth({ w0: 0.42, w1: 0.5, len: 0.8, cols: 6, rows: 6, thick: 0.035, curl: 0.14, pleat: 0.01, hem: (u) => 0.12 * Math.sin(u * 11) - 0.06 * u * u }), { r: [0, Math.PI, 0], p: [0, 0, -0.05] }), pelt, chain([b.bone('cape0'), b.bone('cape1')], [0.42, 0.4]));
    b.part('chest', tufts([-0.24, -0.12, 0, 0.12, 0.24].map((x) => [[x * 0.8, 0.3 - Math.abs(x) * 0.3, -0.1], [x * 1.25, 0.24 - Math.abs(x) * 0.4, -0.26], 0.07] as const)), pelt);
    b.part('chest', xf(loft([{ y: -0.02, rx: 0.085, rz: 0.07 }, { y: 0.1, rx: 0.1, rz: 0.075 }, { y: 0.2, rx: 0.05, rz: 0.045 }, { y: 0.3, rx: 0.035, rz: 0.03 }], { n: 7 }), { p: [0.24, 0.2, -0.02], r: [1.3, 0.3, -0.2] }), pelt);
    b.part('chest', join(...[-1, 1].map((s) => horn([[0.24 + s * 0.06, 0.24, -0.02], [0.24 + s * 0.08, 0.32, -0.04], [0.24 + s * 0.07, 0.38, -0.08]], 0.03, 4))), pelt);
    b.part('chest', tube([[-0.18, 0.24, 0.1], [-0.05, 0.16, 0.2], [0.02, 0.12, 0.2]], [0.035, 0.04, 0.03], 5), pelt);
    // Battered felt hat, brim turned up on the drawing side.
    b.part('head', warp(loft([{ y: 0.24, rx: 0.29, rz: 0.3 }, { y: 0.262, rx: 0.29, rz: 0.3 }, { y: 0.3, rx: 0.17, rz: 0.18 }, { y: 0.42, rx: 0.13, rz: 0.15, z: -0.01 }, { y: 0.46, rx: 0.07, rz: 0.1, z: -0.01 }], { n: 12 }), (x, y, z) => [x, y + (y < 0.29 && x < -0.12 ? (-x - 0.12) * 0.9 : 0) - (y < 0.29 && z > 0.1 ? (z - 0.1) * 0.3 : 0), z]), { c: '#4f463a', v: 0.1, top: 0.16 });
    b.part('head', loft([{ y: 0.29, rx: 0.178, rz: 0.188 }, { y: 0.33, rx: 0.168, rz: 0.18 }], { n: 12 }), RED);
    // Tonight's supper, swinging.
    b.part('hips', join(...[[-0.2, 0.09], [-0.215, 0.0]].map(([x, z]) => join(xf(rock(mulberry32(5), 0.05, { detail: 1, cuts: 0, squash: [0.9, 1.9, 0.9] }), { p: [x!, -0.13, z!] }), ...[-1, 1].map((s) => tube([[x! + s * 0.018, -0.2, z!], [x! + s * 0.024, -0.29, z! + 0.01]], [0.013, 0.006], 4)), tube([[x!, 0.02, z!], [x!, -0.05, z!]], [0.01, 0.01], 4)))), { c: '#8d7a64', v: 0.12 });
    // Quiver at the hip, half full.
    const qv = { p: [-0.05, 0.08, -0.24] as V3, r: [0.1, 0, 0.55] as V3 };
    b.part('chest', xf(loft([{ y: -0.32, rx: 0.06, rz: 0.055 }, { y: 0.18, rx: 0.085, rz: 0.075 }], { n: 7 }), qv), { c: PAL.leatherDark, v: 0.1 });
    for (const [x, z, h] of [[-0.03, 0.01, 0.38], [0.03, 0.02, 0.34], [0.0, -0.03, 0.4]] as const) { b.part('chest', xf(tube([[x, 0.1, z], [x * 1.4, h, z * 1.4]], [0.009, 0.009], 4), qv), { c: PAL.wood, line: 0.5 }); b.part('chest', xf(tube([[x * 1.3, h - 0.11, z * 1.3], [x * 1.4, h - 0.05, z * 1.4], [x * 1.4, h, z * 1.4]], [0.006, 0.03, 0.02], 4, 0.3), qv), { c: '#9b8f7a', line: 0.5 }); }
  },
};

const COAT: readonly ExtraBone[] = [
  { name: 'coatR', parent: 'hips', pos: [-0.17, 0.95, 0.04], drive: { k: 'cloth', stiff: 34, lift: 0.08, back: 0.05, min: -0.35, max: 1.1, side: -0.06 } }, { name: 'coatL', parent: 'hips', pos: [0.17, 0.95, 0.04], drive: { k: 'cloth', stiff: 34, lift: 0.08, back: 0.05, min: -0.35, max: 1.1, side: 0.06 } },
  { name: 'coatB', parent: 'hips', pos: [0, 0.95, -0.15], drive: { k: 'cloth', stiff: 30, lift: 0.1, back: 0.1, min: 0, max: 1.2 } }, { name: 'coatC', parent: 'coatB', pos: [0, 0.6, -0.15], drive: { k: 'cloth', stiff: 24, lift: 0.05, back: 0.05, min: -0.2, max: 0.8, flutter: 1.5 } },
];
const RUSK_RIG: RigSpec = { ...rig(COAT), shoulderX: 0.28 };
export const rusk: CharacterDefinition = {
  ...FOE, rig: RUSK_RIG, anim: sabreAnims(RUSK_RIG), height: 2.14, rim: '#ffc9b4', rimStrength: 0.75, muzzle: { bone: 'handR', at: [0, 0, 0.9] },
  build(b) {
    const coat = '#54363a', coatDark = '#3a272c', brass: Paint = { c: PAL.brass, v: 0.08, top: 0.26 }, hide: Paint = { c: PAL.leatherDark, v: 0.08 };
    folk(b, { tunic: '#7e7462', trim: '#5a5146', sleeve: coat, legs: '#463c3c', skin: '#c08d6a', hair: '#2b2428', boots: '#33282a', long: 0.18 });
    // Officer's greatcoat, epaulettes torn off, everything else kept.
    b.part('chest', loft([{ y: -0.04, rx: 0.225, rz: 0.178, open: 0.34 }, { y: 0.12, rx: 0.268, rz: 0.205, z: 0.01, open: 0.42 }, { y: 0.25, rx: 0.24, rz: 0.17, open: 0.44 }, { y: 0.33, rx: 0.15, rz: 0.14, open: 0.4 }], { n: 12, arc: [0.4, Math.PI * 2 - 0.4], thick: 0.03 }), { c: coat, v: 0.1 });
    b.part('spine', loft([{ y: -0.07, rx: 0.215, rz: 0.18, open: 0.26 }, { y: 0.18, rx: 0.225, rz: 0.178, open: 0.32 }], { n: 12, arc: [0.4, Math.PI * 2 - 0.4], thick: 0.028 }), { c: coat, v: 0.1 });
    b.part('chest', loft([{ y: 0.25, rx: 0.17, rz: 0.155, open: 0.5 }, { y: 0.36, rx: 0.2, rz: 0.19, tz: -0.3, open: 0.62 }, { y: 0.46, rx: 0.225, rz: 0.22, tz: -0.4, open: 0.8 }], { n: 10, arc: [0.6, Math.PI * 2 - 0.6], thick: 0.028 }), { c: (f) => (f.nx * f.x + f.nz * f.z < 0 ? RED_DARK : coatDark), v: 0.09 });
    const panel = (w0: number, w1: number, len: number, hem: number) => cloth({ w0, w1, len, cols: 5, rows: 6, thick: 0.028, curl: 0.05, flare: 0.05, pleat: 0.01, hem: (u) => hem * Math.sin(u * 8 + 1) }), skirt: Paint = { v: 0.1, fade: [-0.85, 0, 0.72], c: (f) => (clothRow(f.g, 5) >= 5 ? coatDark : coat) };
    for (const [s, n] of [[-1, 'R'], [1, 'L']] as const) b.part(`coat${n}`, xf(panel(0.24, 0.36, 0.72, 0.04), { r: [0, s * 1.2, 0] }), skirt);
    b.part('coatB', xf(panel(0.36, 0.5, 0.78, 0.05), { r: [0, Math.PI, 0] }), skirt, chain([b.bone('coatB'), b.bone('coatC')], [0.36, 0.42]));
    redSash(b, { fat: 0.02 });
    for (const y of [0.0, 0.08, 0.16]) for (const s of [-1, 1]) b.part('chest', xf(rock(mulberry32(3), 0.018, { detail: 0, cuts: 0 }), { p: [s * 0.13, y, 0.2 - y * 0.05] }), brass);
    // Medals from three armies. He was only in one.
    b.part('chest', join(...[0, 1, 2].map((i) => join(xf(block(0.03, 0.045, 0.012), { p: [0.13 + i * 0.036, 0.2 - i * 0.012, 0.185 - i * 0.018], r: [-0.2, 0.5, 0] }), xf(rock(mulberry32(i + 2), 0.021, { detail: 0, cuts: 0, squash: [1, 1, 0.5] }), { p: [0.135 + i * 0.036, 0.16 - i * 0.012, 0.195 - i * 0.018] })))), { c: (f) => (f.g < 6 ? '#8f2a34' : PAL.brass), v: 0.12, line: 0.6 });
    belt(b, 'hips', 0.04, 0.21, 0.175, 0.05, hide, brass);

    // Wide hat with a bitten brim and one long black plume; under it one good eye.
    b.part('head', warp(loft([{ y: 0.245, rx: 0.36, rz: 0.36 }, { y: 0.27, rx: 0.36, rz: 0.36 }, { y: 0.31, rx: 0.18, rz: 0.19 }, { y: 0.43, rx: 0.15, rz: 0.165 }, { y: 0.465, rx: 0.08, rz: 0.1 }], { n: 13 }), (x, y, z) => [x, y + (y < 0.3 ? Math.max(0, Math.abs(x) - 0.14) ** 1.3 * 0.9 - Math.max(0, z - 0.12) * 0.22 : 0), z]), { c: '#332b30', v: 0.09, top: 0.2 });
    b.part('head', loft([{ y: 0.3, rx: 0.19, rz: 0.2 }, { y: 0.345, rx: 0.18, rz: 0.19 }], { n: 13 }), RED);
    b.part('head', tube([[0.16, 0.33, 0.04], [0.27, 0.46, -0.04], [0.3, 0.55, -0.2], [0.22, 0.56, -0.4], [0.12, 0.48, -0.52]], [0.016, 0.055, 0.075, 0.06, 0.006], 6, 0.32), { c: '#231e26', v: 0.12, top: 0.3 });
    b.part('head', join(xf(block(0.066, 0.05, 0.02, { bev: 0.01 }), { p: [0.063, 0.192, 0.165], r: [0, 0.35, 0.08] }), tube([[-0.13, 0.26, 0.1], [0.04, 0.215, 0.172], [0.13, 0.17, 0.12]], [0.009, 0.01, 0.009], 4)), { c: '#1f1a1f', v: 0.05, line: 0.5 });
    b.part('head', join(tube([[0.1, 0.27, 0.13], [0.085, 0.17, 0.162], [0.075, 0.07, 0.15]], [0.004, 0.01, 0.004], 4)), { c: '#a5574d', line: 0 });
    b.part('head', xf(block(0.034, 0.015, 0.01), { p: [-0.062, 0.19, 0.166], r: [0, -0.3, -0.12] }), { c: '#f0e2c4', v: 0, line: 0, glow: 0.4 });
    // Moustache and a pointed beard, waxed with something.
    b.part('head', join(...[-1, 1].map((s) => horn([[s * 0.01, 0.1, 0.18], [s * 0.07, 0.085, 0.175], [s * 0.13, 0.12, 0.14]], 0.02, 4)), loft([{ y: -0.12, r: 0.004, z: 0.16 }, { y: -0.03, rx: 0.035, rz: 0.025, z: 0.15 }, { y: 0.04, rx: 0.045, rz: 0.03, z: 0.13 }], { n: 6 })), { c: '#2b2428', v: 0.08 });

    b.sides((s, n) => {
      b.part(`arm${n}`, limb(0.29, 0.098, 0.082), { c: coat, v: 0.1 });
      b.part(`fore${n}`, loft([{ y: -0.2, rx: 0.1, rz: 0.105 }, { y: -0.1, rx: 0.095, rz: 0.1 }, { y: 0.02, rx: 0.08, rz: 0.08 }], { n: 8 }), { c: coat, v: 0.1 });
      b.part(`fore${n}`, loft([{ y: -0.235, rx: 0.112, rz: 0.117 }, { y: -0.13, rx: 0.106, rz: 0.11 }], { n: 8 }), { c: RED_DARK, v: 0.1 });
      b.part(`pad${n}`, xf(loft([{ y: -0.1, rx: 0.115, rz: 0.13 }, { y: 0.0, rx: 0.12, rz: 0.135 }, { y: 0.07, rx: 0.06, rz: 0.08 }], { n: 8 }), { p: [s * 0.02, 0.02, 0], r: [0, 0, -s * 0.3] }), { c: coat, v: 0.1 });
      // Tall boots with a turned cuff.
      b.part(`shin${n}`, loft([{ y: -0.32, r: 0.092 }, { y: -0.08, r: 0.112 }, { y: 0.02, rx: 0.125, rz: 0.13, tz: 0.2 }], { n: 8 }), { c: '#33282a', v: 0.08, top: 0.2 });
    });
    // Sabre: cavalry pattern, a hand too long for him. A shell guard closed over the knuckles.
    b.part('handR', toGrip(warp(blade([{ y: 0.08, l: 0.036, r: 0.03, t: 0.016 }, { y: 0.3, l: 0.04, r: 0.03, t: 0.016 }, { y: 0.6, l: 0.044, r: 0.028, t: 0.014 }, { y: 0.9, l: 0.05, r: 0.02, t: 0.012 }, { y: 1.12, l: 0.0, r: 0.012, t: 0.002 }]), (x, y, z) => [x + 0.13 * (y - 0.1) ** 2, y, z])), { c: (f) => (isBladeEdge(f.g) ? PAL.cream : '#8c8e94'), v: 0.04, top: 0.08 });
    b.part('handR', toGrip(join(loft([{ y: 0.06, rx: 0.075, rz: 0.06 }, { y: 0.085, rx: 0.08, rz: 0.065 }, { y: 0.1, rx: 0.03, rz: 0.025 }], { n: 7 }), tube([[-0.075, 0.07, 0], [-0.105, -0.03, 0], [-0.06, -0.14, 0], [0, -0.155, 0]], [0.014, 0.017, 0.015, 0.012], 5))), brass);
    b.part('handR', toGrip(loft([{ y: -0.16, r: 0.03 }, { y: -0.13, r: 0.024 }, { y: 0.07, r: 0.026 }], { n: 6 })), hide);
    // Two pistols' worth of empty loops: powder is dear, the burrowkin drive a hard bargain.
    b.part('hips', xf(loft([{ y: -0.62, r: 0.012 }, { y: -0.56, rx: 0.028, rz: 0.04 }, { y: 0, rx: 0.032, rz: 0.046 }], { n: 6 }), { p: [0.23, 0.05, -0.03], r: [0.55, 0, 0.12] }), hide);
  },
};
