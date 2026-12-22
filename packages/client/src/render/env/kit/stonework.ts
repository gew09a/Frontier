import { mulberry32 } from '@frontier/shared';
import { PAL } from './palette.ts';
import { block, cloth, clothRow, dome, join, loft, rock, tube, warp, xf, type Paint, type Poly, type V3 } from '../../materials/geo/index.ts';
import { part, type Prop } from './prop.ts';

/** Player-side building set: warm stone, timber, cream plaster, brass, teal and crimson cloth. */

const stonePaint = (h: number, moss = true): Paint => ({ v: 0.1, top: 0.16, c: (f) => (moss && f.ny > 0.8 && f.y > h * 0.3 ? '#68684a' : f.g % 3 === 0 ? PAL.stoneShade : PAL.stone), fade: [-0.1, h * 0.4, 0.72] });
const timber: Paint = { c: PAL.wood, v: 0.1, top: 0.14 };

/** Broken column on a plinth, filling a circle collider of radius `r`. */
export function ruinColumn(r: number, h: number, seed: number): Prop {
  const rnd = mulberry32(seed), parts: Poly[] = [], col = r * 0.74;
  parts.push(xf(block(r * 1.72, 0.3, r * 1.72, { bev: 0.06, y0: -0.12 }), { r: [0, rnd() * 0.3, 0] }), xf(block(r * 1.44, 0.2, r * 1.44, { bev: 0.05, y0: 0.18 }), { r: [0, rnd() * 0.3 + 0.1, 0] }));
  let y = 0.38, ox = 0, oz = 0;
  const drums = Math.max(2, Math.round((h - 0.6) / 0.75)), dh = (h - 0.55) / drums;
  for (let i = 0; i < drums; i++) {
    ox += (rnd() - 0.5) * 0.07; oz += (rnd() - 0.5) * 0.07;
    const last = i === drums - 1, k = col * (1 - i * 0.025);
    parts.push(xf(loft([
      { y: 0.0, r: k * 0.95 }, { y: dh * 0.08, r: k }, { y: dh * 0.9, r: k * 0.985 }, { y: dh * 0.985, r: k * 0.93, tz: last ? 0.5 : 0, tx: last ? -0.35 : 0 },
    ], { n: 10 }), { p: [ox, y, oz], r: [0, rnd() * 3, 0] }));
    y += dh;
  }
  const rub = [0, 1, 2, 3].map((i) => { const a = rnd() * 6.28, d = r * (0.8 + rnd() * 0.3); return xf(rock(rnd, 0.12 + rnd() * 0.14, { detail: 0, cuts: 3 }), { p: [Math.sin(a) * d, 0.08, Math.cos(a) * d], r: [0, i, 0] }); });
  // Brass collar left over from better days; keeps the ruin on the players' side of the palette.
  const band = loft([{ y: 0.4 + dh * 0.95, r: col * 1.02 }, { y: 0.4 + dh * 1.1, r: col * 1.02 }], { n: 10 });
  return [part(join(...parts, ...rub), stonePaint(h, false)), part(band, { c: PAL.brassDark, v: 0.08, top: 0.2 })];
}

/** Dry-stone wall `len` long, centred, running along x. `ruin` 0 intact … 1 mostly fallen. */
export function wall(len: number, h: number, seed: number, ruin = 0.4, depth = 0.55): Prop {
  const rnd = mulberry32(seed), stones: Poly[] = [], rows = Math.max(1, Math.round(h / 0.34)), rh = h / rows;
  // Height profile: a couple of random bites taken out of the top.
  const bite = [rnd(), rnd()].map((a) => ({ x: (a - 0.5) * len, w: len * (0.12 + rnd() * 0.2), d: ruin * (0.5 + rnd() * 0.9) }));
  const top = (x: number) => rows * (1 - Math.min(0.85, Math.max(...bite.map((b) => b.d * Math.max(0, 1 - Math.abs(x - b.x) / b.w)))));
  for (let j = 0; j < rows; j++) {
    let x = -len / 2 + (j % 2 ? -0.18 : 0);
    while (x < len / 2 - 0.12) {
      const w = Math.min(0.5 + rnd() * 0.55, len / 2 - x + 0.1), cx = x + w / 2;
      if (j < top(cx)) stones.push(xf(block(w * 0.97, rh * 1.02, depth * (1 - j * 0.07) * (0.9 + rnd() * 0.16), { bev: 0.045 }), { p: [cx, rh * (j + 0.5) - 0.06, (rnd() - 0.5) * 0.05], r: [(rnd() - 0.5) * 0.05, (rnd() - 0.5) * 0.09, (rnd() - 0.5) * 0.05] }));
      x += w;
    }
  }
  for (let i = 0; i < 2 + ruin * 4; i++) stones.push(xf(rock(rnd, 0.1 + rnd() * 0.16, { detail: 0, cuts: 3 }), { p: [(rnd() - 0.5) * len, 0.05, (rnd() > 0.5 ? 1 : -1) * (depth * 0.6 + rnd() * 0.3)] }));
  return [part(join(...stones), stonePaint(h))];
}

