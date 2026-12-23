import { mulberry32 } from '@frontier/shared';
import { block, join, loft, rock, tube, xf, type Facet, type Paint, type V3 } from '../../../materials/geo/index.ts';
import type { Body, CharacterDefinition } from '../../body.ts';
import { wolfAnims } from '../../clips/fourlegs.ts';
import { pincerAnims } from '../../clips/monsters/pincer.ts';
import { lowAnims } from '../../clips/monsters/prowl.ts';
import { birdAnims, hareAnims } from '../../clips/monsters/small.ts';
import { horn } from '../../parts.ts';
import { planSpec, type BeastLeg, type BeastPlan } from '../../plans.ts';
import type { ExtraBone, RigSpec } from '../../rig.ts';
import { ear, hideWeights, trunk, tufts } from '../beast-kit.ts';
import { lump } from '../giants/kit.ts';
import { arms, crabPlan, eyeballs, legs, pincer, pinchers, stalks, type Shell } from './crab.ts';

/** The harmless ones, a few to a biome. Big for their kind, because a hare at its true size is a rumour at twenty metres. */

const CALM = { rim: '#fff2d2', rimStrength: 0.75, glows: [] as string[] }, EYE: Paint = { c: '#17131a', v: 0, top: 0.7, line: 0 }, SPARK: Paint = { c: '#fff4dc', glow: 0.9, line: 0, v: 0 };
const eye = (b: Body, x: number, y: number, z: number, r: number, c = EYE): void => { for (const s of [-1, 1]) { b.part('head', xf(rock(mulberry32(3), r, { detail: 1, cuts: 0, rough: 0, squash: [0.6, 1.1, 1] }), { p: [s * x, y, z] }), c); b.part('head', xf(rock(mulberry32(2), r * 0.28, { detail: 0, cuts: 0 }), { p: [s * (x + r * 0.42), y + r * 0.45, z + r * 0.45] }), SPARK); } };
/** Leg of something small: three links and a foot, no muscles worth drawing. */
function twig(b: Body, n: 'R' | 'L', fore: boolean, l: BeastLeg, r: number, c: Paint, foot: Paint, len: number): void {
  const at = fore ? [`arm${n}`, `fore${n}`, `hand${n}`, `toeF${n}`] : [`leg${n}`, `shin${n}`, `foot${n}`, `toe${n}`];
  b.part(at[0]!, loft([{ y: -l.a - r * 0.3, r: r * 0.6 }, { y: -l.a * 0.4, rx: r * 1.1, rz: r * 1.35 }, { y: r * 0.6, rx: r * 0.8, rz: r }], { n: 6 }), c); b.part(at[1]!, loft([{ y: -l.b, r: r * 0.46 }, { y: r * 0.2, r: r * 0.66 }], { n: 5 }), c); b.part(at[2]!, loft([{ y: -l.c, r: r * 0.42 }, { y: r * 0.2, r: r * 0.48 }], { n: 5 }), foot); b.part(at[3]!, loft([{ y: -l.ball, rx: r * 0.6, rz: len * 0.5, z: len * 0.22 }, { y: -l.ball + r * 0.7, rx: r * 0.5, rz: len * 0.36, z: len * 0.1 }], { n: 6 }), foot);
}

