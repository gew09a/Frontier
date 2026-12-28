import { mulberry32 } from '@frontier/shared';
import { block, cloth, join, loft, rock, tube, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { brass, carver, iron, lit, rope, timber, type Detail } from '../carpentry.ts';
import { PAL } from '../palette.ts';
import { part, type Prop } from '../prop.ts';
import type { StyleId } from './culture.ts';

/**
 * What a country puts on its roofs. The same carpenters built the house below, but by the line of the roofs against the sky one
 * knows from afar whose town it is: ropes and stones by the sea, rods in the storms, spines among the dragons, a bird of straw
 * where nothing happens. It is part of the house, so it costs no picture of its own.
 */
interface Ridge { /** Whether it runs along x or along z. */ x: boolean; y: number; from: number; to: number; /** Off the middle, square to it. */ off: number; /** Half the span, and how high the eaves are. */ span: number; eave: number; /** How far it hangs in its middle. */ sag?: number }
const ROOFED: ReadonlySet<string> = new Set(['thatch', 'slate', 'turf', 'metal']);

/** The highest long and narrow thing made of roofing: turrets and porches do not count. */
function ridgeOf(prop: Prop): Ridge | null {
  // Whoever carves has been told how long and how high.
  if (carver.told) {
    let best: Ridge | null = null; for (const { poly } of prop) for (const m of poly.made ?? []) { const t = m.as === 'told' ? carver.all[m.told!] : undefined; if (!t || (t.what !== 'house' && t.what !== 'roof')) continue; const o = t.what === 'house' ? { jet: t.o.jetty ?? 0, eave: t.o.wall, rise: t.o.rise, over: t.o.roof.over ?? 0.45, ends: t.o.roof.ends ?? 0.4, w: t.o.w - 0.3, d: t.o.d - 0.3, front: t.o.gableFront === true, thick: t.o.roof.kind === 'thatch' ? 0.30 : 0.12 } : { jet: 0, eave: t.o.eave, rise: t.o.rise, over: t.o.over ?? 0.45, ends: t.o.ends ?? 0.4, w: t.o.len, d: t.o.span, front: false, thick: t.o.kind === 'thatch' ? 0.30 : 0.12 };
      const W = o.w + o.jet * 1.2, D = o.d + o.jet * 2, half = (o.front ? D : W) / 2 + o.ends, S = (o.front ? W : D) / 2, y = o.eave + o.rise + o.thick - 0.10, low = o.eave - (o.over * o.rise) / S, at = (l: number, h: number, s: number): V3 => (o.front ? m.at(s, h, l) : m.at(l, h, s)), a = at(-half, y, 0), b = at(half, y, 0), e = at(0, low, S + o.over); if (half < 1.7 || (best && best.y >= a[1])) continue; const x = Math.abs(b[0] - a[0]) > Math.abs(b[2] - a[2]);
      best = { x, y: a[1], from: Math.min(x ? a[0] : a[2], x ? b[0] : b[2]), to: Math.max(x ? a[0] : a[2], x ? b[0] : b[2]), off: x ? a[2] : a[0], span: S + o.over, eave: e[1], sag: 0.058 * (o.front ? D : W) }; }
    return best;
  }
  const p: V3[] = []; for (const { poly, paint } of prop) if (ROOFED.has(paint.surf ?? '')) for (let i = 0; i < poly.p.length; i += 3) p.push([poly.p[i]!, poly.p[i + 1]!, poly.p[i + 2]!]);
  const ys = [...new Set(p.map((v) => Math.round(v[1] * 20) / 20))].sort((a, b) => b - a);
  for (const y of ys) {
    const at = p.filter((v) => v[1] <= y + 0.03 && v[1] > y - 0.32), [x0, x1, z0, z1] = [Math.min(...at.map((v) => v[0])), Math.max(...at.map((v) => v[0])), Math.min(...at.map((v) => v[2])), Math.max(...at.map((v) => v[2]))], long = Math.max(x1 - x0, z1 - z0), wide = Math.min(x1 - x0, z1 - z0);
    if (long < 3.4 || wide > 1.5) continue;
    const x = x1 - x0 > z1 - z0, off = x ? (z0 + z1) / 2 : (x0 + x1) / 2, from = x ? x0 : z0, to = x ? x1 : z1;
    // On the side where there is no porch.
    const reach = (s: number): V3 | null => p.reduce<V3 | null>((m, v) => { const a = x ? v[0] : v[2], b = ((x ? v[2] : v[0]) - off) * s; return a > from - 0.1 && a < to + 0.1 && v[1] < y - 0.8 && v[1] > y - 5.5 && b > 0.6 && (!m || b > (((x ? m[2] : m[0]) - off) * s)) ? v : m; }, null), a = reach(1), b = reach(-1), wideAt = (v: V3): number => Math.abs((x ? v[2] : v[0]) - off), e = a && b ? (wideAt(a) < wideAt(b) ? a : b) : a ?? b;
    return e ? { x, y, from, to, off, span: wideAt(e), eave: e[1] } : null;
  }
  return null;
}

const straw: Paint = { c: '#b3924c', v: 0.1, top: 0.2, surf: 'thatch' }, bone: Paint = { c: '#cbbd9d', v: 0.06, top: 0.15 }, snow: Paint = { c: '#e4ebee', v: 0.03, top: 0.12 }, moss: Paint = { c: (f) => (f.g % 3 ? '#5a7034' : '#6c8040'), v: 0.12, top: 0.22, surf: 'leaf' };

export function crest(style: StyleId, shell: Prop, v: number, d: Detail): Prop {
  const r = ridgeOf(shell); if (!r) return [];
  const { x: alongX, y, from, to, off, span, eave } = r, dice = mulberry32(v * 7 + Math.round(to * 10) + 3), mid = (from + to) / 2, half = (to - from) / 2;
  /** `t` along the ridge from its middle, `s` across it, `h` over it. */
  const hang = (t: number, s: number): number => (r.sag ?? 0) * (1 - Math.min(1, (t / half) ** 2)) * (1 - 0.55 * Math.min(1, Math.abs(s) / span)), at = (t: number, s: number, h: number): V3 => (alongX ? [mid + t, y + h - hang(t, s), off + s] : [off + s, y + h - hang(t, s), mid + t]), down = (k: number, lift = 0.12): readonly [number, number] => [k * span, (eave - y) * k + lift];
  /** Something made to look along +x, put on an end of the ridge looking outwards. */
  const end = (poly: Poly, s: number, back = 0, h = 0): Poly => xf(poly, { r: [0, alongX ? (s > 0 ? 0 : Math.PI) : s > 0 ? -Math.PI / 2 : Math.PI / 2, 0], p: at(s * (half - back), 0, h) });
  const ends = (f: (s: number) => Poly): Poly => join(f(-1), f(1));
  /** A carved head on either end, looking out. */
  const beasts = (name: string, c: string, to: V3): Prop => [1, -1].flatMap((s) => carver.told!({ what: 'part', name, to, c }).map((q) => part(end(q.poly, s, 0.12, 0.42), q.paint)));
  switch (style) {
    case 'coast': {
      // Every roof has a rope over it, and every rope has its stones.
      const n = Math.max(2, Math.round(half / 1.3)), ropes: Poly[] = [], stones: Poly[] = [];
      for (let i = 0; i < n; i++) { const t = ((i + 0.5) / n - 0.5) * 2 * (half - 0.35); const line: V3[] = []; for (const s of [-1, 1]) for (const k of s < 0 ? [1.03, 0.5, 0] : [0.5, 1.03]) { const [a, b] = down(k, k > 1 ? 0.02 : 0.2); line.push(at(t, a * s, b)); } ropes.push(tube([at(t, -span * 1.05, eave - y - 0.16), ...line, at(t, span * 1.05, eave - y - 0.16)], [0.035], 3)); for (const s of [-1, 1]) stones.push(xf(rock(dice, 0.17 + dice() * 0.05, { detail: 0, cuts: 0, squash: [0.9, 1.15, 0.9] }), { p: at(t, s * span * 1.06, eave - y - 0.22) })); }
      return [part(join(...ropes), { c: PAL.creamShade, v: 0.06, surf: 'cloth' }), part(join(...stones), { c: '#7d8084', v: 0.08, top: 0.2, surf: 'stone' })];
    }
    case 'storm': {
      const rod = (s: number, h: number): Poly => join(tube([at(s * (half - 0.3), 0, -0.1), at(s * (half - 0.3), 0, h)], [0.045, 0.02], 4), xf(rock(dice, 0.12, { detail: d ? 0 : 1, cuts: 0 }), { p: at(s * (half - 0.3), 0, h * 0.62) }));
      const side = v % 2 ? 1 : -1; return [part(join(rod(side, 1.9), ...(d ? [] : [rod(-side, 1.1), tube([at(side * (half - 0.3), 0, 0.12), at(side * (half - 0.25), span * 0.5, (eave - y) * 0.5 + 0.2), at(side * (half - 0.2), span * 1.02, eave - y + 0.05), at(side * (half - 0.2), span * 0.98, -y)], [0.025], 3)])), { ...brass, c: '#74a792' })];
    }
    case 'north': {
      // A beast's head at either end, to look the weather in the eye.
      const head = tube([[-0.35, 0, 0], [0.25, 0.3, 0], [0.55, 0.85, 0], [0.86, 1.02, 0], [1.12, 0.86, 0]], [0.15, 0.14, 0.12, 0.13, 0.05], d ? 4 : 6), jaw = join(head, ...(d ? [] : [tube([[0.78, 1.08, 0], [0.62, 1.32, 0], [0.4, 1.36, 0]], [0.05, 0.035, 0.008], 4), tube([[0.86, 0.94, 0], [1.05, 0.7, 0]], [0.06, 0.02], 4)]));
      if (carver.told) return beasts('dragon', v % 2 ? '#8a3a32' : '#7d6044', [1.75, 0.52, 0.24]);
      return [part(ends((s) => end(jaw, s, 0.1)), { ...timber, c: v % 2 ? '#7a2f2a' : '#6a4d33' })];
    }
    case 'ice': {
      const heap = Array.from({ length: d ? 3 : 6 }, (_, i, { length } = { length: d ? 3 : 6 }) => xf(rock(dice, 1, { detail: d ? 0 : 1, cuts: 0, rough: 0.12 }), { p: at(((i + 0.5) / length - 0.5) * 2 * (half - 0.2), 0, 0.02), s: alongX ? [half / length + 0.25, 0.2 + dice() * 0.1, 0.42] : [0.42, 0.2 + dice() * 0.1, half / length + 0.25] }));
      const icicles = d ? [] : [-1, 1].flatMap((s) => Array.from({ length: Math.round(half * 3) }, () => { const t = (dice() - 0.5) * 2 * half, l = 0.25 + dice() * 0.55; return xf(loft([{ y: 0, r: 0.045 }, { y: -l, r: 0.004 }], { n: 4 }), { p: at(t, s * span * 0.99, eave - y + 0.06) }); }));
      return [part(join(...heap), snow), ...(icicles.length ? [part(join(...icicles), { c: '#b9d6e2', v: 0.04, top: 0.3 })] : [])];
    }
    case 'marsh': {
      // Bundles of reed tied along the ridge, and at one end what was in the trap this morning.
      const n = d ? 2 : Math.max(3, Math.round(half / 0.7)), out: Prop = [part(join(...Array.from({ length: n }, (_, i) => xf(loft([{ y: -0.5, r: 0.1 }, { y: 0, r: 0.13 }, { y: 0.5, r: 0.17 }], { n: 5 }), { p: at(((i + 0.5) / n - 0.5) * 2 * half, 0, 0.16), r: alongX ? [i % 2 ? 0.95 : -0.95, 0, 0] : [0, 0, i % 2 ? 0.95 : -0.95] }))), { ...straw, c: '#94854f' })];
      if (!d) out.push(part(join(...[-0.4, 0, 0.4].map((t) => tube([at(half - 0.7 + t * 0.4, span * 1.04, eave - y + 0.1), at(half - 0.7 + t * 0.4, span * 1.06, eave - y - 0.52 - t * 0.2)], [0.055, 0.015], 4))), { c: '#4a5340', v: 0.06, top: 0.25 }));
      return out;
    }
    case 'jungle': {
      const horn = tube([[-0.5, 0.02, 0], [0.15, 0.1, 0], [0.7, 0.45, 0], [0.95, 1.0, 0]], [0.13, 0.13, 0.09, 0.012], d ? 4 : 6); const out: Prop = [part(ends((s) => end(horn, s, 0.1)), { ...timber, c: '#8a5a32' })];
      if (!d) out.push(part(ends((s) => end(xf(loft([{ y: -0.2, r: 0.1 }, { y: 0, r: 0.16 }, { y: 0.16, r: 0.09 }], { n: 6 }), { p: [0.72, 0.1, 0] }), s, 0.1)), { ...lit, c: '#ffb45c', glow: 0.9 }));
      return out;
    }
    case 'steppe': {
      const pole = (s: number): Poly => tube([at(s * (half - 0.25), 0, -0.1), at(s * (half - 0.15), 0, 1.5)], [0.05, 0.035], 4), out: Prop = [part(join(pole(1), pole(-1)), timber)];
      for (const s of [-1, 1]) for (const [i, c] of (d ? ['#2f6470'] : ['#2f6470', '#b8863a', '#9a4a2c']).entries()) out.push(part(xf(cloth({ w0: 0.16, w1: 0.05, len: 1.5 - i * 0.25, cols: 1, rows: d ? 1 : 4, thick: 0.015 }), { p: at(s * (half - 0.15), 0.03, 1.45 - i * 0.14), r: [0.25 - i * 0.2, i * 0.7, -0.5 + i * 0.15] }), { c, v: 0.05, surf: 'cloth', sway: (_x, yy) => Math.max(0, y + 1.5 - yy) * 0.16 }));
      if (carver.told) out.push(...beasts('horse', '#8a6238', [1.5, 0.52, 0.22]));
      return out;
    }
    case 'highland': {
      const n = d ? 3 : 7, out: Prop = [part(join(...Array.from({ length: n }, (_, i) => xf(rock(dice, 0.2 + dice() * 0.1, { detail: 0, squash: [1.2, 0.7, 1] }), { p: at(((i + 0.5) / n - 0.5) * 2 * (half - 0.1), (dice() - 0.5) * 0.2, 0.05) }))), { c: '#7c7667', v: 0.08, top: 0.2, surf: 'stone' })];
      // Antlers over the gable: a big one for a small house.
      if (!d) { const horn = (k: number): Poly => join(tube([[0.05, -0.25, 0], [0.1, 0.1, k * 0.28], [0.05, 0.5, k * 0.5], [0.12, 0.95, k * 0.46]], [0.05, 0.045, 0.035, 0.008], 4), tube([[0.08, 0.25, k * 0.38], [0.26, 0.45, k * 0.66]], [0.03, 0.006], 3), tube([[0.05, 0.55, k * 0.5], [0.2, 0.7, k * 0.78]], [0.025, 0.006], 3)); out.push(part(end(join(horn(1), horn(-1)), v % 2 ? 1 : -1, -0.02, -0.2), bone)); }
      return out;
    }
    case 'gloom': {
      const spike = loft([{ y: -0.1, r: 0.09 }, { y: 0.35, r: 0.05 }, { y: 0.42, r: 0.11 }, { y: 0.5, r: 0.04 }, { y: 1.15, r: 0.006 }], { n: 5 }), out: Prop = [part(ends((s) => end(join(spike, tube([[0, 0.3, 0], [0.42, 0.42, 0], [0.42, 0.18, 0]], [0.022], 3)), s, 0.12)), iron)];
      out.push(part(ends((s) => end(xf(loft([{ y: -0.17, r: 0.08 }, { y: 0.1, r: 0.12 }, { y: 0.18, r: 0.03 }], { n: 5 }), { p: [0.42, 0.02, 0] }), s, 0.12)), { ...lit, glow: 1 }));
      return out;
    }
    case 'ash': {
      // Vents: under every roof there is something that has to get out.
      const n = Math.max(1, Math.round(half / 1.6)), hoods: Poly[] = [], glow: Poly[] = [];
      for (let i = 0; i < n; i++) { const p = at(((i + 0.5) / n - 0.5) * 2 * half, 0, 0); hoods.push(xf(join(block(0.62, 0.34, 0.62, { y0: -0.12 }), ...(d ? [] : [-1, 1].flatMap((a) => [-1, 1].map((b) => xf(block(0.07, 0.34, 0.07, { y0: 0.2 }), { p: [a * 0.24, 0, b * 0.24] })))), xf(loft([{ y: 0.52, r: 0.52 }, { y: 0.76, r: 0.06 }], { n: 4 }), {})), { p })); glow.push(xf(block(0.4, 0.26, 0.4, { y0: 0.22 }), { p })); }
      return [part(join(...hoods), iron), part(join(...glow), { c: '#ff7a2a', glow: 0.9, v: 0.1, surf: 'none' })];
    }
    case 'drake': {
      if (carver.told) { const m = Math.max(4, Math.round(half * 1.7)); return Array.from({ length: m }, (_, i) => { const u = (i + 0.5) / m, l = 0.42 + Math.sin(u * Math.PI) * 0.62, t = (u - 0.5) * 2 * (half - 0.15); return carver.told!({ what: 'part', name: 'tusk', to: [l, 0.19, 0.17], c: '#cbbd9d' }).map((q) => part(xf(xf(q.poly, { r: [0, 0, 1.25], p: [0, l * 0.42, 0] }), { r: [0, alongX ? 0 : -Math.PI / 2, 0], p: at(t, 0, 0) }), q.paint)); }).flat(); }
      const n = d ? 5 : Math.max(6, Math.round(half * 2.6)); return [part(join(...Array.from({ length: n }, (_, i) => { const u = (i + 0.5) / n, h = 0.35 + Math.sin(u * Math.PI) * 0.5, w = half / n + 0.05; return xf(block(alongX ? w * 2 : 0.09, h, alongX ? 0.09 : w * 2, { y0: -0.05, tx: alongX ? 0.12 : 0.5, tz: alongX ? 0.5 : 0.12, ...(alongX ? { sx: -w * 0.7 } : { sz: -w * 0.7 }) }), { p: at((u - 0.5) * 2 * (half - 0.1), 0, 0.02) }); })), bone)];
    }
    case 'rift': {
      const bits = d ? 2 : 5; return [part(join(...Array.from({ length: bits }, (_, i) => xf(block(0.5 + dice() * 0.4, 0.09, 0.42), { p: at((dice() - 0.5) * 2 * half, (dice() - 0.5) * 0.7, 0.45 + i * 0.22), r: [dice() - 0.5, dice() * 3, dice() - 0.5] }))), { c: '#4a4660', v: 0.1, surf: 'slate' }), part(end(xf(loft([{ y: -0.2, r: 0.12 }, { y: 0.35, r: 0.2 }, { y: 0.95, r: 0.01 }], { n: 5 }), {}), v % 2 ? 1 : -1, 0.4), { c: '#9a7fe0', glow: 0.7, v: 0.1, surf: 'none' })];
    }
    case 'wood': {
      const n = d ? 3 : 7, out: Prop = [part(join(...Array.from({ length: n }, (_, i) => { const t = ((i + 0.5) / n - 0.5) * 2 * half, k = dice() * 0.8 * (i % 2 ? 1 : -1), [a, b] = down(Math.abs(k), 0.12); return xf(rock(dice, 0.34 + dice() * 0.26, { detail: d ? 0 : 1, cuts: 0, rough: 0.22, squash: [1.3, 0.5, 1.1] }), { p: at(t, a * Math.sign(k || 1), b) }); })), moss)];
      // A house for smaller people, and what comes up after rain.
      if (!d) out.push(part(end(join(block(0.34, 0.4, 0.34, { y0: 0.25 }), tube([[0, -0.1, 0], [0, 0.3, 0]], [0.05], 4), xf(loft([{ y: 0.65, r: 0.36 }, { y: 0.92, r: 0.02 }], { n: 4 }), {})), 1, 0.5), { ...timber, c: '#8a6a42' }), part(join(...[0, 1, 2].map((i) => { const [a, b] = down(0.35 + i * 0.12, 0.1); return xf(join(loft([{ y: 0, r: 0.05 }, { y: 0.16, r: 0.04 }], { n: 5 }), loft([{ y: 0.14, r: 0.17 }, { y: 0.2, r: 0.15 }, { y: 0.27, r: 0.03 }], { n: 7 })), { p: at(-half * 0.4 + i * 0.3, -a, b) }); })), { c: '#b8653a', v: 0.08, top: 0.15 }));
      return out;
    }
    case 'crown': {
      const ball = join(loft([{ y: -0.1, r: 0.07 }, { y: 0.28, r: 0.05 }], { n: 5 }), xf(rock(dice, 0.15, { detail: d ? 0 : 1, cuts: 0, rough: 0 }), { p: [0, 0.4, 0] }), loft([{ y: 0.5, r: 0.05 }, { y: 0.95, r: 0.006 }], { n: 5 })), out: Prop = [part(ends((s) => end(ball, s, 0.12)), { ...brass, c: '#b8943f' })];
      if (!d && v % 2 === 0) out.push(part(xf(cloth({ w0: 0.5, w1: 0.06, len: 1.0, cols: 2, rows: 3, thick: 0.015 }), { r: [0, 0, Math.PI / 2 - 0.12], p: at(half - 0.12, 0, 0.72) }), { c: '#2c4a86', v: 0.05, surf: 'cloth', sway: (px) => Math.abs(px) * 0.03 }));
      return out;
    }
    case 'down': {
      // The thatcher signs his work: a pheasant, a hare, a fox, all of straw, all looking down the road.
      const body = v % 3 === 0
        ? join(xf(loft([{ y: -0.32, r: 0.05 }, { y: -0.1, r: 0.17 }, { y: 0.15, r: 0.16 }, { y: 0.3, r: 0.07 }], { n: d ? 4 : 7 }), { r: [0, 0, -1.25], p: [0, 0.38, 0] }), tube([[0.22, 0.46, 0], [0.34, 0.66, 0], [0.5, 0.66, 0]], [0.07, 0.07, 0.012], 4), tube([[-0.25, 0.36, 0], [-0.75, 0.62, 0], [-1.05, 0.6, 0]], [0.07, 0.05, 0.01], 4))
        : v % 3 === 1
          ? join(xf(loft([{ y: -0.28, r: 0.12 }, { y: 0, r: 0.17 }, { y: 0.3, r: 0.1 }], { n: d ? 4 : 7 }), { r: [0, 0, -0.7], p: [0, 0.4, 0] }), xf(rock(dice, 0.13, { detail: 0, cuts: 0 }), { p: [0.25, 0.72, 0] }), ...[-1, 1].map((k) => tube([[0.22, 0.8, k * 0.05], [0.1, 1.15, k * 0.08]], [0.04, 0.015], 4)), tube([[0.12, 0.35, 0], [0.3, 0.1, 0]], [0.05, 0.04], 4))
          : join(xf(loft([{ y: -0.35, r: 0.1 }, { y: 0, r: 0.15 }, { y: 0.35, r: 0.12 }], { n: d ? 4 : 7 }), { r: [0, 0, -1.45], p: [0, 0.4, 0] }), tube([[0.34, 0.45, 0], [0.55, 0.6, 0], [0.8, 0.5, 0]], [0.1, 0.1, 0.015], 5), tube([[-0.35, 0.4, 0], [-0.75, 0.35, 0], [-1.05, 0.5, 0]], [0.07, 0.11, 0.02], 5), ...[-1, 1].map((k) => tube([[0.52, 0.66, k * 0.05], [0.5, 0.84, k * 0.08]], [0.04, 0.008], 3)));
      return [part(end(join(body, tube([[0, -0.1, 0], [0, 0.36, 0]], [0.05], 4)), v % 2 ? 1 : -1, 0.55), straw), ...(d ? [] : [part(rope([at(-half, 0.05, 0.14), at(-half / 3, -0.05, 0.12), at(half / 3, 0.05, 0.12), at(half, -0.05, 0.14)], 0.05), straw)])];
    }
    case 'desert': return [];
  }
}
