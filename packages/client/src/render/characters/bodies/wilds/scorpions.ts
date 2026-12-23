import { mulberry32 } from '@frontier/shared';
import { block, join, loft, rock, tube, xf, type Facet, type Paint } from '../../../materials/geo/index.ts';
import type { Body, CharacterDefinition } from '../../body.ts';
import { gougeAnims } from '../../clips/monsters/gouge.ts';
import { pincerAnims } from '../../clips/monsters/pincer.ts';
import { horn } from '../../parts.ts';
import { planSpec, type CrawlerPlan } from '../../plans.ts';
import type { ExtraBone } from '../../rig.ts';
import { trunk } from '../beast-kit.ts';
import { ring } from '../giants/kit.ts';

/** What lives under the Sunscar, on top of what is buried there. */

interface Shell { top: string; side: string; under: string; tip: string; joint: string }
const legs = (b: Body, p: CrawlerPlan, c: Shell, w: number): void => p.legs.forEach((l, j) => {
  for (const n of ['R', 'L'] as const) {
    const at = (i: number) => `l${j}${n}${i}`, coat: Paint = { c: (f) => (f.y < -l.a * 0.85 ? c.joint : f.nz > 0.2 ? c.side : c.top), v: 0.1, top: 0.24 };
    b.part(at(0), loft([{ y: -l.a - 0.03 * w, r: 0.045 * w }, { y: -l.a * 0.8, rx: 0.06 * w, rz: 0.08 * w }, { y: -l.a * 0.3, rx: 0.064 * w, rz: 0.09 * w }, { y: 0.02, r: 0.045 * w }], { n: 6 }), coat); b.part(at(1), loft([{ y: -l.b - 0.02 * w, r: 0.03 * w }, { y: -l.b * 0.6, rx: 0.045 * w, rz: 0.058 * w }, { y: 0.04 * w, r: 0.045 * w }], { n: 6 }), { ...coat, c: (f) => (f.nz > 0.2 ? c.side : c.top) }); b.part(at(2), loft([{ y: -l.c, r: 0.004 }, { y: -l.c * 0.55, r: 0.026 * w }, { y: 0.02 * w, r: 0.034 * w }], { n: 5 }), { c: (f) => (f.y < -l.c * 0.4 ? c.tip : c.side), v: 0.1, top: 0.2 });
  }
});
const TAIL = [{ rest: 0.95, strike: 1.42 }, { rest: 0.62, strike: 0.6 }, { rest: 0.6, strike: 0.32 }, { rest: 0.56, strike: 0.2 }, { rest: 0.5, strike: 0.42 }, { rest: 0.4, strike: 0.6 }];
const scorpionPlan = (k: number): CrawlerPlan => { const y = 0.62 * k; return {
  k: 'crawler', body: [y, 0.05 * k], abdomen: [y, -0.22 * k], head: [y + 0.04 * k, 0.4 * k], claw: { x: 0.24 * k, y: y, z: 0.42 * k, a: 0.42 * k, b: 0.42 * k, at: [0.5 * k, 0.62 * k, 0.92 * k] },
  legs: [{ x: 0.26 * k, y, z: 0.3 * k, yaw: 0.8, reach: 0.78 * k, a: 0.42 * k, b: 0.38 * k, c: 0.36 * k }, { x: 0.28 * k, y, z: 0.14 * k, yaw: 1.3, reach: 0.82 * k, a: 0.44 * k, b: 0.4 * k, c: 0.38 * k }, { x: 0.28 * k, y, z: -0.03 * k, yaw: 1.8, reach: 0.84 * k, a: 0.45 * k, b: 0.4 * k, c: 0.38 * k }, { x: 0.25 * k, y, z: -0.2 * k, yaw: 2.35, reach: 0.9 * k, a: 0.47 * k, b: 0.42 * k, c: 0.4 * k }],
}; };
const bones = (k: number, p: CrawlerPlan): readonly ExtraBone[] => { const [y, z] = p.abdomen, c = p.claw!, hy = c.y - c.a - c.b; return [
  ...TAIL.map((t, i): ExtraBone => ({ name: `tail${i}`, parent: i ? `tail${i - 1}` : 'spine', pos: [0, y + 0.05 * k, z - 0.66 * k - i * 0.27 * k], drive: { k: 'curl', rest: t.rest, strike: t.strike, dead: i === 0 ? -0.16 : i % 2 ? 0.1 : -0.04, sway: 0.05 } })),
  { name: 'pinchR', parent: 'handR', pos: [-c.x, hy + 0.05 * k, c.z + 0.26 * k], drive: { k: 'jaw' } }, { name: 'pinchL', parent: 'handL', pos: [c.x, hy + 0.05 * k, c.z + 0.26 * k], drive: { k: 'jaw' } },
]; };
function scorpionBody(b: Body, p: CrawlerPlan, k: number, c: Shell): void {
  const shell: Paint = { v: 0.12, top: 0.26, c: (f: Facet) => (f.ny > 0.35 ? c.top : f.ny < -0.35 ? c.under : c.side) }, tip: Paint = { c: c.tip, v: 0.08, top: 0.2 };
  legs(b, p, c, k); b.part('hips', trunk([{ z: -0.32 * k, y: 0, w: 0.24 * k, h: 0.13 * k }, { z: 0.02 * k, y: 0.03 * k, w: 0.3 * k, h: 0.17 * k }, { z: 0.26 * k, y: 0.02 * k, w: 0.27 * k, h: 0.15 * k }, { z: 0.42 * k, y: 0, w: 0.2 * k, h: 0.1 * k }], 10), shell);
  // Overlapping plates to the root of the tail.
  for (let i = 0; i < 5; i++) { const t = i / 5, w = (0.3 - t * 0.12) * k, h = (0.165 - t * 0.05) * k; b.part('spine', trunk([{ z: (-0.02 - (i + 1) * 0.135) * k, y: 0.0, w: w * 0.84, h: h * 0.9 }, { z: (-0.04 - i * 0.135) * k, y: 0.012 * k, w, h: h * 1.06 }, { z: (0.03 - i * 0.135) * k, y: 0.01 * k, w: w * 0.94, h }], 10), shell); }
  b.part('head', join(...[-1, 1].map((s) => xf(block(0.1 * k, 0.12 * k, 0.16 * k, { bev: 0.025 * k, tx: 0.7 }), { p: [s * 0.065 * k, -0.02 * k, 0.05 * k], r: [0.3, s * 0.15, 0] }))), shell); b.part('head', join(...[-1, 1].map((s) => horn([[s * 0.05 * k, -0.06 * k, 0.1 * k], [s * 0.06 * k, -0.12 * k, 0.17 * k], [s * 0.02 * k, -0.18 * k, 0.17 * k]], 0.028 * k, 4))), tip); b.part('hips', join(...[-1, 1].flatMap((s) => [[0.05, 0.19, 0.2, 0.026], [0.15, 0.14, 0.32, 0.016], [0.18, 0.12, 0.28, 0.014]].map(([x, y, z, r]) => xf(rock(mulberry32(3), r! * k, { detail: 0, cuts: 0, rough: 0 }), { p: [s * x! * k, y! * k, z! * k] })))), { c: '#ff5a3a', glow: 0.85, line: 0, v: 0 });
  TAIL.forEach((_, i) => { const q = (0.1 - i * 0.006) * k, L = 0.27 * k; if (i < TAIL.length - 1) { b.part(`tail${i}`, trunk([{ z: -L - 0.01 * k, y: 0, w: q * 0.72, h: q * 0.72 }, { z: -L * 0.62, y: 0, w: q * 1.12, h: q * 1.12 }, { z: -L * 0.2, y: 0, w: q * 1.05, h: q * 1.05 }, { z: 0.03 * k, y: 0, w: q * 0.7, h: q * 0.7 }], 8), shell); b.part(`tail${i}`, join(...[-1, 1].map((s) => horn([[s * q * 0.5, q * 0.8, -L * 0.6], [s * q * 0.6, q * 1.3, -L * 0.7], [s * q * 0.6, q * 1.5, -L * 0.95]], 0.022 * k, 4))), tip); } });
  const last = `tail${TAIL.length - 1}`; b.part(last, xf(rock(mulberry32(5), 0.13 * k, { detail: 1, cuts: 0, rough: 0.03, squash: [0.85, 0.85, 1.2] }), { p: [0, 0, -0.11 * k] }), { v: 0.08, top: 0.2, c: (f) => (f.ny < -0.2 ? '#d9e06a' : c.side), glow: (f) => (f.ny < -0.2 ? 0.35 : 0) }); b.part(last, tube([[0, 0.01 * k, -0.22 * k], [0, 0.06 * k, -0.33 * k], [0, 0.15 * k, -0.4 * k], [0, 0.26 * k, -0.39 * k]], [0.05 * k, 0.036 * k, 0.022 * k, 0.001], 6), tip);
  b.sides((s, n) => {
    const { a, b: l } = p.claw!; b.part(`arm${n}`, loft([{ y: -a, r: 0.06 * k }, { y: -a * 0.6, r: 0.085 * k }, { y: 0, r: 0.065 * k }], { n: 7 }), shell); b.part(`fore${n}`, loft([{ y: -l, r: 0.062 * k }, { y: -l * 0.5, r: 0.1 * k }, { y: 0.02, r: 0.07 * k }], { n: 7 }), shell);
    b.part(`hand${n}`, trunk([{ z: -0.08 * k, y: 0, w: 0.07 * k, h: 0.07 * k }, { z: 0.08 * k, y: 0, w: 0.15 * k, h: 0.13 * k }, { z: 0.24 * k, y: -0.01 * k, w: 0.14 * k, h: 0.12 * k }], 9), shell); b.part(`hand${n}`, tube([[s * 0.05 * k, -0.04 * k, 0.22 * k], [s * 0.08 * k, -0.06 * k, 0.42 * k], [s * 0.03 * k, -0.04 * k, 0.58 * k], [-s * 0.02 * k, 0, 0.66 * k]], [0.075 * k, 0.055 * k, 0.034 * k, 0.003], 6), { ...shell, c: (f) => (f.z > 0.52 * k ? c.tip : c.side) }); b.part(`pinch${n}`, tube([[-s * 0.03 * k, 0, -0.03 * k], [-s * 0.07 * k, 0.03 * k, 0.16 * k], [-s * 0.04 * k, 0.01 * k, 0.32 * k], [0, -0.04 * k, 0.4 * k]], [0.07 * k, 0.055 * k, 0.032 * k, 0.003], 6), { ...shell, c: (f) => (f.z > 0.26 * k ? c.tip : c.top) });
  });
}
const S1 = scorpionPlan(1.1), S2 = scorpionPlan(2.1);
export const scorpion: CharacterDefinition = {
  rig: planSpec(S1, bones(1.1, S1)), anim: pincerAnims(0.9, { sting: true, down: 0.36, claws: 0.06, slow: 0.9 }), height: 1.35, radius: 0.85, rim: '#ffe0b0', rimStrength: 0.8, muzzle: { bone: 'tail5', at: [0, 0.2, -0.4] }, glows: [],
  build(b) { scorpionBody(b, S1, 1.1, { top: '#8f5f34', side: '#b9854c', under: '#e0bd84', tip: '#33211f', joint: '#6b4428' }); b.part('hips', join(...[-1, 0, 1].flatMap((i) => [-1, 1].map((s) => tube([[0, 0.222, 0.05 + i * 0.1], [s * 0.14, 0.2, i * 0.13], [s * 0.25, 0.12, i * 0.16]], [0.006, 0.013, 0.004], 4)))), { c: '#5b3a26', line: 0 }); },
};
/** It nested in a king. The gold came off on the way out, and stayed on. */
export const scorpionGiant: CharacterDefinition = {
  rig: planSpec(S2, bones(2.1, S2)), anim: pincerAnims(1.75, { sting: true, down: 0.7, claws: 0.18, slow: 1.25 }), height: 2.6, radius: 1.6, rim: '#cfe0ff', rimStrength: 0.9, muzzle: { bone: 'tail5', at: [0, 0.4, -0.8] }, glows: [],
  build(b) {
    const k = 2.1; scorpionBody(b, S2, k, { top: '#2e3040', side: '#454a62', under: '#7a6a72', tip: '#d9a03c', joint: '#8a6a34' }); const gold: Paint = { c: (f) => (f.g % 5 === 0 ? '#a87a2c' : '#e0ab45'), v: 0.1, top: 0.28 }, lapis: Paint = { c: '#3f7fd0', glow: 0.3, v: 0.08 };
    for (let i = 0; i < 5; i++) { const t = i / 5; b.part('spine', join(xf(block((0.3 - t * 0.12) * k, 0.03 * k, 0.07 * k, { bev: 0.01 * k }), { p: [0, (0.17 - t * 0.045) * k, (-0.06 - i * 0.135) * k], r: [0.06, 0, 0] })), gold); b.part('spine', xf(rock(mulberry32(i), 0.028 * k, { detail: 0, cuts: 0, squash: [1, 0.5, 1] }), { p: [0, (0.19 - t * 0.045) * k, (-0.06 - i * 0.135) * k] }), lapis); }
    // The mask went on over the eyes. He looks out through it, and so does somebody else.
    b.part('hips', xf(join(block(0.34 * k, 0.05 * k, 0.4 * k, { bev: 0.02 * k, tx: 0.8, tz: 0.8, n: 8 }), ...[-1, 1].map((s) => horn([[s * 0.1 * k, 0.02 * k, 0.1 * k], [s * 0.2 * k, 0.1 * k, 0.02 * k], [s * 0.24 * k, 0.12 * k, -0.14 * k]], 0.03 * k, 4))), { p: [0, 0.2 * k, 0.14 * k], r: [0.14, 0, 0] }), gold); b.part('hips', join(...[-1, 1].map((s) => tube([[s * 0.03 * k, 0.225 * k, 0.26 * k], [s * 0.08 * k, 0.235 * k, 0.24 * k], [s * 0.13 * k, 0.23 * k, 0.2 * k]], [0.006 * k, 0.016 * k, 0.004 * k], 4))), { c: '#1c1a24', line: 0, v: 0 }); b.part('hips', join(...[-2, -1, 0, 1, 2].map((i) => xf(block(0.012 * k, 0.012 * k, 0.12 * k), { p: [i * 0.04 * k, 0.235 * k, 0.04 * k] }))), lapis);
    [0, 2, 4].forEach((i) => b.part(`tail${i}`, xf(ring((0.115 - i * 0.006) * k, (0.115 - i * 0.006) * k, 0.02 * k, 9, 4), { p: [0, 0, -0.16 * k], r: [Math.PI / 2, 0, 0] }), gold)); b.sides((_s, n) => b.part(`fore${n}`, join(...[-0.12, -0.2].map((y) => ring(0.1 * k, 0.1 * k, 0.015 * k, 9, 4, [0, y * k, 0]))), gold));
  },
};

