import { mulberry32 } from '@frontier/shared';
import { PAL } from '../../materials/palette.ts';
import { block, join, loft, rock, shard, tube, warp, xf, type Paint, type Poly } from '../../materials/geo/index.ts';
import { part, type Prop } from './prop.ts';
import { banner } from './stonework.ts';

/** AI-faction set: volcanic glass, lashed timber, bone, crimson rag, live ember. */

export const glass: Paint = { c: (f) => (f.nx < -0.2 && f.ny > -0.2 ? PAL.obsidianLight : PAL.obsidian), v: 0.16, top: 0.3 };
const charred: Paint = { c: '#4a3a3e', v: 0.14, top: 0.18 };

/** Cluster of leaning obsidian blades with ember at the root. */
export function shards(h: number, seed: number, n = 5, glow = true): Prop {
  const rnd = mulberry32(seed), out: Poly[] = [], base: Poly[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.28 + rnd(), d = i === 0 ? 0 : h * (0.12 + rnd() * 0.14), H = h * (i === 0 ? 1 : 0.3 + rnd() * 0.42);
    out.push(xf(shard(rnd, H, H * 0.13 + 0.05, 5, i === 0 ? 0.12 : 0.28), { p: [Math.sin(a) * d, 0, Math.cos(a) * d] }));
  }
  if (glow) for (let i = 0; i < 4; i++) { const a = i * 1.6 + rnd(); base.push(tube([[Math.sin(a) * h * 0.08, 0.02, Math.cos(a) * h * 0.08], [Math.sin(a + 0.2) * h * 0.2, 0.05, Math.cos(a + 0.2) * h * 0.2], [Math.sin(a) * h * 0.33, 0.0, Math.cos(a) * h * 0.33]], [0.05, 0.035, 0.005], 4, 0.5)); }
  const prop: Prop = [part(join(...out), glass)];
  if (glow) prop.push(part(join(...base), { c: PAL.ember, glow: 0.8, v: 0.05 }));
  return prop;
}

/** Iron fire basket on a tripod of spikes. */
export function brazier(h: number, seed: number): Prop {
  const rnd = mulberry32(seed), legs = [0, 1, 2].map((i) => { const a = i * 2.09 + 0.5; return tube([[Math.sin(a) * 0.42, -0.05, Math.cos(a) * 0.42], [Math.sin(a) * 0.14, h * 0.5, Math.cos(a) * 0.14], [Math.sin(a) * 0.4, h * 0.95, Math.cos(a) * 0.4], [Math.sin(a) * 0.48, h * 1.25, Math.cos(a) * 0.48]], [0.05, 0.05, 0.045, 0.005], 5); });
  const flames = [0, 1, 2, 3, 4].map((i) => { const a = i * 1.3, k = i === 0 ? 1 : 0.55 + rnd() * 0.25, d = i === 0 ? 0 : 0.15; return xf(loft([{ y: 0, r: 0.12 * k }, { y: 0.2 * k, r: 0.15 * k, x: 0.02 }, { y: 0.5 * k, r: 0.07 * k, x: -0.04 }, { y: 0.82 * k, r: 0.003, x: 0.05 }], { n: 5 }), { p: [Math.sin(a) * d, h * 0.86, Math.cos(a) * d] }); });
  const sway = (_x: number, y: number) => Math.max(0, y - h * 0.95) * 0.24;
  return [
    part(join(...legs, loft([{ y: h * 0.62, r: 0.12 }, { y: h * 0.72, r: 0.3 }, { y: h * 0.9, r: 0.38 }, { y: h * 0.94, r: 0.36 }], { n: 7 })), { c: '#3a3036', v: 0.12, top: 0.25 }),
    part(join(...[0, 1, 2, 3].map((i) => xf(rock(rnd, 0.13, { detail: 0 }), { p: [Math.sin(i * 1.7) * 0.16, h * 0.9, Math.cos(i * 1.7) * 0.16] }))), { c: PAL.ember, glow: 1, v: 0.1 }),
    part(join(...flames), { c: (f) => (f.y > h * 0.86 + 0.42 ? PAL.ember : PAL.emberHot), glow: 1, v: 0.04, sway }),
  ];
}

export const warBanner = (h: number, seed: number): Prop => banner(h, seed, { field: PAL.crimsonDeep, trim: PAL.crimsonBlack, mark: PAL.boneShade, pole: '#3a2c30', torn: 1, w: 0.95 });