interface Hare { back: string; flank: string; belly: string; tip: string; paw: string }
const HP: BeastPlan = { k: 'beast', hips: [0.36, -0.15], spine: [0.34, 0.0], neck: [0.37, 0.16], head: [0.49, 0.24], hind: { x: 0.085, z: -0.15, a: 0.15, b: 0.16, c: 0.12, ball: 0.02, lean: 0.9 }, fore: { x: 0.055, z: 0.13, a: 0.12, b: 0.13, c: 0.06, ball: 0.02, lean: 0.1 } };
const hare = (c: Hare): CharacterDefinition => ({
  ...CALM, rig: planSpec(HP, [{ name: 'jaw', parent: 'head', pos: [0, 0.46, 0.3], drive: { k: 'jaw' } }, ...([[-1, 'R'], [1, 'L']] as const).map(([d, n]): ExtraBone => ({ name: `ear${n}`, parent: 'head', pos: [d * 0.045, 0.6, 0.2], drive: { k: 'ear', side: d, back: 0.9 } })), { name: 'scut', parent: 'hips', pos: [0, 0.42, -0.3], drive: { k: 'twitch', amount: 0.4, rate: 3 } }]),
  anim: hareAnims({ k: 0.42, crouch: 0.3, thick: 0.12, tall: 0.34 }), height: 0.78, radius: 0.3, muzzle: { bone: 'head', at: [0, 0, 0.1] },
  build(b) {
    const hide = hideWeights(b, [['hips', -0.14], ['spine', 0.02], ['chest', 0.18]]), fur: Paint = { v: 0.1, top: 0.16, c: (f) => (f.ny > 0.45 ? c.back : f.ny < -0.45 ? c.belly : c.flank) }, paw: Paint = { c: c.paw, v: 0.08 };
    b.part('root', trunk([{ z: -0.31, y: 0.37, w: 0.05, h: 0.06 }, { z: -0.24, y: 0.37, w: 0.12, h: 0.14 }, { z: -0.1, y: 0.37, w: 0.138, h: 0.155 }, { z: 0.06, y: 0.35, w: 0.11, h: 0.12 }, { z: 0.17, y: 0.38, w: 0.085, h: 0.105 }, { z: 0.23, y: 0.44, w: 0.06, h: 0.08 }], 9), fur, hide); b.part('head', trunk([{ z: -0.05, y: 0.02, w: 0.05, h: 0.055 }, { z: 0.02, y: 0.03, w: 0.078, h: 0.082 }, { z: 0.1, y: 0.01, w: 0.062, h: 0.062 }, { z: 0.155, y: -0.005, w: 0.034, h: 0.034 }], 8), fur); b.part('head', xf(block(0.026, 0.018, 0.02), { p: [0, 0.012, 0.166] }), { c: '#5a3436', line: 0 }); b.part('jaw', trunk([{ z: -0.02, y: -0.005, w: 0.034, h: 0.02 }, { z: 0.07, y: 0.0, w: 0.022, h: 0.016 }], 6), { c: c.belly }); eye(b, 0.07, 0.045, 0.045, 0.024);
    b.sides((s, n) => { const e = ear(0.1, 0.27, true), t = { r: [-0.24, s * 0.4, -s * 0.16] as V3 }; b.part(`ear${n}`, xf(e.outer, t), { v: 0.08, top: 0.1, c: (f) => (f.y > 0.22 ? c.tip : c.flank) }); b.part(`ear${n}`, xf(e.inner, t), { c: '#c98f86', line: 0, v: 0.05 }); twig(b, n, false, HP.hind, 0.055, fur, paw, 0.17); twig(b, n, true, HP.fore, 0.032, fur, paw, 0.075); }); b.part('scut', lump(3, 0.055, [0.9, 1.15, 0.8], [0, 0.02, -0.02]), { c: '#fbf6ea', v: 0.04 }); b.part('head', tufts([[[0.045, -0.005, 0.0], [0.1, -0.05, -0.06], 0.026], [[-0.045, -0.005, 0.0], [-0.1, -0.05, -0.06], 0.026]]), { c: c.belly, v: 0.06 });
  },
});
export const critterHare = hare({ back: '#8a6848', flank: '#a8845c', belly: '#e6d6b4', tip: '#3a2c26', paw: '#c9a87c' }), critterHareSnow = hare({ back: '#eef2f2', flank: '#dbe3e6', belly: '#f8faf8', tip: '#4a4650', paw: '#e8ecec' });

