import { mixLay, type Lay } from '../mesh.ts';
import { dice } from './dice.ts';
import { PANES } from './gothic.ts';
import type { Mason } from './mason.ts';

/**
 * A wall of a house made of wood: posts, a rail or two, braces, and boards between them, none quite as wide or as long as the next. In the frame of
 * the wall, x along it, z towards whoever stands in the room. Nothing comes further into the room than a post is thick.
 */
const L: Lay = { r: 0, g: 0, b: 0, surf: 'timber' };
/** What has been carried by lamplight for years, and what has grey rain on it. */
const IN = ['#6f573c', '#46351f'] as const, OUT = ['#7c7566', '#4c473d'] as const, FRAME = ['#54402a', '#33261a'] as const, DARK = ['#1d1813', '#120f0c'] as const;
const board = (c: readonly [string, string], q: number, k = 1): Lay => mixLay(c[0], c[1], q, (0.84 + 0.3 * q) * k, 'timber', L);
/** So far a post stands out of the boards, metres. */
export const POST = 0.17;
const BAY = 3.4, SAG = 0.08;
export interface BoardWall {
  long: number; /** From where to where it goes; `floor`: where people stand. */ y0: number; floor: number; top: number;
  thick: number; /** There is air behind it: it has another side, and windows. */ open: boolean; windows: boolean; seed: number;
}
interface Hatch { x: number; half: number; sill: number; head: number; lit: boolean }

