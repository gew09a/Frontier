import { mulberry32 } from '@frontier/shared';
import { block, join, loft, rock, tube, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import type { Body, CharacterDefinition } from '../../body.ts';
import { horn } from '../../parts.ts';
import { planSpec } from '../../plans.ts';
import { BONE, COLD_DEEP, coldLight, longBone, RUST } from '../bone-kit.ts';
import { trunkOf, type Coat, type Trunk } from './build.ts';
import { skinWing } from './wing.ts';
import { WYRM, WYRM_BACK, WYRM_EXTRAS, wyrmAnim } from './wyrm.ts';

/**
 * A great wyrm that was buried by people who meant it to stay buried, and dug up by others. Iron
 * bands hold the neck and the breast; the links that went to the anchors hang where they were cut.
 */
const RAG: Coat = { back: '#56514f', flank: '#6d655e', shade: '#5e5852', belly: '#7d7364', scute: '#6d655e', ridge: '#8a7a62', skin: '#4f4a4d', edge: '#7a6a5e', under: '#5e5450', eye: '#a4f2dd' };
const DARK: Paint = { c: '#1b181d', v: 0, line: 0 };

/** Vertebra by vertebra along the trunk, a thorn on each; bigger where the body is. */
function backbone(b: Body, t: Trunk): void {
  const list: Poly[] = [], thorns: Poly[] = [];
  let z = -5.7;
  while (z < 2.55) {
    const s = t.at(z), k = Math.max(0.045, Math.min(0.135, s.h * 0.34)), y = s.y + s.h * 0.45, a = t.at(z - 0.06), e = t.at(z + 0.06), tilt = Math.atan2(e.y + e.h * 0.45 - a.y - a.h * 0.45, 0.12);
    list.push(xf(join(xf(loft([{ y: -k * 0.72, r: k * 0.78 }, { y: -k * 0.42, r: k * 1.02 }, { y: 0, r: k * 0.72 }, { y: k * 0.42, r: k * 1.02 }, { y: k * 0.72, r: k * 0.78 }], { n: 6 }), { r: [Math.PI / 2, 0, 0] }), xf(block(k * 3.1, k * 0.42, k * 0.62, { bev: k * 0.1, tx: 0.86 }), { p: [0, -k * 0.1, 0], r: [0.2, 0, 0] })), { r: [-tilt, 0, 0], p: [0, y, z] }));
    const h = k * (2.1 + 1.5 * Math.sin(Math.max(0, Math.min(1, (z + 3) / 5)) * Math.PI));
    thorns.push(xf(horn([[0, 0, 0], [0, h * 0.6, -h * 0.22], [0, h, -h * 0.62]], k * 0.52, 4), { r: [-tilt, 0, 0], p: [0, y + k * 0.5, z], s: [0.62, 1, 1] }));
    z += k * (z < -1.6 ? 2.15 : 1.8);
  }
  b.part('root', join(...list), BONE, t.w); b.part('root', join(...thorns), { c: '#a3927a', v: 0.1, top: 0.2 }, t.w);
}

function dragonSkull(b: Body, K: number): void {
  const at = (p: V3): V3 => [p[0] * K, p[1] * K, p[2] * K], lie = (rings: Parameters<typeof loft>[0], n = 8): Poly => xf(loft(rings.map((q) => ({ ...q, y: q.y * K, rx: (q.rx ?? 0) * K, rz: (q.rz ?? 0) * K, z: -(q.z ?? 0) * K })), { n }), { r: [Math.PI / 2, 0, 0] });
  b.part('head', join(
    lie([{ y: -0.14, rx: 0.1, rz: 0.1, z: 0.04 }, { y: 0.0, rx: 0.18, rz: 0.15, z: 0.07 }, { y: 0.14, rx: 0.19, rz: 0.13, z: 0.09 }, { y: 0.26, rx: 0.12, rz: 0.085, z: 0.1 }]),
    lie([{ y: 0.2, rx: 0.115, rz: 0.07, z: 0.07 }, { y: 0.42, rx: 0.098, rz: 0.062, z: 0.05 }, { y: 0.68, rx: 0.1, rz: 0.06, z: 0.035 }, { y: 0.88, rx: 0.09, rz: 0.062, z: 0.02 }, { y: 0.99, rx: 0.04, rz: 0.05, z: -0.02 }]),
    // Upper jaw and the arch of the cheek: air between them and the brow.
    ...[-1, 1].map((d) => tube([at([d * 0.17, -0.03, 0.0]), at([d * 0.19, -0.035, 0.16]), at([d * 0.14, -0.03, 0.4]), at([d * 0.1, -0.02, 0.7])], [0.035 * K, 0.034 * K, 0.032 * K, 0.03 * K], 6)),
    ...[-1, 1].map((d) => tube([at([d * 0.19, -0.03, 0.12]), at([d * 0.2, 0.05, 0.1]), at([d * 0.17, 0.13, 0.12])], [0.026 * K, 0.028 * K, 0.026 * K], 5)),
  ), BONE);
  b.part('head', join(...[-1, 1].flatMap((d) => [xf(block(0.05, 0.1, 0.14, { bev: 0.02 }), { p: at([d * 0.13, 0.045, 0.22]), s: K, r: [0, -d * 0.22, 0] }), xf(block(0.03, 0.05, 0.1, { bev: 0.012 }), { p: at([d * 0.085, 0.045, 0.84]), s: K, r: [0, -d * 0.2, 0] })])), DARK);
  b.part('head', join(...[-1, 1].map((d) => xf(rock(mulberry32(3), 0.04 * K, { detail: 0, cuts: 0, rough: 0.1 }), { p: at([d * 0.15, 0.05, 0.23]) }))), coldLight);
  const fang: Paint = { c: '#d3c4a2', v: 0.08, line: 0.6 };
  b.part('head', join(...[0.92, 0.82, 0.71, 0.6, 0.49, 0.38, 0.28].flatMap((z, i) => [-1, 1].filter((d) => !(i === 3 && d > 0)).map((d) => horn([at([d * (0.115 - 0.04 * z), -0.03, z]), at([d * (0.12 - 0.04 * z), -0.1, z + 0.01]), at([d * (0.11 - 0.04 * z), -0.12 - 0.06 * ((i + 1) % 2), z - 0.01])], 0.022 * K, 4)))), fang);
  b.part('jaw', join(...[-1, 1].map((d) => tube([at([d * 0.15, 0.02, -0.06]), at([d * 0.14, -0.05, 0.12]), at([d * 0.09, -0.055, 0.45]), at([d * 0.055, -0.03, 0.76]), at([0, -0.02, 0.84])], [0.032 * K, 0.045 * K, 0.038 * K, 0.034 * K, 0.028 * K], 6))), BONE);
  b.part('jaw', join(...[0.76, 0.64, 0.52, 0.4, 0.28].flatMap((z, i) => [-1, 1].map((d) => horn([at([d * (0.115 - 0.075 * z), -0.02, z]), at([d * (0.115 - 0.075 * z), 0.05, z + 0.01]), at([d * (0.11 - 0.075 * z), 0.075 + 0.04 * (i % 2), z])], 0.019 * K, 4)))), fang);
  // One horn is whole.
  const h: Paint = { c: (f) => (f.g % 3 ? '#8d7c66' : '#6e604f'), v: 0.12, top: 0.2 };
  b.part('head', horn([at([-0.14, 0.17, -0.03]), at([-0.28, 0.34, -0.26]), at([-0.38, 0.5, -0.62]), at([-0.34, 0.7, -0.98]), at([-0.24, 0.92, -1.1])], 0.1 * K, 6), h);
  b.part('head', join(tube([at([0.14, 0.17, -0.03]), at([0.26, 0.32, -0.22]), at([0.31, 0.39, -0.36])], [0.1 * K, 0.088 * K, 0.075 * K], 6), ...[0, 1, 2].map((i) => xf(rock(mulberry32(i + 4), 0.04 * K, { detail: 0, cuts: 0 }), { p: at([0.3 + 0.03 * Math.cos(i * 2), 0.4 + 0.03 * Math.sin(i * 2), -0.38]) }))), h);
  b.part('head', join(...[-1, 1].map((d) => horn([at([d * 0.19, 0.06, -0.06]), at([d * 0.33, 0.12, -0.24]), at([d * 0.42, 0.22, -0.46])], 0.055 * K, 5))), h);
}

function boneBody(b: Body): void {
  const t = trunkOf(b, WYRM, WYRM_BACK, RAG, { bare: true });
  backbone(b, t);
  dragonSkull(b, 1.0);
  // Ribs, long as boat timbers; two on the left are gone.
  const hoop = (z: number, d: number, i: number): Poly => { const s = t.at(z), w = s.w * 1.02, h = s.h * (s.d ?? 1), y = s.y, back = 0.14 + i * 0.02; return tube([[d * 0.05, y + s.h * 0.45, z], [d * w * 0.72, y + s.h * 0.42, z - back * 0.4], [d * w * 1.06, y + 0.02, z - back], [d * w * 0.86, y - h * 0.62, z - back * 0.7], [d * w * 0.36, y - h * 0.98, z - back * 0.2]], [0.032, 0.046, 0.044, 0.036, 0.018], 5); };
  const zs = [-0.42, -0.2, 0.02, 0.24, 0.46, 0.68, 0.88];
  b.part('root', join(...zs.flatMap((z, i) => [-1, 1].filter((d) => !(d > 0 && (i === 2 || i === 3))).map((d) => hoop(z, d, i)))), BONE, t.w);
  b.part('root', join(...[2, 3].map((i) => { const z = zs[i]!, s = t.at(z); return tube([[0.05, s.y + s.h * 0.45, z], [s.w * 0.7, s.y + s.h * 0.4, z - 0.05], [s.w * 0.95, s.y + s.h * 0.2, z - 0.1]], [0.032, 0.046, 0.03], 5); })), BONE, t.w);
  b.part('spine', xf(loft([{ y: -0.02, rx: 0.075, rz: 0.03 }, { y: 0.5, rx: 0.1, rz: 0.04 }, { y: 1.0, rx: 0.12, rz: 0.045 }, { y: 1.12, rx: 0.06, rz: 0.03 }], { n: 6 }), { r: [Math.PI / 2, 0, 0], p: [0, -0.62, 0.0] }), BONE);
  // What moves it: a cold fire with nothing around it.
  b.part('spine', join(xf(rock(mulberry32(9), 0.2, { detail: 1, cuts: 0, rough: 0.2, squash: [0.9, 1.1, 1.3] }), { p: [0, 0.02, 0.55] }), ...[0, 1, 2, 3].map((i) => horn([[0.1 * Math.cos(i * 1.7), 0.08, 0.55 + 0.14 * Math.sin(i * 1.7)], [0.14 * Math.cos(i * 1.7 + 0.5), 0.26, 0.5 + 0.16 * Math.sin(i * 1.7)], [0.08 * Math.cos(i * 1.7 + 1), 0.46, 0.42 + 0.1 * Math.sin(i * 1.7)]], 0.07, 4))), { c: COLD_DEEP, glow: 0.9, v: 0, top: 0, line: 0 });
  b.part('hips', join(...[-1, 1].map((d) => xf(loft([{ y: -0.24, rx: 0.05, rz: 0.1 }, { y: -0.02, rx: 0.07, rz: 0.2 }, { y: 0.24, rx: 0.045, rz: 0.26, z: -0.06 }, { y: 0.32, rx: 0.02, rz: 0.12, z: -0.1 }], { n: 7 }), { p: [d * 0.27, 0.1, -0.02], r: [0, 0, -d * 0.42] }))), BONE);
  // The bands, and the links nobody took off.
  const band = (z: number, rx: number, rz: number, lift: number, bone: string, chainAt: V3, n: number): void => {
    const s = t.at(z), a = t.at(z - 0.05), e = t.at(z + 0.05), tilt = Math.atan2(e.y - a.y, e.z - a.z);
    b.part('root', xf(join(loft([{ y: -0.09, rx, rz }, { y: 0.09, rx, rz }], { n: 12, arc: [0.02, 6.26], thick: 0.035 }), ...Array.from({ length: 6 }, (_, i) => { const q = (i / 6) * Math.PI * 2; return xf(rock(mulberry32(i), 0.05, { detail: 0, cuts: 0 }), { p: [Math.sin(q) * rx, 0, Math.cos(q) * rz] }); })), { r: [Math.PI / 2 - tilt, 0, 0], p: [0, s.y + lift, z] }), RUST, t.w);
    b.part(bone, join(...Array.from({ length: n }, (_, i) => xf(tube(Array.from({ length: 7 }, (_, q): V3 => { const w = (q / 6) * Math.PI * 2; return [Math.cos(w) * 0.045, Math.sin(w) * 0.075, 0]; }), [0.018, 0.018, 0.018, 0.018, 0.018, 0.018, 0.018], 4), { p: [chainAt[0], chainAt[1] - i * 0.115, chainAt[2]], r: [0, i % 2 ? Math.PI / 2 : 0, 0] }))), RUST);
  };
  const neck = t.at(1.4), ribs = t.at(-0.02);
  // The collar was forged when there was still flesh under it; it has slid down on to the bones.
  band(1.4, 0.23, 0.25, neck.h * 0.4, 'chain0', [0, 0, 0], 5); band(-0.02, ribs.w * 1.07, ribs.h * 1.07, 0, 'chain1', [0, 0, 0], 4);
  b.sides((d, n) => {
    for (const fore of [false, true]) {
      const l = fore ? WYRM.fore : WYRM.hind, names = fore ? [`arm${n}`, `fore${n}`, `hand${n}`, `toeF${n}`] : [`leg${n}`, `shin${n}`, `foot${n}`, `toe${n}`];
      b.part(names[0]!, longBone(l.a, 0.075), BONE); b.part(names[1]!, join(xf(longBone(l.b, 0.052), { p: [0.03, 0, 0.015] }), xf(longBone(l.b * 0.96, 0.034), { p: [-0.05, 0, -0.02] })), BONE); b.part(names[2]!, join(...[-0.045, 0, 0.045].map((x) => xf(longBone(l.c, 0.03), { p: [x, 0, 0] }))), BONE);
      b.part(names[3]!, join(...[-0.42, 0, 0.42].map((a) => { const at = (r: number, h: number): V3 => [Math.sin(a) * r, h - l.ball, 0.04 + Math.cos(a) * r]; return join(tube([at(0, 0.1), at(0.17, 0.12), at(0.32, 0.05)], [0.045, 0.05, 0.035], 5), horn([at(0.3, 0.05), at(0.42, 0.09), at(0.54, 0.004)], 0.05, 5)); }), horn([[0, 0.1 - l.ball, -0.08], [0, 0.12 - l.ball, -0.24], [0, 0.01 - l.ball, -0.34]], 0.045, 5)), BONE);
    }
    b.part(`pad${n}`, b.mir(d, xf(loft([{ y: -0.3, rx: 0.03, rz: 0.08 }, { y: 0.0, rx: 0.045, rz: 0.15 }, { y: 0.34, rx: 0.03, rz: 0.2, z: -0.05 }, { y: 0.4, rx: 0.015, rz: 0.12, z: -0.06 }], { n: 7 }), { p: [0.02, 0.14, -0.05], r: [0.2, 0, 0.3] })), BONE);
    skinWing(b, d, n, WYRM.flyer!, { skin: RAG.skin, edge: RAG.edge, under: RAG.under, bone: BONE, claw: { c: '#6e604f', v: 0.1 }, arm: [0.085, 0.075, 0.06], finger: 0.045, flank: [[0.2, 2.06, 0.05], [0.18, 1.86, -1.35]], scallop: 0.26, belly: 0.05, torn: 0.62, glow: 0.06 });
  });
  // Hide that dried on: a few flags of it along back and neck.
  b.part('root', join(...[[-2.4, 1, 0.42], [-1.15, -1, 0.5], [0.55, 1, 0.46], [1.5, -1, 0.34], [-3.5, -1, 0.3]].map(([z, d, k]) => { const s = t.at(z!); return xf(loft([{ y: -k! * 0.7, rx: 0.02, rz: k! * 0.1 }, { y: -k! * 0.35, rx: 0.025, rz: k! * 0.34 }, { y: 0, rx: 0.02, rz: k! * 0.42 }], { n: 6 }), { p: [d! * s.w * 0.66, s.y + s.h * 0.45, z!], r: [0, 0, d! * 0.35] }); })), { c: RAG.flank, v: 0.14 }, t.w);
}
export const boneDragon: CharacterDefinition = {
  rig: planSpec(WYRM, [...WYRM_EXTRAS,
    { name: 'chain0', parent: 'chest', pos: [0, 2.03, 1.42], drive: { k: 'cloth', stiff: 30, lift: 0.05, back: 0, min: -0.6, max: 0.9, wag: 0.12 } }, { name: 'chain1', parent: 'spine', pos: [0.2, 1.1, 0.0], drive: { k: 'cloth', stiff: 34, lift: 0.05, back: 0, min: -0.6, max: 0.9, wag: 0.1 } }]),
  anim: { ...wyrmAnim, idle: { breath: 0.4, rate: 0.8, sway: 1.1 } }, size: 1.8, height: 3.4, radius: 1.3, reach: 4.2, rim: '#b4f0e0', rimStrength: 1.0, castTint: COLD_DEEP, glows: ['glowM'], muzzle: { bone: 'head', at: [0, -0.05, 0.95] },
  build: boneBody,
};
