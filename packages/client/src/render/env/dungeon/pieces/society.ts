import { block, join, loft, rock, tube, warp, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { part, type Prop } from '../../kit/prop.ts';
import { TAU, dice, flame, oakDark, rust, wax, type Piece } from './common.ts';

/**
 * Below the priory. What the Evening Society sits on, eats off and hangs up is good, dark and polished, with a little brass on it and
 * plum-coloured cloth. What it has put out stands on shelves: small lamps, all alike, each with a paper tag, and none of them burns.
 */
const polish: Paint = { c: (f) => (f.g % 5 === 0 ? '#5a3428' : '#48291f'), v: 0.06, top: 0.24, surf: 'timber' };
const brass: Paint = { c: '#a17c3c', v: 0.06, top: 0.28, surf: 'metal' };
const linen: Paint = { c: (f) => (f.ny > 0.6 ? '#d9d2c2' : '#b9b1a1'), v: 0.04, top: 0.08, surf: 'cloth' };
const plum: Paint = { c: '#5b3a52', v: 0.07, surf: 'cloth' };
const TAG: Paint = { c: '#cdbf9c', v: 0.08, top: 0.05, surf: 'none' };
const COLD: Paint = { c: (f) => (f.g % 3 ? '#3c4246' : '#474e52'), v: 0.08, top: 0.2, surf: 'metal' };
const PANE: Paint = { c: '#23272b', v: 0.05, top: 0.1, surf: 'none' };

/** One lamp that has been put out: foot, glass, cap, ring, and its tag on a thread. Its foot at `p`. */
const deadLamp = (p: V3, a: number, k = 1): { iron: Poly; glass: Poly; tag: Poly } => {
  const at = (q: Poly): Poly => xf(q, { s: k, r: [0, a, 0], p });
  return {
    iron: at(join(loft([{ y: 0, r: 0.085 }, { y: 0.03, r: 0.09 }, { y: 0.05, r: 0.05 }], { n: 7 }), loft([{ y: 0.21, r: 0.075 }, { y: 0.26, r: 0.04 }, { y: 0.29, r: 0.012 }], { n: 7 }), tube([[-0.05, 0.27, 0], [0, 0.36, 0], [0.05, 0.27, 0]], [0.008, 0.008, 0.008], 4))),
    glass: at(loft([{ y: 0.05, r: 0.055 }, { y: 0.12, r: 0.072 }, { y: 0.21, r: 0.055 }], { n: 7, capTop: false, capBot: false })), tag: at(xf(block(0.075, 0.11, 0.006), { p: [0.05, 0.13, 0.085], r: [0.12, 0.3, 0.2 * Math.sin(a * 7)] })),
  };
};
/** The same from three steps away, on a shelf among seventy: a third of the corners, and nobody will count them. */
const shelved = (p: V3, a: number, k = 1): ReturnType<typeof deadLamp> => {
  const at = (q: Poly): Poly => xf(q, { s: k, r: [0, a, 0], p });
  return {
    iron: at(join(loft([{ y: 0, r: 0.09 }, { y: 0.05, r: 0.055 }], { n: 5, capBot: false, capTop: false }), loft([{ y: 0.21, r: 0.078 }, { y: 0.31, r: 0.012 }], { n: 5, capBot: false }))),
    glass: at(loft([{ y: 0.05, r: 0.066 }, { y: 0.21, r: 0.062 }], { n: 5, capTop: false, capBot: false })), tag: at(xf(block(0.075, 0.11, 0.006), { p: [0.05, 0.13, 0.085], r: [0.12, 0.3, 0.2 * Math.sin(a * 7)] })),
  };
};
const lampsTogether = (all: readonly ReturnType<typeof deadLamp>[]): Prop => [part(join(...all.map((l) => l.iron)), COLD), part(join(...all.map((l) => l.glass)), PANE), part(join(...all.map((l) => l.tag)), TAG)];
/** Five shelves of them, both ways round. Here and there one is missing, and its tag still hangs there. */
function lampRack(v: number): Prop {
  const q = dice(v + 600), H = 2.95, lamps: ReturnType<typeof deadLamp>[] = [];
  for (let r = 0; r < 5; r++) for (const z of [-0.2, 0.2]) for (let i = 0; i < 9; i++) if (q() > 0.14) lamps.push(shelved([-1.84 + i * 0.46 + (q() - 0.5) * 0.1, 0.18 + r * 0.56, z], (z > 0 ? 0 : Math.PI) + (q() - 0.5) * 0.7, 0.95 + q() * 0.25));
  return [part(join(...[-2.14, 0, 2.14].flatMap((x) => [-0.38, 0.38].map((z) => xf(block(0.09, H, 0.09, { y0: 0 }), { p: [x, 0, z] }))), ...[0, 1, 2, 3, 4, 5].map((r) => xf(block(4.36, 0.045, 0.86), { p: [0, 0.14 + r * 0.56, 0] })), xf(block(4.5, 0.1, 0.94, { bev: 0.02 }), { p: [0, H + 0.02, 0] })), oakDark), ...lampsTogether(lamps), part(xf(block(0.5, 0.24, 0.02), { p: [0, H - 0.05, 0.45] }), TAG)];
}
const deadLamps = (v: number): Prop => { const q = dice(v + 610); return lampsTogether(Array.from({ length: 7 + v * 5 }, (_, i) => { const a = i * 2.4, d = 0.18 + Math.sqrt(i) * 0.2; return deadLamp([Math.sin(a) * d, 0, Math.cos(a) * d], q() * 6, 0.9 + q() * 0.4); })); };
/** Tall, brass, and burning (0), or small on a stand and very much alight (1). */
function workLamp(v: number): Prop {
  const H = v ? 1.3 : 1.86, bowl = (y: number, r: number): Poly => loft([{ y, r: r * 0.4 }, { y: y + 0.06, r }, { y: y + 0.15, r: r * 1.04 }, { y: y + 0.2, r: r * 0.5 }], { n: 14 });
  return [
    part(join(loft([{ y: 0, r: 0.32 }, { y: 0.05, r: 0.34 }, { y: 0.1, r: 0.16 }, { y: 0.2, r: 0.06 }, { y: H * 0.5, r: 0.045 }, { y: H * 0.54, r: 0.075 }, { y: H * 0.58, r: 0.045 }, { y: H, r: 0.05 }], { n: 12 }), bowl(H, 0.2), xf(loft([{ y: 0, r: 0.06 }, { y: 0.05, r: 0.045 }], { n: 9 }), { p: [0, H + 0.19, 0] }), ...[0, 1, 2].map((i) => { const a = (i / 3) * TAU; return tube([[Math.sin(a) * 0.12, H + 0.18, Math.cos(a) * 0.12], [Math.sin(a) * 0.17, H + 0.42, Math.cos(a) * 0.17], [Math.sin(a) * 0.08, H + 0.66, Math.cos(a) * 0.08]], [0.01, 0.01, 0.01], 4); })), brass),
    part(xf(loft([{ y: 0, r: 0.085 }, { y: 0.1, r: 0.12 }, { y: 0.26, r: 0.075 }, { y: 0.44, r: 0.06 }], { n: 10, capTop: false, capBot: false }), { p: [0, H + 0.24, 0] }), { c: '#ffd58a', glow: 0.75, v: 0.04, top: 0, surf: 'none' }), flame([0, H + 0.26, 0], 1.9),
  ];
}

/** White cloth to the floor, plates that nobody has eaten from, and candles that are exactly as tall as each other. */
function supperTable(v: number): Prop {
  const q = dice(v + 620), top = xf(block(3.36, 0.05, 1.56, { bev: 0.02 }), { p: [0, 0.86, 0] }), skirt = warp(loft([{ y: 0.04, rx: 1.86, rz: 0.98 }, { y: 0.5, rx: 1.76, rz: 0.88 }, { y: 0.87, rx: 1.7, rz: 0.8 }], { n: 28 }), (x, y, z) => { const a = Math.atan2(x, z), sq = 1 / Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a))), k = Math.min(1.24, sq), f = 1 + 0.03 * Math.sin(a * 22) * (1 - y); return [x * k * f, y, z * k * f]; });
  const seats = [[-1.1, 0.52, 0], [0, 0.52, 0], [1.1, 0.52, 0], [-1.1, -0.52, 1], [0, -0.52, 1], [1.1, -0.52, 1]] as const, h = 0.27;
  return [
    part(join(top, skirt), linen),
    part(join(...seats.filter(() => q() > 0.1).flatMap(([x, z]) => [xf(loft([{ y: 0, r: 0.13 }, { y: 0.02, r: 0.17 }], { n: 14 }), { p: [x, 0.89, z] }), xf(loft([{ y: 0, r: 0.035 }, { y: 0.08, r: 0.01 }, { y: 0.12, r: 0.04 }, { y: 0.2, r: 0.045 }], { n: 8, capTop: false }), { p: [x + 0.25, 0.89, z * 0.72] })])), { c: '#c9c6bd', v: 0.04, top: 0.24, surf: 'metal' }),
    part(join(...[-0.62, 0.62].map((x) => xf(join(loft([{ y: 0, r: 0.09 }, { y: 0.03, r: 0.05 }, { y: 0.16, r: 0.025 }, { y: 0.2, r: 0.05 }], { n: 10 }), tube([[-0.16, 0.24, 0], [-0.1, 0.16, 0], [0, 0.14, 0], [0.1, 0.16, 0], [0.16, 0.24, 0]], [0.018, 0.016, 0.018, 0.016, 0.018], 5)), { p: [x, 0.89, 0] }))), brass), part(join(...[-0.62, 0.62].flatMap((x) => [-0.16, 0, 0.16].map((d) => xf(loft([{ y: 0, r: 0.02 }, { y: h, r: 0.018 }], { n: 7 }), { p: [x + d, 1.09 + (d === 0 ? -0.02 : 0.03), 0] })))), wax), ...[-0.62, 0.62].flatMap((x) => [-0.16, 0, 0.16].map((d) => flame([x + d, 1.09 + (d === 0 ? -0.02 : 0.03) + h, 0], 0.72))),
    part(xf(loft([{ y: 0, r: 0.055 }, { y: 0.18, r: 0.06 }, { y: 0.25, r: 0.022 }, { y: 0.34, r: 0.02 }], { n: 9 }), { p: [v === 1 ? 0.1 : -0.2, 0.89, 0.1] }), { c: '#2c3a2c', v: 0.05, top: 0.2, surf: 'none' }),
  ];
}
function fineChair(v: number): Prop {
  const lean = v === 1 ? 0.12 : 0;
  return [part(join(...[-0.2, 0.2].flatMap((x) => [xf(tube([[x, 0, 0.2], [x * 0.94, 0.24, 0.22], [x, 0.46, 0.18]], [0.02, 0.028, 0.026], 6), {}), tube([[x, 0, -0.24], [x, 0.46, -0.18], [x * 0.96, 0.8, -0.2], [x * 0.86, 1.06, -0.26]], [0.022, 0.028, 0.024, 0.02], 6)]), xf(block(0.4, 0.09, 0.05, { bev: 0.015 }), { p: [0, 1.05, -0.255] }), xf(block(0.34, 0.05, 0.03), { p: [0, 0.76, -0.2] })), polish), part(xf(warp(block(0.46, 0.09, 0.44, { bev: 0.03 }), (x, y, z) => [x, y + 0.02 * Math.cos(x * 5) * Math.cos(z * 5), z]), { p: [0, 0.49 + lean * 0, 0] }), plum)];
}
/** On both sides of the table, and one at the end that is a head higher and has no name on it. */
const highChair = (): Prop => [part(join(...[-0.32, 0.32].flatMap((x) => [xf(block(0.09, 0.52, 0.09, { y0: 0 }), { p: [x, 0, 0.3] }), xf(block(0.1, 1.86, 0.1, { y0: 0, tx: 0.9, tz: 0.9 }), { p: [x, 0, -0.3], r: [-0.04, 0, 0] }), xf(block(0.09, 0.07, 0.62), { p: [x, 0.8, 0.02] }), xf(loft([{ y: 0, r: 0.05 }, { y: 0.08, r: 0.07 }, { y: 0.18, r: 0.01 }], { n: 7 }), { p: [x, 1.86, -0.36] })]), xf(block(0.74, 0.1, 0.7, { bev: 0.02 }), { p: [0, 0.46, 0] }), xf(warp(block(0.7, 0.3, 0.08, { bev: 0.02 }), (x, y, z) => [x, y + 0.12 * Math.cos(x * 4), z]), { p: [0, 1.76, -0.36] })), polish), part(join(xf(block(0.6, 0.12, 0.58, { bev: 0.04 }), { p: [0, 0.56, 0.02] }), xf(block(0.56, 1.0, 0.07, { bev: 0.03 }), { p: [0, 1.14, -0.31], r: [-0.04, 0, 0] })), plum), part(join(...Array.from({ length: 9 }, (_, i) => xf(rock(dice(i), 0.018, { detail: 0, cuts: 0 }), { p: [-0.24 + (i % 3) * 0.24, 0.84 + Math.floor(i / 3) * 0.28, -0.265] }))), brass)];

