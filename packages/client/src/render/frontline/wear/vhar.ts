import { cloth, loft, tube, xf, join, block } from '../../materials/geo/index.ts';
import type { Body, CharacterDefinition } from '../../characters/body.ts';
import { brute } from '../../characters/bodies/brute.ts';
import { elder } from '../../characters/bodies/npcs.ts';
import { fringe, personRig, strip } from '../../characters/bodies/peoples/kit.ts';
import { withPosture } from '../../characters/clips/folk.ts';
import { greatswordAnims } from '../../characters/clips/greatsword.ts';
import { slingAnims, spearAnims } from '../../characters/clips/monsters/reach.ts';
import { staffAnims } from '../../characters/clips/staff.ts';
import { swordShieldAnims } from '../../characters/clips/swordshield.ts';
import { castGlow, eyes, horn } from '../../characters/parts.ts';
import type { Hues } from './hues.ts';
import * as W from './pieces.ts';

/**
 * The ranks of the Vhar. Whoever sees one at twenty-five metres has to know what he is up against before there is a name over him, so
 * each has one thing in his outline nobody else has: nothing at all (villager), a round shield (militia), a crest over a long shield and
 * a longer spear, horns to both sides and no shield (axe), two ears (slinger), a back full of tusks (breaker), antlers over a pale robe
 * (singer), a skull on a pole (caller), a row of stakes over a door (the soldier from the next land). `k`: how much of it he has on, 0 to 2.
 */
export type Much = 0 | 1 | 2;
export type Rank = (H: Hues, k: Much) => CharacterDefinition;
export const FOE = { rim: '#ffe2bd', rimStrength: 0.7, headScale: 1.1, glows: [] as string[], muzzle: { bone: 'handR', at: [0, 0, 0.7] as const } };

const PLAIN = personRig(), WIDE = personRig([], { shoulderX: 0.29, shoulderY: 1.46 });
const farm = withPosture(PLAIN, swordShieldAnims(PLAIN, 'free'), { spRx: 0.12, hdRx: -0.06 }, { spRx: 0.18, hdRx: -0.14, hipY: -0.05 });
/** Whoever lives here. What he works in, and the axe from behind the door. */
const hand: Rank = (H, k) => ({ ...FOE, rig: PLAIN, height: 1.96, anim: farm, build(b) {
  W.person(b, H, { tunic: H.light, legs: H.hide, long: 0.34, paint: k > 1 ? 1 : undefined }); W.mane(b, H.hair, 0.3); W.wraps(b, H.light, 2);
  b.part('skirtF', xf(cloth({ w0: 0.24, w1: 0.3, len: 0.42, cols: 3, rows: 3, thick: 0.02, curl: 0.06 }), { p: [0, 0.03, 0.035] }), W.hideOf(H));
  if (k > 0) W.jerkin(b, W.hideOf(H));
  W.hatchet(b, H);
} });
/** He has seen three of these. He has a stick, and the stick has seen them too. */
const old: Rank = (H) => ({ ...FOE, rig: PLAIN, height: 1.86, anim: elder.anim, build(b) {
  W.person(b, H, { tunic: H.light, legs: H.hide, long: 0.62, hair: '#d8cfbc', beard: '#e2dac8' }); W.mantle(b, W.furOf(H), { len: 0.24, w: 0.07, r: 1.06 }); W.teeth(b, H, 7); W.staff(b, H, { top: 'hoop', len: 0.86 });
} });

