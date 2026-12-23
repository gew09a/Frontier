import { mulberry32 } from '@frontier/shared';
import { PAL } from '../../../materials/palette.ts';
import { block, join, loft, rock, tube, xf, type Facet, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import type { Body, CharacterDefinition } from '../../body.ts';
import { pincerAnims } from '../../clips/monsters/pincer.ts';
import { horn } from '../../parts.ts';
import { planSpec, type CrawlerPlan } from '../../plans.ts';
import type { ExtraBone } from '../../rig.ts';
import { trunk } from '../beast-kit.ts';
import { lump, OLDWOOD, ROPE } from '../giants/kit.ts';

/** Crabs. A big one outgrows every shell there is, and then it finds a boat. */

export const crabPlan = (k: number, claw: NonNullable<CrawlerPlan['claw']>, y: number): CrawlerPlan => ({
  k: 'crawler', body: [y, 0], abdomen: [y, -0.2 * k], head: [y + 0.06 * k, 0.5 * k], claw,
  legs: [
    { x: 0.5 * k, y: y + 0.02, z: 0.3 * k, yaw: 0.95, reach: 0.78 * k, a: 0.5 * k, b: 0.42 * k, c: 0.42 * k },
    { x: 0.55 * k, y: y + 0.02, z: 0.08 * k, yaw: 1.4, reach: 0.84 * k, a: 0.52 * k, b: 0.45 * k, c: 0.45 * k },
    { x: 0.52 * k, y: y + 0.02, z: -0.16 * k, yaw: 1.85, reach: 0.82 * k, a: 0.52 * k, b: 0.44 * k, c: 0.45 * k },
    { x: 0.42 * k, y: y + 0.02, z: -0.38 * k, yaw: 2.4, reach: 0.74 * k, a: 0.46 * k, b: 0.4 * k, c: 0.42 * k },
  ],
});

export interface Shell { top: string; side: string; under: string; tip: string; spot: string }
export function legs(b: Body, p: CrawlerPlan, c: Shell, w: number): void {
  p.legs.forEach((l, j) => {
    for (const n of ['R', 'L'] as const) {
      const at = (i: number) => `l${j}${n}${i}`, coat: Paint = { c: (f) => (f.y < -l.a * 0.85 ? c.tip : f.nz > 0.2 ? c.side : c.top), v: 0.1, top: 0.24 };
      b.part(at(0), loft([{ y: -l.a - 0.03 * w, rx: 0.05 * w, rz: 0.06 * w }, { y: -l.a * 0.8, rx: 0.075 * w, rz: 0.105 * w }, { y: -l.a * 0.3, rx: 0.08 * w, rz: 0.12 * w }, { y: 0.02, rx: 0.05 * w, rz: 0.07 * w }], { n: 6 }), coat);
      b.part(at(1), loft([{ y: -l.b - 0.02 * w, rx: 0.036 * w, rz: 0.046 * w }, { y: -l.b * 0.6, rx: 0.056 * w, rz: 0.08 * w }, { y: 0.04 * w, rx: 0.056 * w, rz: 0.072 * w }], { n: 6 }), { ...coat, c: (f) => (f.nz > 0.2 ? c.side : c.top) });
      b.part(at(2), loft([{ y: -l.c, r: 0.004 }, { y: -l.c * 0.55, rx: 0.03 * w, rz: 0.042 * w }, { y: 0.02 * w, rx: 0.042 * w, rz: 0.055 * w }], { n: 5 }), { c: (f) => (f.y < -l.c * 0.4 ? c.tip : c.side), v: 0.1, top: 0.2 });
    }
  });
}
/** Claw hanging from the wrist and pointing ahead: a fixed finger, and a hinged one on the `pinch` bone. */
export function pincer(b: Body, n: 'R' | 'L', k: number, c: Shell): void {
  const s = n === 'R' ? -1 : 1, shell: Paint = { c: (f) => (f.ny > 0.35 ? c.top : f.ny < -0.4 ? c.under : c.side), v: 0.12, top: 0.26 }, tooth: Paint = { c: PAL.creamShade, v: 0.08, top: 0.2, line: 0.6 };
  b.part(`hand${n}`, trunk([{ z: -0.12 * k, y: 0, w: 0.1 * k, h: 0.1 * k }, { z: 0.06 * k, y: 0.01 * k, w: 0.2 * k, h: 0.25 * k }, { z: 0.3 * k, y: 0.0, w: 0.22 * k, h: 0.29 * k }, { z: 0.5 * k, y: -0.03 * k, w: 0.16 * k, h: 0.2 * k }], 9), shell);
  // Lower finger is part of the hand.
  b.part(`hand${n}`, tube([[0, -0.1 * k, 0.44 * k], [s * 0.02 * k, -0.18 * k, 0.68 * k], [0, -0.12 * k, 0.92 * k], [-s * 0.03 * k, 0.0, 1.06 * k]], [0.12 * k, 0.1 * k, 0.065 * k, 0.01], 6), { ...shell, c: (f) => (f.z > 0.86 * k ? c.tip : c.side) });
  b.part(`pinch${n}`, tube([[0, 0.02 * k, -0.04 * k], [s * 0.02 * k, 0.08 * k, 0.2 * k], [0, 0.03 * k, 0.46 * k], [-s * 0.03 * k, -0.1 * k, 0.6 * k]], [0.115 * k, 0.11 * k, 0.07 * k, 0.01], 6), { ...shell, c: (f) => (f.z > 0.4 * k ? c.tip : c.top) });
  b.part(`hand${n}`, join(...[0.6, 0.72, 0.84].map((z, i) => lump(i, 0.034 * k, [1, 1, 1], [0, (-0.1 + i * 0.025) * k, z * k]))), tooth); b.part(`pinch${n}`, join(...[0.14, 0.27, 0.4].map((z, i) => lump(i, 0.032 * k, [1, 1, 1], [0, (-0.03 - i * 0.015) * k, z * k]))), tooth);
  b.part(`hand${n}`, join(...[[0.14, 0.24], [0.3, 0.29], [0.44, 0.2]].map(([z, y]) => horn([[s * 0.04 * k, y! * k * 0.9, z! * k], [s * 0.06 * k, y! * k * 1.18, z! * k * 0.98], [s * 0.07 * k, y! * k * 1.38, z! * k * 0.9]], 0.045 * k, 5))), { c: c.tip, v: 0.08 });
}
export const pinchers = (p: CrawlerPlan, kr: number, kl: number): readonly ExtraBone[] => { const c = p.claw!, y = c.y - c.a - c.b; return [{ name: 'pinchR', parent: 'handR', pos: [-c.x, y + 0.13 * kr, c.z + 0.42 * kr], drive: { k: 'jaw' } }, { name: 'pinchL', parent: 'handL', pos: [c.x, y + 0.13 * kl, c.z + 0.42 * kl], drive: { k: 'jaw' } }]; };
export const stalks = (p: CrawlerPlan, x: number, y: number, z: number): readonly ExtraBone[] => ([[-1, 'R'], [1, 'L']] as const).map(([d, n]): ExtraBone => ({ name: `eye${n}`, parent: 'head', pos: [d * x, p.head[0] + y, p.head[1] + z], drive: { k: 'twitch', amount: 0.5, rate: d < 0 ? 1.7 : 2.2 } }));
export const arms = (b: Body, a: number, l: number, w: number, c: Shell): void => b.sides((s, n) => {
  const shell: Paint = { c: (f) => (f.ny > 0.2 || f.nx * s > 0.4 ? c.top : c.side), v: 0.1, top: 0.24 };
  b.part(`arm${n}`, loft([{ y: -a - 0.02, r: 0.09 * w }, { y: -a * 0.7, r: 0.135 * w }, { y: 0, r: 0.1 * w }], { n: 7 }), shell); b.part(`fore${n}`, loft([{ y: -l, r: 0.08 * w }, { y: -l * 0.5, r: 0.14 * w }, { y: 0.03, r: 0.1 * w }], { n: 7 }), shell);
});
export const eyeballs = (b: Body, h: number, r: number, stalk: string, eye: string): void => b.sides((s, n) => {
  b.part(`eye${n}`, tube([[0, -0.04, 0], [s * h * 0.12, h * 0.5, h * 0.1], [s * h * 0.16, h, h * 0.12]], [r * 0.75, r * 0.6, r * 0.7], 5), { c: stalk, v: 0.1 });
  b.part(`eye${n}`, xf(rock(mulberry32(3), r, { detail: 1, cuts: 0, rough: 0 }), { p: [s * h * 0.17, h * 1.12, h * 0.14] }), { c: eye, v: 0, top: 0.5, line: 0.8 }); b.part(`eye${n}`, xf(block(r * 0.5, r * 0.4, r * 0.3), { p: [s * h * 0.17 - r * 0.2, h * 1.12 + r * 0.5, h * 0.14 + r * 0.72] }), { c: '#fff2cf', glow: 0.9, line: 0, v: 0 });
});

const GP = crabPlan(1.05, { x: 0.44, y: 0.72, z: 0.5, a: 0.5, b: 0.5, at: [0.62, 0.56, 1.0] }, 0.78);
/** The boat, keel up, bow forward: half width, gunwale height and keel height at each station from the transom to the stem. */
const HULL = [{ z: -1.34, w: 0.42, g: 0.1, k: 0.66 }, { z: -0.95, w: 0.66, g: 0.13, k: 0.8 }, { z: -0.4, w: 0.84, g: 0.17, k: 0.88 }, { z: 0.2, w: 0.84, g: 0.17, k: 0.88 }, { z: 0.75, w: 0.62, g: 0.12, k: 0.82 }, { z: 1.2, w: 0.3, g: 0.03, k: 0.68 }, { z: 1.56, w: 0.03, g: -0.1, k: 0.44 }] as const;
function upturned(st: readonly { z: number; w: number; g: number; k: number }[]): Poly {
  const side = [[1, 0], [0.97, 0.26], [0.86, 0.52], [0.52, 0.82], [0, 1]] as const, prof = [...side, ...side.slice(0, 4).reverse().map(([x, y]) => [-x, y] as const)], n = prof.length, out: Poly = { p: [], f: [], g: [] };
  for (const q of st) for (const [x, y] of prof) out.p.push(x * q.w, q.g + (q.k - q.g) * y, q.z);
  st.slice(1).forEach((_, i) => { for (let j = 0; j + 1 < n; j++) { const a = i * n + j, c = a + n; out.f.push(a, a + 1, c + 1, a, c + 1, c); out.g.push(i * 8 + j, i * 8 + j); } });
  for (let j = 1; j + 1 < n; j++) { out.f.push(0, j + 1, j); out.g.push(st.length * 8); }
  return out;
}
const NAME: readonly V3[] = [[-0.12, 0, 0], [-0.04, 0.0, 0], [0.05, 0, 0], [0.13, 0, 0]];
/** The one that found a boat. */
export const boatCrab: CharacterDefinition = {
  rig: planSpec(GP, [...pinchers(GP, 1.25, 0.8), ...stalks(GP, 0.17, 0.12, 0.14), { name: 'line', parent: 'hips', pos: [0.74, 1.28, -0.2], drive: { k: 'cloth', stiff: 22, lift: 0.08, back: 0.05, min: -0.4, max: 0.9, flutter: 0.8, wag: 0.1 } }]),
  anim: pincerAnims(1.1, { big: 1, down: 0.44, claws: 0.24 }), height: 1.8, radius: 1.15, rim: '#ffe4cc', rimStrength: 0.75,
  muzzle: { bone: 'head', at: [0, 0, 0.3] }, glows: [],
  build(b) {
    const c: Shell = { top: '#9c4a33', side: '#b9694a', under: '#d3a57c', tip: '#3c2a30', spot: '#d98f5c' }, shell: Paint = { c: (f: Facet) => (f.ny > 0.3 ? c.top : f.ny < -0.3 ? c.under : f.g % 7 === 0 ? c.spot : c.side), v: 0.12, top: 0.24 };
    legs(b, GP, c, 1.35); arms(b, 0.5, 0.5, 1.2, c); pincer(b, 'R', 1.25, c); pincer(b, 'L', 0.8, c); eyeballs(b, 0.26, 0.085, c.side, '#1d1a20');
    b.part('hips', loft([{ y: -0.28, rx: 0.36, rz: 0.34 }, { y: -0.12, rx: 0.66, rz: 0.56, z: 0.02 }, { y: 0.04, rx: 0.76, rz: 0.62, z: 0.02 }, { y: 0.16, rx: 0.68, rz: 0.56 }, { y: 0.26, rx: 0.4, rz: 0.36 }], { n: 13 }), shell);
    // Teeth along the front edge of the carapace, and a mouth that is several small tools.
    b.part('hips', join(...[-3, -2, -1, 1, 2, 3].map((i) => horn([[i * 0.17, 0.05, 0.56 - Math.abs(i) * 0.05], [i * 0.19, 0.08, 0.68 - Math.abs(i) * 0.06], [i * 0.2, 0.13, 0.76 - Math.abs(i) * 0.07]], 0.07, 5))), shell);
    b.part('head', join(...[-1, 1].flatMap((s) => [xf(block(0.1, 0.2, 0.06, { bev: 0.02, tx: 0.6 }), { p: [s * 0.075, -0.1, 0.13], r: [0.1, 0, s * 0.18] }), tube([[s * 0.13, -0.06, 0.12], [s * 0.2, -0.14, 0.2], [s * 0.12, -0.24, 0.22]], [0.03, 0.026, 0.012], 5)])), { c: c.under, v: 0.12 });

    // The boat, keel up, bow forward. There is a hole in it, which is how they met.
    const planks: Paint = { v: 0.14, top: 0.2, c: (f) => { const j = f.g % 8; return j === 0 || j === 7 ? '#d9cfb4' : j === 1 || j === 6 ? '#3f7480' : f.g % 5 === 0 ? '#5f473a' : '#7a5a44'; } };
    b.part('hips', upturned(HULL), planks);
    b.part('hips', join(tube(HULL.map((q): V3 => [0, q.k + 0.02, q.z]).concat([[0, 0.02, 1.62]]), [0.05, 0.055, 0.055, 0.055, 0.055, 0.055, 0.05, 0.045], 5), ...[-1, 1].map((s) => tube(HULL.map((q): V3 => [s * q.w * 1.02, q.g, q.z]), [0.04, 0.042, 0.042, 0.042, 0.042, 0.04, 0.03], 5))), OLDWOOD);
    b.part('hips', join(tube([[-0.34, 0.1, -1.36], [0.34, 0.1, -1.36]], [0.035, 0.035], 4), tube([[0, 0.05, -1.37], [0, 0.72, -1.3]], [0.03, 0.03], 4)), OLDWOOD);
    b.part('hips', join(xf(rock(mulberry32(9), 0.24, { detail: 0, cuts: 0, rough: 0.25, squash: [0.35, 0.75, 1.1] }), { p: [0.56, 0.58, -0.36], r: [0, 0.1, 0.75] })), { c: '#1d171b', line: 0, v: 0 });
    b.part('hips', join(...[[-0.62, 0.05], [-0.5, 0.17], [-0.2, 0.13], [-0.06, -0.02]].map(([z, y], i) => horn([[0.6 - y! * 0.7, 0.5 + y!, z!], [0.7 - y! * 0.7, 0.56 + y! * 1.1, z! * 0.86], [0.76 - y! * 0.7, 0.6 + y! * 1.25, z! * 0.72 - 0.04 * i]], 0.045, 4))), OLDWOOD);
    // Barnacles, weed, an oarlock, a loose painter.
    const r = mulberry32(5);
    b.part('hips', join(...Array.from({ length: 13 }, (_, i) => { const a = i * 2.4, z = -1.0 + r() * 1.7, s = i % 2 ? 1 : -1, y = 0.3 + r() * 0.34, w = 0.84 * (1 - Math.abs(z + 0.1) * 0.32) * (1.02 - (y - 0.17) * 0.55), q = 0.035 + r() * 0.03; return xf(loft([{ y: 0, r: q }, { y: q * 1.2, r: q * 0.55 }], { n: 6 }), { p: [s * w, y, z], r: [0, a, -s * 1.0] }); })), { c: PAL.creamShade, v: 0.12, top: 0.2, line: 0.7 });
    b.part('hips', join(...[[-0.5, 0.52, -0.7], [-0.62, 0.42, 0.2], [0.42, 0.56, 0.62], [0.2, 0.7, -1.0]].map((p, i) => tube([p as unknown as V3, [p[0]! * 1.12, p[1]! - 0.16, p[2]! + 0.03], [p[0]! * 1.16, p[1]! - 0.36, p[2]! - 0.02 * i]], [0.05, 0.06, 0.012], 4, 0.4))), { c: '#5d6b38', v: 0.14 });
    b.part('hips', join(...NAME.map((p, i) => xf(block(0.05, 0.075, 0.012), { p: [0.585 - i * 0.062 + p[0] * 0, 0.24, 0.84 + i * 0.09], r: [0, 1.0, 0.1 * (i % 2 ? 1 : -1)] }))), { c: '#4d3a30', line: 0, v: 0.05 });
    b.part('line', tube([[0, 0.02, 0], [0.05, -0.24, 0.02], [0.02, -0.5, -0.02], [0.06, -0.72, 0]], [0.024, 0.024, 0.022, 0.03], 5), ROPE);
  },
};

const SP = crabPlan(1.05, { x: 0.46, y: 0.66, z: 0.5, a: 0.5, b: 0.5, at: [0.66, 0.5, 1.02] }, 0.72);
/** Shore crab at the size where it is no longer funny. Its back is a rock with things living on it, and it sits still long enough for them to settle. */
export const crabGiant: CharacterDefinition = {
  rig: planSpec(SP, [...pinchers(SP, 0.9, 1.2), ...stalks(SP, 0.15, 0.13, 0.14)]), anim: pincerAnims(1.1, { big: -1, down: 0.4, claws: 0.24 }), height: 1.45, radius: 1.1, rim: '#e4f4e8', rimStrength: 0.75, muzzle: { bone: 'head', at: [0, 0, 0.3] }, glows: [],
  build(b) {
    const c: Shell = { top: '#4f6f62', side: '#6f8f74', under: '#dcc596', tip: '#2b3a3c', spot: '#9ab07e' }, shell: Paint = { v: 0.12, top: 0.24, c: (f: Facet) => (f.ny < -0.3 ? c.under : f.g % 9 === 0 ? c.spot : f.ny > 0.45 ? c.top : f.g % 5 === 0 ? c.top : c.side) }, r = mulberry32(11);
    legs(b, SP, c, 1.35); arms(b, 0.5, 0.5, 1.2, c); pincer(b, 'R', 0.9, c); pincer(b, 'L', 1.2, c); eyeballs(b, 0.28, 0.085, c.side, '#1d1a20');
    // Carapace: broad in front, a keel of knobs down the middle, saw teeth round the edge.
    b.part('hips', loft([{ y: -0.26, rx: 0.4, rz: 0.36 }, { y: -0.1, rx: 0.76, rz: 0.56, z: 0.02 }, { y: 0.04, rx: 0.94, rz: 0.68, z: 0.04 }, { y: 0.2, rx: 0.88, rz: 0.64, z: 0.0 }, { y: 0.4, rx: 0.62, rz: 0.46, z: -0.06 }, { y: 0.52, rx: 0.26, rz: 0.22, z: -0.1 }], { n: 15 }), shell);
    b.part('hips', join(...Array.from({ length: 9 }, (_, i) => { const a = -1.36 + i * 0.34, x = Math.sin(a), z = Math.cos(a); return horn([[x * 0.88, 0.06, z * 0.64 + 0.04], [x * 1.02, 0.09, z * 0.77 + 0.05], [x * 1.12, 0.15, z * 0.86 + 0.06]], 0.085, 5); })), shell); b.part('hips', join(...[[0, 0.5, 0.06, 0.12], [0, 0.55, -0.18, 0.13], [-0.36, 0.42, 0.04, 0.11], [0.36, 0.42, 0.04, 0.11], [-0.32, 0.42, -0.3, 0.1], [0.34, 0.41, -0.28, 0.1]].map(([x, y, z, q], i) => lump(i + 3, q!, [1, 0.7, 1], [x!, y!, z!]))), { ...shell, c: c.spot });
    b.part('head', join(...[-1, 1].flatMap((s) => [xf(block(0.1, 0.2, 0.06, { bev: 0.02, tx: 0.6 }), { p: [s * 0.075, -0.1, 0.13], r: [0.1, 0, s * 0.18] }), tube([[s * 0.13, -0.06, 0.12], [s * 0.2, -0.14, 0.2], [s * 0.12, -0.24, 0.22]], [0.03, 0.026, 0.012], 5)])), { c: c.under, v: 0.12 });
    // Tenants: barnacles, two mussels, an anemone that has done well, weed.
    b.part('hips', join(...Array.from({ length: 15 }, (_, i) => { const a = i * 2.4, k = 0.4 + r() * 0.42, q = 0.045 + r() * 0.04, y = 0.5 - k * k * 0.42; return xf(loft([{ y: 0, r: q }, { y: q * 1.3, r: q * 0.5 }], { n: 6 }), { p: [Math.sin(a) * k * 0.98, y, Math.cos(a) * k * 0.68 - 0.04], r: [Math.cos(a) * k * 0.7, 0, -Math.sin(a) * k * 0.7] }); })), { c: '#e6dcc2', v: 0.12, top: 0.2, line: 0.7 });
    b.part('hips', join(...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const a = i * 0.785; return tube([[-0.42 + Math.sin(a) * 0.04, 0.42, 0.2 + Math.cos(a) * 0.04], [-0.44 + Math.sin(a) * 0.09, 0.54, 0.2 + Math.cos(a) * 0.09], [-0.44 + Math.sin(a) * 0.15, 0.6 - (i % 2) * 0.03, 0.2 + Math.cos(a) * 0.15]], [0.026, 0.024, 0.012], 4); }), lump(4, 0.085, [1, 0.8, 1], [-0.42, 0.42, 0.2])), { c: (f) => (f.y > 0.56 ? '#ffd0c0' : '#d0566a'), v: 0.08 });
    b.part('hips', join(...[[0.62, 0.3, -0.22], [0.5, 0.36, -0.36], [-0.6, 0.28, -0.3], [0.1, 0.5, -0.36], [-0.22, 0.44, 0.34]].map((p, i) => tube([p as unknown as V3, [p[0]! * 1.2, p[1]! - 0.06, p[2]! * 1.2 - 0.04], [p[0]! * 1.42, p[1]! - 0.24, p[2]! * 1.3 - 0.03 * i], [p[0]! * 1.44, p[1]! - 0.44, p[2]! * 1.3]], [0.05, 0.07, 0.06, 0.008], 4, 0.4))), { c: '#6d7a3a', v: 0.14 });
  },
};
