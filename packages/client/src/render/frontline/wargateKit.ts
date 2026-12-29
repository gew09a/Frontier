import { mulberry32 } from '@frontier/shared';
import { GATES, GATE_FORM } from '@frontier/shared/frontline';
import { block, join, loft, rock, tube, xf, type Poly, type V3 } from '../materials/geo/index.ts';
import type { Detail } from '../env/kit/carpentry.ts';
import { part, type Prop } from '../env/kit/prop.ts';
import { BONE, CHALK, COAL, DARK, EMBER, HIDES, IVORY, LASH, OCHRE, POLE, hides, pole, rag, ring, skull, tusk } from './nativeKit.ts';

/**
 * A war gate: what the singers of the Vhar raise behind our lines, and the three drums that hold it open. Two tusks as high as a house, pines leaned
 * against them, hides laced between, chalk and ochre on the hides. What hangs in the way through is smoke, with their fires behind it (wargates.ts).
 */
/** Half the width of the way through at a height, for each size: the tusks run along it, and the smoke ends behind them. */
export function mouthHalf(size: number, y: number): number { const { open, high } = GATE_FORM[GATES[size]!], t = Math.max(0, Math.min(1, y / high)); return open * (1 + 0.26 * Math.sin(Math.PI * t * 0.78)) * Math.sqrt(1 - t ** 2.5); }