const LEVY = withPosture(PLAIN, swordShieldAnims(PLAIN), { spRx: 0.08, hdRx: 0.02 }, { spRx: 0.16, hdRx: -0.12, hipY: -0.06 });
/** The same man with a lid on his arm, after the bell. */
const militia: Rank = (H, k) => ({ ...FOE, rig: PLAIN, height: 2.0, anim: LEVY, build(b) {
  W.person(b, H, { tunic: H.hide, long: 0.3, paint: 1 }); W.jerkin(b, W.lightOf(H)); W.wraps(b, H.hide, 2);
  // Something of the country's colour, so that nobody hits him from behind by mistake.
  b.part('chest', xf(block(0.1, 0.56, 0.03, { bev: 0.01 }), { p: [0, 0.1, 0.205], r: [-0.04, 0, -0.75] }), W.flat(H.paint)); b.part('chest', xf(block(0.1, 0.52, 0.03, { bev: 0.01 }), { p: [0, 0.1, -0.2], r: [0.04, 0, 0.75] }), W.flat(H.paint));
  W.cap(b, H, { flaps: true }); if (k > 0) b.part('head', W.horns(0.1, 0.1, 0.034, 0.05), W.hornPaint(H));
  if (k > 1) { W.shoulder(b, H, 'R', { tusks: 1 }); W.greaves(b, W.hideOf(H)); }
  W.hatchet(b, H, 'handR', 1.08); W.shield(b, H, 'round', { sign: k > 0, half: k === 0 });
} });

const LINE = withPosture(WIDE, spearAnims(WIDE, { shield: true, hunch: 0.1, crouch: 0.08 }), { spRx: 0.05, hdRx: 0 }, { spRx: 0.14, hdRx: -0.12, hipY: -0.08 });
/** Who stands in the first row. */
const spear: Rank = (H, k) => ({ ...FOE, rig: WIDE, height: 2.08, muzzle: { bone: 'handR', at: [0, 0, 1.3] }, anim: LINE, build(b) {
  W.person(b, H, { tunic: H.dark, long: 0.24, paint: k > 0 ? 2 : 1 }); W.jerkin(b, W.hideOf(H), 0.006); if (k < 2) W.backSign(b, H, 0.3, -0.206); W.strips(b, W.hideOf(H), { n: 5, len: 0.36 }); W.bracers(b, W.darkOf(H));
  W.helmet(b, H); W.crest(b, H.second, H.paint, 0.3 + k * 0.04);
  if (k > 0) { W.boneRows(b, H, { rows: 2 }); W.shoulder(b, H, 'R', { tusks: 2 }); W.greaves(b, W.darkOf(H)); }
  if (k > 1) { W.pelt(b, H, { len: 0.72, w: 0.6, sign: true }); W.trophies(b, H, { skulls: 1 }); }
  W.spear(b, H, k); W.shield(b, H, 'tall', { half: true, sign: true, mark: H.second === H.paint ? H.dark : H.second, tusks: k > 1 });
} });

const REAVE = withPosture(WIDE, greatswordAnims(WIDE), { spRx: 0.06, hdRx: 0.04 }, { spRx: 0.16, chRx: 0.04, hdRx: -0.14, hipY: -0.11, rx: -0.38, ry: 0.06, rz: 0.24, rh: -0.3, rp: -1.3 }, { sway: 1.6, bob: 0.07 });
/** He had a shield once. It was in the way. */
const axe: Rank = (H, k) => ({ ...FOE, rig: WIDE, height: 2.1, muzzle: { bone: 'handR', at: [0, 0, 1.0] }, anim: REAVE, build(b) {
  W.person(b, H, { tunic: H.hide, long: 0.22, paint: 2, beard: H.hair }); W.armPaint(b, H); W.strips(b, W.tipped(H, 0.34), { n: 6, len: 0.34, w: 0.06 }); W.wraps(b, H.fur, 3);
  W.mantle(b, W.furOf(H), { n: 16, len: 0.22 + k * 0.04, r: 1.06 }); W.cap(b, H); b.part('head', W.horns(0.16 + k * 0.05, 0.2 + k * 0.05, 0.055), W.hornPaint(H));
  if (k > 0) { W.teeth(b, H, 8, 1.2); W.trophies(b, H, { skulls: 1, braids: true }); }
  if (k > 1) { W.pelt(b, H, { len: 0.86, w: 0.66 }); W.trophyHat(b, [0.23, -0.02, -0.07]); W.greaves(b, W.boneOf(H)); }
  W.greatAxe(b, H, { twin: k > 1 });
} });

