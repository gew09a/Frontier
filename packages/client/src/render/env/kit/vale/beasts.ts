import { mulberry32 } from '@frontier/shared';
import { block, join, loft, rock, tube, xf, type Poly, type V3 } from '../../../materials/geo/index.ts';
import type { Paint } from '../../../materials/geo/index.ts';
import { part as painted, type Prop } from '../prop.ts';

/**
 * Small animals that nobody fights: hens, birds, rabbits, deer, dogs. One rigid mesh each, nose
 * toward +z. What moves is written into `line`, which scenery has no other use for: above 1 a wing
 * (how far it beats), below 0 a leg (minus the height of its hip, minus 10 more for the other pair).
 */
/** Fur and feathers: nothing in the world's surfaces looks like them, so they stay plain. */
const part = (poly: Poly, paint: Paint): Prop[number] => painted(poly, { ...paint, surf: 'none' });
export const WING = (amount: number): number => 1 + amount;
export const LEG = (hip: number, other: boolean): number => -(hip + (other ? 10 : 0));

const egg = (y: number, rx: number, ry: number, rz: number, z = 0, tilt = 0): Poly => xf(rock(mulberry32(3), 1, { detail: 1, cuts: 0, rough: 0.02 }), { s: [rx, ry, rz], r: [tilt, 0, 0], p: [0, y, z] });

export function hen(russet: boolean, peck: boolean): Prop {
  const c = russet ? '#a4562c' : '#efe6d2', dark = russet ? '#5b3322' : '#cbbf9f', neck: V3 = peck ? [0, 0.17, 0.27] : [0, 0.4, 0.17];
  return [
    part(join(egg(0.24, 0.115, 0.12, 0.17, 0, 0.15), tube([[0, 0.28, 0.1], neck], [0.075, 0.045], 6)), { c, v: 0.06, top: 0.16 }),
    part(join(...[-1, 0, 1].map((s) => xf(block(0.03, 0.17, 0.09, { tz: 0.5, y0: 0 }), { r: [-0.75, 0, s * 0.35], p: [s * 0.02, 0.3, -0.12] }))), { c: dark, v: 0.08 }),
    part(join(...[-1, 1].map((s) => xf(egg(0, 0.03, 0.075, 0.12), { p: [s * 0.11, 0.25, -0.01], r: [0.2, 0, 0] }))), { c: dark, v: 0.06 }),
    part(xf(loft([{ y: 0, r: 0.022 }, { y: 0.06, r: 0.002 }], { n: 4 }), { r: [peck ? 2.6 : 1.5, 0, 0], p: [neck[0], neck[1], neck[2] + 0.03] }), { c: '#e0a03c' }),
    part(xf(block(0.018, 0.05, 0.075, { tz: 0.7, y0: 0 }), { p: [0, neck[1] + 0.03, neck[2]], r: [peck ? 1.2 : 0, 0, 0] }), { c: '#b8322e' }),
    part(join(...[-1, 1].map((s) => tube([[s * 0.05, 0.16, 0], [s * 0.05, 0, 0.02], [s * 0.05, 0, 0.07]], [0.012, 0.01, 0.008], 3))), { c: '#d79f45' }),
  ];
}

/** `fly`: wings out and beating; else folded, standing. */
export function bird(kind: 'pigeon' | 'crow' | 'gull', fly: boolean): Prop {
  const c = { pigeon: '#8b97a1', crow: '#26232e', gull: '#ece8dc' }[kind], wing = { pigeon: '#6d7884', crow: '#1c1a24', gull: '#b9bcc0' }[kind], k = kind === 'pigeon' ? 1 : 1.35;
  const out: Prop = [
    part(join(egg(0.13, 0.06, 0.062, 0.12, 0, fly ? 0 : -0.35), egg(fly ? 0.15 : 0.215, 0.04, 0.042, 0.045, fly ? 0.13 : 0.085), xf(block(0.07, 0.014, 0.12, { tx: 1.5 }), { p: [0, fly ? 0.13 : 0.08, -0.15], r: [fly ? 0 : -0.3, 0, 0] })), { c, v: 0.06, top: 0.16 }),
    part(xf(loft([{ y: 0, r: 0.016 }, { y: 0.06, r: 0.002 }], { n: 4 }), { r: [1.6, 0, 0], p: [0, fly ? 0.145 : 0.21, fly ? 0.165 : 0.12] }), { c: kind === 'crow' ? '#4a4350' : '#e0a03c' }),
  ];
  const wings: Poly[] = [];
  for (const s of [-1, 1]) wings.push(fly ? xf({ p: [0, 0, 0.07, 0, 0, -0.07, 0.17, 0.01, -0.09, 0.19, 0.01, 0.05, 0.36, 0, -0.08], f: [0, 3, 2, 0, 2, 1, 3, 4, 2, 0, 2, 3, 0, 1, 2, 3, 2, 4], g: [0, 0, 1, 2, 2, 3] }, { s: [s, 1, 1], p: [s * 0.03, 0.15, 0] }) : xf(egg(0, 0.02, 0.045, 0.1), { p: [s * 0.055, 0.14, -0.03], r: [-0.4, 0, 0] }));
  out.push(part(join(...wings), { c: wing, v: 0.06, line: fly ? WING(0.75) : 1 }));
  if (!fly) out.push(part(join(...[-1, 1].map((s) => tube([[s * 0.022, 0.08, 0], [s * 0.022, 0, 0.01]], [0.007, 0.006], 3))), { c: '#a0522d' }));
  return out.map((q) => part(xf(q.poly, { s: k }), q.paint));
}

