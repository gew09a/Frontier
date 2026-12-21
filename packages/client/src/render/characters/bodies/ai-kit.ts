import { mulberry32 } from '@frontier/shared';
import { PAL } from '../../materials/palette.ts';
import { blade, join, loft, tube, xf, type BladeStation, type Facet, type Paint, type Poly, type V3 } from '../../materials/geo/index.ts';
import { horn } from '../parts.ts';

/** The AI faction's shared costume vocabulary: violet-black glassy plate, ash, bone, ember seams. */

export const obsidian: Paint = { c: PAL.obsidian, v: 0.16, top: 0.32 };
export const obsidianLight: Paint = { c: PAL.obsidianLight, v: 0.12, top: 0.25 };
export const ember: Paint = { c: PAL.ember, glow: 0.85, v: 0, top: 0, line: 0 };
export const emberHot: Paint = { c: PAL.emberHot, glow: 1, v: 0, top: 0, line: 0 };
export const bone: Paint = { c: PAL.bone, v: 0.06, top: 0.16 };
export const rag: Paint = { c: PAL.crimsonDeep, v: 0.12 };

/** Glowing seam along a jagged path, half sunk into the surface it runs over. */
export const seam = (path: readonly V3[], w: number): Poly => tube(path, path.map((_, i) => (i === 0 || i === path.length - 1 ? w * 0.25 : w * (i % 2 ? 1 : 0.7))), 4, 0.55);

/** Blade with a molten leading edge: facet 0/5 is the left (leading) bevel. */
export const emberEdge = (body: string) => (f: Facet): string => { const k = f.g % 6; return k === 0 || k === 5 ? PAL.ember : k === 2 || k === 3 ? PAL.obsidianLight : body; };
export const emberEdgeGlow = (f: Facet): number => { const k = f.g % 6; return k === 0 || k === 5 ? 0.9 : 0; };

/** Teeth along the leading edge. */
export function jagged(len: number, w: number, t: number, teeth: number, seed: number): Poly {
  const r = mulberry32(seed), st: BladeStation[] = [{ y: 0, l: w * 0.4, r: w * 0.35, t }];
  for (let i = 0; i < teeth; i++) {
    const a = (i + 0.35) / teeth, b = (i + 1) / teeth, k = 1 - a * 0.45;
    st.push({ y: len * (0.04 + a * 0.82), l: w * (0.78 + r() * 0.2) * k, r: w * 0.36 * k, t: t * k, b: w * 0.2 });
    st.push({ y: len * (0.04 + (b - 0.02) * 0.82), l: w * 0.42 * k, r: w * (0.3 + r() * 0.08) * k, t: t * k, b: w * 0.14 });
  }
  st.push({ y: len, l: -w * 0.05, r: w * 0.09, t: t * 0.2 });
  return blade(st);
}

/** A ring of upward spikes: crowns. `h(i)` sets each height. */
export function crown(n: number, r: number, rz: number, h: (i: number) => number, w: number, flare: number, arc = Math.PI * 2, start = 0): Poly {
  const out: Poly[] = [];
  for (let i = 0; i < n; i++) {
    const a = start + (i / (arc >= 6.28 ? n : n - 1)) * arc, x = Math.sin(a), z = Math.cos(a), H = h(i);
    out.push(tube([[x * r, -0.03, z * rz], [x * (r + flare * 0.6), H * 0.45, z * (rz + flare * 0.6)], [x * (r + flare * 0.7), H, z * (rz + flare * 0.7)]], [w, w * 0.7, 0.002], 4));
  }
  return join(...out);
}

export const spike = (base: V3, tip: V3, r: number, n = 4): Poly => horn([base, [(base[0] + tip[0]) / 2, (base[1] + tip[1]) / 2 + 0.01, (base[2] + tip[2]) / 2], tip], r, n);

/** Three-lame spiked pauldron, authored for the left side. */
export function warPauldron(size: number): { shell: Poly; rim: Poly; spikes: Poly } {
  const t = { p: [0.06 * size, 0.02, 0] as V3, r: [0, 0, -0.32] as V3 };
  return {
    shell: xf(join(
      loft([{ y: -0.12 * size, rx: 0.2 * size, rz: 0.23 * size, sq: 0.45 }, { y: 0.0, rx: 0.19 * size, rz: 0.215 * size, sq: 0.45 }, { y: 0.09 * size, rx: 0.11 * size, rz: 0.13 * size, sq: 0.3, x: -0.02 * size }], { n: 8 }),
      loft([{ y: -0.26 * size, rx: 0.16 * size, rz: 0.19 * size, sq: 0.4 }, { y: -0.1 * size, rx: 0.175 * size, rz: 0.205 * size, sq: 0.4 }], { n: 8 }),
    ), t),
    rim: xf(loft([{ y: -0.15 * size, rx: 0.205 * size, rz: 0.238 * size, sq: 0.45 }, { y: -0.115 * size, rx: 0.21 * size, rz: 0.242 * size, sq: 0.45 }], { n: 8 }), t),
    spikes: xf(join(
      horn([[0.1 * size, 0.02 * size, 0], [0.24 * size, 0.12 * size, -0.02 * size], [0.3 * size, 0.34 * size, -0.05 * size]], 0.07 * size, 5),
      horn([[0.12 * size, 0.0, 0.12 * size], [0.26 * size, 0.06 * size, 0.16 * size], [0.33 * size, 0.2 * size, 0.18 * size]], 0.045 * size, 4),
      horn([[0.12 * size, 0.0, -0.12 * size], [0.26 * size, 0.06 * size, -0.17 * size], [0.33 * size, 0.2 * size, -0.21 * size]], 0.045 * size, 4),
    ), t),
  };
}