const SLING = personRig([{ name: 'stone', parent: 'handR', pos: [-0.25, 0.86, 0.7], drive: { k: 'prop' } }]);
const HURL = withPosture(SLING, slingAnims(SLING), { prop: 1, hdRz: 0.05 }, { prop: 1, spRx: 0.12, hipY: -0.08 });
/** Hunts by himself, and in company he stands behind it. */
const slinger: Rank = (H, k) => ({ ...FOE, rig: SLING, height: 2.02, anim: HURL, build(b) {
  W.person(b, H, { tunic: H.light, legs: H.hide, long: 0.28, bald: true, paint: 1 }); W.wolfHood(b, H); W.pelt(b, H, { len: 1.0, w: 0.86, sign: k > 0 }); b.part('cape1', tube([[0, -0.36, -0.04], [0.03, -0.55, -0.1], [0.01, -0.74, -0.08], [0, -0.84, -0.03]], [0.035, 0.07, 0.065, 0.01], 6), { c: H.furDark, v: 0.12 }); b.part('chest', loft([{ y: 0.14, rx: 0.285, rz: 0.215 }, { y: 0.25, rx: 0.24, rz: 0.18 }, { y: 0.33, rx: 0.15, rz: 0.145 }], { n: 10 }), W.furOf(H));
  // The bag with the round ones, across the breast; the bad ones are left for the children.
  b.part('chest', tube([[-0.2, 0.25, 0.08], [-0.02, 0.07, 0.215], [0.16, -0.12, 0.19], [0.22, -0.22, 0.06]], [0.024, 0.03, 0.03, 0.024], 4, 0.5), W.flat(H.paint)); b.part('hips', xf(loft([{ y: -0.2, r: 0.05 }, { y: -0.12, r: 0.11 }, { y: 0.0, r: 0.09 }, { y: 0.06, r: 0.05 }], { n: 8 }), { p: [0.24, 0.0, 0.05] }), W.hideOf(H)); W.wraps(b, H.dark, 2);
  if (k > 0) { W.teeth(b, H, 7); W.bracers(b, W.hideOf(H), W.furOf(H)); }
  if (k > 1) { W.boneRows(b, H, { rows: 1 }); W.shoulder(b, H, 'L', { tusks: 2 }); }
  W.sling(b, H);
} });

