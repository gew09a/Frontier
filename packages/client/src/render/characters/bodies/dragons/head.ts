import { block, fin, join, xf, type Paint, type V3 } from '../../../materials/geo/index.ts';
import type { Body } from '../../body.ts';
import { horn } from '../../parts.ts';
import { hide, serpent, type Station } from './skin.ts';

/** Heads. The skull is drawn from where the neck ends, one unit long from there to the tip of the snout, and scaled. */
export interface HeadLook {
  /** Length of the skull. */ k: number;
  back: string; flank: string; belly: string;
  /** Lips and nostrils. */ dark: string; eye: string; horn: Paint; tooth: Paint; tongue?: string;
  /** Pairs of horns, left side, in units of the skull: path and thickness. */
  horns: readonly { path: readonly V3[]; r: number }[];
  /** Broad and blunt above 1, lean below. */ wide?: number;
  /** Height of a blade along the nose; 0 leaves it bare. */ crest?: number;
  /** Beaked: the tip hooks over the jaw. */ hook?: number;
  /** Length of everything before the eyes: 1 is lean and long, 0.6 a pup's. */ snout?: number;
}

export function dragonHead(b: Body, k: HeadLook): void {
  const K = k.k, W = k.wide ?? 1, hook = k.hook ?? 0.06, S = k.snout ?? 1, far = (z: number): number => (z > 0.3 ? 0.3 + (z - 0.3) * S : z), at = (p: V3): V3 => [p[0] * K, p[1] * K, far(p[2]) * K];
  const skull: Station[] = [
    { z: -0.16, y: 0.0, w: 0.15 * W, h: 0.16, d: 0.9 }, { z: 0.0, y: 0.045, w: 0.2 * W, h: 0.175, d: 0.75, sq: 0.2 }, { z: 0.16, y: 0.06, w: 0.205 * W, h: 0.155, d: 0.6, sq: 0.35 }, { z: 0.3, y: 0.045, w: 0.165 * W, h: 0.12, d: 0.55, sq: 0.4 },
    { z: 0.5, y: 0.015, w: 0.125 * W, h: 0.09, d: 0.55, sq: 0.45 }, { z: 0.72, y: 0.005, w: 0.108 * W, h: 0.085, d: 0.55, sq: 0.45 }, { z: 0.88, y: -0.005, w: 0.092 * W, h: 0.085, d: 0.55, sq: 0.4 }, { z: 0.98, y: -0.04, w: 0.045 * W, h: 0.06, d: 0.5 + hook * 6 },
  ];
  const s = (l: readonly Station[]): Station[] => l.map((q) => ({ ...q, z: far(q.z) * K, y: q.y * K, w: q.w * K, h: q.h * K }));
  b.part('head', serpent(s(skull), 10), hide(10, k.back, k.flank, k.belly, { at: [0.3, 0.72], mark: (f, r) => (r > 0.55 && r < 0.75 && f.z > 0.3 * K ? k.dark : null) }));
  // Mouth, tongue, and the jaw on its own bone.
  b.part('jaw', serpent(s([{ z: -0.02, y: 0.0, w: 0.135 * W, h: 0.03, d: 2.4, sq: 0.4 }, { z: 0.2, y: -0.01, w: 0.12 * W, h: 0.028, d: 2.2, sq: 0.4 }, { z: 0.5, y: -0.005, w: 0.085 * W, h: 0.026, d: 1.9, sq: 0.4 }, { z: 0.72, y: 0.0, w: 0.07 * W, h: 0.028, d: 1.7, sq: 0.4 }, { z: 0.83, y: 0.012, w: 0.035 * W, h: 0.02, d: 1.4 }]), 8), { v: 0.07, top: 0.15, c: (f) => (f.ny > 0.6 ? '#6e2b35' : f.ny < -0.4 ? k.belly : k.flank) });
  b.part('jaw', xf(block(0.07, 0.022, 0.5 * S, { bev: 0.006, tx: 0.7 }), { p: at([0, 0.04, 0.36]), s: K }), { c: k.tongue ?? '#a5404a', v: 0.05, line: 0 });
  const teeth = (y: number, len: number, zs: readonly number[], half: (z: number) => number, down: 1 | -1) => join(...zs.flatMap((z, i) => [-1, 1].map((d) => horn([at([d * half(z), y, z]), at([d * (half(z) + 0.006), y - down * len * 0.55 * (i % 3 ? 0.7 : 1), z + 0.01]), at([d * half(z) * 0.98, y - down * len * (i % 3 ? 0.7 : 1), z - 0.008])], 0.017 * K, 4))));
  b.part('head', teeth(-0.045, 0.085, [0.84, 0.76, 0.66, 0.57, 0.48, 0.39], (z) => (0.155 - 0.075 * z) * W, 1), k.tooth);
  b.part('jaw', teeth(0.02, 0.07, [0.72, 0.63, 0.53, 0.43, 0.33], (z) => (0.125 - 0.075 * z) * W, -1), k.tooth);
  // Brow: a heavy ridge that shades the eye and runs out into a spike. It is what makes it scowl.
  b.sides((d) => {
    const m = (p: ReturnType<typeof horn>) => b.mir(d, p);
    b.part('head', m(horn([at([0.09 * W, 0.12, 0.42]), at([0.165 * W, 0.17, 0.26]), at([0.215 * W, 0.19, 0.08]), at([0.25 * W, 0.235, -0.1])], 0.055 * K, 5)), { c: k.back, v: 0.06, top: 0.2 });
    b.part('head', m(xf(block(0.03, 0.055, 0.12, { bev: 0.012, tz: 0.6 }), { p: at([0.172 * W, 0.092, 0.235]), r: [0.12, -0.24, 0.12], s: K })), { c: k.eye, glow: 0.95, v: 0, top: 0, line: 0 });
    b.part('head', m(xf(block(0.034, 0.05, 0.02, { bev: 0.004 }), { p: at([0.174 * W, 0.092, 0.24]), r: [0.12, -0.24, 0.12], s: K })), { c: '#171216', v: 0, line: 0 });
    b.part('head', m(horn([at([0.05 * W, 0.075, 0.96]), at([0.075 * W, 0.1, 0.88]), at([0.08 * W, 0.075, 0.76])], 0.036 * K, 5)), { c: k.back, v: 0.06, top: 0.2 });
    b.part('head', m(xf(block(0.026, 0.02, 0.05, { bev: 0.005 }), { p: at([0.078 * W, 0.062, 0.9]), r: [0.5, -0.35, 0], s: K })), { c: k.dark, v: 0, line: 0 });
    // Cheek and the hinge of the jaw.
    b.part('head', m(join(horn([at([0.17 * W, -0.05, 0.06]), at([0.235 * W, -0.07, -0.06]), at([0.27 * W, -0.05, -0.2])], 0.042 * K, 5), horn([at([0.16 * W, -0.085, 0.13]), at([0.2 * W, -0.14, 0.04]), at([0.21 * W, -0.17, -0.07])], 0.032 * K, 4))), k.horn);
    for (const h of k.horns) b.part('head', m(horn(h.path.map(at), h.r * K, 6)), k.horn);
  });
  if (k.crest) b.part('head', fin([at([0, 0.09, 0.86]), at([0, 0.09, 0.6]), at([0, 0.14, 0.34]), at([0, 0.2, 0.1])], [at([0, 0.09 + k.crest * 0.5, 0.8]), at([0, 0.1 + k.crest, 0.5]), at([0, 0.15 + k.crest, 0.22]), at([0, 0.2 + k.crest * 1.2, -0.08])], 0.022 * K, 0.005 * K), k.horn);
}

/** Row of blades along the back: where each stands (y, z of its foot), how high, how long, leaning back. */
export const ridge = (list: readonly (readonly [y: number, z: number, h: number, l: number])[], t = 0.035) =>
  join(...list.map(([y, z, h, l]) => fin([[0, y, z + l * 0.5], [0, y, z], [0, y, z - l * 0.5]], [[0, y + h * 0.35, z + l * 0.22], [0, y + h * 0.8, z - l * 0.28], [0, y + h, z - l * 0.85]], t, 0.006)));
