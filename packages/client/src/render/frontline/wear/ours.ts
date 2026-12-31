import { mulberry32 } from '@frontier/shared';
import { blade, block, cloth, clothCol, dome, isBladeEdge, join, loft, rock, tube, xf, type Paint, type V3 } from '../../materials/geo/index.ts';
import { BOW_RIG } from '../../characters/bodies/bandits.ts';
import { longbow } from '../../characters/bodies/ranger.ts';
import { bowAnims } from '../../characters/clips/bow.ts';
import { chain, toGrip, type Body, type CharacterDefinition } from '../../characters/body.ts';
import { folk } from '../../characters/bodies/npcs.ts';
import { patch } from '../../characters/bodies/costume.ts';
import { personRig } from '../../characters/bodies/peoples/kit.ts';
import { withPosture } from '../../characters/clips/folk.ts';
import { greatswordAnims } from '../../characters/clips/greatsword.ts';
import { spearAnims } from '../../characters/clips/monsters/reach.ts';
import { swordShieldAnims } from '../../characters/clips/swordshield.ts';
import { belt } from '../../characters/parts.ts';
import type { ExtraBone } from '../../characters/rig.ts';
import { OURS as C } from './hues.ts';
import { flat, grip } from './pieces.ts';
import type { Much } from './vhar.ts';

/**
 * Soldiers of the crossing: what is left of the arms of a world that is not there any more, mended with whatever was at hand. Round hats,
 * straight edges, no horn and no fur, blue-grey; a white strip from the collar to the hem, before and behind, because the first night they
 * lost four men to each other; and one in two carries a lamp. `k`: 0 what the camp had for everybody, 1 and 2 what people have brought
 * to their barracks (shared/src/frontline/gear/armoury.ts).
 */
const plate = (c: string): Paint => ({ c, v: 0.07, top: 0.22 });
const MAIL: Paint = { c: (f) => (f.g % 11 === 3 ? C.rust : f.g % 2 ? C.mailDark : C.mail), v: 0.08, top: 0.16 }, QUILT: Paint = { c: (f) => (f.g % 3 === 0 ? C.coatDark : C.coat), v: 0.06, top: 0.08 }, WHITE: Paint = { c: C.white, v: 0.02, line: 0.5, top: 0, glow: 0.32 }, STRAP: Paint = { c: C.hideDark, v: 0.08 }, SHAFT: Paint = { c: (f) => (f.g % 5 === 1 ? '#8d6e4f' : C.wood), v: 0.1 };
const LAMP: ExtraBone = { name: 'light', parent: 'hips', pos: [0.24, 0.98, 0.04], drive: { k: 'hang', stiff: 26, swing: 0.4 } };