/** Only what is skin of a body somebody else has drawn: his plates and his fire stay with him. */
const skinOf = (d: CharacterDefinition, skins: Readonly<Record<string, string>>) => (b: Body): void => d.build({ ...b, get triangles() { return b.triangles; }, part(bone, poly, paint, w) { const c = typeof paint.c === 'string' ? skins[paint.c] : undefined; if (c) b.part(bone, poly, { ...paint, c }, w); } });
/** The big one: his own hide, other hides over it, and a row of tusks down the back where one would like to stab him. */
export function bigMan(b: Body, H: Hues, k: Much, o: { club?: Parameters<typeof W.club>[2]; hump?: 'tusks' | 'stones'; helm?: 'bare' | 'skull' | 'iron' } = {}): void {
  skinOf(brute, { '#8a6a5f': H.skin, '#a98d80': H.skin })(b); const hide = W.hideOf(H), dark = W.darkOf(H), fur = W.furOf(H), bone = W.boneOf(H);
  b.part('hips', loft([{ y: -0.2, rx: 0.21, rz: 0.21, sq: 0.3 }, { y: -0.04, rx: 0.335, rz: 0.295, sq: 0.3 }, { y: 0.14, rx: 0.345, rz: 0.305, sq: 0.25 }], { n: 10 }), dark); b.part('hips', loft([{ y: -0.01, rx: 0.36, rz: 0.335, z: 0.03, sq: 0.25 }, { y: 0.13, rx: 0.365, rz: 0.34, z: 0.03, sq: 0.25 }], { n: 10 }), hide); W.oxOn(b, 'hips', H, [0, 0.1, 0.38], 0.12, { horn: 0.7 });
  b.part('skirtF', fringe(7, 0.02, [0.3, 0.08], 0.36, 0.085, { from: -1.2, to: 1.2, flare: 0.06, seed: 3 }), hide); b.part('skirtB', fringe(7, 0.02, [0.32, 0.1], 0.4, 0.085, { from: 1.94, to: 4.34, flare: 0.06, seed: 5 }), fur);
  // Hides over the hump, laced across the breast.
  b.part('chest', loft([{ y: -0.02, rx: 0.5, rz: 0.4, z: -0.05, open: 0.55 }, { y: 0.2, rx: 0.585, rz: 0.43, z: -0.04, open: 0.62 }, { y: 0.42, rx: 0.47, rz: 0.35, z: -0.05, open: 0.5 }, { y: 0.56, rx: 0.24, rz: 0.2, z: -0.04, open: 0.3 }], { n: 13, arc: [0.95, 5.33], thick: 0.04 }), fur); b.part('chest', loft([{ y: 0.36, rx: 0.42, rz: 0.27, z: -0.1 }, { y: 0.52, rx: 0.3, rz: 0.2, z: -0.09 }, { y: 0.61, rx: 0.14, rz: 0.1, z: -0.09 }], { n: 11 }), fur);
  b.part('chest', join(tube([[-0.42, 0.34, 0.24], [-0.1, 0.14, 0.44], [0.3, -0.02, 0.38], [0.42, -0.06, 0.2]], [0.05, 0.05, 0.05, 0.04], 5, 0.5)), dark);
  b.part('chest', o.hump === 'stones' ? join(...[0, 1, 2, 3].map((i) => xf(block(0.34 - i * 0.03, 0.26, 0.2, { bev: 0.05, n: 8 }), { p: [(i % 2 ? 1 : -1) * 0.08, 0.62 - i * 0.2, -0.3 - i * 0.05], r: [-0.5 + i * 0.25, 0, (i % 2 ? 1 : -1) * 0.2] }))) : join(...Array.from({ length: 3 + k }, (_, i) => [-1, 1].map((s) => { const y = 0.6 - i * 0.17, z = -0.26 - Math.min(i, 2) * 0.09, x = s * (0.13 + (i % 2) * 0.06); return horn([[x, y, z], [x * 1.35, y + 0.17, z - 0.13], [x * 1.4, y + 0.36, z - 0.13]], 0.055, 5); })).flat()), o.hump === 'stones' ? { c: (f) => (f.ny > 0.5 ? '#a19a8e' : '#7b756d'), v: 0.12, top: 0.2 } : bone);
  // Paint on the belly, as wide as a door.
  if (k > 0) b.part('spine', xf(W.sign(H, 0.3), { p: [0, 0.08, 0.452], r: [-0.05, 0, 0] }), W.flat(H.paint)); b.sides((s, n) => {
    b.part(`fore${n}`, loft([{ y: -0.4, rx: 0.165, rz: 0.17 }, { y: -0.22, rx: 0.2, rz: 0.205 }], { n: 9 }), dark); b.part(`fore${n}`, fringe(9, -0.2, [0.17, 0.17], 0.16, 0.07, { flare: 0.07, seed: 4 }), fur); b.part(`shin${n}`, loft([{ y: -0.25, rx: 0.152, rz: 0.157 }, { y: -0.08, rx: 0.185, rz: 0.19 }], { n: 8 }), hide);
    for (const y of [-0.13, -0.25]) b.part(`arm${n}`, loft([{ y: y - 0.035, r: 0.187 }, { y: y + 0.035, r: 0.196 }], { n: 9 }), W.flat(H.paint));
    if (s > 0 || k > 1) b.part(`pad${n}`, b.mir(s, xf(loft([{ y: -0.2, rx: 0.23, rz: 0.27 }, { y: 0, rx: 0.26, rz: 0.29 }, { y: 0.16, rx: 0.16, rz: 0.18 }], { n: 9 }), { p: [0.08, 0.04, 0], r: [0, 0, -0.3] })), hide); if (s > 0) W.oxOn(b, 'padL', H, [0.16, 0.16, 0.12], 0.2, { yaw: 0.7, tilt: -0.3 });
    if (s < 0 && k > 0) b.part('padR', b.mir(s, join(...[-0.12, 0, 0.12].map((z) => horn([[0.16, 0.1, z], [0.32, 0.18, z * 1.3], [0.38, 0.38, z * 1.5]], 0.055, 5)))), bone);
  });
  eyes(b, [0, 0.062, 0.157], 0.066, 0.05, 0.022, { c: '#241a16' }, 0.3); b.part('jaw', join(...[-1, 1].map((s) => horn([[s * 0.085, 0.01, 0.13], [s * 0.115, 0.08, 0.16], [s * 0.105, 0.165, 0.14]], 0.026, 5))), bone);
  if (o.helm === 'skull') { const q = W.ox([0, 0.2, 0.05], 0.3, { horn: 1.1, tilt: 0.05 }); b.part('head', q.bone, bone); b.part('head', q.dark, W.flat('#1d1714', 0)); } else if (o.helm === 'iron') { b.part('head', loft([{ y: 0.09, rx: 0.155, rz: 0.17 }, { y: 0.2, rx: 0.13, rz: 0.145 }, { y: 0.26, rx: 0.03, rz: 0.04 }], { n: 9 }), W.ironOf(H)); b.part('head', W.horns(0.12, 0.12, 0.05), W.hornPaint(H)); } else b.part('head', loft([{ y: 0.12, rx: 0.13, rz: 0.13, z: -0.03 }, { y: 0.22, rx: 0.085, rz: 0.09, z: -0.04 }, { y: 0.34, rx: 0.05, rz: 0.05, z: -0.1 }, { y: 0.4, r: 0.01, z: -0.14 }], { n: 7 }), { c: H.hair, v: 0.12 });
  W.club(b, H, o.club); for (const n of ['R', 'L'] as const) castGlow(b, `glow${n}`, 0.18);
}
const BIG = { rig: brute.rig, anim: brute.anim, height: 1.95, rim: FOE.rim, rimStrength: 0.7, muzzle: { bone: 'handL', at: [0, -0.3, 0.1] as const } };
export const bigDef = (build: (b: Body) => void): CharacterDefinition => ({ ...BIG, build(b) { build(b); b.part('rock', xf(W.ox([0, -0.32, 0.12], 0.36).bone, {}), { c: '#8a8378', v: 0.12 }); } });
const breaker: Rank = (H, k) => bigDef((b) => bigMan(b, H, k, { helm: k > 1 ? 'iron' : 'bare', club: k > 0 ? { head: 'iron' } : {} }));