interface Fox { back: string; flank: string; belly: string; sock: string; tip: string; ears: number; brush: number }
const FP: BeastPlan = { k: 'beast', hips: [0.52, -0.24], spine: [0.53, -0.02], neck: [0.56, 0.24], head: [0.68, 0.4], hind: { x: 0.075, z: -0.26, a: 0.17, b: 0.17, c: 0.13, ball: 0.03, lean: 0.36 }, fore: { x: 0.07, z: 0.19, a: 0.14, b: 0.2, c: 0.09, ball: 0.03, lean: 0.16 } };
const fox = (c: Fox): CharacterDefinition => ({
  ...CALM, rig: planSpec(FP, [{ name: 'jaw', parent: 'head', pos: [0, 0.65, 0.44], drive: { k: 'jaw' } }, ...([[-1, 'R'], [1, 'L']] as const).map(([d, n]): ExtraBone => ({ name: `ear${n}`, parent: 'head', pos: [d * 0.06, 0.77, 0.39], drive: { k: 'ear', side: d, back: 0.7 } })), { name: 'tail0', parent: 'hips', pos: [0, 0.55, -0.37], drive: { k: 'cloth', stiff: 50, lift: 0.1, back: 0.86, min: 0.4, max: 1.5, flutter: 0.6, wag: 0.12 } }, { name: 'tail1', parent: 'tail0', pos: [0, 0.35, -0.37], drive: { k: 'cloth', stiff: 34, lift: 0.0, back: 0.24, min: -0.4, max: 0.8, flutter: 1, wag: 0.2 } }]),
  anim: wolfAnims({ k: 0.6, crouch: 0.13, thick: 0.09, tall: 0.5 }), height: 0.98, radius: 0.36, muzzle: { bone: 'head', at: [0, 0, 0.16] },
  build(b) {
    const hide = hideWeights(b, [['hips', -0.2], ['spine', 0.04], ['spine', 0.14], ['chest', 0.3]]), fur: Paint = { v: 0.1, top: 0.16, c: (f) => (f.ny > 0.42 ? c.back : f.ny < -0.45 ? c.belly : c.flank) }, sock: Paint = { c: c.sock, v: 0.08, top: 0.16 };
    b.part('root', trunk([{ z: -0.38, y: 0.54, w: 0.04, h: 0.05 }, { z: -0.31, y: 0.53, w: 0.085, h: 0.095 }, { z: -0.12, y: 0.54, w: 0.082, h: 0.09 }, { z: 0.08, y: 0.52, w: 0.1, h: 0.125 }, { z: 0.22, y: 0.55, w: 0.092, h: 0.12, lean: -0.3 }, { z: 0.33, y: 0.62, w: 0.07, h: 0.09, lean: -0.5 }, { z: 0.4, y: 0.67, w: 0.055, h: 0.065, lean: -0.3 }], 9), fur, hide); b.part('chest', tufts([[[0, -0.02, 0.1], [0, -0.16, 0.05], 0.05], [[0.045, 0, 0.09], [0.06, -0.12, 0.02], 0.04], [[-0.045, 0, 0.09], [-0.06, -0.12, 0.02], 0.04]]), { c: c.belly, v: 0.06 });
    // A wedge with opinions: broad across the cheeks, nothing at the nose.
    b.part('head', trunk([{ z: -0.05, y: 0.015, w: 0.06, h: 0.06 }, { z: 0.01, y: 0.02, w: 0.1, h: 0.08 }, { z: 0.07, y: 0.008, w: 0.075, h: 0.06 }, { z: 0.16, y: -0.012, w: 0.036, h: 0.032 }, { z: 0.235, y: -0.018, w: 0.02, h: 0.02 }], 9), { v: 0.07, top: 0.16, c: (f: Facet) => (f.ny < 0.05 || Math.abs(f.nx) > 0.72 ? c.belly : c.back) }); b.part('head', xf(block(0.026, 0.022, 0.024, { bev: 0.006 }), { p: [0, -0.008, 0.238] }), { c: '#1c1519', line: 0, top: 0.5 }); b.part('head', tufts([[[0.08, 0.0, 0.02], [0.15, -0.03, -0.05], 0.036], [[-0.08, 0.0, 0.02], [-0.15, -0.03, -0.05], 0.036]]), { c: c.belly, v: 0.06 }); eye(b, 0.052, 0.038, 0.085, 0.017, { c: '#e0a13a', v: 0, top: 0.4, line: 0.4 }); b.part('jaw', trunk([{ z: -0.02, y: 0.0, w: 0.04, h: 0.018 }, { z: 0.15, y: 0.002, w: 0.016, h: 0.012 }], 6), { c: c.belly });
    b.sides((s, n) => { const e = ear(0.11 * c.ears ** 0.5, 0.17 * c.ears, true), t = { r: [-0.12, s * 0.35, -s * 0.26] as V3 }; b.part(`ear${n}`, xf(e.outer, t), { v: 0.07, c: (f) => (f.nz < -0.2 && f.y > 0.05 ? c.sock : c.flank) }); b.part(`ear${n}`, xf(e.inner, t), { c: '#3a2a2c', line: 0, v: 0.05 }); twig(b, n, false, FP.hind, 0.05, fur, sock, 0.11); twig(b, n, true, FP.fore, 0.038, fur, sock, 0.1); });
    const q = c.brush; b.part('tail0', loft([{ y: -0.24, r: 0.088 * q }, { y: -0.12, r: 0.072 * q }, { y: 0.02, r: 0.03 }], { n: 7 }), fur); b.part('tail1', loft([{ y: -0.34, r: 0.006 }, { y: -0.24, r: 0.05 * q }, { y: -0.1, r: 0.092 * q }, { y: 0.03, r: 0.084 * q }], { n: 7 }), { v: 0.08, top: 0.1, c: (f) => (f.y < -0.17 ? c.tip : c.flank) });
  },
});
export const critterFox = fox({ back: '#b85a28', flank: '#d9783a', belly: '#f2e6cc', sock: '#33262a', tip: '#f8f0dc', ears: 1, brush: 1 }), critterFoxSand = fox({ back: '#cfa468', flank: '#e6c48c', belly: '#faf0d8', sock: '#c08f5a', tip: '#4a3630', ears: 1.75, brush: 0.8 }), critterFoxSnow = fox({ back: '#e6edf0', flank: '#f4f8f8', belly: '#ffffff', sock: '#c3ced6', tip: '#ffffff', ears: 0.72, brush: 1.25 });

