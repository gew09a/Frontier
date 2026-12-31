import * as THREE from 'three';
import { mulberry32 } from '@frontier/shared';
import type { Load } from '@frontier/shared/frontline';
import { propGeometry, type Prop } from '../../env/kit/prop.ts';
import { KIT } from '../../env/kit/structures.ts';
import { toonWorldMaterial } from '../../materials/index.ts';
import { block, loft, tube, xf, type Paint } from '../../materials/geo/index.ts';
import { lash } from '../../env/kit/host/parts.ts';
import { CUT, FRESH, GREY, POLE, WORN, beam, bundle, canvas, heap, pole } from '../refugeKit.ts';

/** What those who have fled have on their backs, on their shoulders, between them and before them. One model each, made when the first one comes. */
const CORD: Paint = { c: '#8f7a52', v: 0.12, surf: 'none' }, SKIN: Paint = { c: '#9c7059', v: 0.03, surf: 'none' }, HAIR: Paint = { c: '#4a3226', v: 0.05, surf: 'none' }, STAIN: Paint = { c: '#5d2a24', v: 0.08, surf: 'cloth' };

const MODELS: Readonly<Record<Load, (v: number) => Prop>> = {
  /** On the back, in a cloth, a pot swinging from it. */
  bundle: (v) => { const r = mulberry32(v + 3), h = heap(); h.add(WORN[v % 5]!, xf(bundle(r, 0, [0, -0.26, 0], 1.25), { s: [1, 1, 0.8] })); h.add(v % 2 ? canvas(v) : WORN[(v + 2) % 5]!, xf(tube([[-0.26, 0, 0], [0.26, 0, 0]], [0.09, 0.085], 8), { p: [0, 0.27, 0.02] })); h.add(CORD, ...[-0.13, 0.13].map((x) => tube([[x, 0.24, 0.12], [x * 1.15, 0.05, 0.24], [x, -0.24, 0.12]], [0.014], 4))); return h.sold(); },
  sack: () => { const h = heap(); h.add(canvas(0), xf(loft([{ y: -0.36, rx: 0.1, rz: 0.08 }, { y: -0.26, rx: 0.19, rz: 0.14 }, { y: 0.16, rx: 0.2, rz: 0.15 }, { y: 0.32, rx: 0.1, rz: 0.08 }, { y: 0.4, rx: 0.13, rz: 0.09 }], { n: 10 }), { r: [1.25, 0, 0.1] })); return h.sold(); },
  basket: (v) => { const h = heap(); h.add({ c: (f) => (f.g % 3 ? '#7a6340' : '#6a5536'), v: 0.12, surf: 'none' }, loft([{ y: -0.14, r: 0.13 }, { y: 0, r: 0.19 }, { y: 0.12, r: 0.21 }, { y: 0.11, r: 0.18 }], { n: 11, capTop: false })); h.add(WORN[(v + 1) % 5]!, xf(loft([{ y: 0, r: 0.18 }, { y: 0.09, r: 0.13 }, { y: 0.13, r: 0.03 }], { n: 9 }), { p: [0, 0.06, 0] })); return h.sold(); },
  tools: () => { const h = heap(); h.add(POLE, tube([[0, -0.5, 0.34], [0, 0.5, -0.62]], [0.022, 0.02], 5), tube([[0.05, -0.45, 0.3], [0.09, 0.55, -0.56]], [0.02, 0.02], 5)); h.add({ c: '#57534d', v: 0.08, top: 0.2, surf: 'metal' }, xf(block(0.2, 0.28, 0.02, { bev: 0 }), { p: [0, 0.6, -0.72], r: [0.76, 0, 0] }), xf(block(0.5, 0.05, 0.04, { bev: 0 }), { p: [0.09, 0.56, -0.57] })); return h.sold(); },
  chest: () => [],
  /** From one shoulder to the other's: its middle is between them. */
  beam: () => { const h = heap(); h.add(FRESH, beam([0, 0, -1.9], [0, 0.02, 1.9], 0.16, 0.13)); h.add(CUT, xf(block(0.15, 0.12, 0.012, { bev: 0 }), { p: [0, 0.02, 1.905] })); return h.sold(); },
  cart: () => { const r = mulberry32(9), h = heap(); h.add(WORN[0]!, bundle(r, 0, [-0.16, 0.86, 0.1], 1.05)); h.add(WORN[3]!, bundle(r, 0, [0.2, 0.86, -0.25], 0.9)); h.add(canvas(1), xf(tube([[-0.42, 0, 0], [0.42, 0, 0]], [0.13, 0.125], 9), { p: [0, 1.18, -0.38], r: [0, 0.2, 0.06] })); h.add(GREY, ...[-0.16, 0.16].map((x) => beam([0.05 + x, 1.0, 0.35], [0.05 + x, 1.62, 0.12], 0.035)), xf(block(0.36, 0.035, 0.34, { bev: 0 }), { p: [0.05, 1.24, 0.1], r: [-0.35, 0, 0] })); return [...KIT.hand_cart.build(0, 0), ...h.sold()]; },
  /** Two poles and a sheet, and somebody under a blanket. Forward is where his feet are. */
  litter: () => { const h = heap(); h.add(POLE, ...[-0.27, 0.27].map((x) => pole([x, 0, -1.35], [x, 0.01, 1.35], 0.028, 0))); h.add(canvas(1), xf(block(0.54, 0.03, 1.9, { bev: 0 }), { p: [0, -0.03, 0] })); h.add(WORN[0]!, xf(loft([{ y: -0.9, rx: 0.13, rz: 0.13 }, { y: -0.78, rx: 0.14, rz: 0.09 }, { y: -0.1, rx: 0.2, rz: 0.12 }, { y: 0.42, rx: 0.25, rz: 0.13 }, { y: 0.52, rx: 0.14, rz: 0.07 }], { n: 10 }), { r: [-Math.PI / 2, 0, 0], p: [0, 0.1, -0.05] }));
    h.add(SKIN, xf(loft([{ y: -0.12, r: 0.05 }, { y: -0.05, rx: 0.08, rz: 0.1 }, { y: 0.06, rx: 0.08, rz: 0.1 }, { y: 0.13, r: 0.04 }], { n: 9 }), { r: [-Math.PI / 2, 0, 0], p: [0, 0.12, -0.72] })); h.add(HAIR, xf(loft([{ y: 0, rx: 0.09, rz: 0.1 }, { y: 0.1, r: 0.04 }], { n: 8 }), { r: [-Math.PI / 2, 0, 0], p: [0, 0.11, -0.77] })); h.add(WORN[4]!, xf(block(0.21, 0.05, 0.1, { bev: 0.01 }), { p: [0, 0.19, -0.74] })); h.add(STAIN, xf(block(0.16, 0.015, 0.2, { bev: 0 }), { p: [0.07, 0.225, -0.2], r: [0, 0.3, 0] })); return h.sold(); },
  /** On a beast's back, high and lashed down: its middle lies on the spine. */
  pack: () => { const r = mulberry32(21), h = heap(); for (const s of [-1, 1]) { h.add(WORN[s < 0 ? 1 : 3]!, bundle(r, 0, [s * 0.4, -0.42, 0.12], 1.15)); h.add(GREY, xf(block(0.26, 0.4, 0.55, { bev: 0.01 }), { p: [s * 0.42, -0.16, -0.36], r: [0, 0, s * 0.12] })); } h.add(canvas(0), xf(tube([[-0.5, 0, 0], [0.5, 0, 0]], [0.17, 0.165], 10), { p: [0, 0.2, 0.05] })); h.add(WORN[0]!, xf(block(0.62, 0.05, 0.9, { bev: 0.02 }), { p: [0, 0.02, -0.08] })); h.add(CORD, ...[-0.3, 0.3].map((x) => xf(lash([0, 0, 0], 0.18), { r: [0, 0, Math.PI / 2], p: [x, 0.2, 0.05] })), tube([[-0.5, -0.4, -0.05], [-0.3, 0.2, -0.08], [0, 0.4, 0], [0.3, 0.2, -0.08], [0.5, -0.4, -0.05]], [0.018], 4)); h.add(GREY, ...[-0.12, 0.12].map((x) => beam([x, 0.3, -0.45], [x, 0.36, 0.32], 0.035)), xf(block(0.32, 0.03, 0.3, { bev: 0 }), { p: [0, 0.34, -0.3] })); return h.sold(); },
};
const made = new Map<string, THREE.BufferGeometry>();
export function loadMesh(what: Load, v = 0): THREE.Mesh | null {
  const key = `${what}${what === 'bundle' || what === 'basket' ? v % 5 : 0}`; let g = made.get(key); if (!g) { const p = MODELS[what](v % 5); if (!p.length) return null; made.set(key, (g = propGeometry(p))); }
  const m = new THREE.Mesh(g, toonWorldMaterial()); m.castShadow = m.receiveShadow = true; m.name = `load:${what}`; return m;
}
/** Where it sits on whoever has it: right, up (of his height), ahead, and how it is turned. */
export const ON: Readonly<Partial<Record<Load, readonly [x: number, y: number, z: number, rx: number, ry: number]>>> = { bundle: [0, 0.68, -0.3, 0, 0], sack: [0.21, 0.86, -0.06, 0, 0], basket: [0.33, 0.58, 0.1, 0, 0], tools: [0.2, 0.8, -0.02, 0, 0], cart: [0, 0, 1.42, -0.1, Math.PI] };