const CHANT = personRig([strip('bones', 'handR', [-0.25, 0.86, 1.0], { stiff: 14, flutter: 1.4 }), { name: 'glowS', parent: 'handR', pos: [-0.25, 0.86, 1.9], drive: { k: 'glow' } }]);
const SING = withPosture(CHANT, staffAnims(CHANT), { spRx: 0.12, chRx: 0.08, hdRx: -0.14, rx: -0.42, rz: 0.3 }, { spRx: 0.16, hdRx: -0.18 }, { stride: 0.88, sway: 1.3 });
/** Speaks with those whose bones he has on, and does the answering as well. */
const singer: Rank = (H, k) => ({ ...FOE, rig: CHANT, height: 2.16, rimStrength: 0.8, muzzle: { bone: 'handR', at: [0, 0, 1.15] }, castMuzzle: { bone: 'handR', at: [0, 0, 1.15] }, glows: ['glowS', 'glowL'], anim: SING, build(b) { robes(b, H, k); W.staff(b, H, { top: 'ox' }); for (const n of ['glowS', 'glowL']) castGlow(b, n, 0.09); } });
/** Long, pale, and made of strips: he rustles. */
export function robes(b: Body, H: Hues, k: Much, o: { /** False: whoever asks brings a head of his own. */ head?: boolean; belly?: number } = {}): void {
  W.person(b, H, { tunic: H.light, legs: H.dark, bare: false, long: 0.5, bald: true, belly: o.belly }); const h = b.bone('hips'), F = b.bone('skirtF'), K = b.bone('skirtB');
  b.part('hips', loft([{ y: -0.66, rx: 0.32, rz: 0.31 }, { y: -0.3, rx: 0.27, rz: 0.25 }, { y: 0, rx: 0.23, rz: 0.205 }, { y: 0.12, rx: 0.205, rz: 0.175 }], { n: 13, capTop: false }), { c: (f) => (f.g % 13 % 3 === 0 ? H.hide : H.bone), v: 0.08 }, (_x, y, z) => { const t = Math.min(1, Math.max(0, (0.02 - y) / 0.3)), f = Math.min(1, Math.max(0, 0.5 + z * 3.2)); return [[h, 1 - t], [F, t * f], [K, t * (1 - f)]]; });
  b.part('chest', loft([{ y: -0.02, rx: 0.31, rz: 0.24 }, { y: 0.16, rx: 0.28, rz: 0.21 }, { y: 0.32, rx: 0.14, rz: 0.14 }], { n: 12 }), { c: (f) => (f.g < 12 ? H.paint : H.bone), v: 0.08 }); b.part('chest', fringe(14, 0.02, [0.3, 0.23], 0.24, 0.036, { flare: 0.04, seed: 4, rag: 0.5 }), { c: (f) => (f.g % 3 ? H.bone : H.paint), v: 0.1 }); W.teeth(b, H, 9, 1.2);
  // One hears him under it. One sees teeth, but they are not his.
  if (o.head !== false) { W.skullCap(b, H, 1.04); b.part('head', W.antlers(0.5 + k * 0.1, 0.24 + k * 0.05), W.boneOf(H)); }
  b.part('head', loft([{ y: -0.02, rx: 0.13, rz: 0.13, z: -0.03 }, { y: 0.14, rx: 0.162, rz: 0.158, z: -0.03 }, { y: 0.26, rx: 0.16, rz: 0.16, z: -0.02 }], { n: 9, arc: [1.0, 5.28], thick: 0.024 }), W.darkOf(H)); b.part('head', xf(block(0.26, 0.06, 0.012), { p: [0, 0.18, 0.16] }), W.flat(H.second === H.paint ? H.dark : H.second));
  if (k > 0) b.part('chest', fringe(9, 0.3, [0.17, 0.15], 0.3, 0.05, { from: 1.5, to: 4.8, flare: 0.16, seed: 7 }), W.furOf(H)); if (k > 1) W.pelt(b, H, { len: 0.9, w: 0.74, c: H.rag, stripe: H.dark, plain: true, sign: true });
}