const BP: CrawlerPlan = { k: 'crawler', body: [0.62, 0], abdomen: [0.68, -0.1], head: [0.62, 0.42], legs: [{ x: 0.34, y: 0.5, z: 0.32, yaw: 0.7, reach: 0.62, a: 0.38, b: 0.34, c: 0.3 }, { x: 0.4, y: 0.5, z: 0.02, yaw: 1.5, reach: 0.68, a: 0.4, b: 0.36, c: 0.32 }, { x: 0.36, y: 0.5, z: -0.3, yaw: 2.4, reach: 0.72, a: 0.42, b: 0.38, c: 0.34 }] };
/** Grave beetle. Rolls things home. It is not particular whose they were, or whether they were finished. */
export const beetle: CharacterDefinition = {
  rig: planSpec(BP, [{ name: 'mand', parent: 'head', pos: [0, 0.54, 0.62], drive: { k: 'jaw' } }, { name: 'feelR', parent: 'head', pos: [-0.13, 0.68, 0.6], drive: { k: 'twitch', amount: 0.6, rate: 2.1 } }, { name: 'feelL', parent: 'head', pos: [0.13, 0.68, 0.6], drive: { k: 'twitch', amount: 0.6, rate: 2.6 } }, { name: 'charm', parent: 'head', pos: [0, 1.1, 1.02], drive: { k: 'hang', stiff: 26, swing: 0.2 } }]),
  anim: gougeAnims(0.9, { down: 1.24 }), height: 1.2, radius: 0.85, rim: '#bff2e6', rimStrength: 1, muzzle: { bone: 'head', at: [0, 0.2, 0.4] }, glows: [],
  build(b) {
    const c: Shell = { top: '#2a6a6c', side: '#234a5a', under: '#6a5648', tip: '#1d1a24', joint: '#7a5a34' }, wing: Paint = { v: 0.12, top: 0.34, c: (f) => (f.ny > 0.7 ? '#4fa896' : f.g % 9 === 0 ? '#6a4f8a' : f.ny > 0.2 ? '#2f7f7c' : '#27506a') }, gold: Paint = { c: '#d9a03c', v: 0.1, top: 0.28 }; legs(b, BP, c, 1.5);
    b.part('hips', trunk([{ z: -0.5, y: -0.06, w: 0.3, h: 0.16 }, { z: -0.1, y: -0.08, w: 0.44, h: 0.2 }, { z: 0.36, y: -0.04, w: 0.34, h: 0.18 }], 10), { c: c.under, v: 0.1 });
    // Wing cases, split down the back, each with its groove.
    for (const s of [-1, 1]) { const half = trunk([{ z: -0.82, y: 0.02, w: 0.1, h: 0.12 }, { z: -0.68, y: 0.06, w: 0.32, h: 0.26 }, { z: -0.34, y: 0.1, w: 0.46, h: 0.38 }, { z: 0.02, y: 0.08, w: 0.46, h: 0.37 }, { z: 0.22, y: 0.04, w: 0.38, h: 0.3 }], 14); b.part('spine', { ...half, p: half.p.map((v, i) => (i % 3 === 0 ? (v * s > 0 ? v + s * 0.012 : s * 0.012) : i % 3 === 1 ? Math.max(v, -0.1) : v)) }, wing); b.part('spine', join(...[0.15, 0.29].map((x) => tube([[s * x, 0.32 - x * 0.5, 0.2], [s * x * 1.15, 0.46 - x * 0.62, -0.2], [s * x * 0.85, 0.3 - x * 0.4, -0.66]], [0.006, 0.014, 0.005], 4))), { c: '#7fd6bf', line: 0, v: 0 }); }
    b.part('hips', trunk([{ z: 0.14, y: 0.06, w: 0.4, h: 0.3 }, { z: 0.32, y: 0.06, w: 0.38, h: 0.28 }, { z: 0.44, y: 0.03, w: 0.28, h: 0.21 }], 11), wing); b.part('hips', join(...[-1, 1].map((s) => horn([[s * 0.24, 0.26, 0.34], [s * 0.3, 0.42, 0.46], [s * 0.24, 0.54, 0.62]], 0.07, 6))), { c: c.tip, v: 0.08, top: 0.3 });
    b.part('head', trunk([{ z: -0.06, y: 0, w: 0.2, h: 0.17 }, { z: 0.1, y: 0, w: 0.22, h: 0.16 }, { z: 0.24, y: -0.03, w: 0.15, h: 0.1 }], 9), { c: c.side, v: 0.1, top: 0.3 }); b.part('head', tube([[0, 0.06, 0.2], [0, 0.22, 0.42], [0, 0.46, 0.56], [0, 0.72, 0.54]], [0.1, 0.08, 0.06, 0.03], 7), { c: (f) => (f.y > 0.56 ? '#d9a03c' : c.tip), v: 0.08, top: 0.3 }); b.part('head', join(tube([[0, 0.66, 0.54], [0.1, 0.82, 0.52], [0.13, 0.94, 0.46]], [0.034, 0.028, 0.003], 5), tube([[0, 0.66, 0.54], [-0.1, 0.82, 0.52], [-0.13, 0.94, 0.46]], [0.034, 0.028, 0.003], 5)), gold);
    for (const s of [-1, 1]) { b.part('head', xf(rock(mulberry32(3), 0.055, { detail: 1, cuts: 0, rough: 0 }), { p: [s * 0.18, 0.05, 0.14] }), { c: '#ffb84a', glow: 0.8, line: 0, v: 0 }); b.part('mand', tube([[s * 0.06, 0, -0.02], [s * 0.14, -0.02, 0.12], [s * 0.05, -0.03, 0.24]], [0.04, 0.034, 0.004], 5), { c: c.tip, v: 0.08, top: 0.3 }); const n = s < 0 ? 'R' : 'L'; b.part(`feel${n}`, join(tube([[0, 0, 0], [s * 0.12, 0.06, 0.14], [s * 0.2, 0.05, 0.24]], [0.014, 0.012, 0.01], 4), ...[0, 1, 2].map((i) => xf(block(0.05, 0.016, 0.07), { p: [s * (0.2 + i * 0.03), 0.05 + i * 0.02, 0.26 + i * 0.01], r: [0, s * 0.6, 0] }))), { c: c.joint, v: 0.08 }); }
    b.part('charm', join(tube([[0, 0.02, 0], [0, -0.1, 0]], [0.008, 0.008], 4), xf(ring(0.06, 0.06, 0.014, 8, 4), { p: [0, -0.16, 0], r: [1.57, 0, 0] })), gold);
  },
};