interface Skink { back: string; side: string; belly: string; mark: string; glow?: number; crest?: string }
const D = 0.1, LP: BeastPlan = { k: 'beast', hips: [D + 0.13, -0.2], spine: [D + 0.135, 0.0], neck: [D + 0.14, 0.18], head: [D + 0.16, 0.27], hind: { x: 0.08, z: -0.18, a: 0.1, b: 0.1, c: 0.045, ball: 0.02, lean: 0.4, splay: 0.8, out: 0.09 }, fore: { x: 0.08, z: 0.13, a: 0.095, b: 0.1, c: 0.045, ball: 0.02, lean: 0.2, splay: 0.8, out: 0.08 } };
const skink = (c: Skink): CharacterDefinition => ({
  ...CALM, rig: planSpec(LP, [{ name: 'jaw', parent: 'head', pos: [0, D + 0.15, 0.28], drive: { k: 'jaw' } }, ...[0, 1, 2, 3].map((i): ExtraBone => ({ name: `tail${i}`, parent: i ? `tail${i - 1}` : 'hips', pos: [0, D + 0.13 - i * 0.012, -0.32 - i * 0.15], drive: { k: 'whip', amount: 0.42 + i * 0.07, rate: 2.6, lag: i * 0.6 } }))]),
  anim: lowAnims({ k: 0.3, crouch: 0.32, thick: 0.13, tall: 0.2 }, { quick: true }), height: 0.32, radius: 0.32, muzzle: { bone: 'head', at: [0, 0, 0.15] },
  build(b) {
    const hide = hideWeights(b, [['hips', -0.16], ['spine', 0.0], ['spine', 0.1], ['chest', 0.21]]), skin: Paint = { v: 0.1, top: 0.24, c: (f) => (f.ny < -0.4 ? c.belly : f.ny > 0.55 ? (f.g % 11 < 6 ? c.back : c.mark) : f.g % 4 === 0 ? c.mark : c.side), glow: (f) => (f.g % 4 === 0 && f.ny <= 0.55 && f.ny >= -0.4 ? c.glow ?? 0 : 0) }, toe: Paint = { c: c.back, v: 0.08 };
    b.part('root', trunk([{ z: -0.34, y: D + 0.13, w: 0.045, h: 0.042 }, { z: -0.22, y: D + 0.13, w: 0.085, h: 0.07 }, { z: 0.0, y: D + 0.135, w: 0.105, h: 0.08 }, { z: 0.14, y: D + 0.14, w: 0.085, h: 0.07 }, { z: 0.24, y: D + 0.15, w: 0.062, h: 0.056 }], 9), skin, hide); b.part('head', trunk([{ z: -0.04, y: 0.0, w: 0.06, h: 0.05 }, { z: 0.03, y: 0.008, w: 0.085, h: 0.056 }, { z: 0.11, y: 0.0, w: 0.06, h: 0.036 }, { z: 0.17, y: -0.006, w: 0.03, h: 0.02 }], 8), skin); b.part('jaw', trunk([{ z: -0.03, y: -0.018, w: 0.062, h: 0.022 }, { z: 0.08, y: -0.014, w: 0.052, h: 0.018 }, { z: 0.145, y: -0.008, w: 0.024, h: 0.012 }], 7), { c: c.belly, v: 0.06 }); eye(b, 0.07, 0.036, 0.055, 0.021, { c: '#e8b83a', v: 0, top: 0.4, line: 0.5 });
    if (c.crest) { b.part('root', join(...[0, 1, 2, 3, 4, 5].map((i) => horn([[0, D + 0.19 + (i < 1 ? -0.01 : 0), 0.18 - i * 0.075], [0, D + 0.25, 0.155 - i * 0.075], [0, D + 0.29 - i * 0.008, 0.11 - i * 0.075]], 0.024, 4))), { c: c.crest, v: 0.1, glow: (c.glow ?? 0) * 0.8 }, hide); }
    for (let i = 0; i < 4; i++) { const w = (t: number): number => 0.008 + 0.042 * t; b.part(`tail${i}`, trunk([{ z: -0.17, y: 0, w: w(1 - (i + 1) / 4), h: w(1 - (i + 1) / 4) }, { z: 0.02, y: 0, w: w(1 - i / 4), h: w(1 - i / 4) * 0.95 }], 7), { ...skin, c: (f) => (f.ny < -0.4 ? c.belly : i % 2 ? c.mark : c.side) }); }
    b.sides((_s, n) => { twig(b, n, false, LP.hind, 0.032, skin, toe, 0.09); twig(b, n, true, LP.fore, 0.028, skin, toe, 0.08); });
  },
});
export const critterLizard = skink({ back: '#a8763c', side: '#c9985a', belly: '#f0dfb4', mark: '#4f8f8a' }), critterNewt = skink({ back: '#2c2630', side: '#443a48', belly: '#ff9a3c', mark: '#ff8a1e', glow: 0.7, crest: '#ff6a1e' }), critterIguana = skink({ back: '#3f7a4a', side: '#6fae5c', belly: '#dfe6a4', mark: '#2f6a6a', crest: '#d9552f' });

