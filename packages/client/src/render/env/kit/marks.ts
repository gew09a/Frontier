import { block, hand, join, part, rnd, xf, SAWN, WHITE, type Detail, type Prop } from './host/parts.ts';

/** What has been done to other people's doors. */
/** Four planks and a great many nails: nobody is coming back to this one, and nobody else is to go in. */
export function boarded(v: number, d: Detail): Prop {
  const r = rnd(611 + v), planks = [0.55, 1.05, 1.5, 1.95].map((y, i) => xf(block(1.75 + r() * 0.3, 0.2, 0.06), { p: [(r() - 0.5) * 0.12, y, 0.08 + i * 0.012], r: [0, 0, (r() - 0.5) * 0.5 + (i % 2 ? 0.12 : -0.12)] }));
  return [part(join(...planks), SAWN), ...(d ? [] : [part(join(...planks.flatMap((_, i) => [-0.62, 0.62].map((x) => xf(block(0.05, 0.05, 0.05), { p: [x, 0.55 + i * 0.46, 0.15] })))), { c: '#2c2624' })])];
}
/** The hand of the Host, as high as somebody reaches, and what has run down from it. */
export function handMark(v: number, d: Detail): Prop {
  return [part(xf(hand(v === 2 ? 1.5 : 0.95), { p: [0, v === 2 ? 1.5 : 1.35, 0.03], r: [0, 0, [0.08, -0.14, 0.03][v]!] }), WHITE), ...(d ? [] : [part(join(...[-0.12, 0.05, 0.16].map((x, i) => xf(block(0.03, 0.3 + i * 0.13, 0.012), { p: [x * (v === 2 ? 1.6 : 1), 1.02 - i * 0.05, 0.03] }))), WHITE)])];
}