/** Split-rail fence that fits a box collider: `hx` half length, `h` tall. */
export function fence(hx: number, h: number, seed: number): Prop {
  const rnd = mulberry32(seed), out: Poly[] = [], n = Math.max(2, Math.round((hx * 2) / 1.2) + 1);
  for (let i = 0; i < n; i++) out.push(xf(block(0.17, h * (1 + rnd() * 0.14) + 0.2, 0.17, { bev: 0.03, tx: 0.75, tz: 0.75, y0: -0.2 }), { p: [-hx + 0.1 + (i / (n - 1)) * (hx * 2 - 0.2), 0, 0], r: [(rnd() - 0.5) * 0.12, rnd(), (rnd() - 0.5) * 0.12] }));
  for (const y of [h * 0.42, h * 0.8]) out.push(xf(warp(block(hx * 2.06, 0.13, 0.075, { bev: 0.02 }), (x, yy, z) => [x, yy + Math.sin(x * 1.7 + y) * 0.03, z]), { p: [0, y, 0.1], r: [0, 0, (rnd() - 0.5) * 0.09] }));
  out.push(xf(block(hx * 1.15, 0.11, 0.06, { bev: 0.02 }), { p: [hx * 0.2, h * 0.6, -0.1], r: [0, 0, 0.32 + rnd() * 0.15] }));
  return [part(join(...out), { ...timber, fade: [0, h * 0.6, 0.75] })];
}

/** Sharpened-log palisade along x. */
export function palisade(len: number, h: number, seed: number, c: string = PAL.wood): Prop {
  const rnd = mulberry32(seed), out: Poly[] = [], n = Math.round(len / 0.36);
  for (let i = 0; i < n; i++) {
    const H = h * (0.86 + rnd() * 0.24), r = 0.17 + rnd() * 0.03;
    out.push(xf(loft([{ y: -0.2, r }, { y: H - 0.3, r: r * 0.95 }, { y: H, r: 0.015 }], { n: 6 }), { p: [-len / 2 + (i + 0.5) * (len / n), 0, (rnd() - 0.5) * 0.08], r: [(rnd() - 0.5) * 0.08, rnd() * 3, (rnd() - 0.5) * 0.08] }));
  }
  return [part(join(...out), { c, v: 0.12, top: 0.14, fade: [0, h * 0.4, 0.72] }), part(xf(block(len, 0.12, 0.1), { p: [0, h * 0.58, 0.19] }), { c: PAL.woodDark, v: 0.08 })];
}

/** Pole banner. `side` true hangs the cloth from a crossbar; it sways more toward the hem. */
export function banner(h: number, seed: number, o: { field?: string; trim?: string; mark?: string; pole?: string; torn?: number; w?: number } = {}): Prop {
  const rnd = mulberry32(seed), w = o.w ?? 0.8, len = h * 0.46, torn = o.torn ?? 0, field = o.field ?? PAL.teal, trim = o.trim ?? PAL.brass;
  const sheet = xf(cloth({ w0: w, w1: w * 0.94, len, cols: 6, rows: 6, thick: 0.02, pleat: 0.02, hem: (u) => (torn ? torn * Math.sin(u * 9 + rnd()) * 0.22 : 0.2 * (1 - Math.abs(u))) }), { p: [0, h * 0.93, 0.07] });
  const sway = (_x: number, y: number) => Math.max(0, h * 0.93 - y) ** 1.3 * 0.16;
  const mark = [0, 1, 2].map((i) => xf(block(0.07, w * (0.42 - i * 0.06), 0.012), { p: [0, h * 0.93 - len * 0.42, 0.085], r: [0, 0, i * 1.047] }));
  return [
    part(join(loft([{ y: -0.2, r: 0.065 }, { y: h, r: 0.045 }], { n: 6 }), tube([[-w * 0.58, h * 0.94, 0.05], [w * 0.58, h * 0.94, 0.05]], [0.032, 0.032], 5)), { c: o.pole ?? PAL.woodDark, v: 0.08 }),
    part(loft([{ y: h, r: 0.05 }, { y: h + 0.07, r: 0.09 }, { y: h + 0.26, r: 0.004 }], { n: 5 }), { c: trim, top: 0.2 }),
    part(sheet, { c: (f) => (clothRow(f.g, 6) === 5 || clothRow(f.g, 6) === 0 ? trim : field), v: 0.07, sway }),
    part(join(...mark), { c: o.mark ?? PAL.cream, v: 0.03, sway }),
  ];
}