/** Hat, coat, strip: by these three one knows them. */
function dressed(b: Body, k: Much, o: { lamp?: boolean; cape?: boolean } = {}): void {
  folk(b, { tunic: C.coat, trim: C.coatDark, sleeve: k > 0 ? C.mailDark : C.coat, legs: '#4a4640', skin: '#c79a78', hair: '#4a3a2e', boots: C.hide, long: 0.44 });
  const steel = plate(k > 1 ? C.steelLight : k > 0 ? C.steel : '#747d87');
  if (k === 0) { b.part('chest', loft([{ y: -0.05, rx: 0.222, rz: 0.178 }, { y: 0.11, rx: 0.254, rz: 0.196, z: 0.01 }, { y: 0.24, rx: 0.226, rz: 0.168 }, { y: 0.32, rx: 0.14, rz: 0.135 }], { n: 12 }), QUILT); patch(b, 'chest', [-0.13, 0.04, 0.18], [0, -0.45, 0.12], 0.1, C.wool); patch(b, 'chest', [0.12, 0.13, -0.18], [0, 2.8, -0.1], 0.11, C.hide); } else {
    // A shirt of rings to the thigh, and rings of another make where a spear went in.
    b.part('chest', loft([{ y: -0.05, rx: 0.226, rz: 0.182 }, { y: 0.11, rx: 0.256, rz: 0.198, z: 0.01 }, { y: 0.24, rx: 0.228, rz: 0.17 }, { y: 0.33, rx: 0.145, rz: 0.14 }], { n: 12 }), MAIL);
    const h = b.bone('hips'), F = b.bone('skirtF'), K = b.bone('skirtB'); b.part('hips', loft([{ y: -0.27, rx: 0.275, rz: 0.25 }, { y: -0.1, rx: 0.245, rz: 0.22 }, { y: 0.1, rx: 0.212, rz: 0.178 }], { n: 13, capTop: false }), MAIL, (_x, y, z) => { const t = Math.min(1, Math.max(0, (0.02 - y) / 0.26)), f = Math.min(1, Math.max(0, 0.5 + z * 3.2)); return [[h, 1 - t], [F, t * f], [K, t * (1 - f)]]; });
  }
  if (k > 1) b.part('chest', loft([{ y: -0.06, rx: 0.232, rz: 0.2, z: 0.004 }, { y: 0.08, rx: 0.27, rz: 0.226, z: 0.012 }, { y: 0.2, rx: 0.258, rz: 0.2, z: 0.008 }, { y: 0.28, rx: 0.17, rz: 0.15 }], { n: 13 }), steel);
  belt(b, 'hips', 0.1, 0.222, 0.188, 0.075, STRAP, plate(k > 1 ? C.brass : C.steel));
  // The strip. It is washed first, and before one's own shirt.
  const z = k > 1 ? 0.236 : 0.206; b.part('chest', xf(cloth({ w0: 0.13, w1: 0.14, len: 0.42, cols: 2, rows: 4, thick: 0.012, curl: 0.012 }), { p: [0, 0.27, z - 0.012], r: [-0.05, 0, 0] }), WHITE); b.part('chest', xf(cloth({ w0: 0.13, w1: 0.14, len: 0.42, cols: 2, rows: 4, thick: 0.012, curl: 0.012 }), { p: [0, 0.27, -z + 0.018], r: [0.05, Math.PI, 0] }), WHITE);
  b.part('skirtF', xf(cloth({ w0: 0.14, w1: 0.15, len: 0.5, cols: 2, rows: 4, thick: 0.012 }), { p: [0, 0.04, k > 0 ? 0.075 : 0.045] }), WHITE); if (!o.cape) b.part('skirtB', xf(cloth({ w0: 0.14, w1: 0.15, len: 0.52, cols: 2, rows: 4, thick: 0.012 }), { p: [0, 0.04, k > 0 ? -0.075 : -0.045], r: [0, Math.PI, 0] }), WHITE);
  b.part('armL', loft([{ y: -0.2, r: 0.094 }, { y: -0.13, r: 0.097 }], { n: 8 }), WHITE);
  // Kettle hat: the brim says from any distance that nobody here grew his own.
  b.part('head', loft([{ y: 0.2, rx: 0.285, rz: 0.305 }, { y: 0.222, rx: 0.285, rz: 0.305 }, { y: 0.27, rx: 0.178, rz: 0.193 }, { y: 0.37, rx: 0.15, rz: 0.16 }, { y: 0.44, rx: 0.03, rz: 0.04 }], { n: 13 }), k === 0 ? { c: (f) => (f.g % 9 === 2 ? C.rust : '#747d87'), v: 0.1, top: 0.2 } : steel); b.part('head', loft([{ y: 0.262, rx: 0.187, rz: 0.202 }, { y: 0.31, rx: 0.176, rz: 0.19 }], { n: 13 }), WHITE); if (k > 1) { b.part('head', loft([{ y: 0.42, r: 0.035 }, { y: 0.47, r: 0.028 }], { n: 7 }), plate(C.brass)); b.part('head', join(...[-1, 0, 1].map((x) => tube([[0, 0.45, 0], [x * 0.03, 0.6, -0.02], [x * 0.05, 0.7 - Math.abs(x) * 0.05, -0.14], [x * 0.06, 0.66 - Math.abs(x) * 0.06, -0.24]], [0.024, 0.05, 0.046, 0.008], 5))), { c: (f) => (f.y > 0.62 ? C.white : C.coatLight), v: 0.08 }); }
  b.part('head', loft([{ y: -0.06, rx: 0.15, rz: 0.145 }, { y: 0.06, rx: 0.16, rz: 0.16, z: -0.01 }, { y: 0.21, rx: 0.17, rz: 0.17, z: -0.012 }], { n: 10, arc: [0.92, 5.36], thick: 0.022 }), k > 0 ? MAIL : { c: C.wool, v: 0.08 });
  b.sides((s, n) => {
    if (k > 1 || (k > 0 && s > 0)) { b.part(`pad${n}`, b.mir(s, xf(join(loft([{ y: -0.15, rx: 0.135, rz: 0.155, sq: 0.3 }, { y: -0.04, rx: 0.142, rz: 0.162, sq: 0.3 }, { y: 0.06, rx: 0.085, rz: 0.105 }], { n: 9 }), ...(k > 1 ? [loft([{ y: -0.21, rx: 0.125, rz: 0.145, sq: 0.3 }, { y: -0.13, rx: 0.138, rz: 0.158, sq: 0.3 }], { n: 9 })] : [])), { p: [0.03, 0.02, 0], r: [0, 0, -0.35] })), steel); }
    b.part(`fore${n}`, loft([{ y: -0.25, r: 0.072 }, { y: -0.07, r: 0.088 }], { n: 8 }), k > 1 ? steel : { c: C.hide, v: 0.09 }); if (k > 0) b.part(`shin${n}`, loft([{ y: -0.27, rx: 0.09, rz: 0.094, z: 0.01 }, { y: -0.1, rx: 0.107, rz: 0.11, z: 0.012 }, { y: 0.04, rx: 0.094, rz: 0.115, z: 0.025 }], { n: 8 }), k > 1 ? steel : { c: C.hide, v: 0.09 });
  });
  if (o.cape) b.part('cape0', xf(cloth({ w0: 0.42, w1: 0.62, len: 0.84, cols: 5, rows: 6, thick: 0.022, curl: 0.13, pleat: 0.012 }), { r: [0, Math.PI, 0] }), { c: (f) => (clothCol(f.g, 5) === 2 ? C.white : C.coatDark), v: 0.05, glow: (f) => (clothCol(f.g, 5) === 2 ? 0.28 : 0) }, chain([b.bone('cape0'), b.bone('cape1')], [0.42, 0.44]));
  if (o.lamp) lamp(b, 'light', [0, 0, 0], 0.9);
}
/** Out of the old streets. The oil is from here, and smells of it. */
function lamp(b: Body, bone: string, at: V3, k: number): void {
  const p = { p: at, s: k }; b.part(bone, xf(join(tube([[0, 0.02, 0], [0, -0.06, 0]], [0.008, 0.008], 4), loft([{ y: -0.12, r: 0.075 }, { y: -0.05, r: 0.022 }], { n: 7 }), loft([{ y: -0.3, r: 0.07 }, { y: -0.265, r: 0.074 }], { n: 7 }), ...[0, 1, 2, 3].map((i) => xf(block(0.012, 0.16, 0.012), { p: [Math.sin(i * 1.571 + 0.78) * 0.062, -0.19, Math.cos(i * 1.571 + 0.78) * 0.062] }))), p), { c: '#3d4148', v: 0.08, top: 0.24 }); b.part(bone, xf(rock(mulberry32(2), 0.055, { detail: 0, cuts: 0, squash: [0.95, 1.3, 0.95] }), { p: [at[0], at[1] - 0.19 * k, at[2]], s: k }), { c: C.lamp, glow: 1, line: 0, v: 0, top: 0 });
}
/** Heater, straight across the top; painted like his coat. */
const HEATER: readonly (readonly [number, number])[] = [[0, -0.5], [0.16, -0.32], [0.27, -0.04], [0.29, 0.36], [-0.29, 0.36], [-0.27, -0.04], [-0.16, -0.32]], /** Half of a wagon's tailboard. Round ones are theirs. */ BOARD: readonly (readonly [number, number])[] = [[-0.22, -0.4], [0.22, -0.4], [0.27, -0.34], [0.27, 0.3], [0.22, 0.36], [-0.22, 0.36], [-0.27, 0.3], [-0.27, -0.34]];
function shield(b: Body, k: Much): void {
  const line = k === 0 ? BOARD : HEATER, at: V3 = [0.02, 0.02, 0.1], n = line.length;
  b.part('handL', xf(dome(line, [{ s: 0.97, z: -0.02 }, { s: 1, z: 0.018 }, { s: 0.9, z: 0.042 }, { s: 0.88, z: 0.038 }], 0.02), { p: at }), { c: (f) => (f.g < n * 3 && Math.max(Math.abs(f.x - 0.02) / 0.26, Math.abs(f.y - 0.02) / 0.38) > 0.8 ? (k > 1 ? C.brass : k > 0 ? C.steel : C.hide) : f.x < 0.02 ? C.coat : C.coatLight), v: 0.07, top: 0.08 });
  // The strip once more, for whoever comes at them from the front, and on it the lamp.
  const hi = 0.29, lo = k ? -0.36 : -0.32; b.part('handL', xf(block(0.19, hi - lo, 0.014, { tx: k ? 1.35 : 1 }), { p: [at[0], at[1] + (hi + lo) / 2, at[2] + 0.046] }), WHITE); b.part('handL', xf(join(dome([[0, -0.15], [0.07, -0.05], [0.055, 0.06], [0, 0.17], [-0.055, 0.06], [-0.07, -0.05]], [{ s: 1, z: 0 }, { s: 0.96, z: 0.01 }], 0.004), xf(block(0.13, 0.03, 0.01), { p: [0, -0.19, 0.004] })), { p: [at[0], at[1] + 0.03, at[2] + 0.055], s: k ? 1 : 0.95 }), flat(C.coatDark));
 if (k === 0) b.part('handL', xf(block(0.05, 0.34, 0.014), { p: [0.16, 0.0, 0.15], r: [0, 0, 0.2] }), { c: C.steel, v: 0.08 });
}