/** Crossed stakes lashed into a barricade along x. */
export function stakes(len: number, h: number, seed: number): Prop {
  const rnd = mulberry32(seed), out: Poly[] = [], n = Math.max(3, Math.round(len / 0.55)), lash: Poly[] = [];
  for (let i = 0; i < n; i++) {
    const x = -len / 2 + (i + 0.5) * (len / n), s = i % 2 ? 1 : -1, H = h * (0.85 + rnd() * 0.35);
    out.push(xf(loft([{ y: -0.35, r: 0.09 }, { y: H - 0.35, r: 0.075 }, { y: H, r: 0.006 }], { n: 5 }), { p: [x, 0, -s * 0.22], r: [s * (0.42 + rnd() * 0.16), rnd() * 2, (rnd() - 0.5) * 0.25] }));
    if (i % 2) lash.push(xf(block(0.2, 0.16, 0.24, { bev: 0.03 }), { p: [x, h * 0.5, 0] }));
  }
  out.push(xf(loft([{ y: -len / 2, r: 0.07 }, { y: len / 2, r: 0.06 }], { n: 5 }), { r: [0, 0, Math.PI / 2], p: [0, h * 0.5, 0] }));
  return [part(join(...out), { ...charred, c: (f) => (f.y > h * 0.86 ? PAL.boneShade : '#54413f') }), part(join(...lash), { c: PAL.crimsonDeep, v: 0.1 })];
}

/** Hide tent on tusk poles; the mouth (+z) glows. */
export function tent(r: number, h: number, seed: number): Prop {
  const rnd = mulberry32(seed), n = 7, open = [0.42, Math.PI * 2 - 0.42] as const;
  const skin = warp(loft([{ y: -0.1, r }, { y: h * 0.4, r: r * 0.72 }, { y: h * 0.78, r: r * 0.28 }, { y: h * 0.92, r: r * 0.1 }], { n: 9, arc: open, thick: 0.05 }), (x, y, z) => { const a = Math.atan2(x, z); const k = 1 + 0.06 * Math.sin(a * n); return [x * k, y, z * k]; });
  const poles = [0, 1, 2, 3, 4].map((i) => { const a = 0.5 + (i / 5) * 6.28; return tube([[Math.sin(a) * r * 1.02, -0.1, Math.cos(a) * r * 1.02], [Math.sin(a) * r * 0.1, h * 0.9, Math.cos(a) * r * 0.1], [-Math.sin(a) * r * 0.2, h * 1.18 + rnd() * 0.2, -Math.cos(a) * r * 0.2]], [0.06, 0.05, 0.01], 5); });
  return [
    part(skin, { c: (f) => (f.nx * f.x + f.nz * f.z < 0 ? '#4a2a28' : f.g % 5 === 0 ? PAL.crimsonDeep : '#7a5a4c'), v: 0.12, top: 0.14, fade: [0, h * 0.4, 0.72] }),
    part(join(...poles), { c: PAL.boneShade, v: 0.08 }), part(xf(rock(rnd, 0.2, { detail: 0 }), { p: [0, 0.12, 0] }), { c: PAL.ember, glow: 0.9 }),
  ];
}

/** Heap of skull-shaped stones and ribs; cheap storytelling at the camp edge. */
export function bonePile(seed: number): Prop {
  const rnd = mulberry32(seed), out: Poly[] = [];
  for (let i = 0; i < 6; i++) out.push(xf(rock(rnd, 0.1 + rnd() * 0.07, { detail: 0, cuts: 2, squash: [1, 0.85, 1.2] }), { p: [(rnd() - 0.5) * 0.7, 0.07 + rnd() * 0.12, (rnd() - 0.5) * 0.7] }));
  for (let i = 0; i < 4; i++) out.push(xf(tube([[-0.02, 0, 0], [0.12, 0.34, 0], [0.0, 0.62, 0.05]], [0.035, 0.03, 0.004], 4), { p: [i * 0.17 - 0.3, 0, -0.1], r: [0, 0.3 * i, 0.1] }));
  return [part(join(...out), { c: PAL.boneShade, v: 0.09, top: 0.2 })];
}