export function lanternPost(h: number): Prop {
  return [
    part(join(loft([{ y: -0.2, r: 0.09 }, { y: h, r: 0.06 }], { n: 6 }), tube([[0, h * 0.95, 0], [0.24, h * 1.0, 0], [0.42, h * 0.94, 0]], [0.045, 0.04, 0.03], 5)), timber),
    part(join(xf(loft([{ y: -0.3, r: 0.1 }, { y: -0.26, r: 0.12 }], { n: 6 }), { p: [0.42, h * 0.92, 0] }), xf(loft([{ y: -0.08, r: 0.13 }, { y: 0.05, r: 0.02 }], { n: 6 }), { p: [0.42, h * 0.92, 0] })), { c: PAL.brassDark, top: 0.2 }),
    part(xf(loft([{ y: -0.26, r: 0.075 }, { y: -0.08, r: 0.085 }], { n: 6 }), { p: [0.42, h * 0.92, 0] }), { c: '#ffd98a', glow: 1, v: 0 }),
  ];
}

/** Gable-roofed cottage; walls plaster over stone footing, exposed timber. Tier 2+ adds a storey. */
export function house(w: number, d: number, seed: number, storeys = 1, roof: string = PAL.crimson): Prop {
  const rnd = mulberry32(seed), wh = 2.1 * storeys, out: Prop = [];
  out.push(part(block(w * 1.04, 0.5, d * 1.04, { bev: 0.06, y0: -0.2 }), { c: PAL.stoneShade, v: 0.09 }));
  out.push(part(block(w, wh, d, { y0: 0.3, tx: 1.05, tz: 1.05 }), { c: PAL.cream, v: 0.05, fade: [0.3, 1.4, 0.82] }));
  const beams: Poly[] = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) beams.push(xf(block(0.2, wh + 0.1, 0.2, { y0: 0.3 }), { p: [(sx * w) / 2, 0, (sz * d) / 2], r: [sz * 0.02, 0, -sx * 0.02] }));
  for (let s = 0; s <= storeys; s++) for (const sz of [-1, 1]) beams.push(xf(block(w * 1.06, 0.16, 0.14), { p: [0, 0.38 + s * 2.05, (sz * d) / 2 + sz * 0.04] }));
  for (const sx of [-1, 1]) beams.push(xf(block(0.13, 1.7, 0.1), { p: [sx * w * 0.3, 1.3, d / 2 + 0.05], r: [0, 0, sx * 0.55] }));
  out.push(part(join(...beams), { c: PAL.woodDark, v: 0.09 }));
  const eave = wh + 0.25, ridge = eave + w * 0.55, over = 0.4;
  const roofPoly: Poly = {
    p: [-w / 2 - over, eave - 0.15, d / 2 + over, w / 2 + over, eave - 0.15, d / 2 + over, 0, ridge, d / 2 + over * 0.7, -w / 2 - over, eave - 0.15, -d / 2 - over, w / 2 + over, eave - 0.15, -d / 2 - over, 0, ridge, -d / 2 - over * 0.7],
    f: [0, 2, 5, 0, 5, 3, 1, 4, 5, 1, 5, 2, 0, 1, 2, 4, 3, 5, 0, 3, 4, 0, 4, 1], g: [0, 0, 1, 1, 2, 3, 4, 4],
  };
  out.push(part(roofPoly, { c: (f) => (f.g < 2 ? roof : f.g < 4 ? PAL.cream : PAL.woodDark), v: 0.06, top: 0.2 }));
  // Shingle courses give the big roof planes a readable scale.
  const course: Poly[] = [];
  for (const sx of [-1, 1]) for (let i = 1; i < 5; i++) { const t = i / 5; course.push(xf(block(0.32, 0.07, d + over * 1.7), { p: [sx * (w / 2 + over) * (1 - t), eave - 0.13 + (ridge - eave + 0.15) * t, 0], r: [0, 0, -sx * Math.atan2(ridge - eave, w / 2 + over)] })); }
  out.push(part(join(...course), { c: roof, v: 0.14, top: 0.05 }));
  out.push(part(xf(block(0.75, 1.45, 0.12, { y0: 0 }), { p: [-w * 0.12, 0.3, d / 2 + 0.03] }), { c: PAL.leatherDark, v: 0.08 }));
  for (let s = 0; s < storeys; s++) out.push(part(xf(block(0.55, 0.6, 0.1), { p: [w * 0.27, 1.35 + s * 2.05, d / 2 + 0.06] }), { c: '#ffd58a', glow: 0.55, v: 0.05 }));
  const cx = w * 0.24 * (rnd() > 0.5 ? 1 : -1);
  out.push(part(xf(block(0.5, 1.5, 0.5, { bev: 0.05, y0: 0 }), { p: [cx, ridge - w * 0.32, -d * 0.2] }), { c: PAL.stone, v: 0.1 }));
  return out;
}