const HIGH = personRig([strip('rag0', 'chest', [-0.2, 2.4, -0.24], { stiff: 9, back: 0.4, lift: 0.14, flutter: 2.4 }), strip('rag1', 'chest', [0.2, 2.4, -0.24], { stiff: 10, back: 0.4, lift: 0.14, flutter: 2.6 })], { shoulderX: 0.31, shoulderY: 1.47 });
const CRY = withPosture(HIGH, greatswordAnims(HIGH), { spRx: 0.03, hdRx: 0.02 }, { spRx: 0.14, hdRx: -0.12, hipY: -0.08 });
/** The pole on his back is how they find him, and the horn is how he finds them. */
export function standard(b: Body, H: Hues, o: { h?: number; at?: number } = {}): void {
  const h = o.h ?? 1.2, z = -0.24; b.part('chest', join(tube([[0, -0.12, -0.2], [0, h * 0.5, z], [0, h, z]], [0.024, 0.024, 0.02], 6), tube([[-0.26, h - 0.12, z], [0.26, h - 0.1, z]], [0.017, 0.017], 5)), W.WOOD); W.oxOn(b, 'chest', H, [0, h + 0.04, z + 0.02], 0.27, { horn: 1.1 });
  for (const [n, len] of [['rag0', 0.8], ['rag1', 0.62]] as const) b.part(n, cloth({ w0: 0.15, w1: 0.13, len, cols: 2, rows: 6, thick: 0.014, hem: (u) => 0.12 * Math.abs(u) }), { c: (f) => (f.y < -len * 0.72 ? H.dark : f.y < -len * 0.5 ? H.bone : H.paint), v: 0.08 });
}
const caller: Rank = (H, k) => ({ ...FOE, rig: HIGH, height: 2.2, glows: ['glowL'], muzzle: { bone: 'handR', at: [0, 0, 1.2] }, castMuzzle: { bone: 'head', at: [0, 0.05, 0.2] }, anim: CRY, build(b) {
  W.person(b, H, { tunic: H.dark, long: 0.42, paint: 2, beard: H.hair }); W.jerkin(b, W.darkOf(H), 0.01); W.boneRows(b, H, { rows: k > 0 ? 3 : 2, g: 0.012 }); W.boneSkirt(b, H); W.greaves(b, W.hideOf(H)); W.bracers(b, W.hideOf(H), W.furOf(H));
  W.pelt(b, H, { len: 1.0, w: 0.86, c: H.rag, stripe: H.rag, plain: true, sign: true }); W.mantle(b, W.furOf(H), { n: 15, len: 0.2, r: 1.1 }); W.shoulder(b, H, k > 0 ? 'both' : 'L', { tusks: 3, s: 1.12 }); W.helmet(b, H, { c: W.hideOf(H) }); b.part('head', W.horns(0.24, 0.12, 0.05, 0.02), W.hornPaint(H));
  // It was longer than the beast it came from. On a still evening they hear it two valleys off.
  b.part('hips', tube([[-0.28, 0.12, -0.12], [-0.34, -0.06, 0.08], [-0.3, -0.12, 0.28], [-0.22, 0.02, 0.42]], [0.022, 0.05, 0.075, 0.1], 7), W.boneOf(H)); b.part('hips', tube([[-0.225, 0.01, 0.41], [-0.215, 0.032, 0.436]], [0.108, 0.108], 7), W.flat(H.paint)); if (k > 1) W.trophies(b, H, { skulls: 0, hat: true, braids: true });
  standard(b, H, { h: 1.16 + k * 0.08 }); W.greatAxe(b, H, { s: 1.06 }); castGlow(b, 'glowL', 0.09);
} });