/** One side of it. `shut`: what lies behind the cracks. */
function side(m: Mason, w: BoardWall, y0: number, c: readonly [string, string], list: readonly Hatch[], seed: number, ragged: boolean): void {
  const { long, top, floor } = w, high = top - floor, bays = Math.max(1, Math.round(long / BAY)), gap = long / bays, wide = m.plain ? 2.4 : 0.42;
  // Dark behind the boards, so that a crack is a crack and not a way out.
  const free = (a: number, b: number, y: number, z: number, lay: () => Lay): void => {
    // Whatever goes up from y to the top between a and b, but for the hatches in it.
    let from = y; for (const h of list) if (h.x + h.half > a + 0.01 && h.x - h.half < b - 0.01) { if (h.sill > from) m.quad([a, from, z], [b, from, z], [b, h.sill, z], [a, h.sill, z], lay(), { plain: true }); from = Math.max(from, h.head); }
    if (top > from + 0.01) m.quad([a, from, z], [b, from, z], [b, top, z], [a, top, z], lay(), { plain: true });
  };
  const cuts = [0, long, ...list.flatMap((h) => [h.x - h.half, h.x + h.half])].sort((a, b) => a - b);
  if (!m.plain) for (let i = 0; i + 1 < cuts.length; i++) if (cuts[i + 1]! - cuts[i]! > 0.01) free(cuts[i]!, cuts[i + 1]!, y0, -SAG, () => board(DARK, 0.4));
  for (let i = 0; i + 1 < cuts.length; i++) {
    const a0 = cuts[i]!, a1 = cuts[i + 1]!, n = Math.max(1, Math.round((a1 - a0) / wide)); if (a1 - a0 < 0.01) continue;
    for (let k = 0; k < n; k++) {
      const q = dice(seed, i, k, 1), r = dice(seed, i, k, 2), a = a0 + ((a1 - a0) * k) / n, b = a0 + ((a1 - a0) * (k + 1)) / n, crack = m.plain ? 0 : 0.012 + 0.03 * dice(seed, i, k, 3) ** 3, low = ragged && !m.plain ? y0 + 0.9 * dice(seed, i, k, 4) ** 2 : y0;
      // One in thirty has gone, and what is behind it stays dark.
      if (!m.plain && r > 0.97 && high > 3 && !w.open) continue;
      free(a + crack, b - crack, low, m.plain ? 0 : -SAG * 0.75 * r, () => board(c, q));
    }
  }
  const post = m.plain ? 0.3 : 0.26, rail = (y: number, tall: number, z: number): void => {
    let from = 0; for (const h of [...list.filter((e) => e.sill < y + tall && e.head > y), null]) { const to = h ? h.x - h.half : long; if (to - from > 0.05) m.box(from, y, -SAG, to, y + tall, z, board(FRAME, dice(seed, Math.round(y * 9), Math.round(from * 9), 6)), m.plain ? 'lrktb' : 'lrk'); if (h) from = h.x + h.half; }
  };
  // The sill, the plate, and a rail where a man's shoulder rubs.
  if (m.plain) { if (long > 2) rail(top - 0.4, 0.4, POST); } else if (long > 0.9) { rail(floor - 0.05, 0.28, POST * 0.8); rail(top - 0.34, 0.34, POST * 0.9); if (high > 3.4) rail(floor + Math.min(1.25, high * 0.24), 0.2, POST * 0.55); }
  if (high > 8 && !m.plain) for (let y = floor + 5; y < top - 2; y += 4.4) rail(y, 0.26, POST * 0.7);
  if (long < 1.6 && dice(seed, 7, 0) > 0.4) return;
  for (let i = 0; i <= bays; i += m.plain ? 2 : 1) {
    const x = Math.max(post / 2, Math.min(long - post / 2, i * gap)); if (list.some((h) => Math.abs(h.x - x) < h.half + post / 2)) continue;
    m.box(x - post / 2, ragged ? y0 - 0.5 : y0, -SAG, x + post / 2, top, POST, board(FRAME, dice(seed, i, 8)), m.plain ? 'btk' : 'bk');
    // A brace from the post up into the plate: on one side, on the other, or on neither.
    if (m.plain || high < 3 || gap < 1.8) continue; const way = dice(seed, i, 9), s = way < 0.38 ? 1 : way < 0.76 ? -1 : 0, run = Math.min(1.3, gap * 0.42), to = x + s * run; if (!s || to < 0.1 || to > long - 0.1 || list.some((h) => h.head > top - run - 0.4 && Math.abs(h.x - (x + to) / 2) < h.half + run / 2)) continue;
    m.beam([x, top - run - 0.3, POST * 0.35], [to, top - 0.3, POST * 0.35], 0.13, 0.17, board(FRAME, dice(seed, i, 10)));
  }
}
/** Hatches: low and wide, with a bar down the middle; a lamp behind some, a shutter on others. */
function hatches(m: Mason, list: readonly Hatch[], z: number, seed: number): void {
  for (const [i, h] of list.entries()) {
    // From afar a lit hatch is a spot of light, and a shut one is wall.
    if (m.plain) { m.quad([h.x - h.half, h.sill, -0.02], [h.x + h.half, h.sill, -0.02], [h.x + h.half, h.head, -0.02], [h.x - h.half, h.head, -0.02], h.lit ? mixLay(PANES.warm!.hue[2]!, PANES.warm!.hue[1]!, 0.5, 0.5, 'none', L) : board(IN, 0.6, 0.75), { glow: h.lit ? PANES.warm!.glow : 0, plain: true }); continue; }
    const a = h.x - h.half, b = h.x + h.half, g = PANES.warm!; for (const [x0, y0, x1, y1] of [[a - 0.12, h.sill - 0.14, b + 0.12, h.sill], [a - 0.12, h.head, b + 0.12, h.head + 0.14], [a - 0.12, h.sill, a, h.head], [b, h.sill, b + 0.12, h.head]] as const) m.box(x0, y0, -0.1, x1, y1, z, board(FRAME, dice(seed, i, 11)), 'k');
    m.box(h.x - 0.05, h.sill, -0.12, h.x + 0.05, h.head, z * 0.4, board(FRAME, 0.5), 'btk');
    if (!h.lit) { for (let k = 0; k < 4; k++) { const x = a + ((b - a) * k) / 4; m.quad([x + 0.01, h.sill, -0.06], [x + (b - a) / 4 - 0.01, h.sill, -0.06], [x + (b - a) / 4 - 0.01, h.head, -0.06], [x + 0.01, h.head, -0.06], board(IN, dice(seed, i, k, 12), 0.75), { plain: true }); } m.quad([a, h.sill, -0.1], [b, h.sill, -0.1], [b, h.head, -0.1], [a, h.head, -0.1], board(DARK, 0.5), { plain: true }); continue; }
    // Oiled paper, not glass: four sheets, each as brown as its own years.
    for (const x of [a, h.x]) for (const y of [0, 1]) { const mid = (h.sill + h.head) / 2, lo = y ? mid : h.sill, hi = y ? h.head : mid; m.quad([x, lo, -0.1], [x + h.half, lo, -0.1], [x + h.half, hi, -0.1], [x, hi, -0.1], mixLay(g.hue[2]!, g.hue[1]!, dice(seed, i, x > a ? 1 : 0, y), 0.42 + 0.2 * dice(seed, y, i, 13), 'none', L), { glow: g.glow, plain: true }); }
    m.box(a, (h.sill + h.head) / 2 - 0.035, -0.12, b, (h.sill + h.head) / 2 + 0.035, z * 0.3, board(FRAME, 0.4), 'lrk');
  }
}
export function boardWall(m: Mason, w: BoardWall): void {
  const { long, top, floor, thick, seed } = w, high = top - floor, list: Hatch[] = [];
  if (w.windows && w.open && long > 2.6 && high > 3) { const n = Math.max(1, Math.round(long / 6.8)), gap = long / n; for (let i = 0; i < n; i++) { if (dice(seed, i, 20) > 0.7) continue; const sill = floor + Math.min(2.1, high * 0.42); list.push({ x: (i + 0.5) * gap + 0.4 * (dice(seed, i, 21) - 0.5), half: Math.min(0.85, gap * 0.22), sill, head: sill + Math.min(1.15, high * 0.24), lit: dice(seed, i, 22) > 0.45 }); } }
  side(m, w, w.y0, IN, list, seed, false); hatches(m, list, POST * 0.8, seed);
  m.quad([0, top, 0], [long, top, 0], [long, top, -thick], [0, top, -thick], board(FRAME, 0.4));
  if (!w.open) return;
  m.at(long, 0, -thick, Math.PI, () => { const back = list.map((h) => ({ ...h, x: long - h.x })).reverse(); side(m, w, w.y0 - 2.6, OUT, back, seed + 1, true); hatches(m, back, POST * 0.8, seed + 1); });
}
/** What closes the wall over a way through: boards on a beam, seen from both sides and from below. */
export function boardLintel(m: Mason, long: number, from: number, top: number, thick: number, seed: number): void {
  const n = m.plain ? 1 : Math.max(1, Math.round(long / 0.42));
  for (let k = 0; k < n; k++) { const a = (long * k) / n, b = (long * (k + 1)) / n; m.quad([a, from, 0], [b, from, 0], [b, top, 0], [a, top, 0], board(IN, dice(seed, k, 1)), { plain: true }); m.quad([b, from, -thick], [a, from, -thick], [a, top, -thick], [b, top, -thick], board(IN, dice(seed, k, 2)), { plain: true }); }
  m.box(0, from - 0.02, -thick - POST, long, from + 0.36, POST, board(FRAME, 0.3), 'lr');
}