/** Legs in two pairs that swing against each other; standing still they are the same legs without the swing. */
function legs(run: boolean, x: number, front: number, back: number, hip: number, r: number, c: string): Prop {
  const leg = (sx: number, z: number): Poly => tube([[sx * x, hip * 1.12, z], [sx * x, hip * 0.72, z + (z > 0 ? 0 : 0.03)], [sx * x, hip * 0.42, z + (z > 0 ? 0.01 : -0.05)], [sx * x, 0.02, z]], [r * 2.3, r * 1.5, r * 0.85, r * 0.8], 6);
  return [false, true].map((other) => part(join(leg(-1, other ? front : back), leg(1, other ? back : front)), { c, v: 0.06, line: run ? LEG(hip, other) : 1 }));
}

export function rabbit(run: boolean): Prop {
  const c = '#a3835c';
  return [
    part(join(egg(0.13, 0.075, 0.09, 0.15, -0.02, run ? 0.1 : -0.25), egg(run ? 0.2 : 0.24, 0.055, 0.055, 0.07, 0.13), ...[-1, 1].map((s) => xf(loft([{ y: 0, r: 0.012 }, { y: 0.08, rx: 0.024, rz: 0.012 }, { y: 0.17, r: 0.004 }], { n: 4 }), { p: [s * 0.025, run ? 0.23 : 0.28, 0.1], r: [run ? -1.1 : -0.25, 0, -s * 0.15] }))), { c, v: 0.07, top: 0.14 }),
    part(xf(rock(mulberry32(5), 0.04, { detail: 0, cuts: 0 }), { p: [0, 0.14, -0.17] }), { c: '#f0e6d2' }),
    ...legs(run, 0.05, 0.08, -0.08, 0.08, 0.018, c),
  ];
}

export function deer(run: boolean, stag: boolean): Prop {
  const c = '#7c563a', head: V3 = run ? [0, 1.42, 0.86] : [0, 1.52, 0.72];
  const out: Prop = [
    part(join(egg(0.88, 0.19, 0.22, 0.5, 0), tube([[0, 0.96, 0.38], [0, 1.22, 0.56], head], [0.15, 0.09, 0.075], 6), xf(loft([{ y: 0, r: 0.075 }, { y: 0.13, r: 0.06 }, { y: 0.26, r: 0.03 }], { n: 6 }), { p: head, r: [1.85, 0, 0] }), ...[-1, 1].map((s) => xf(loft([{ y: 0, r: 0.012 }, { y: 0.08, rx: 0.04, rz: 0.015 }, { y: 0.18, r: 0.004 }], { n: 4 }), { p: [s * 0.05, head[1] + 0.04, head[2] - 0.03], r: [-0.2, 0, -s * 1.0] }))), { c: (f) => (f.ny < -0.45 ? '#dcc7a0' : c), v: 0.06, top: 0.14 }),
    part(egg(0.96, 0.045, 0.09, 0.05, -0.5), { c: '#f2e8d2' }), ...legs(run, 0.12, 0.34, -0.34, 0.78, 0.036, '#5f4230'),
  ];
  if (stag) out.push(part(join(...[-1, 1].flatMap((s) => [tube([[s * 0.04, head[1] + 0.05, head[2] - 0.02], [s * 0.2, head[1] + 0.3, head[2] - 0.1], [s * 0.17, head[1] + 0.58, head[2]]], [0.022, 0.018, 0.004], 4), tube([[s * 0.17, head[1] + 0.24, head[2] - 0.08], [s * 0.3, head[1] + 0.44, head[2] + 0.04]], [0.016, 0.003], 4)])), { c: '#d8c49a', v: 0.05 }));
  return out;
}

