import { clip, type Clip, type Key } from '../clip.ts';
import { fitFor, fitKeys } from '../fit.ts';
import type { RigSpec } from '../rig.ts';

/**
 * What tired people do with their hands while nobody is asking them anything. Written for a tool in
 * the right hand; the left is free. Each starts and ends where the body stands.
 */
const make = (s: RigSpec, dur: number, keys: readonly Key[], out = 0.9): Clip => clip(dur, fitKeys(fitFor(s), keys), { out });
const calm = { spRx: 0, chRx: 0, chRy: 0, hdRx: 0, hdRy: 0, hdRz: 0, hipY: 0 };
const beats = (from: number, step: number, n: number, a: Omit<Key, 't'>, b: Omit<Key, 't'>): Key[] => Array.from({ length: n }, (_, i) => ({ t: from + step * i, ...(i % 2 ? b : a) }));

/** Back of the hand across the forehead. */
export const wipeBrow = (s: RigSpec): Clip => make(s, 1900, [{ t: 0, ...calm }, { t: 0.22, e: 'out', hdRx: 0.16, hdRy: 0.1, lx: 0.14, ly: 0.6, lz: 0.26, lh: -1.2, lp: 0, lr: 0, le: 0.9 }, { t: 0.5, hdRx: 0.1, hdRy: -0.12, lx: -0.06, ly: 0.62, lz: 0.26, lh: -1.2, lp: 0, lr: 0, le: 0.9 }, { t: 0.72, spRx: -0.06, chRx: -0.1, hdRx: -0.1 }, { t: 1, ...calm }], 0.74);
/** Doubled over, fist to the mouth. */
export const cough = (s: RigSpec): Clip => { const h = { lx: 0.06, ly: 0.42, lz: 0.3, lh: -0.8, lp: -0.4, lr: 0, le: 0.6 }; return make(s, 1500, [{ t: 0, ...calm }, { t: 0.18, e: 'out', ...h, spRx: -0.04 }, ...beats(0.28, 0.09, 5, { ...h, spRx: 0.24, chRx: 0.18, hdRx: 0.16, hipY: -0.03 }, { ...h, spRx: 0.12, chRx: 0.08, hdRx: 0.06, hipY: -0.01 }), { t: 0.82, spRx: 0.04, chRx: 0, hdRx: 0 }, { t: 1, ...calm }], 0.8); };
/** A look at the sky, and the opinion that follows. */
export const lookUp = (s: RigSpec): Clip => make(s, 2600, [{ t: 0, ...calm }, { t: 0.2, hdRx: -0.4, hdRy: 0.3, chRx: -0.08 }, { t: 0.5, hdRx: -0.42, hdRy: -0.2, chRx: -0.08 }, { t: 0.68, hdRx: 0.12, hdRy: 0 }, { t: 0.76, hdRx: 0.1, hdRy: 0.16 }, { t: 0.84, hdRy: -0.16 }, { t: 1, ...calm }]);
export const shiver = (s: RigSpec): Clip => { const h = { rx: -0.12, ry: 0.06, rz: 0.4, re: 0.3, lx: 0.12, ly: 0.02, lz: 0.42, lh: -0.9, lp: 0, le: 0.3 }; return make(s, 1700, [{ t: 0, ...calm }, ...beats(0.18, 0.07, 9, { lx: h.lx, ly: h.ly, lz: h.lz, lh: h.lh, lp: h.lp, le: h.le, spRx: 0.12, chRx: 0.1, hdRx: 0.05, hdRz: 0.05, hipY: -0.02 }, { lx: h.lx, ly: h.ly + 0.02, lz: h.lz, lh: h.lh, lp: h.lp, le: h.le, spRx: 0.13, chRx: 0.1, hdRx: 0.05, hdRz: -0.05, hipY: -0.03 }), { t: 1, ...calm }], 0.82); };
/** Tool up, tool down, on something at waist height that only the owner can see. */
export const hammer = (s: RigSpec, blows = 3): Clip => { const n = blows, w = 0.74 / n; return make(s, 640 * n + 500, [{ t: 0, ...calm }, ...Array.from({ length: n }, (_, i) => [{ t: 0.1 + w * i, e: 'out' as const, spRx: -0.06, chRy: -0.3, hdRx: 0.16, hdRy: 0.24, rx: -0.46, ry: 0.5, rz: 0.06, rh: -0.1, rp: -1.8, rr: 0, re: 0.7, lx: 0.2, ly: -0.1, lz: 0.44, lh: -0.4, lp: 0.2, le: 0.2 }, { t: 0.1 + w * (i + 0.42), e: 'in3' as const, spRx: 0.22, chRy: 0.1, hdRx: 0.18, hdRy: -0.05, hipY: -0.05, rx: -0.14, ry: -0.08, rz: 0.54, rh: 0.1, rp: 0.05, rr: 0, re: 0.3, lx: 0.2, ly: -0.12, lz: 0.44, lh: -0.4, lp: 0.2, le: 0.2 }, { t: 0.1 + w * (i + 0.62), spRx: 0.2, rx: -0.14, ry: -0.05, rz: 0.54, rp: -0.05, hipY: -0.04 }]).flat(), { t: 0.95, ...calm }], 0.86); };
/** Quill to the page held in the crook of the left arm. */
export const write = (s: RigSpec): Clip => { const book = { lx: 0.18, ly: 0.12, lz: 0.4, lh: -0.5, lp: 0, lr: 0, le: 0.3 }; return make(s, 3400, [{ t: 0, ...calm }, ...beats(0.14, 0.07, 9, { hdRx: 0.3, hdRy: 0.12, spRx: 0.05, ...book, rx: 0.02, ry: 0.2, rz: 0.44, rh: 0.5, rp: 0.5, rr: 0, re: 0.4 }, { hdRx: 0.31, hdRy: 0.06, spRx: 0.05, ...book, rx: 0.08, ry: 0.19, rz: 0.43, rh: 0.6, rp: 0.55, rr: 0, re: 0.4 }), { t: 0.8, hdRx: -0.08, hdRy: -0.2, ...book, rx: -0.1, ry: 0.3, rz: 0.42, rh: 0.3, rp: -0.4, re: 0.4 }, { t: 1, ...calm }], 0.88); };
/** Bucket, basket, sack: hoisted and settled again. */
export const hitch = (s: RigSpec): Clip => make(s, 1200, [{ t: 0, ...calm }, { t: 0.2, e: 'out', hipY: -0.07, spRx: 0.12, hdRx: -0.06 }, { t: 0.42, e: 'back', hipY: 0.03, spRx: -0.08, chRx: -0.04, hdRx: 0.02 }, { t: 0.64, e: 'in', hipY: -0.02, spRx: 0.02 }, { t: 1, ...calm }]);
/** Cannot stand still. Does not try. */
export const hop = (s: RigSpec): Clip => make(s, 1500, [{ t: 0, ...calm, rootY: 0, fRy: 0, fLy: 0, fRz: 0 }, ...[0, 1, 2].flatMap((i): Key[] => [{ t: 0.08 + i * 0.27, e: 'out', hipY: -0.1, spRx: 0.12, rootY: 0 }, { t: 0.18 + i * 0.27, e: 'out', hipY: 0.02, spRx: -0.06, rootY: 0.26, fRy: 0.14, fRz: -0.1, fLy: 0.03, hdRx: -0.14, lx: 0.5, ly: 0.36, lz: 0.1, lh: 0.6, lp: -0.9, le: 0.8 }, { t: 0.3 + i * 0.27, e: 'in', hipY: -0.08, rootY: 0, fRy: 0, fLy: 0, fRz: 0, spRx: 0.06, lx: 0.46, ly: 0.1, lz: 0.16 }]), { t: 0.95, ...calm, rootY: 0 }], 0.92);
/** Head down, lips moving. */
export const pray = (s: RigSpec): Clip => make(s, 4200, [{ t: 0, ...calm }, { t: 0.15, hdRx: 0.42, spRx: 0.1, chRx: 0.06, lx: 0.06, ly: 0.18, lz: 0.4, lh: -0.3, lp: -1.2, lr: 0, le: 0.4 }, { t: 0.45, hdRx: 0.46, spRx: 0.12, chRx: 0.06, lx: 0.06, ly: 0.2, lz: 0.4, lh: -0.3, lp: -1.2, lr: 0, le: 0.4 }, { t: 0.75, hdRx: 0.42, spRx: 0.1, chRx: 0.06, lx: 0.06, ly: 0.18, lz: 0.4, lh: -0.3, lp: -1.2, lr: 0, le: 0.4 }, { t: 1, ...calm }], 0.86);
/** Weight from one bad knee to the other. */
export const stretchBack = (s: RigSpec): Clip => make(s, 2200, [{ t: 0, ...calm }, { t: 0.25, e: 'out', spRx: -0.24, chRx: -0.2, hdRx: -0.16, hipY: 0.02, lx: 0.34, ly: -0.22, lz: -0.14, lh: 2.4, lp: 0, lr: 0, le: 0.5 }, { t: 0.5, spRx: -0.28, chRx: -0.22, hdRx: -0.2, hdRz: 0.16, lx: 0.34, ly: -0.22, lz: -0.14, lh: 2.4, lp: 0, lr: 0, le: 0.5 }, { t: 0.7, spRx: 0.06, chRx: 0.02, hdRx: 0.06, hdRz: 0 }, { t: 1, ...calm }], 0.74);