const CP = crabPlan(0.36, { x: 0.13, y: 0.22, z: 0.15, a: 0.15, b: 0.15, at: [0.2, 0.17, 0.32] }, 0.24), RED: Shell = { top: '#c9502f', side: '#de7c46', under: '#f0d6a6', tip: '#4a2a2c', spot: '#f2c27a' };
export const critterCrab: CharacterDefinition = {
  ...CALM, rig: planSpec(CP, [...pinchers(CP, 0.2, 0.27), ...stalks(CP, 0.055, 0.06, 0.02)]), anim: pincerAnims(0.34, { big: -1, down: 0.4, claws: 0.12, small: true }), height: 0.5, radius: 0.34, muzzle: { bone: 'head', at: [0, 0, 0.1] },
  build(b) {
    const shell: Paint = { v: 0.1, top: 0.26, c: (f) => (f.ny < -0.3 ? RED.under : f.g % 7 === 0 ? RED.spot : f.ny > 0.4 ? RED.top : RED.side) }; b.part('hips', loft([{ y: -0.09, rx: 0.13, rz: 0.1 }, { y: -0.02, rx: 0.25, rz: 0.18 }, { y: 0.04, rx: 0.255, rz: 0.185, z: 0.005 }, { y: 0.11, rx: 0.18, rz: 0.13, z: -0.01 }, { y: 0.14, rx: 0.08, rz: 0.06, z: -0.02 }], { n: 11 }), shell); b.part('hips', join(...[-1, 1].flatMap((s) => [0, 1].map((i) => horn([[s * (0.21 + i * 0.03), 0.03, 0.1 - i * 0.09], [s * (0.27 + i * 0.03), 0.045, 0.12 - i * 0.1], [s * (0.31 + i * 0.03), 0.05, 0.14 - i * 0.11]], 0.022, 4)))), { c: RED.tip, v: 0.08 });
    legs(b, CP, RED, 0.36); arms(b, CP.claw!.a, CP.claw!.b, 0.34, RED); pincer(b, 'R', 0.2, RED); pincer(b, 'L', 0.27, RED); eyeballs(b, 0.1, 0.03, RED.side, '#1c1519');
  },
};

