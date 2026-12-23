import { block, blade, cloth, dome, isBladeEdge, join, loft, tube, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { hand, handBoth, mask } from '../../../env/kit/host/parts.ts';
import { toGrip, type Body, type CharacterDefinition } from '../../body.ts';
import { swordShieldAnims } from '../../clips/swordshield.ts';
import { withPosture } from '../../clips/folk.ts';
import { maulAnims } from '../../clips/maul.ts';
import { slingAnims, spearAnims } from '../../clips/monsters/reach.ts';
import { belt } from '../../parts.ts';
import { cowl, hood } from '../costume.ts';
import { folk } from '../npcs.ts';
import { personRig, strip } from '../peoples/kit.ts';

/**
 * The Host. Quilted coats the colour of cold ash, a white hand on the front, and over the face a mask of fired
 * clay. The masks are all pressed in the same three moulds, so that nobody can say afterwards who it was.
 */
const ASH = '#8a867f', ASH_LIGHT = '#a19c92', ASH_DARK = '#5f5b56', TAR = '#2b2725', HAND = '#ece6d8';
const QUILT: Paint = { c: (f) => (f.g % 3 === 0 ? '#76726b' : ASH), v: 0.05, top: 0.1 }, DARKCLOTH: Paint = { c: ASH_DARK, v: 0.08 }, WHITE: Paint = { c: HAND, v: 0.02, line: 0, top: 0 }, CLAY: Paint = { c: (f) => (f.g % 4 === 1 ? '#a45c3e' : '#8f4c33'), v: 0.07, top: 0.18 }, IRONS: Paint = { c: '#4b4848', v: 0.1, top: 0.28 }, HOT: Paint = { c: '#ff8f35', glow: 0.95, v: 0, line: 0, top: 0 }, WOOD: Paint = { c: '#5d4a38', v: 0.1 };
const FOE = { rim: '#ffc89a', rimStrength: 0.7, headScale: 1.1, glows: [] as string[], muzzle: { bone: 'handR', at: [0, 0, 0.8] as V3 } };

/** The mask, hung over whatever face there was. */
function face(b: Body, at: V3, s: number, o: { hot?: boolean; tilt?: number } = {}): void {
  const [clay, holes] = mask(at, s, 0, o.tilt ?? 0); b.part('head', clay!.poly, { c: (f) => (f.g % 3 === 1 ? '#a8603f' : f.ny < -0.3 ? '#7d412b' : '#bb7450'), v: 0.05, top: 0.1 }); b.part('head', holes!.poly, { c: '#17110e', v: 0, line: 0, top: 0 });
  if (o.hot) for (const k of [-1, 1]) b.part('head', xf(block(0.03 * s, 0.018 * s, 0.02), { p: [at[0] + k * 0.085 * s, at[1] + 0.06 * s, at[2] + 0.125 * s] }), HOT);
}
/** A cooking pot that came out crooked. Upside down it keeps off rain, and most of a sword. */
const potHelm = (k = 1): Poly => xf(loft([{ y: 0.2, r: 0.225 }, { y: 0.235, r: 0.225 }, { y: 0.255, r: 0.19 }, { y: 0.33, r: 0.215 }, { y: 0.44, r: 0.185 }, { y: 0.5, r: 0.1 }, { y: 0.51, r: 0.09 }], { n: 11 }), { s: k, r: [0.04, 0, 0.05] });
/** Coat, tabard with the hand, shoulders. */
function coat(b: Body, o: { long?: number; belly?: number; mark?: number; tab?: string; sleeve?: string; legs?: string } = {}): void {
  folk(b, { tunic: ASH, trim: ASH_DARK, sleeve: o.sleeve ?? '#77736c', legs: o.legs ?? '#45403b', skin: '#8f7762', hair: '#2f2723', boots: '#352d28', long: o.long ?? 0.42, belly: o.belly ?? 0.02, bareHead: true });
  const fat = o.belly ?? 0.02; b.part('chest', loft([{ y: -0.05, rx: 0.215 + fat, rz: 0.17 + fat, z: fat * 0.3 }, { y: 0.1, rx: 0.255 + fat, rz: 0.195 + fat, z: 0.01 }, { y: 0.24, rx: 0.232, rz: 0.17 }, { y: 0.31, rx: 0.13, rz: 0.13 }], { n: 13 }), QUILT);
  // The tabard is one long cloth: chest, belt, knees.
  b.part('chest', xf(cloth({ w0: 0.25, w1: 0.28, len: 0.44, cols: 4, rows: 4, thick: 0.012, curl: 0.05, belly: 0.03 }), { p: [0, 0.27, 0.175 + fat], r: [-0.03, 0, 0] }), { c: o.tab ?? ASH_LIGHT, v: 0.04 });
  b.part('chest', xf(hand(0.27 * (o.mark ?? 1)), { p: [0.01, -0.07, 0.224 + fat * 1.1], r: [-0.05, 0, 0.05] }), WHITE);
  b.part('skirtF', xf(cloth({ w0: 0.25, w1: 0.23, len: (o.long ?? 0.42) + 0.14, cols: 3, rows: 5, thick: 0.012, hem: (u) => 0.05 * Math.sin(u * 5) }), { p: [0, 0.02, 0.035 + fat] }), { c: (f) => (f.y < -(o.long ?? 0.42) - 0.04 ? '#6d6963' : o.tab ?? ASH_LIGHT), v: 0.05 });
  belt(b, 'hips', 0.12, 0.215 + fat, 0.18 + fat, 0.075, { c: TAR, v: 0.06 }, { c: '#6a625a', top: 0.24 }, fat * 0.3);
}
const greaves = (b: Body, paint: Paint): void => b.sides((_s, n) => { b.part(`shin${n}`, loft([{ y: -0.27, rx: 0.088, rz: 0.092, z: 0.01 }, { y: -0.1, rx: 0.105, rz: 0.108, z: 0.012 }, { y: 0.03, rx: 0.098, rz: 0.11, z: 0.02 }], { n: 8 }), paint); });

// ── Levy: cleaver and door ──
const LEVY = personRig();
export const hostLevy: CharacterDefinition = {
  ...FOE, rig: LEVY, height: 2.0, radius: 0.5, anim: withPosture(LEVY, swordShieldAnims(LEVY), { spRx: 0.08, hdRx: 0.02 }, { spRx: 0.16, hdRx: -0.12, hipY: -0.06 }),
  build(b) {
    coat(b); face(b, [0, 0.14, 0.12], 0.56);
    b.part('head', hood(1.02, 0.02, 1.05), { c: ASH_DARK, v: 0.07 }); b.part('chest', cowl(0.04, 1.02), { c: '#6b6761', v: 0.08 });
    // One shoulder in half a jar, laced on. The other makes do.
    b.part('padL', xf(loft([{ y: -0.12, rx: 0.15, rz: 0.16 }, { y: 0.0, rx: 0.165, rz: 0.17 }, { y: 0.09, rx: 0.12, rz: 0.13 }, { y: 0.13, rx: 0.04, rz: 0.05 }], { n: 9 }), { p: [0.04, 0.02, 0], r: [0, 0, -0.25] }), CLAY); b.part('padL', tube([[-0.02, 0.14, 0.05], [0.12, 0.05, 0.16], [0.16, -0.1, 0.05]], [0.012], 4), { c: TAR });
    b.sides((_s, n) => b.part(`fore${n}`, loft([{ y: -0.24, rx: 0.07, rz: 0.07 }, { y: -0.06, rx: 0.086, rz: 0.086 }], { n: 7 }), { c: '#3d3632', v: 0.1 })); greaves(b, { c: '#4a443f', v: 0.1 });
    // A slab of slag iron with one edge.
    b.part('handR', toGrip(blade([{ y: 0.08, l: 0.035, r: 0.05, t: 0.022, b: 0.02 }, { y: 0.34, l: 0.05, r: 0.085, t: 0.022, b: 0.03 }, { y: 0.62, l: 0.055, r: 0.12, t: 0.02, b: 0.035 }, { y: 0.78, l: 0.05, r: 0.02, t: 0.014, b: 0.02 }])), { c: (f) => (isBladeEdge(f.g) ? '#8d8a86' : '#4a4646'), v: 0.12, top: 0.2 }); b.part('handR', toGrip(join(loft([{ y: -0.13, r: 0.024 }, { y: 0.06, r: 0.026 }], { n: 6 }), xf(block(0.16, 0.035, 0.05), { p: [0, 0.075, 0] }))), { c: '#3a322c', v: 0.1 });
    // The shield was a door. The hinge is still on.
    b.part('handL', xf(dome([[-0.27, -0.55], [0.27, -0.55], [0.28, 0.42], [0.16, 0.5], [-0.16, 0.5], [-0.28, 0.42]], [{ s: 0.99, z: -0.02 }, { s: 1, z: 0.025 }, { s: 0.9, z: 0.04 }, { s: 0.88, z: 0.03 }], 0.02), { p: [0.02, -0.02, 0.1] }), { c: (f) => (f.g < 14 ? '#4b4340' : f.g % 2 ? ASH : '#7a766f'), v: 0.08 }); b.part('handL', xf(hand(0.62), { p: [0.03, -0.34, 0.148] }), WHITE); b.part('handL', join(xf(block(0.5, 0.045, 0.02), { p: [0.02, 0.3, 0.142] }), xf(block(0.5, 0.045, 0.02), { p: [0.02, -0.42, 0.142] })), IRONS);
  },
};

// ── Pike: a pot on his head and a banner on his back ──
const PIKE = personRig([{ name: 'flag', parent: 'chest', pos: [0.12, 2.5, -0.22], drive: { k: 'cloth', stiff: 9, lift: 0.14, back: 0.5, min: -0.2, max: 1.3, side: 0, flutter: 2.2 } }]);
export const hostPike: CharacterDefinition = {
  ...FOE, rig: PIKE, height: 2.14, radius: 0.5, muzzle: { bone: 'handR', at: [0, 0, 1.5] }, anim: withPosture(PIKE, spearAnims(PIKE, { hunch: 0.12, crouch: 0.06 }), { spRx: 0.05, hdRx: 0 }, { spRx: 0.18, hdRx: -0.16, hipY: -0.08 }),
  build(b) {
    coat(b, { long: 0.34, tab: '#96918a' }); face(b, [0, 0.11, 0.125], 0.62); b.part('head', potHelm(1.08), CLAY); b.part('head', tube([[-0.19, 0.24, 0.02], [-0.14, 0.02, 0.09], [0, -0.07, 0.12], [0.14, 0.02, 0.09], [0.19, 0.24, 0.02]], [0.012], 4), { c: TAR }); b.part('chest', cowl(0.05, 1.02), DARKCLOTH);
    b.sides((s, n) => { b.part(`pad${n}`, b.mir(s, xf(cloth({ w0: 0.2, w1: 0.26, len: 0.24, cols: 3, rows: 3, thick: 0.02, curl: 0.08 }), { p: [0.09, 0.08, 0], r: [0.1, Math.PI / 2, 0] })), { c: (f) => (f.g % 2 ? '#74706a' : '#625e58'), v: 0.08 }); b.part(`fore${n}`, loft([{ y: -0.24, rx: 0.07, rz: 0.07 }, { y: -0.04, rx: 0.088, rz: 0.088 }], { n: 7 }), CLAY); }); greaves(b, CLAY);
    b.part('handR', toGrip(tube([[0, -1.1, 0], [0, 0.4, 0], [0, 1.5, 0]], [0.022, 0.024, 0.02], 6)), WOOD); b.part('handR', toGrip(loft([{ y: 1.44, rx: 0.032, rz: 0.028 }, { y: 1.56, rx: 0.038, rz: 0.02 }, { y: 1.64, rx: 0.085, rz: 0.02 }, { y: 1.98, r: 0.004 }], { n: 4 })), IRONS); b.part('handR', toGrip(xf(tube([[0, 1.56, 0], [0.16, 1.5, 0], [0.2, 1.36, 0]], [0.02, 0.016, 0.004], 4), {})), IRONS);
    b.part('chest', tube([[0.12, -0.1, -0.2], [0.12, 1.2, -0.24]], [0.018, 0.014], 5), WOOD); b.part('chest', tube([[-0.12, 1.15, -0.24], [0.36, 1.18, -0.24]], [0.012], 4), WOOD); b.part('flag', cloth({ w0: 0.44, w1: 0.4, len: 0.78, cols: 4, rows: 6, thick: 0.012, hem: (u) => 0.08 * Math.sin(u * 6) }), { c: (f) => (f.y < -0.66 ? '#6d6963' : ASH), v: 0.05 }); b.part('flag', handBoth(0.4, [0, -0.58, 0], 0.024), WHITE);
  },
};

// ── Fire-pot boy: too young for the coat ──
const SLING = personRig([{ name: 'stone', parent: 'handR', pos: [-0.25, 0.86, 0.7], drive: { k: 'prop' } }, { name: 'flame', parent: 'stone', pos: [-0.25, 0.98, 0.7], drive: { k: 'fire', dies: true } }]);
export const hostFirepot: CharacterDefinition = {
  ...FOE, rig: SLING, height: 1.94, radius: 0.5, muzzle: { bone: 'handR', at: [0, 0, 0.7] }, anim: withPosture(SLING, slingAnims(SLING), { prop: 1, hdRz: 0.1 }, { prop: 1, spRx: 0.12, hipY: -0.08 }),
  build(b) {
    folk(b, { tunic: '#6d6a64', trim: '#4a4642', sleeve: '#8a8278', legs: '#4a443d', skin: '#a08068', hair: '#4a382c', boots: '#352d28', long: 0.24 });
    // The mask is pushed up: one cannot aim in it. There is soot where it was.
    for (const q of mask([0, 0.34, 0.1], 0.5)) b.part('head', xf(q.poly, { r: [-0.75, 0, 0], p: [0, 0.02, 0.18] }), { c: q.paint.c, v: 0.05, line: 1 }); b.part('head', xf(block(0.24, 0.1, 0.02), { p: [0, 0.2, 0.158] }), { c: '#4a3a30', v: 0.06, line: 0 });
    b.part('chest', xf(cloth({ w0: 0.26, w1: 0.32, len: 0.4, cols: 3, rows: 3, thick: 0.014, curl: 0.05 }), { p: [0, 0.2, 0.2] }), { c: '#5a4636', v: 0.08 }); b.part('skirtF', cloth({ w0: 0.32, w1: 0.36, len: 0.46, cols: 4, rows: 4, thick: 0.014, curl: 0.07 }), { c: '#5a4636', v: 0.08 }); b.part('skirtF', xf(hand(0.26), { p: [0, -0.32, 0.07] }), { ...WHITE, c: '#c9c0ae' });
    const pot = (k: number): Poly => loft([{ y: -0.07 * k, r: 0.045 * k }, { y: 0, r: 0.085 * k }, { y: 0.06 * k, r: 0.06 * k }, { y: 0.085 * k, r: 0.034 * k }, { y: 0.1 * k, r: 0.044 * k }], { n: 8 });
    // Bandolier, and a basket with the rest. Nobody stands next to him by choice.
    b.part('chest', tube([[-0.2, 0.27, 0.06], [-0.04, 0.1, 0.225], [0.14, -0.1, 0.2], [0.21, -0.24, 0.08]], [0.02, 0.024, 0.024, 0.02], 4, 0.5), { c: TAR }); b.part('chest', join(...[[-0.12, 0.17, 0.225], [0.0, 0.03, 0.25], [0.12, -0.1, 0.235]].map((p) => xf(pot(0.75), { p: p as unknown as V3 }))), CLAY); b.part('chest', join(...[[-0.12, 0.245, 0.225], [0.0, 0.105, 0.25], [0.12, -0.025, 0.235]].map((p) => xf(block(0.012, 0.04, 0.012), { p: p as unknown as V3 }))), HOT);
    b.part('chest', loft([{ y: -0.26, rx: 0.17, rz: 0.12, z: -0.3 }, { y: 0.16, rx: 0.24, rz: 0.17, z: -0.33 }, { y: 0.17, rx: 0.2, rz: 0.13, z: -0.33 }, { y: 0.05, rx: 0.18, rz: 0.12, z: -0.33 }], { n: 9 }), { c: (f) => (f.g % 2 ? '#8a7248' : '#6f5a38'), v: 0.1 }); b.part('chest', join(...[[-0.09, 0.2, -0.28], [0.09, 0.22, -0.3], [0.0, 0.24, -0.4], [-0.02, 0.33, -0.32]].map((p) => xf(pot(1.1), { p: p as unknown as V3 }))), CLAY); b.sides((s) => b.part('chest', tube([[s * 0.15, 0.3, 0.05], [s * 0.19, 0.2, 0.19], [s * 0.18, -0.02, 0.15]], [0.018], 4), { c: TAR }));
    b.part('handR', join(tube([[0, 0, 0.02], [0.015, 0, 0.35], [0.05, 0, 0.62]], [0.012, 0.01, 0.02], 4), tube([[0, 0, 0.02], [-0.015, 0, 0.35], [-0.05, 0, 0.62]], [0.012, 0.01, 0.02], 4)), { c: TAR, line: 0.7 }); b.part('stone', pot(1.25), CLAY); b.part('flame', join(loft([{ y: 0, r: 0.03 }, { y: 0.05, r: 0.05 }, { y: 0.18, r: 0.003 }], { n: 5 })), HOT);
  },
};

// ── Ganger ──
const BIG0 = personRig([strip('whip', 'hips', [0.24, 0.98, 0.02], { side: 0.1 })], { shoulderX: 0.33, thigh: 0.42, shin: 0.4, hipY: 0.94, spineY: 1.08, chestY: 1.29, neckY: 1.62, shoulderY: 1.55, extras: undefined }), BIG = { ...BIG0, extras: BIG0.extras!.map((e) => (/^(skirt|cape)/.test(e.name) ? { ...e, pos: [e.pos[0], e.pos[1] + 0.08, e.pos[2]] as V3 } : e)) };
export const hostGanger: CharacterDefinition = {
  ...FOE, rig: BIG, height: 2.34, radius: 0.66, muzzle: { bone: 'handR', at: [0, 0, 1.1] }, anim: withPosture(BIG, maulAnims(BIG, { sp: 0.16, ch: 0.1, hd: -0.16 }), { spRx: 0.08, hdRx: -0.02, rp: -1.5, rz: 0.26, two: 0 }, { spRx: 0.2, hdRx: -0.2, hipY: -0.1, two: 1 }),
  build(b) {
    const skin: Paint = { c: (f) => (f.g % 5 === 2 ? '#7d6250' : '#93745d'), v: 0.05 }, apron: Paint = { c: (f) => (f.g % 7 === 3 ? '#4a372b' : '#5d4535'), v: 0.08 };
    folk(b, { tunic: '#6b6760', trim: '#3d3834', sleeve: '#93745d', legs: '#3f3a35', skin: '#93745d', hair: '#2a221e', boots: '#2f2824', long: 0.3, belly: 0.12, bareHead: true });
    b.part('chest', loft([{ y: -0.05, rx: 0.34, rz: 0.29, z: 0.03 }, { y: 0.12, rx: 0.36, rz: 0.27, z: 0.02 }, { y: 0.27, rx: 0.29, rz: 0.2 }, { y: 0.36, rx: 0.15, rz: 0.15 }], { n: 12 }), { c: '#6f6b64', v: 0.07 });
    b.part('chest', xf(cloth({ w0: 0.3, w1: 0.46, len: 0.46, cols: 4, rows: 4, thick: 0.02, curl: 0.07, belly: 0.05 }), { p: [0, 0.25, 0.25] }), apron); b.part('chest', xf(hand(0.32), { p: [0, -0.16, 0.335], r: [0.02, 0, -0.06] }), WHITE); b.part('skirtF', xf(cloth({ w0: 0.46, w1: 0.52, len: 0.66, cols: 5, rows: 5, thick: 0.02, curl: 0.08 }), { p: [0, 0.04, 0.13] }), apron); belt(b, 'hips', 0.13, 0.33, 0.3, 0.1, { c: TAR }, { c: '#7a726a', top: 0.24 }, 0.05);
    // Collar of iron, a mask that has been broken once and riveted, and a pot for nobody else's head.
    b.part('chest', loft([{ y: 0.24, rx: 0.24, rz: 0.2 }, { y: 0.36, rx: 0.2, rz: 0.19 }, { y: 0.4, rx: 0.21, rz: 0.2 }], { n: 11 }), IRONS); face(b, [0, 0.12, 0.13], 0.66, { hot: true, tilt: 0.05 }); b.part('head', join(...[-0.06, 0.0, 0.06].map((x, i) => xf(block(0.05, 0.02, 0.02), { p: [x, 0.02 - i * 0.03, 0.235], r: [0, 0, 0.5] }))), IRONS); b.part('head', loft([{ y: 0.1, rx: 0.15, rz: 0.14, z: -0.04 }, { y: 0.24, rx: 0.17, rz: 0.17, z: -0.02 }, { y: 0.36, rx: 0.12, rz: 0.13 }, { y: 0.4, rx: 0.04, rz: 0.04 }], { n: 9 }), { c: TAR, v: 0.05 });
    b.sides((s, n) => {
      b.part(`pad${n}`, b.mir(s, xf(loft([{ y: -0.16, rx: 0.17, rz: 0.19 }, { y: 0.0, rx: 0.2, rz: 0.21 }, { y: 0.12, rx: 0.14, rz: 0.16 }, { y: 0.17, rx: 0.04, rz: 0.06 }], { n: 9 }), { p: [0.05, 0.03, 0], r: [0, 0, -0.2] })), s > 0 ? CLAY : { c: '#4a443e', v: 0.1 }); b.part(`arm${n}`, loft([{ y: -0.28, r: 0.1 }, { y: -0.12, r: 0.125 }, { y: 0.02, r: 0.11 }], { n: 8 }), skin); b.part(`fore${n}`, loft([{ y: -0.26, r: 0.075 }, { y: -0.1, r: 0.105 }, { y: 0.02, r: 0.09 }], { n: 8 }), skin); b.part(`fore${n}`, loft([{ y: -0.25, r: 0.085 }, { y: -0.14, r: 0.1 }], { n: 8 }), { c: TAR, v: 0.08 });
    }); greaves(b, { c: '#3d3733', v: 0.1 });
    // The iron. It is kept in the fire until it is wanted.
    b.part('handR', toGrip(tube([[0, -0.66, 0], [0, 0.2, 0], [0, 1.0, 0]], [0.026, 0.028, 0.024], 6)), IRONS); b.part('handR', toGrip(join(...[-0.1, 0.05].map((y) => loft([{ y, r: 0.038 }, { y: y + 0.1, r: 0.038 }], { n: 7 })))), { c: '#5a4030', v: 0.1 }); b.part('handR', toGrip(xf(handBoth(0.5, [0, 0, 0], 0.028), { p: [0, 0.98, 0] })), { ...HOT, c: (f) => (f.y > 0 ? '#ffb14d' : '#ff7a28') }); b.part('handR', toGrip(xf(block(0.2, 0.05, 0.05), { p: [0, 0.98, 0] })), IRONS);
    b.part('whip', join(...[0, 1, 2].map((i) => tube(Array.from({ length: 9 }, (_, k): V3 => { const a = (k / 8) * 6.283; return [0.02 * i, -0.13 + Math.cos(a) * (0.12 - i * 0.014), Math.sin(a) * (0.1 - i * 0.01)]; }), [0.013], 4))), { c: '#2f2521', v: 0.1 });
  },
};
