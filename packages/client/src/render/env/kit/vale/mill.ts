import { mulberry32 } from '@frontier/shared';
import { block, join, loft, rock, tube, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { hollow, iron, moved, openDoor, plank, stone, timber, windowAt, type Detail } from '../carpentry.ts';
import { PAL } from '../palette.ts';
import { part, type Prop } from '../prop.ts';

/**
 * Goldmeadow's mill. Drawn at the size it has, eighteen metres to the tips, and handed over at half of that, because the
 * layout has always called it a windmill of twice the size. Stone below, tarred boards above, a gallery all the way round.
 */
const TAU = Math.PI * 2, HUB = 14.2, SPLIT = 5.2;
const polar = (a: number, d: number, y = 0): V3 => [Math.sin(a) * d, y, Math.cos(a) * d];
const half = (p: Prop): Prop => p.map((q) => { const s = q.paint.sway, f = q.paint.fade; return part(xf(q.poly, { s: 0.5 }), { ...q.paint, ...(f ? { fade: [f[0] / 2, f[1] / 2, f[2]] as const } : {}), ...(s ? { sway: s } : {}) }); });
/** The drum in twelve panels, with one of them left out for a door. */
function drum(y0: number, y1: number, r0: number, r1: number, n: number, th: number, gap: boolean): Poly {
  const out: Poly[] = [];
  for (let i = 0; i < n; i++) {
    if (gap && i === 0) continue;
    const a = (i / n) * TAU - Math.PI / n, b = a + TAU / n, p = [polar(a, r0, y0), polar(b, r0, y0), polar(b, r1, y1), polar(a, r1, y1), polar(a, r0 - th, y0), polar(b, r0 - th, y0), polar(b, r1 - th, y1), polar(a, r1 - th, y1)];
    out.push({ p: p.flat(), f: [0, 1, 2, 0, 2, 3, 5, 4, 7, 5, 7, 6, 3, 2, 6, 3, 6, 7, 1, 5, 6, 1, 6, 2, 4, 0, 3, 4, 3, 7], g: [0, 0, 1, 1, 2, 2, 3, 3, 4, 4] });
  }
  return join(...out);
}
export function mill(_v: number, d: Detail): Prop {
  const n = 12, S = stone(5, '#8a8070', '#645b4e'), out: Prop = [];
  out.push(part(drum(-0.6, SPLIT, 4.8, 4.35, n, 0.5, !d), S));
  if (!d) out.push(part(join(xf(hollow(2.5, 0.7, -0.6, SPLIT, 0.7, [0, 1.8, 2.75]), { p: [0, 0, 4.25] })), S), ...openDoor(1.7, 2.6, [0, 0.05, 4.62]));
  // Boards, tapering; bands of tar where the rain gets in.
  const tar: Paint = { c: (f) => (f.y > 8.2 && f.y < 8.9 ? '#4a4038' : f.g % 5 === 1 ? '#7b6b56' : f.g % 7 === 3 ? '#94826a' : '#877560'), v: 0.07, top: 0.08, fade: [SPLIT, 8, 0.72], surf: 'timber' };
  out.push(part(loft([{ y: SPLIT, r: 4.05 }, { y: 8.4, r: 3.45 }, { y: 12.6, r: 2.75 }], { n }), tar));
  if (!d) out.push(part(join(...Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU + Math.PI / n; return tube([polar(a, 4.08, SPLIT), polar(a, 2.78, 12.6)], [0.12, 0.1], 4); }), ...[8.4, 12.5].map((y) => loft([{ y: y - 0.1, r: y < 9 ? 3.56 : 2.86 }, { y: y + 0.1, r: y < 9 ? 3.54 : 2.84 }], { n, capTop: false, capBot: false }))), timber));
  // The gallery the miller walks to turn the cap, on struts out of the stone.
  out.push(part(loft([{ y: SPLIT - 0.06, r: 4.0 }, { y: SPLIT - 0.06, r: 6.0 }, { y: SPLIT + 0.08, r: 6.0 }, { y: SPLIT + 0.08, r: 3.9 }], { n, capTop: false, capBot: false }), plank));
  const rail: Poly[] = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU + Math.PI / n, b = a + TAU / n; if (!d) rail.push(tube([polar(a, 4.4, 3.6), polar(a, 5.8, SPLIT - 0.05)], [0.11, 0.09], 5)); rail.push(tube([polar(a, 5.85, SPLIT), polar(a, 5.85, SPLIT + 1.0)], [0.07, 0.06], 4), tube([polar(a, 5.85, SPLIT + 0.98), polar(b, 5.85, SPLIT + 0.98)], [0.055, 0.055], 4)); if (!d) rail.push(tube([polar(a, 5.85, SPLIT + 0.5), polar(b, 5.85, SPLIT + 0.5)], [0.04, 0.04], 4)); }
  out.push(part(join(...rail), timber));
  // The cap leans into the wind.
  out.push(part(loft([{ y: 12.5, r: 3.25 }, { y: 13.1, r: 3.2 }, { y: 15.2, r: 2.35, z: -0.15 }, { y: 17.2, r: 0.25, z: -0.5 }], { n: d ? 8 : 14 }), { c: PAL.crimson, v: 0.08, top: 0.18, surf: 'slate' }));
  out.push(part(xf(loft([{ y: 0, r: 0.4 }, { y: 2.6, r: 0.34 }], { n: 8 }), { r: [Math.PI / 2, 0, 0], p: [0, HUB, 1.9] }), timber));
  const sails: Poly[] = [], sheets: Poly[] = [];
  for (let i = 0; i < 4; i++) {
    const r: V3 = [0, 0, (i * Math.PI) / 2 + 0.35], p: V3 = [0, HUB, 4.6];
    sails.push(xf(block(0.3, 9.2, 0.22, { y0: 0.2, tx: 0.6 }), { r, p }));
    for (let k = 0; k < (d ? 0 : 9); k++) sails.push(xf(xf(block(1.9, 0.09, 0.09), { p: [0.85, 1.7 + k * 0.85, 0.02] }), { r, p }));
    if (!d) sails.push(xf(xf(block(0.1, 7.2, 0.09, { y0: 1.6 }), { p: [1.75, 0, 0.02] }), { r, p }));
    // One sail has been let go, and nobody has had the courage to climb out for it.
    sheets.push(xf(xf(block(1.72, i === 2 ? 3.1 : 6.7, 0.05, { y0: 0 }), { p: [0.98, 1.8, 0.09], r: [0, 0.12, 0] }), { r, p }));
  }
  const spin = () => -HUB / 2;
  out.push(part(join(...sails, xf(loft([{ y: -0.2, r: 0.6 }, { y: 0.6, r: 0.32 }], { n: 8 }), { r: [Math.PI / 2, 0, 0], p: [0, HUB, 4.5] })), { ...timber, sway: spin }), part(join(...sheets), { c: PAL.cream, v: 0.05, sway: spin, surf: 'cloth' }));
  if (!d) {
    out.push(...windowAt(0.9, 1.05, [0, 7.2, 3.72], 0, d, PAL.crimson), ...moved(windowAt(0.8, 0.95, [0, 0, 0], 0, d, null), { r: [0, 0, 0], p: [0, 10.6, 3.12] }), ...[1.9, -1.9].flatMap((a) => moved(windowAt(0.8, 0.95, [0, 0, 0], 0, d, null), { r: [0, a, 0], p: polar(a, 4.42, 2.5) })));
    // Tail pole and chain, and a sack halfway up on a rope.
    out.push(part(join(tube([[0, 13.0, -2.6], [0, 9, -5.6], [0, 5.5, -7.4]], [0.16, 0.14, 0.13], 6), tube([[1.3, 12.4, 2.6], [1.3, 5.4, 4.6]], [0.035, 0.035], 4)), timber), part(xf(rock(mulberry32(4), 0.5, { detail: 1, cuts: 0, squash: [0.8, 1.15, 0.7] }), { p: [1.3, 6.9, 4.5] }), { c: '#a8966e', v: 0.06, surf: 'cloth' }), part(xf(loft([{ y: 0, r: 0.1 }, { y: 0.14, r: 0.14 }], { n: 6 }), { p: [1.3, 7.5, 4.45] }), iron));
  }
  return half(out);
}
const flour: Paint = { c: '#d8ceb2', v: 0.05, top: 0.05, glow: 0.2, surf: 'cloth' };
/** The ground floor: two stones, a chute, sacks, and flour on everything that has ever stood still in here. */
export function millRoom(_v: number, d: Detail): Prop {
  const n = 12, R = 3.86, H = 4.9, out: Prop = [], q = (a: V3, b: V3, c: V3, e: V3): Poly => ({ p: [...a, ...b, ...c, ...e], f: [0, 1, 2, 0, 2, 3], g: [0, 0] }), sheets: Poly[] = [], posts: Poly[] = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU - Math.PI / n, b = a + TAU / n, A = polar(a, R), B = polar(b, R), up = (p: V3, y: number): V3 => [p[0], y, p[2]]; if (i === 0) sheets.push(q(up(B, 2.75), up(A, 2.75), up(A, H), up(B, H))); else sheets.push(q(B, A, up(A, H), up(B, H))); posts.push(tube([up(A, 0), up(A, H)], [0.12, 0.12], 5)); }
  out.push(part(join(...sheets), { c: '#b8a98b', v: 0.06, top: 0, fade: [0, 3.4, 0.7], glow: 0.18, surf: 'brick' }), part(loft([{ y: 0.02, r: R }, { y: 0.07, r: R }], { n }), { c: '#9a8260', v: 0.05, glow: 0.16, surf: 'timber' }), part(join(...posts), timber));
  out.push(part(join(xf(loft([{ y: 0, r: 1.25 }, { y: 0.55, r: 1.22 }, { y: 0.58, r: 1.05 }, { y: 0.98, r: 1.05 }, { y: 1.02, r: 0.3 }], { n: d ? 8 : 18 }), {})), { ...stone(1, '#a39a88', '#7b7364'), glow: 0.1, surf: 'stone' }), part(join(tube([[0, 0.9, 0], [0, H, 0]], [0.2, 0.2], 8), xf(block(0.3, 0.26, R * 2), { p: [0, H - 0.4, 0] }), xf(block(R * 2, 0.26, 0.3), { p: [0, H - 0.4, 0] })), timber));
  if (d) return half(out);
  // Hopper, chute, the great wheel overhead, a ladder.
  out.push(part(join(loft([{ y: 1.35, rx: 0.24, rz: 0.24, sq: 1 }, { y: 2.2, rx: 0.7, rz: 0.7, sq: 1 }], { n: 4, capTop: false }), ...[0, 1, 2, 3].map((i) => tube([polar(i * 1.571 + 0.785, 0.98, 1.0), polar(i * 1.571 + 0.785, 0.86, 2.2)], [0.05, 0.05], 4))), plank), part(join(loft([{ y: 3.5, r: 1.6 }, { y: 3.72, r: 1.6 }], { n: 20 })), plank), part(join(...Array.from({ length: 20 }, (_, i) => xf(block(0.14, 0.34, 0.18), { p: polar((i / 20) * TAU, 1.6, 3.5), r: [0, (i / 20) * TAU, 0] }))), timber));
  out.push(part(join(...[-0.28, 0.28].map((x) => tube([[-1.9 + x, 0, -2.2], [-1.9 + x, H, -3.1]], [0.06, 0.055], 5)), ...Array.from({ length: 11 }, (_, i) => xf(block(0.56, 0.06, 0.06), { p: [-1.9, 0.35 + i * 0.42, -2.26 - i * 0.078] }))), plank));
  const r = mulberry32(12), sack = (x: number, y: number, z: number, k = 1): Poly => xf(rock(r, 0.44 * k, { detail: 1, cuts: 0, rough: 0.05, squash: [0.9, 1.15, 0.8] }), { p: [x, y, z], r: [0, r() * 3, (r() - 0.5) * 0.2] });
  out.push(part(join(sack(2.3, 0.48, -1.6), sack(2.9, 0.48, -1.1), sack(2.0, 0.48, -2.4), sack(2.5, 1.2, -1.7, 0.92), sack(-2.9, 0.48, 0.8), sack(-2.6, 0.48, 1.5)), flour), part(join(xf(rock(r, 0.8, { detail: 1, cuts: 0, squash: [1, 0.12, 1] }), { p: [1.3, 0.09, 0.9] }), xf(rock(r, 0.5, { detail: 1, cuts: 0, squash: [1.2, 0.14, 1] }), { p: [-1.5, 0.09, 1.8] })), flour));
  out.push(part(xf(loft([{ y: -0.16, r: 0.1 }, { y: 0.12, r: 0.12 }], { n: 6 }), { p: [1.4, 2.9, 1.4] }), { c: '#ffbe6a', glow: 1, v: 0, surf: 'none' }), part(tube([[1.4, 3.05, 1.4], [1.4, H - 0.4, 0.1]], [0.015, 0.015], 4), iron));
  return half(out);
}