export function dog(pose: 'run' | 'sit'): Prop {
  const run = pose === 'run', c = '#6d4a30', white = '#ecdcb6', body = run ? join(egg(0.46, 0.13, 0.15, 0.32), egg(0.55, 0.13, 0.15, 0.14, 0.24)) : join(xf(egg(0, 0.14, 0.17, 0.32), { r: [-0.85, 0, 0], p: [0, 0.38, -0.04] })), h: V3 = run ? [0, 0.72, 0.42] : [0, 0.82, 0.18];
  return [
    part(join(body, tube([[0, run ? 0.56 : 0.5, run ? 0.24 : 0.06], h], [0.115, 0.085], 7), xf(egg(0, 0.095, 0.095, 0.11), { p: h })), { c: (f) => (f.nz > 0.35 && f.y < h[1] - 0.06 ? white : c), v: 0.07, top: 0.14 }),
    part(xf(loft([{ y: 0, r: 0.055 }, { y: 0.14, r: 0.035 }], { n: 5 }), { p: [0, h[1] - 0.02, h[2] + 0.06], r: [1.55, 0, 0] }), { c: white }), part(xf(rock(mulberry32(2), 0.026, { detail: 0, cuts: 0 }), { p: [0, h[1] - 0.01, h[2] + 0.21] }), { c: '#2a2128' }),
    part(join(...[-1, 1].map((s) => xf(block(0.05, 0.12, 0.03, { tx: 0.4, y0: 0 }), { p: [s * 0.065, h[1] + 0.05, h[2] - 0.02], r: [0.5, 0, -s * 0.3] }))), { c: '#4e3224' }),
    part(run ? tube([[0, 0.52, -0.28], [0, 0.72, -0.44], [0, 0.86, -0.42]], [0.035, 0.045, 0.01], 5) : tube([[0, 0.12, -0.26], [0.1, 0.06, -0.46], [0.24, 0.08, -0.5]], [0.035, 0.045, 0.01], 5), { c: (f) => (f.y > 0.76 || (!run && f.x > 0.16) ? white : c), v: 0.06 }),
    ...(run ? legs(true, 0.08, 0.24, -0.24, 0.42, 0.034, c) : [part(join(...[-1, 1].flatMap((s) => [tube([[s * 0.08, 0.4, 0.12], [s * 0.08, 0, 0.16]], [0.045, 0.035], 5), xf(egg(0, 0.07, 0.07, 0.14), { p: [s * 0.12, 0.08, -0.1] })])), { c, v: 0.06 })]),
  ];
}

export function duck(green: boolean): Prop {
  return [
    part(egg(0.07, 0.11, 0.085, 0.2, 0, -0.08), { c: green ? '#b8ab98' : '#8a6a48', v: 0.07, top: 0.14 }), part(tube([[0, 0.1, 0.13], [0, 0.23, 0.17], [0, 0.27, 0.19]], [0.05, 0.042, 0.05], 6), { c: green ? '#2f6b4c' : '#7a5c3e', v: 0.05 }),
    part(xf(block(0.06, 0.022, 0.09, { bev: 0.006 }), { p: [0, 0.255, 0.26] }), { c: '#e0a03c' }), part(xf(block(0.05, 0.05, 0.1, { tz: 0.3, y0: 0 }), { p: [0, 0.09, -0.19], r: [-0.9, 0, 0] }), { c: '#3a3036' }),
  ];
}

export function butterfly(c: string): Prop {
  const wing = (s: number): Poly => xf({ p: [0, 0, 0.012, 0, 0, -0.012, 0.05, 0, 0.055, 0.075, 0, 0.012, 0.055, 0, -0.048], f: [0, 2, 3, 0, 3, 1, 1, 3, 4, 0, 3, 2, 0, 1, 3, 1, 4, 3], g: [0, 0, 1, 2, 2, 3] }, { s: [s, 1, 1] });
  return [part(join(wing(-1), wing(1)), { c, v: 0.05, line: WING(1.6), glow: 0.2 }), part(tube([[0, 0, -0.03], [0, 0, 0.035]], [0.006, 0.005], 3), { c: '#3a2c34' })];
}