/** Citadel spire: stacked glass blades around a burning slit. The AI skyline is made of these. */
export function spire(h: number, seed: number, arms = 4): Prop {
  const rnd = mulberry32(seed), out: Poly[] = [xf(shard(rnd, h, h * 0.085, 6, 0.03), {})], r = h * 0.09;
  for (let i = 0; i < arms; i++) {
    const a = (i / arms) * 6.28 + rnd() * 0.6, H = h * (0.35 + rnd() * 0.35), d = r * (0.9 + rnd() * 0.5);
    out.push(xf(shard(rnd, H, H * 0.09, 5, 0.14), { p: [Math.sin(a) * d, 0, Math.cos(a) * d] }));
  }
  const slit = join(...[0.24, 0.36, 0.47].map((t, i) => xf(block(h * 0.014, h * (0.1 - i * 0.02), h * 0.2 * (1 - t * 0.75)), { p: [0, h * t, 0], r: [0, 0.6 * i, 0.05] })));
  return [part(join(...out), glass), part(slit, { c: PAL.ember, glow: 1, v: 0 })];
}

/** Low crater cone with lava running down its face. Landmark scale: metres of radius. */
export function volcano(r: number, h: number, seed: number): Prop {
  const rnd = mulberry32(seed), n = 18;
  const lump = (x: number, y: number, z: number): readonly [number, number, number] => { const k = 1 + (rnd() - 0.5) * 0.13; return [x * k, y + (rnd() - 0.5) * h * 0.05, z * k]; };
  const cone = warp(loft([{ y: -h * 0.1, r }, { y: h * 0.25, r: r * 0.66 }, { y: h * 0.55, r: r * 0.4 }, { y: h * 0.82, r: r * 0.24 }, { y: h, r: r * 0.17, tz: 0.3 }], { n, capTop: false }), lump);
  const flow = (a: number, w: number, y1: number): Poly => {
    const pts: [number, number, number][] = []; const R = (y: number) => r * (0.83 * Math.max(0.14, 1 - y / h) ** 1.25 + 0.13);
    for (let i = 0; i <= 6; i++) { const y = h * 1.0 - (h - y1) * (i / 6), aa = a + Math.sin(i * 1.7 + a) * 0.09; pts.push([Math.sin(aa) * R(y), y, Math.cos(aa) * R(y)]); }
    return tube(pts, [w * 1.1, w, w * 0.8, w * 0.95, w * 0.6, w * 0.5, w * 0.1], 4, 0.5);
  };
  return [
    part(cone, { c: (f) => (f.y > h * 0.7 ? PAL.coal : f.g % 4 === 0 ? '#4c3c46' : '#3c3140'), v: 0.12, top: 0.25 }),
    part(loft([{ y: h * 0.86, r: r * 0.15 }, { y: h * 0.93, r: r * 0.16 }], { n: 10 }), { c: PAL.emberHot, glow: 1 }),
    part(join(flow(0.25, r * 0.03, h * 0.12), flow(-0.5, r * 0.022, h * 0.35), flow(1.0, r * 0.018, h * 0.45)), { c: PAL.ember, glow: 1, v: 0.05 }),
  ];
}

/** Cracked ground with magma in it, lying along x. `lift(x, z)` drapes it over local terrain. */
export function fissure(len: number, seed: number, lift: (x: number, z: number) => number = () => 0): Prop {
  const rnd = mulberry32(seed), n = 9, core: [number, number, number][] = [], lips: Poly[] = [], w: number[] = [];
  for (let i = 0; i <= n; i++) {
    const x = (i / n - 0.5) * len, z = Math.sin(i * 1.9 + seed) * 0.28 + (rnd() - 0.5) * 0.4;
    core.push([x, lift(x, z) + 0.015, z]); w.push(Math.sin((Math.PI * i) / n) * 0.17 * (0.7 + rnd() * 0.6) + 0.01);
    if (i > 0 && i < n) for (const s of [-1, 1]) lips.push(xf(rock(rnd, 0.17 + rnd() * 0.13, { detail: 0, cuts: 2, squash: [1.5, 0.55, 0.8] }), { p: [x + (rnd() - 0.5) * 0.3, lift(x, z + s * 0.3) + 0.03, z + s * (w[i]! + 0.13)], r: [0, rnd() * 3, 0] }));
  }
  return [part(tube(core, w, 4, 0.25), { c: (f) => (f.g % 4 === 0 ? PAL.emberHot : PAL.ember), glow: 1, v: 0.06 }), part(join(...lips), { c: PAL.coal, v: 0.14, top: 0.3 })];
}