/** Good coats, each with its number. It is a warm evening. */
function coatRail(v: number): Prop {
  const q = dice(v + 630), hues = ['#2f2b35', '#4a3340', '#39424a', '#54452f', '#3a3a34'] as const, at = Array.from({ length: 7 }, (_, i) => -0.96 + i * 0.32);
  return [part(join(...[-1.16, 1.16].flatMap((x) => [xf(block(0.06, 1.84, 0.06, { y0: 0 }), { p: [x, 0, 0] }), xf(block(0.07, 0.06, 0.62), { p: [x, 0.04, 0] })]), xf(loft([{ y: -1.2, r: 0.03 }, { y: 1.2, r: 0.03 }], { n: 7 }), { r: [0, 0, Math.PI / 2], p: [0, 1.82, 0] })), polish),
    ...at.filter(() => q() > 0.12).map((x, i): Prop[number] => part(warp(loft([{ y: 0.42 + q() * 0.16, rx: 0.13, rz: 0.27 }, { y: 1.1, rx: 0.1, rz: 0.24 }, { y: 1.52, rx: 0.09, rz: 0.24 }, { y: 1.68, rx: 0.05, rz: 0.1 }, { y: 1.76, rx: 0.02, rz: 0.03 }], { n: 9 }), (px, y, pz) => [px + x + 0.02 * Math.sin(pz * 14 + i), y, pz]), { c: hues[(i + v) % 5]!, v: 0.07, fade: [0.4, 1.6, 0.8], surf: 'cloth' })), part(join(...at.map((x) => xf(block(0.01, 0.09, 0.07), { p: [x + 0.12, 1.36, 0.22], r: [0.2, 0, 0] }))), TAG)];
}
const counter = (): Prop => [part(join(xf(block(4.6, 1.02, 0.78, { y0: 0 }), {}), ...[-1.72, -0.58, 0.58, 1.72].map((x) => xf(block(0.96, 0.66, 0.06, { bev: 0.02 }), { p: [x, 0.52, 0.4] })), xf(block(4.84, 0.09, 1.0, { bev: 0.03 }), { p: [0, 1.07, 0] }), xf(block(4.7, 0.12, 0.86), { p: [0, 0.06, 0] })), polish), part(join(xf(loft([{ y: 0, r: 0.1 }, { y: 0.05, r: 0.11 }, { y: 0.1, r: 0.05 }, { y: 0.13, r: 0.012 }], { n: 12 }), { p: [0.4, 1.12, 0.2] }), xf(block(4.5, 0.03, 0.03), { p: [0, 0.94, 0.42] })), brass)];
const hookBoard = (v: number): Prop => { const q = dice(v + 640), n = 10, xs = Array.from({ length: n }, (_, i) => -1.5 + i * 0.333); return [part(join(xf(block(3.5, 0.5, 0.05, { bev: 0.015 }), { p: [0, 0, 0.03] }), xf(block(3.6, 0.07, 0.09), { p: [0, 0.27, 0.05] })), polish), part(join(...xs.map((x) => tube([[x, 0.02, 0.05], [x, 0, 0.14], [x, -0.06, 0.17], [x, -0.04, 0.21]], [0.018, 0.016, 0.014, 0.01], 5))), brass), part(join(...xs.map((x) => xf(block(0.12, 0.1, 0.012), { p: [x, 0.13, 0.062] })), ...xs.filter(() => q() > 0.5).map((x) => xf(block(0.09, 0.14, 0.01), { p: [x, -0.16, 0.2], r: [0, 0, (q() - 0.5) * 0.4] }))), TAG)]; };
/** For a queue (0), or for a stair and a passage (1). */
const carpet = (v: number): Prop => { const [w, d] = v ? [3, 7.6] : [7.8, 12.4], line = (k: number): Poly[] => [xf(block(w - k, 0.026, 0.1), { p: [0, 0.015, d / 2 - k / 2] }), xf(block(w - k, 0.026, 0.1), { p: [0, 0.015, -d / 2 + k / 2] }), xf(block(0.1, 0.026, d - k), { p: [w / 2 - k / 2, 0.015, 0] }), xf(block(0.1, 0.026, d - k), { p: [-w / 2 + k / 2, 0.015, 0] })]; return [part(xf(block(w, 0.022, d), { p: [0, 0.011, 0] }), { c: v ? '#54303f' : '#4d2f45', v: 0.05, surf: 'cloth' }), part(join(...line(0.7), ...(v ? [] : line(1.3))), { c: '#8f6c3e', v: 0.06, surf: 'cloth' }), ...(v ? [] : [part(join(...Array.from({ length: 5 }, (_, i) => xf(block(1.2, 0.027, 0.12), { p: [0, 0.015, -4 + i * 2], r: [0, 0, 0] }))), { c: '#7a5a3a', v: 0.05, surf: 'cloth' })])]; };
const umbrellas = (): Prop => [part(join(loft([{ y: 0, r: 0.2 }, { y: 0.6, r: 0.22 }, { y: 0.64, r: 0.24 }], { n: 12, capTop: false })), brass), part(join(...Array.from({ length: 6 }, (_, i) => { const a = i * 1.1, t = 0.12 + (i % 3) * 0.05; return xf(join(loft([{ y: 0.1, r: 0.015 }, { y: 0.5, r: 0.05 }, { y: 0.92, r: 0.035 }, { y: 0.96, r: 0.012 }], { n: 7 }), tube([[0, 0.95, 0], [0, 1.12, 0], [0.05, 1.18, 0], [0.09, 1.12, 0]], [0.013, 0.013, 0.013, 0.013], 5)), { r: [Math.cos(a) * t, a, Math.sin(a) * t], p: [Math.sin(a) * 0.07, 0, Math.cos(a) * 0.07] }); })), { c: (f) => ['#2b2a30', '#3c2f3a', '#2f3a34'][Math.floor(f.g / 30) % 3]!, v: 0.06, surf: 'cloth' })];
function wineRack(v: number): Prop {
  const q = dice(v + 650), at: [number, number][] = []; for (let r = 0; r < 5; r++) for (let i = 0; i < 6; i++) if (q() > 0.2) at.push([-0.78 + i * 0.31, 0.24 + r * 0.31]);
  return [part(join(...[-0.98, 0.98].map((x) => xf(block(0.06, 1.7, 0.6, { y0: 0 }), { p: [x, 0, 0] })), ...[0, 1, 2, 3, 4, 5].map((r) => xf(block(2, 0.035, 0.58), { p: [0, 0.12 + r * 0.31, 0] }))), polish), part(join(...at.map(([x, y]) => xf(loft([{ y: -0.24, r: 0.068 }, { y: 0.08, r: 0.068 }, { y: 0.17, r: 0.026 }, { y: 0.32, r: 0.024 }], { n: 8 }), { r: [Math.PI / 2, 0, 0], p: [x, y, 0] }))), { c: (f) => (f.g % 4 === 0 ? '#2b1c1c' : '#20302a'), v: 0.06, top: 0.24, surf: 'none' })];
}
/** Founders, benefactors, sons. On every one of them somebody has very neatly painted out the face. */
function portrait(v: number): Prop {
  return [part(join(xf(block(1.3, 0.13, 0.09, { bev: 0.02 }), { p: [0, 0.8, 0.05] }), xf(block(1.3, 0.13, 0.09, { bev: 0.02 }), { p: [0, -0.8, 0.05] }), ...[-0.6, 0.6].map((x) => xf(block(0.13, 1.72, 0.09, { bev: 0.02 }), { p: [x, 0, 0.05] }))), brass), part(xf(block(1.1, 1.5, 0.03), { p: [0, 0, 0.03] }), { c: '#2b2420', v: 0.05, top: 0, surf: 'cloth' }),
    part(join(xf(loft([{ y: 0, rx: 0.42, rz: 0.012 }, { y: 0.36, rx: 0.34, rz: 0.012 }, { y: 0.52, rx: 0.12, rz: 0.012 }], { n: 12 }), { p: [0, -0.7, 0.05] })), { c: v ? '#4a4f5c' : '#5a3a3a', v: 0.05, top: 0, surf: 'cloth' }), part(xf(loft([{ y: -0.24, rx: 0.1, rz: 0.012 }, { y: -0.1, rx: 0.19, rz: 0.012 }, { y: 0.1, rx: 0.19, rz: 0.012 }, { y: 0.24, rx: 0.1, rz: 0.012 }], { n: 14 }), { p: [0, 0.1, 0.055] }), { c: '#14110f', v: 0, top: 0, surf: 'none' })];
}
/** Three metres of it, up to where a hand cannot reach. */
const panelling = (): Prop => [part(join(xf(block(5.1, 3.3, 0.06, { y0: 0 }), { p: [0, 0, 0.03] }), ...[-2.04, -1.02, 0, 1.02, 2.04].flatMap((x) => [xf(block(0.82, 1.2, 0.05, { bev: 0.03 }), { p: [x, 0.86, 0.075] }), xf(block(0.82, 1.36, 0.05, { bev: 0.03 }), { p: [x, 2.32, 0.075] })]), xf(block(5.16, 0.14, 0.14, { bev: 0.02 }), { p: [0, 3.34, 0.07] }), xf(block(5.16, 0.18, 0.12), { p: [0, 0.09, 0.06] }), xf(block(5.12, 0.08, 0.1), { p: [0, 1.56, 0.06] })), polish)];
/** As round as the carpenter could get it, so that nobody sits at the head. A hole in the middle, for the lamp that is not there any more. */
function roundTable(): Prop {
  const n = 12, ring = (r0: number, r1: number, y: number, h: number): Poly => join(...Array.from({ length: n }, (_, i) => { const a = ((i + 0.5) / n) * TAU, mid = (r0 + r1) / 2, w = 2 * Math.tan(Math.PI / n) * mid; return xf(warp(block(w, h, r1 - r0, { bev: 0.01 }), (x, py, z) => [x * (1 + (z / mid) * 1), py, z]), { r: [0, a, 0], p: [Math.sin(a) * mid, y, Math.cos(a) * mid] }); })), q = dice(661);
  return [part(join(ring(0.7, 1.86, 0.82, 0.09), ring(0.8, 1.7, 0.72, 0.08), ...Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * TAU; return xf(loft([{ y: 0, r: 0.13 }, { y: 0.1, r: 0.07 }, { y: 0.4, r: 0.09 }, { y: 0.7, r: 0.06 }], { n: 9 }), { p: [Math.sin(a) * 1.3, 0, Math.cos(a) * 1.3] }); })), polish), part(join(...Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * TAU + q() * 0.2; return xf(block(0.28, 0.012, 0.36), { r: [0, a + (q() - 0.5) * 0.5, 0], p: [Math.sin(a) * 1.42, 0.875, Math.cos(a) * 1.42] }); })), TAG), part(join(...Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * TAU + 0.5; return xf(loft([{ y: 0, r: 0.05 }, { y: 0.07, r: 0.03 }], { n: 7 }), { p: [Math.sin(a) * 1.1, 0.87, Math.cos(a) * 1.1] }); })), rust)];
}

const WARM = [1.0, 0.72, 0.38] as const;
export const SOCIETY: Readonly<Record<string, Piece>> = {
  supper_table: { variants: 3, bake: true, light: { c: WARM, k: 1.0, reach: 6.5, up: 1.5, flame: 0.6 }, build: supperTable }, fine_chair: { variants: 2, hide: 50, build: fineChair }, high_chair: { build: highChair }, coat_rail: { variants: 3, build: coatRail }, counter: { bake: true, build: counter }, hook_board: { variants: 2, hide: 45, wall: true, build: hookBoard },
  carpet: { variants: 2, bake: true, build: carpet }, umbrella_stand: { hide: 34, build: umbrellas }, wine_rack: { variants: 2, build: wineRack }, portrait: { variants: 2, hide: 55, wall: true, build: portrait }, panelling: { bake: true, wall: true, build: panelling }, round_table: { bake: true, build: roundTable },
  lamp_rack: { variants: 3, bake: true, build: lampRack }, dead_lamps: { variants: 2, hide: 36, build: deadLamps }, work_lamp: { variants: 2, bake: true, light: { c: WARM, k: 1.5, reach: 10, up: 2, flame: 0.9 }, build: workLamp },
};