export function wargate(size: 0 | 1 | 2, d: Detail): Prop {
  const { open: O, high: H } = GATE_FORM[GATES[size]!], r = mulberry32(size * 31 + 907), out: Prop = [], w = 0.2 + H * 0.03, D = 0.3 + H * 0.035, B = O + H * 0.44, TOP = H * 1.36, n = d ? 4 : 8;
  const half = (y: number): number => mouthHalf(size, y), side = (y: number): number => B * (1 - y / TOP);
  // The two that carry it. They cross above, and neither gives way.
  const long = [0, 0.16, 0.34, 0.52, 0.7, 0.84, 0.94].map((t) => t * H);
  for (const s of [-1, 1]) {
    const line: V3[] = long.map((y, i): V3 => [s * (half(y) + w * 0.75), i ? y : -0.7, s * 0.1]); line.push([s * w * 0.4, H * 1.03, s * 0.22], [-s * O * 0.36, H * 1.12, s * 0.3], [-s * O * 0.62, H * 1.24, s * 0.26]);
    out.push(part(tusk(line, w, d), IVORY));
    // Smaller ones from the foot, pointing at whoever comes, and at whoever comes out.
    for (const [x, z, k] of [[w * 2.1, D + 0.55, 0.42], [w * 3.6, D + 0.35, 0.3]] as const) out.push(part(tusk([[s * (O + x), -0.4, z], [s * (O + x + 0.35), H * k * 0.45, z + 0.65], [s * (O + x + 0.1), H * k, z + 0.75]], w * 0.52, d), IVORY));
  }
  // Pines on both sides, from the foot to where they cross, and a good way on; whatever its people killed last hangs on the ends.
  const ends: V3[] = []; const pines: Poly[] = [];
  for (const s of [-1, 1]) for (const [i, z] of [-D, 0.05, D].entries()) { if (d && i === 1) continue; const over = 1.12 + r() * 0.14, tip: V3 = [-s * B * (over - 1), TOP * over, z * 0.3 + s * 0.14]; pines.push(pole([s * (B + (i === 1 ? 0.35 : 0)), -0.5, z * 1.25], tip, w * 0.62, w * 0.34, d ? 4 : 7)); ends.push(tip); }
  out.push(part(join(...pines), POLE));
  // Hides between tusk and pine, on both faces; above the shoulder they end, and one sees the sky through what is left.
  for (const s of [-1, 1]) for (const f of [-1, 1]) out.push(...hides(r, size ? 2 : 1, size > 1 ? 3 : 2, (u, v, off) => { const y = 0.18 + v * H * 0.86, a = half(y) + w * 0.5, b = Math.max(a + 0.05, side(y) + 0.1); return [s * (a + (b - a) * u), y - 0.1 * Math.sin(u * 9) * v, f * (D * 0.62 + off * 0.7)]; }, [s * (O + 1), H * 0.4, -f * 6], d));
  out.push(part(join(...[-1, 1].map((s) => pole([s * (half(H * 0.42) - 0.1), H * 0.42, D * 0.8], [s * (side(H * 0.42) + 0.5), H * 0.43, D * 0.9], w * 0.3, w * 0.26, d ? 4 : 6))), POLE));
  // The head over the way in: the largest they had.
  out.push(...skull([0, H * 1.05, D + 0.25], 0.72 + size * 0.42, d, { tilt: 0.16 }));
  for (const s of [-1, 1]) out.push(rag([s * O * 0.62, TOP * 0.9, D * 0.4], 0.5 + size * 0.2, H * 0.24, 0, HIDES[s > 0 ? 3 : 0]!, d, 0.09), rag([s * (side(H * 0.42) - 0.1), H * 0.42, D * 1.05], 0.55 + size * 0.2, H * 0.22, 0, HIDES[s > 0 ? 1 : 3]!, d, 0.08));
  // Fire in bowls of bone, one on either side.
  const bowl = (s: number): V3 => [s * (O + w * 2 + 0.75), 0, D + 1.35];
  out.push(part(join(...[-1, 1].map((s) => { const [x, , z] = bowl(s); return xf(loft([{ y: 0.95, r: 0.2 }, { y: 1.1, r: 0.46 }, { y: 1.32, r: 0.58 }, { y: 1.36, r: 0.5 }], { n: d ? 6 : 12 }), { p: [x, 0, z] }); })), { ...DARK, c: '#2a211b' }), part(join(...[-1, 1].map((s) => { const [x, , z] = bowl(s); return xf(rock(mulberry32(5), 0.44, { detail: d ? 0 : 1, cuts: 3, squash: [1, 0.5, 1] }), { p: [x, 1.38, z] }); })), COAL));
  if (d) return out;
  out.push(part(join(...[-1, 1].flatMap((s) => { const [x, , z] = bowl(s); return [0, 1, 2].map((i) => { const a = i * 2.094 + 0.5; return tusk([[x + Math.sin(a) * 0.62, -0.2, z + Math.cos(a) * 0.62], [x + Math.sin(a) * 0.5, 0.6, z + Math.cos(a) * 0.5], [x + Math.sin(a) * 0.62, 1.7, z + Math.cos(a) * 0.62]], 0.075, d); }); })), BONE));
  out.push(part(join(...[-1, 1].flatMap((s) => { const [x, , z] = bowl(s); return [0, 1, 2, 3].map((i) => xf(loft([{ y: 0, r: 0.13 }, { y: 0.24, r: 0.09, x: 0.03 }, { y: 0.52 + (i % 2) * 0.16, r: 0.01, x: 0.07 }], { n: 5 }), { p: [x + Math.sin(i * 1.7) * 0.2, 1.42, z + Math.cos(i * 1.7) * 0.2], r: [0, i, 0] })); })), EMBER));
  // Where anything touches anything it is lashed.
  out.push(part(join(...[-1, 1].flatMap((s) => [0.42, 0.66].map((t) => ring([s * (half(H * t) + w * 0.75), H * t, 0], w * 1.18, w * 1.5, 9, [0, 0, s * (0.12 + t * 0.3)]))), ring([0, H * 1.01, 0.12], w * 1.5, w * 1.7, 10), ring([0, TOP, 0], w * 1.35, w * 1.8, 10)), LASH));
  // Lacing: from the hem of the hides round the tusk and back, all the way up.
  out.push(part(join(...[-1, 1].flatMap((s) => Array.from({ length: 5 + size * 3 }, (_, i) => { const y = 0.5 + (i / (5 + size * 3)) * H * 0.7, a = half(y); return tube([[s * (a + w * 1.7), y + 0.12, D * 0.72 + 0.05], [s * (a + w * 0.2), y, D * 0.5 + w * 0.8], [s * (a + w * 1.7), y - 0.14, D * 0.72 + 0.05]], [0.026, 0.03, 0.026], 4); }))), LASH));
  // Paint: teeth along the way in, their sign on either wing, and a hand of everybody who sang.
  const face = (x: number, y: number, a: number, b: number, turn: number): Poly => xf(block(a, b, 0.05), { p: [x, y, D * 0.62 + 0.13], r: [0, 0, turn] }), teeth: Poly[] = [], sign: Poly[] = [], hands: Poly[] = [];
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6 + size * 2; i++) { const y = 0.7 + (i / (6 + size * 2)) * H * 0.62, x = half(y) + w * 1.9 + 0.12; if (side(y) - x > 0.2) teeth.push(face(s * x, y + 0.1, 0.09, 0.34, s * 1.05), face(s * x, y - 0.1, 0.09, 0.34, s * 2.09)); }
    const y = H * 0.27, x = s * (half(y) + w * 1.2 + side(y)) * 0.52, k = 0.6 + size * 0.34; sign.push(face(x - 0.22 * k, y + 0.1 * k, 0.12 * k, 0.74 * k, 0.55), face(x + 0.22 * k, y + 0.1 * k, 0.12 * k, 0.74 * k, -0.55), face(x, y - 0.42 * k, 0.8 * k, 0.12 * k, 0));
    for (let i = 0; i < 3 + size; i++) { const hy = 0.9 + r() * 0.9, hx = s * (half(hy) + w * 2 + r() * (side(hy) - half(hy) - w * 2.6)); hands.push(face(hx, hy, 0.13, 0.15, 0), ...[-0.5, -0.17, 0.17, 0.5].map((q) => face(hx + Math.sin(q) * 0.14, hy + Math.cos(q) * 0.15, 0.03, 0.12, -q))); }
  }
  out.push(part(join(...teeth), OCHRE), part(join(...sign), CHALK), part(join(...hands), { ...CHALK, c: '#d8cfba' }), part(join(...[-1, 1].map((s) => ring([s * (B * 0.94), 1.5, D * 1.2], w * 0.72, 0.7, 9, [0, 0, s * 0.3]))), OCHRE));
  // Bones on strings in the open part above, small skulls on the pines, and what else moves in the wind.
  const strings = [-0.62, -0.3, 0.34, 0.66].map((t) => t * O), hang = H * 1.22; out.push(part(join(...strings.map((x, i) => tube([[x, hang, 0.1], [x, hang - 0.5 - (i % 2) * 0.3 * (1 + size * 0.4), 0.12]], [0.014], 3))), LASH), part(join(...strings.map((x, i) => xf(loft([{ y: -0.24, r: 0.055 }, { y: -0.17, r: 0.03 }, { y: 0.17, r: 0.028 }, { y: 0.24, r: 0.055 }], { n: 6 }), { p: [x, hang - 0.7 - (i % 2) * 0.3 * (1 + size * 0.4), 0.12], r: [0, 0, 0.1 * (i - 1.5)] }))), { ...BONE, sway: () => 0.1 }));
  for (const [i, e] of [ends[0]!, ends.at(-1)!].entries()) out.push(...skull([e[0], e[1] + 0.05, e[2]], 0.34 + size * 0.08, d, { yaw: i ? 0.4 : -0.4 }), rag([e[0], e[1] - 0.3, e[2]], 0.36 + size * 0.1, 1 + size * 0.4, 0.5, HIDES[i ? 2 : 3]!, d, 0.14));
  // Half a ring of chalked stones before it: as far as the song reaches.
  out.push(part(join(...Array.from({ length: 11 + size * 3 }, (_, i) => { const m = 11 + size * 3, a = -1.75 + (3.5 * i) / (m - 1), R = O + 2.4 + size * 0.5; return xf(rock(r, 0.2 + r() * 0.13, { detail: 1, cuts: 4 }), { p: [Math.sin(a) * R, 0.08, 0.5 + Math.cos(a) * R], r: [r(), r() * 6, 0] }); })), { c: (f) => (f.ny > 0.3 ? '#d6ccb6' : '#a89c84'), v: 0.08, top: 0.1, surf: 'stone' }));
  return out;
}