/** Round tower with crenellations and optional cone roof. */
export function tower(r: number, h: number, seed: number, roof: string | null = PAL.teal): Prop {
  const rnd = mulberry32(seed), out: Prop = [], n = 10;
  out.push(part(loft([{ y: -0.5, r: r * 1.16 }, { y: h * 0.12, r: r * 1.04 }, { y: h * 0.86, r: r * 0.96 }, { y: h * 0.9, r: r * 1.14 }, { y: h, r: r * 1.14 }], { n }), { v: 0.07, c: (f) => (f.g % 7 === 0 ? PAL.stoneShade : PAL.stone), fade: [0, h * 0.4, 0.75] }));
  const teeth: Poly[] = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; teeth.push(xf(block(r * 0.42, r * 0.4, r * 0.24, { y0: 0 }), { p: [Math.sin(a) * r * 1.04, h, Math.cos(a) * r * 1.04], r: [0, a, 0] })); }
  out.push(part(join(...teeth), { c: PAL.stone, v: 0.08 }));
  if (roof) out.push(part(loft([{ y: h + r * 0.15, r: r * 1.02 }, { y: h + r * 1.1, r: r * 0.56 }, { y: h + r * 2.3, r: 0.02 }], { n: 8 }), { c: roof, v: 0.08, top: 0.18, surf: 'slate' }));
  for (let i = 0; i < 3; i++) { const a = rnd() * 1.4 - 0.7, y = h * (0.35 + i * 0.2); out.push(part(xf(block(r * 0.16, r * 0.42, 0.12), { p: [Math.sin(a) * r * 1.0, y, Math.cos(a) * r * 1.0], r: [0, a, 0] }), { c: '#ffd58a', glow: 0.6, v: 0 })); }
  return out;
}

/** Walled keep used as the friendly landmark; `k` scales it. Front faces +z. */
export function keep(k: number, seed: number): { prop: Prop; at: V3; yaw?: number }[] {
  const s = 1.0 * k, wallProp = (len: number, h: number): Prop => {
    const teeth: Poly[] = [], n = Math.round(len / (0.9 * s));
    for (let i = 0; i < n; i += 2) teeth.push(xf(block(0.8 * s, 0.7 * s, 0.9 * s, { y0: 0 }), { p: [-len / 2 + (i + 0.5) * (len / n), h, 0] }));
    return [part(join(block(len, h + 1, 1.1 * s, { y0: -1, tz: 0.86 }), ...teeth), { c: PAL.stone, v: 0.07, top: 0.12, fade: [0, h * 0.6, 0.78] })];
  };
  const T = (r: number, h: number, i: number, roof: string | null) => tower(r * s, h * s, seed + i, roof);
  return [
    { prop: T(2.6, 17, 1, PAL.teal), at: [0, 0, -3 * s] }, { prop: T(1.9, 11, 2, PAL.crimson), at: [-8 * s, 0, 2 * s] }, { prop: T(1.9, 12.5, 3, PAL.crimson), at: [8 * s, 0, 2 * s] },
    { prop: T(1.6, 14, 4, PAL.teal), at: [-3.8 * s, 0, -5.5 * s] }, { prop: T(1.4, 9, 5, PAL.teal), at: [3.2 * s, 0, 3.2 * s] }, { prop: T(1.4, 9, 6, PAL.teal), at: [-3.2 * s, 0, 3.2 * s] },
    { prop: wallProp(16 * s, 6 * s), at: [0, 0, 2 * s] }, { prop: wallProp(10 * s, 8 * s), at: [0, 0, -5 * s] },
    { prop: [part(xf(block(9 * s, 9 * s, 7 * s, { y0: 0, tx: 0.95, tz: 0.95 }), {}), { c: PAL.stone, v: 0.06, fade: [0, 6 * s, 0.8] }), part(xf(dome([[-1.1, 0], [1.1, 0], [1.1, 2.2], [0, 3.2], [-1.1, 2.2]], [{ s: 1, z: 0 }, { s: 0.98, z: 0.05 }]), { s, p: [0, 0, 2.65 * s] }), { c: PAL.leatherDark })], at: [0, 0, 0] },
  ];
}