const SPEAR = personRig([LAMP]), SWORD = personRig([LAMP]), BILL = personRig([LAMP], { shoulderX: 0.27 });
const base = { rim: '#dbe8ff', rimStrength: 0.75, headScale: 1.1, glows: [] as string[], height: 2.0 };
type Kind = (k: Much) => CharacterDefinition;
const spear: Kind = (k) => ({ ...base, rig: SPEAR, muzzle: { bone: 'handR', at: [0, 0, 1.2] }, anim: ON_WATCH, build(b) {
  dressed(b, k); shield(b, k); grip(b, 'handR', tube([[0, -0.92, 0], [0, 0.1, 0], [0, 1.16, 0]], [0.021, 0.024, 0.021], 6), SHAFT); grip(b, 'handR', loft([{ y: 1.1, rx: 0.034, rz: 0.028 }, { y: 1.2, rx: 0.034, rz: 0.02 }, { y: 1.27, rx: 0.072, rz: 0.018 }, { y: 1.58, r: 0.003 }], { n: 4 }), plate(C.steelLight));
  // A rag of white under the point: at night one counts those.
  b.part('handR', toGrip(xf(cloth({ w0: 0.1, w1: 0.05, len: 0.3, cols: 1, rows: 3, thick: 0.012 }), { p: [0.02, 1.1, 0.03] })), WHITE);
} });
const ON_WATCH = withPosture(SPEAR, spearAnims(SPEAR, { shield: true, hunch: 0.02, crouch: 0.04 }), { spRx: 0, hdRx: 0.02 }, { spRx: 0.08, hdRx: -0.06 });
const sword: Kind = (k) => ({ ...base, rig: SWORD, muzzle: { bone: 'handR', at: [0, 0, 0.8] }, anim: IN_LINE, build(b) {
  dressed(b, k, { lamp: true, cape: k > 1 }); shield(b, k); grip(b, 'handR', blade([{ y: 0.08, l: 0.032, r: 0.032, t: 0.016 }, { y: 0.5, l: 0.03, r: 0.03, t: 0.014 }, { y: 0.78, l: 0.022, r: 0.022, t: 0.01 }, { y: 0.92, l: 0.003, r: 0.003, t: 0.003 }]), { c: (f) => (isBladeEdge(f.g) ? C.steelLight : C.steel), v: 0.05, top: 0.14 }); grip(b, 'handR', join(loft([{ y: -0.15, r: 0.03 }, { y: -0.1, r: 0.022 }, { y: 0.06, r: 0.024 }], { n: 6 }), xf(block(0.24, 0.032, 0.045, { bev: 0.008 }), { p: [0, 0.075, 0] })), plate(k > 1 ? C.brass : C.mailDark));
} });
const IN_LINE = withPosture(SWORD, swordShieldAnims(SWORD), { spRx: 0, hdRx: 0.02 }, { spRx: 0.08, hdRx: -0.06 });
const bill: Kind = (k) => ({ ...base, rig: BILL, height: 2.04, muzzle: { bone: 'handR', at: [0, 0, 1.2] }, anim: AT_GATE, build(b) {
  dressed(b, k, { lamp: true, cape: k > 0 }); grip(b, 'handR', tube([[0, -0.66, 0], [0, 0.3, 0], [0, 1.2, 0]], [0.023, 0.026, 0.023], 6), SHAFT);
  grip(b, 'handR', join(blade([{ y: 0.86, l: 0.2, r: -0.06, t: 0.008, b: 0.04 }, { y: 0.94, l: 0.24, r: 0.03, t: 0.022, b: 0.06 }, { y: 1.14, l: 0.22, r: 0.04, t: 0.022, b: 0.06 }, { y: 1.22, l: 0.1, r: 0.03, t: 0.014, b: 0.04 }]), loft([{ y: 1.18, rx: 0.03, rz: 0.024 }, { y: 1.28, rx: 0.036, rz: 0.018 }, { y: 1.56, r: 0.003 }], { n: 4 }), xf(blade([{ y: 0, l: 0.03, r: 0.03, t: 0.014 }, { y: 0.17, l: 0.004, r: 0.004, t: 0.003 }]), { p: [0.03, 1.02, 0], r: [0, 0, -1.9] })), { c: (f) => (f.x < -0.16 ? C.steelLight : C.steel), v: 0.07, top: 0.18 }); grip(b, 'handR', join(...[0.7, 0.78].map((y) => loft([{ y: y - 0.025, r: 0.034 }, { y: y + 0.025, r: 0.034 }], { n: 6 }))), flat(C.white));
} });
const AT_GATE = withPosture(BILL, greatswordAnims(BILL), { spRx: 0, hdRx: 0.02 }, { spRx: 0.1, hdRx: -0.08, hipY: -0.05 });
/** Whoever stands up on a platform. */
const AT_BOW = bowAnims(BOW_RIG), bow: Kind = (k) => ({ ...base, rig: BOW_RIG, muzzle: { bone: 'handL', at: [0, -0.1, 0] }, anim: AT_BOW, build(b) { dressed(b, k); longbow(b); } });
export const SOLDIERS = { spear, sword, bill, bow } as const satisfies Readonly<Record<string, Kind>>;