/** Has walked here from the next land and has not once asked how far it is. Everything on him fits. */
const oath: Rank = (H, k) => ({ ...FOE, rig: WIDE, height: 2.12, muzzle: { bone: 'handR', at: [0, 0, 0.7] }, anim: OATH, build(b) {
  W.person(b, H, { tunic: H.dark, long: 0.3, bare: false }); W.jerkin(b, W.darkOf(H), 0.012); W.boneRows(b, H, { rows: 3, g: 0.016 }); W.boneSkirt(b, H, { len: 0.04 }); W.greaves(b, W.boneOf(H)); W.bracers(b, W.boneOf(H)); W.shoulder(b, H, 'both', { tusks: k > 0 ? 2 : 0, s: 1.14, paint: W.darkOf(H) });
  W.helmet(b, H, { face: true }); W.stakes(b, H, 7, 0.34 + k * 0.05); if (k > 0) W.pelt(b, H, { len: 0.86, w: 0.7, c: H.dark, stripe: H.dark, plain: true, sign: true });
  W.hatchet(b, H, 'handR', 1.3); W.shield(b, H, 'tower', { sign: true, field: H.dark, mark: H.sign === 'bars' ? H.second : H.bone, tusks: k > 1 });
} });
const OATH = withPosture(WIDE, swordShieldAnims(WIDE), { spRx: 0.0, hdRx: 0.02 }, { spRx: 0.08, hdRx: -0.06, hipY: -0.06 });

export const RANKS = { hand, elder: old, militia, spear, axe, slinger, breaker, singer, caller, shield: oath } as const satisfies Readonly<Record<string, Rank>>;
export type RankId = keyof typeof RANKS;