/** One of the three that hold a gate open: half a tree, hollowed and laid across four tusks, with a hide on either end that was a whole ox. Beaten from +z. */
export function warDrum(): Prop {
  const out: Prop = [], Y = 1.72, R = 1.08, L = 0.78, lying = (p: Poly): Poly => xf(p, { r: [Math.PI / 2, 0, 0], p: [0, Y, 0] });
  out.push(part(lying(loft([{ y: -L, r: R * 0.9 }, { y: -L * 0.5, r: R * 0.99 }, { y: L * 0.5, r: R * 0.99 }, { y: L, r: R * 0.9 }], { n: 18, capTop: false, capBot: false })), { c: (f) => (f.g % 5 === 2 ? '#7a3a26' : f.g % 7 === 3 ? '#4a3225' : '#64301f'), v: 0.1, top: 0.14, surf: 'timber' }));
  // The skins, pale where they are beaten, and the hem of them over the rim.
  for (const s of [-1, 1]) { const at = (p: Poly): Poly => xf(p, { r: [(s * Math.PI) / 2, 0, 0], p: [0, Y, 0] }); out.push(part(at(loft([{ y: L * 0.7, r: R * 0.985 }, { y: L * 0.98, r: R * 0.95 }, { y: L + 0.05, r: R * 0.86 }, { y: L + 0.065, r: R * 0.45 }], { n: 18, capBot: false })), { c: (f) => (f.ny > 0.9 || Math.abs(f.nz) > 0.9 ? '#d9c8a0' : '#b0925f'), v: 0.06, top: 0.06, surf: 'cloth' })); }
  // Painted on it: a ring of teeth, and their horns over a mountain. Smoke and hands have darkened the middle.
  const on = (p: Poly): Poly => xf(p, { p: [0, Y, L + 0.07] }), horn = (q: number): Poly => tube([[q * 0.06, -0.02, 0], [q * 0.3, 0.04, 0], [q * 0.44, 0.22, 0], [q * 0.4, 0.46, 0]], [0.075, 0.07, 0.055, 0.015], 5, 0.35);
  out.push(part(on(join(horn(-1), horn(1), tube([[-0.36, -0.42, 0], [0, -0.16, 0], [0.36, -0.42, 0]], [0.045, 0.05, 0.045], 4, 0.4))), OCHRE), part(on(join(...Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * Math.PI * 2, c = ((i + 0.5) / 22) * Math.PI * 2, e = ((i + 1) / 22) * Math.PI * 2; return tube([[Math.sin(a) * 0.86, Math.cos(a) * 0.86, 0], [Math.sin(c) * 0.68, Math.cos(c) * 0.68, 0], [Math.sin(e) * 0.86, Math.cos(e) * 0.86, 0]], [0.022, 0.026, 0.022], 3, 0.5); }))), { c: '#54291c', v: 0.05, surf: 'none' }));
  // Laced from hem to hem, there and back.
  out.push(part(join(...Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2, b = ((i + 0.5) / 24) * Math.PI * 2, q = R * 1.0; return tube([[Math.sin(a) * q, Y + Math.cos(a) * q, L * 0.72], [Math.sin((a + b) / 2) * q * 1.02, Y + Math.cos((a + b) / 2) * q * 1.02, 0], [Math.sin(b) * q, Y + Math.cos(b) * q, -L * 0.72]], [0.022], 3); })), LASH));
  // Four tusks carry it, two beams keep them apart, and a head looks on.
  out.push(part(join(...[-1, 1].flatMap((s) => [-1, 1].map((f) => tusk([[s * 1.35, -0.2, f * 0.62], [s * 1.5, 0.8, f * 0.6], [s * 1.28, 1.9, f * 0.56], [s * 0.98, 2.85, f * 0.52]], 0.17, 0)))), IVORY), part(join(...[-1, 1].flatMap((f) => [pole([-1.6, 0.72, f * 0.6], [1.6, 0.66, f * 0.6], 0.1, 0.09), pole([-1.45, 0.3, f * 0.6], [1.45, 0.34, f * 0.6], 0.08, 0.08)])), POLE));
  out.push(...skull([0, 3.0, 0.1], 0.46, 0), rag([-1.24, 2.2, 0.62], 0.4, 1.3, 0, HIDES[3]!, 0, 0), rag([1.24, 2.2, 0.62], 0.4, 1.1, 0, HIDES[0]!, 0, 0));
  return out;
}