interface Bird { back: string; belly: string; wing: string; tip: string; beak: string; leg: string; hood?: string }
const BIRD: RigSpec = {
  hipY: 0.3, hipW: 0.055, thigh: 0.09, shin: 0.12, ankle: 0.04, toe: 0.07, heel: 0.04, spineY: 0.32, chestY: 0.37, neckY: 0.44, neckZ: 0.14, shoulderX: 0.1, shoulderY: 0.42, upperArm: 0.05, foreArm: 0.05,
  extras: [{ name: 'jaw', parent: 'head', pos: [0, 0.6, 0.24], drive: { k: 'jaw' } }, ...([[-1, 'R'], [1, 'L']] as const).map(([d, n]): ExtraBone => ({ name: `wing${n}`, parent: 'chest', pos: [d * 0.1, 0.44, 0.08], drive: { k: 'curl', rest: 0, strike: -1.1, dead: -0.4, sway: 0.02 } }))],
};
const bird = (c: Bird): CharacterDefinition => ({
  ...CALM, rig: BIRD, anim: birdAnims(BIRD), height: 0.74, radius: 0.3, muzzle: { bone: 'head', at: [0, 0, 0.1] },
  build(b) {
    const body: Paint = { v: 0.07, top: 0.12, c: (f) => (f.nz > 0.1 && f.ny > -0.4 ? c.back : c.belly) }; b.part('chest', xf(loft([{ y: -0.32, rx: 0.02, rz: 0.03, z: -0.05 }, { y: -0.18, rx: 0.085, rz: 0.085, z: -0.015 }, { y: 0.0, rx: 0.118, rz: 0.118 }, { y: 0.12, rx: 0.09, rz: 0.1 }, { y: 0.19, rx: 0.04, rz: 0.05 }], { n: 9 }), { r: [Math.PI / 2 - 0.12, 0, 0], p: [0, 0.02, 0.0] }), { ...body, c: (f) => (f.ny > 0.3 ? c.back : c.belly) }); b.part('chest', join(...[-0.3, 0, 0.3].map((a) => xf(loft([{ y: 0, rx: 0.022, rz: 0.008 }, { y: 0.15, rx: 0.034, rz: 0.008 }, { y: 0.2, rx: 0.012, rz: 0.006 }], { n: 4 }), { r: [-1.5, 0, a], p: [a * 0.05, 0.05, -0.26] }))), { c: c.tip, v: 0.08 });
    b.part('head', loft([{ y: -0.05, rx: 0.075, rz: 0.08, z: -0.03 }, { y: 0.06, rx: 0.052, rz: 0.055 }, { y: 0.15, rx: 0.06, rz: 0.066, z: 0.02 }, { y: 0.21, rx: 0.052, rz: 0.06, z: 0.03 }, { y: 0.245, rx: 0.02, rz: 0.026, z: 0.025 }], { n: 8 }), { v: 0.05, top: 0.1, c: (f) => (c.hood && f.y > 0.09 ? c.hood : c.belly) }); eye(b, 0.052, 0.175, 0.058, 0.014); b.part('head', tube([[0, 0.17, 0.07], [0, 0.17, 0.13], [0, 0.155, 0.18], [0, 0.135, 0.19]], [0.028, 0.02, 0.014, 0.002], 5), { c: c.beak, v: 0.05 }); b.part('jaw', horn([[0, 0.0, -0.02], [0, -0.004, 0.03], [0, -0.012, 0.075]], 0.016, 4), { c: c.beak });
    b.sides((s, n) => {
      b.part(`wing${n}`, b.mir(s, xf(loft([{ y: -0.42, rx: 0.006, rz: 0.012, z: 0.03 }, { y: -0.3, rx: 0.016, rz: 0.05, z: 0.01 }, { y: -0.12, rx: 0.026, rz: 0.088 }, { y: 0.02, rx: 0.026, rz: 0.075 }, { y: 0.08, rx: 0.012, rz: 0.04 }], { n: 7 }), { r: [1.42, 0, 0.06], p: [0.02, 0.0, 0.0] })), { v: 0.07, top: 0.14, c: (f) => (f.z < -0.24 ? c.tip : c.wing) });
      b.part(`leg${n}`, loft([{ y: -0.09, r: 0.014 }, { y: -0.03, r: 0.034 }, { y: 0.02, r: 0.03 }], { n: 5 }), { c: c.belly }); b.part(`shin${n}`, tube([[0, 0.01, 0], [0, -0.12, 0]], [0.012, 0.011], 4), { c: c.leg }); b.part(`foot${n}`, join(tube([[0, 0.0, 0], [0, -0.034, 0.01]], [0.012, 0.012], 4), ...[-0.5, 0, 0.5].map((a) => tube([[0, -0.03, 0], [Math.sin(a) * 0.075, -0.035, Math.cos(a) * 0.075]], [0.012, 0.005], 4))), { c: c.leg });
    });
  },
});
export const critterGull = bird({ back: '#9fb0bf', belly: '#f7f6ee', wing: '#8d9fb0', tip: '#2c2a33', beak: '#e6a52e', leg: '#d98a3a' }), critterCrow = bird({ back: '#2e2c3a', belly: '#3a3746', wing: '#24222e', tip: '#17151f', beak: '#4a4650', leg: '#33303a' }), critterFinch = bird({ back: '#3f8f8a', belly: '#f0d060', wing: '#2f6f8a', tip: '#c9402f', beak: '#4a3630', leg: '#7a5236', hood: '#c9402f' });
