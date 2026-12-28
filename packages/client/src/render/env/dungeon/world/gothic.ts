import { chance, mixLay, stain, type Lay } from '../mesh.ts';
import { clamp, dice, rolls } from './dice.ts';
import type { V3 } from './field.ts';
import type { Mason } from './mason.ts';

/**
 * Great buildings of pointed arches, from the plinth to the boss of the vault. Everything here is a word of one language: an opening with its
 * mouldings, a pier, a bay, a window, a vault. No two bays come out the same: what has fallen, what somebody has shored up and what was never
 * finished is told by `seed` and by whoever writes the hall down.
 */
export interface Stone { pale: string; dark: string; trim: string }
export const STONES = {
  ash: { pale: '#97917f', dark: '#6f6a5d', trim: '#a8a18d' }, blue: { pale: '#7f8a8c', dark: '#5b6668', trim: '#97a09e' }, sand: { pale: '#a3937a', dark: '#776a58', trim: '#b5a68b' }, black: { pale: '#5a5e5c', dark: '#3e4341', trim: '#747a75' },
} as const satisfies Record<string, Stone>;
const L: Lay = { r: 0, g: 0, b: 0, surf: 'stone' };
/** What has been cut by hand: a calm, speckled picture. ('stone' has veins, and a pier of it looks like marble.) Joints and chips come from the shader (stone.ts). */
export const HEWN = 'mud';
export const ashlar = (s: Stone, x: number, y: number, k = 1): Lay => mixLay(s.pale, s.dark, chance(Math.round(x * 0.7), Math.round(y * 0.7), 3) * 0.7, (0.9 + 0.2 * chance(x, y)) * k, 'brick', L);
export const trimmed = (s: Stone, q = 0.5, k = 1): Lay => mixLay(s.trim, s.dark, q * 0.35, (0.92 + 0.14 * q) * k, HEWN, L);

// ── Arches ──
/** From right to left over the middle, springing at y = 0. `rise` over half the width: 1 round, more pointed. */
export function arch(half: number, rise: number, n: number): [number, number][] {
  const out: [number, number][] = [];
  if (rise <= half * 1.001) { for (let i = 0; i <= n * 2; i++) { const a = (i / (n * 2)) * Math.PI; out.push([Math.cos(a) * half, Math.sin(a) * rise]); } return out; }
  const c = (rise * rise - half * half) / (2 * half), r = c + half, end = Math.atan2(rise, c);
  for (let i = 0; i <= n; i++) { const a = (end * i) / n; out.push([Math.cos(a) * r - c, Math.sin(a) * r]); }
  for (let i = n - 1; i >= 0; i--) out.push([-out[i]![0], out[i]![1]]);
  return out;
}
export const archHeight = (half: number, rise: number, x: number): number => { const a = Math.min(half, Math.abs(x)); if (rise <= half) return rise * Math.sqrt(Math.max(0, 1 - (a / half) ** 2)); const c = (rise * rise - half * half) / (2 * half), r = c + half; return Math.sqrt(Math.max(0, r * r - (a + c) ** 2)); };

export interface Opening { x: number; half: number; /** Where it begins, where its arch springs, how high that is. */ sill: number; spring: number; rise: number }
/**
 * A wall in the plane z = 0 that looks towards +z, with openings in it. `deep`: how thick it is; its back is drawn too if `back`. `top` may slope.
 */
export function pierced(m: Mason, x0: number, x1: number, y0: number, top: number | ((x: number) => number), open: readonly Opening[], deep: number, s: Stone, o: { back?: boolean; n?: number; splay?: number; jambs?: Stone; /** Where its upper edge is not an end but a break: what is left of its courses stands up there. */ torn?: (x: number) => boolean } = {}): void {
  const up = typeof top === 'number' ? (): number => top : top, n = m.plain ? Math.min(3, o.n ?? 7) : o.n ?? 7, list = [...open].sort((a, b) => a.x - b.x), splay = o.splay ?? 0;
  const face = (z: number, front: boolean, wider: number): void => {
    const put = (a: V3, b: V3, c: V3, d: V3): void => { const lay = ashlar(s, (a[0] + b[0]) / 2 + z, (a[1] + c[1]) / 2); if (front) m.quad(a, b, c, d, lay, { plain: true }); else m.quad(b, a, d, c, lay, { plain: true }); };
    let x = x0;
    for (const q of [...list, null]) {
      const h = q ? q.half + wider : 0, to = q ? Math.max(x, q.x - h) : x1;
      if (to - x > 0.01) { const cuts = Math.max(1, Math.round((to - x) / 4)); for (let i = 0; i < cuts; i++) { const a = x + ((to - x) * i) / cuts, b = x + ((to - x) * (i + 1)) / cuts; if (up(a) > y0 + 0.01 || up(b) > y0 + 0.01) put([a, y0, z], [b, y0, z], [b, up(b), z], [a, up(a), z]); } }
      if (!q) break;
      if (q.sill > y0 + 0.01) put([q.x - h, y0, z], [q.x + h, y0, z], [q.x + h, q.sill, z], [q.x - h, q.sill, z]);
      const line = arch(h, q.rise * (h / q.half), n);
      for (let i = 0; i + 1 < line.length; i++) { const [bx, by] = line[i]!, [ax, ay] = line[i + 1]!; put([q.x + ax, q.spring + ay, z], [q.x + bx, q.spring + by, z], [q.x + bx, up(q.x + bx), z], [q.x + ax, up(q.x + ax), z]); }
      x = q.x + h;
    }
  };
  face(0, true, 0); if (o.back) face(-deep, false, splay);
  // Where it broke off, stones still stand in their courses, some half out, and the core of the wall shows between its two faces.
  if (o.torn && m.parts) for (let x = x0 + 0.2, i = 0; x < x1 - 0.2; i++) {
    const w = 0.45 + 0.5 * chance(i * 1.7, x0 + y0), mid = x + w / 2; x += w; if (!o.torn(mid)) continue; const y = Math.min(up(mid - w * 0.3), up(mid + w * 0.3)); if (y < y0 + 0.4) continue;
    for (const [row, share] of [[-1, 0.5], [0, 0.94], [1, 0.42]] as const) for (const face2 of deep > 0.8 ? [0, 1] : [0]) { const q = (k: number): number => dice(Math.round(mid * 4) + row * 31, k, Math.round(y0 * 3 + x0), face2 + 7); if (q(1) > share) continue; const thick = Math.min(deep * 0.55, 0.62 + 0.3 * q(2)), out2 = row < 0 ? 0.07 + 0.10 * q(3) : (q(3) - 0.5) * 0.14, high = 0.36 + 0.12 * q(4), z = face2 ? -deep + thick / 2 - out2 : -thick / 2 + out2, yaw = (q(5) - 0.5) * (row > 0 ? 0.7 : 0.10), roll = (q(6) - 0.5) * (row > 0 ? 0.4 : 0.07), cy = Math.cos(yaw), sy = Math.sin(yaw); m.part('block', [w * (0.9 + 0.2 * q(7)), high, thick], (u, v, e) => [mid + u * cy + e * sy, y + row * 0.38 + 0.02 + v + u * roll, z - u * sy + e * cy], ashlar(s, mid, y + row), 1.05); }
  }
  // What one sees in the thickness of the wall.
  const j = o.jambs ?? s;
  for (const q of list) {
    const line = outline(q, n), wide = q.half + splay, k = wide / q.half, back = line.map(([x, y]): [number, number] => [x * k, y > q.spring ? q.spring + (y - q.spring) * k : y]);
    for (let i = 0; i + 1 < line.length; i++) { const [ax, ay] = line[i]!, [bx, by] = line[i + 1]!, [cx, cy] = back[i + 1]!, [dx, dy] = back[i]!; m.quad([q.x + ax, ay, 0], [q.x + bx, by, 0], [q.x + cx, cy, -deep], [q.x + dx, dy, -deep], ashlar(j, ay * 2 + i, q.x + ax, 0.96), { plain: true, k: [1, 1, 0.7, 0.7] }); }
    if (q.sill > y0 + 0.01) m.quad([q.x - q.half, q.sill, 0], [q.x + q.half, q.sill, 0], [q.x + wide, q.sill + 0.0, -deep], [q.x - wide, q.sill + 0.0, -deep], trimmed(s, 0.4), {});
  }
}
/** Up the right side, over the arch, down the left: [x from its middle, y]. */
export const outline = (q: Opening, n: number): [number, number][] => [[q.half, q.sill], ...arch(q.half, q.rise, n).map(([x, y]): [number, number] => [x, q.spring + y]), [-q.half, q.sill]];

// ── Mouldings: rows of points [out of the wall, away from the opening] ──
const roll = (r: number, n = 6): [number, number][] => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * (i / n); return [Math.sin(a) * r, -Math.cos(a) * r] as [number, number]; });
const shifted = (l: readonly [number, number][], out: number, away: number): [number, number][] => l.map(([a, b]) => [a + out, b + away]);
export const ROLL = roll(0.12), HOOD: [number, number][] = [[0, 0], [0.16, 0.02], [0.2, 0.16], [0.06, 0.3], [0, 0.3]];
const OUT: V3 = [0, 0, 1];
/** Rolls and a hood round an opening, from its springing or from its foot. `z` in front of the wall. */
export function dressed(m: Mason, q: Opening, s: Stone, o: { rolls?: number; hood?: boolean; r?: number; n?: number; z?: number; foot?: boolean } = {}): void {
  const n = o.n ?? 8, r = o.r ?? 0.12, z = o.z ?? 0, count = o.rolls ?? 1;
  // From afar a doorway is one pale band.
  if (m.plain) { if (count < 2 && !o.hood) return; const h = q.half + r, a = arch(h, q.rise * (h / q.half), 3).map(([x, y]): V3 => [q.x + x, q.spring + y, z]), w = r * (1 + count); m.draw(o.foot ? [[q.x + h, q.sill, z], ...a, [q.x - h, q.sill, z]] : a, OUT, [[0.06, 0], [0.12, w]], trimmed(s, 0.2)); return; }
  const ring = (half: number): V3[] => { const k = half / q.half, a = arch(half, q.rise * k, n).map(([x, y]): V3 => [q.x + x, q.spring + y, z]); return o.foot ? [[q.x + half, q.sill, z], ...a, [q.x - half, q.sill, z]] : a; };
  for (let i = 0; i < count; i++) m.draw(ring(q.half + r * (1.05 + i * 2.15)), OUT, roll(r, m.parts && r < 0.17 ? 4 : 6), trimmed(s, chance(i, q.x) * 0.8), { smooth: true });
  if (o.hood) m.draw(ring(q.half + r * (2.2 * count + 0.4)), OUT, HOOD.map(([a, b]) => [a * (r / 0.12), b * (r / 0.12)] as const), trimmed(s, 0.1));
}
/** A course of stone along a wall. */
export function course(m: Mason, x0: number, x1: number, y: number, s: Stone, tall = 0.36, out = 0.24): void {
  if (m.plain) { if (tall >= 0.3) m.quad([x0, y, 0.02], [x1, y, 0.02], [x1, y + tall, out], [x0, y + tall, out], trimmed(s, 0.4), { plain: true }); return; }
  const n = Math.max(1, Math.round((x1 - x0) / 3));
  for (let i = 0; i < n; i++) { const a = x0 + ((x1 - x0) * i) / n, b = x0 + ((x1 - x0) * (i + 1)) / n, l = trimmed(s, chance(a, y)); m.quad([a, y, 0], [b, y, 0], [b, y + tall * 0.55, out], [a, y + tall * 0.55, out], l, { plain: true, k: [0.6, 0.6, 0.9, 0.9] }); m.quad([a, y + tall * 0.55, out], [b, y + tall * 0.55, out], [b, y + tall * 0.8, out], [a, y + tall * 0.8, out], l); m.quad([a, y + tall * 0.8, out], [b, y + tall * 0.8, out], [b, y + tall, 0], [a, y + tall, 0], l, { plain: true }); }
}

// ── Piers ──
/** A pier of a bundle of shafts: a core and as many round it. `from`, `to`: only that part of the round, in turns (half a pier on a wall). */
export function pier(m: Mason, x: number, z: number, y0: number, y1: number, r: number, s: Stone, o: { shafts?: number; plain?: boolean; from?: number; to?: number; tide?: number } = {}): void {
  const shafts = o.plain ? 0 : o.shafts ?? 8, core = shafts ? r * 0.76 : r, thin = r * 0.25, from = o.from ?? 0, to = o.to ?? 1, foot = Math.min(1.5, (y1 - y0) * 0.16), cap = Math.min(1.1, (y1 - y0) * 0.12), sides = o.plain ? 8 : 12;
  const all = { from, to };
  if (m.plain) { m.round(x, z, [[r * 1.4, y0], [r * 1.3, y0 + foot], [r, y0 + foot], [r, y1 - cap], [r * 1.45, y1]], 6, trimmed(s, 0.4), all); return; }
  m.round(x, z, [[r * 1.5, y0], [r * 1.5, y0 + foot * 0.42], [r * 1.36, y0 + foot * 0.52], [r * 1.36, y0 + foot * 0.78], [r * 1.12, y0 + foot]], 8, trimmed(s, 0.55), { ...all, flat: true });
  m.round(x, z, [[core, y0 + foot], [core, y1 - cap]], sides, ashlar(s, x, z, 0.92), all);
  for (let i = 0; i < shafts; i++) {
    const t = i / shafts; if (from !== 0 || to !== 1) { const u = t - Math.floor(t - from); if (u < from - 0.001 || u > to + 0.001) continue; }
    const a = t * Math.PI * 2, px = x + Math.sin(a) * r * 0.86, pz = z + Math.cos(a) * r * 0.86, big = i % 2 === 0 ? 1.25 : 0.9, l = trimmed(s, chance(i, x + z));
    m.round(px, pz, [[thin * big * 1.7, y0 + foot], [thin * big * 1.5, y0 + foot + 0.16], [thin * big, y0 + foot + 0.24], [thin * big, y1 - cap], [thin * big * 1.25, y1 - cap + 0.06], [thin * big * 1.9, y1 - cap * 0.35]], 6, l);
    if (y1 - y0 > 9) m.round(px, pz, [[thin * big, y0 + (y1 - y0) * 0.52], [thin * big * 1.6, y0 + (y1 - y0) * 0.52 + 0.08], [thin * big * 1.6, y0 + (y1 - y0) * 0.52 + 0.2], [thin * big, y0 + (y1 - y0) * 0.52 + 0.3]], 6, trimmed(s, 0.9));
  }
  // Leaves round its head, one row under the other.
  if (m.parts && !o.plain) for (const [row, count, low, tall] of [[0, Math.round(r * 9) + 3, 0.02, 0.62], [1, Math.round(r * 9) + 3, 0.36, 0.54]] as const) for (let i = 0; i < count; i++) { const t = (i + row * 0.5) / count; if (from !== 0 || to !== 1) { const u = t - Math.floor(t - from); if (u < from || u > to) continue; } const a = t * Math.PI * 2 + 0.1 * (chance(i, x + row) - 0.5), sa = Math.sin(a), ca = Math.cos(a), high = cap * tall, wide = ((Math.PI * 2 * r * 1.1) / count) * 1.25, d = cap * 0.50, bell = (f: number): number => r * (f < 0.2 ? 0.98 + 0.35 * f : f < 0.7 ? 1.05 + 0.74 * (f - 0.2) : 1.42 + 0.2 * (f - 0.7)); if (chance(i * 3.3, z + row) > 0.94) continue; m.shape('leaf', i + row, [wide, high, d], (u, v, w) => { const at = bell(low + (high / 2 + v) / cap) + d * 0.36; return [x + (at + w) * sa + u * ca, y1 - cap + cap * low + high / 2 + v, z + (at + w) * ca - u * sa]; }, trimmed(s, chance(i, z) * 0.6)); }
  m.round(x, z, [[r * 0.98, y1 - cap], [r * 1.05, y1 - cap * 0.8], [r * 1.42, y1 - cap * 0.3], [r * 1.48, y1 - cap * 0.3], [r * 1.48, y1]], 8, trimmed(s, 0.2), { ...all, flat: true });
}

// ── Windows ──
/** Glass: what shines through it, and how much of it is left (0..1). */
export interface Glass { hue: readonly string[]; glow: number; left: number }
export const PANES: Readonly<Record<string, Glass>> = {
  /** Candles behind it. */ warm: { hue: ['#ffb14e', '#ff9438', '#ffc873', '#e8702a', '#b8432a'], glow: 0.95, left: 0.86 },
  /** Daylight or water behind it. */ cold: { hue: ['#8fb7bd', '#6d98a8', '#a9c4b4', '#557f96', '#7d8f6a'], glow: 0.9, left: 0.7 },
  dead: { hue: ['#1b2529', '#20302f', '#171d22'], glow: 0, left: 0.35 },
};
/** What fills a pointed opening: mullions, a head of tracery with a ring in it, glass between. In the plane z. */
export function window(m: Mason, q: Opening, z: number, s: Stone, g: Glass, seed: number, o: { lights?: number; bar?: number } = {}): void {
  if (m.plain) { const g2 = g.glow > 0 ? 1 : 0, top = q.spring + q.rise, line = arch(q.half, q.rise, 3); for (const [y0, y1, k] of [[q.sill, (q.sill + q.spring) / 2, 0], [(q.sill + q.spring) / 2, q.spring, 1]] as const) for (const e of [-1, 0]) { if (dice(seed, k, e, 5) > g.left + 0.15) continue; const a = q.x + e * q.half, b = a + q.half, lay = mixLay(g.hue[(seed + k + (e ? 0 : 2)) % g.hue.length]!, g.hue[0]!, 0.4, 0.8, 'none', L); for (const f of [0, 1]) if (f) m.quad([b, y0, z - 0.03], [a, y0, z - 0.03], [a, y1, z - 0.03], [b, y1, z - 0.03], lay, { glow: g.glow, plain: true }); else m.quad([a, y0, z], [b, y0, z], [b, y1, z], [a, y1, z], lay, { glow: g.glow, plain: true }); }
    void top; if (g2) for (let i = 0; i + 1 < line.length; i++) { const lay = mixLay(g.hue[1]!, g.hue[0]!, 0.5, 0.75, 'none', L), p = line[i]!, r = line[i + 1]!; m.facet([q.x + p[0], q.spring + p[1], z], [q.x + r[0], q.spring + r[1], z], [q.x, q.spring, z], lay, [1, 1, 1], g.glow); m.facet([q.x + r[0], q.spring + r[1], z - 0.03], [q.x + p[0], q.spring + p[1], z - 0.03], [q.x, q.spring, z - 0.03], lay, [1, 1, 1], g.glow); } return; }
  const tall = q.spring - q.sill, lights = o.lights ?? Math.max(2, Math.round((q.half * 2) / 1.5)), w = (q.half * 2) / lights, bar = o.bar ?? 0.14 + q.half * 0.018, inner = w / 2, head = Math.min(tall * 0.94, tall - inner * 0.4), r = rolls(seed), stands = (): boolean => r() < 0.55 + 0.45 * g.left;
  // Carved bars have a nose to either side.
  const BAR: [number, number][] = [[-bar, -bar * 0.16], [-bar * 0.35, -bar * 0.52], [bar * 0.35, -bar * 0.52], [bar, -bar * 0.16], [bar, bar * 0.16], [bar * 0.35, bar * 0.52], [-bar * 0.35, bar * 0.52], [-bar, bar * 0.16], [-bar, -bar * 0.16]], mullion = (x: number, y0: number, y1: number, t: Lay, skip: string): void => { if (m.parts) m.draw([[x, y0, z], [x, y1, z]], OUT, BAR.map(([a, b]) => [a, b] as const), t); else m.box(x - bar / 2, y0, z - bar, x + bar / 2, y1, z + bar, t, skip); };
  // Upright bars, some broken off: the stump stays below, and a tooth above.
  for (let i = 1; i < lights; i++) { const x = q.x - q.half + i * w, whole = stands(), t = trimmed(s, r()); if (whole) mullion(x, q.sill, q.spring, t, 'bt'); else { mullion(x, q.sill, q.sill + tall * (0.12 + 0.3 * r()), t, 'b'); mullion(x, q.spring - tall * 0.12 * r(), q.spring, t, 't'); } }
  for (let i = 0; i < lights; i++) { const x = q.x - q.half + (i + 0.5) * w; if (stands()) m.draw(arch(inner - bar * 0.1, inner * 1.3, 5).map(([a, b]): V3 => [x + a, q.sill + head + b, z]), OUT, m.parts ? [[-bar, bar * 0.3], [-bar * 0.4, 0], [bar * 0.4, 0], [bar, bar * 0.3], [bar, bar * 0.7], [bar * 0.4, bar], [-bar * 0.4, bar], [-bar, bar * 0.7], [-bar, bar * 0.3]] : [[-bar, 0], [bar, 0], [bar, bar * 0.9], [-bar, bar * 0.9], [-bar, 0]], trimmed(s, r())); }
  // The ring in its head, and a smaller one on each side where there is room.
  const top = q.spring + q.rise, low = q.sill + head + inner * 1.3, R = Math.max(0.3, Math.min(q.half * 0.52, (top - low) * 0.46)), cy = Math.min(top - R * 1.35, low + R * 1.12), ring = (x: number, y: number, rr: number, leaves: number): void => {
    const n = 14; m.draw(Array.from({ length: n + 1 }, (_, i): V3 => { const a = (i / n) * Math.PI * 2; return [x + Math.cos(a) * rr, y + Math.sin(a) * rr, z]; }), OUT, [[-bar, -bar * 0.5], [bar, -bar * 0.5], [bar, bar * 0.5], [-bar, bar * 0.5], [-bar, -bar * 0.5]], trimmed(s, 0.4), { shut: true });
    for (let i = 0; i < leaves; i++) { if (!stands()) continue; const a = ((i + 0.5) / leaves) * Math.PI * 2; m.beam([x + Math.cos(a) * rr * 0.98, y + Math.sin(a) * rr * 0.98, z], [x + Math.cos(a) * rr * 0.28, y + Math.sin(a) * rr * 0.28, z], bar * 1.7, bar * 0.6, trimmed(s, r())); }
  };
  if (stands()) ring(q.x, cy, R, q.half > 1.6 ? 6 : 4);
  if (g.left <= 0) return;
  // Glass in quarries, each its own colour, whole patches of it gone.
  const pane = Math.max(0.42, Math.min(0.9, q.half * 0.3)), cols = Math.ceil((q.half * 2) / pane), rows = Math.ceil((top - q.sill) / (pane * 1.25)), dx = (q.half * 2) / cols, dy = (top - q.sill) / rows, high = (x: number): number => q.spring + archHeight(q.half, q.rise, x - q.x) - 0.03;
  const gone = (i: number, j: number): boolean => { const a = dice(Math.floor(i / 2.5), Math.floor(j / 3), seed, 5); return a > g.left || dice(i, j, seed, 6) > 0.72 + 0.28 * g.left; };
  if (m.parts) {
    // Carved: no two panes are of one size, and lead runs between them.
    const node = (i: number, j: number): [number, number] => { const e = i === 0 || i === cols ? 0 : 1, f = j === 0 ? 0 : 1, x = q.x - q.half + (i + e * 0.34 * (dice(i, j, seed, 21) - 0.5)) * dx; return [x, Math.min(high(x), q.sill + (j + f * 0.30 * (dice(i, j, seed, 22) - 0.5)) * dy)]; }, lead = mixLay('#23282a', '#15181a', dice(seed, 1, 2), 1, 'metal', { ...L }), wire = (a: [number, number], b: [number, number]): void => { const ux = b[0] - a[0], uy = b[1] - a[1], l = Math.hypot(ux, uy); if (l < 0.04) return; const w = 0.017 / l, nx = -uy * w, ny = ux * w; for (const f of [1, -1]) { const zz = f > 0 ? z + 0.012 : z - 0.052; const A: V3 = [a[0] - nx * f, a[1] - ny * f, zz], B: V3 = [b[0] - nx * f, b[1] - ny * f, zz], C: V3 = [b[0] + nx * f, b[1] + ny * f, zz], D: V3 = [a[0] + nx * f, a[1] + ny * f, zz]; m.quad(A, B, C, D, lead, { plain: true, pane: 9 }); } };
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      if (gone(i, j)) continue; const a = node(i, j), b = node(i + 1, j), c = node(i + 1, j + 1), d = node(i, j + 1); if (Math.max(c[1] - b[1], d[1] - a[1]) < 0.05) continue; const t = dice(i, j, seed, 7), kk = (n: number): number => 0.62 + 0.5 * dice(i + n, j, seed, 23), lay = mixLay(g.hue[Math.floor(t * g.hue.length)]!, g.hue[0]!, 0.35, 0.78 + 0.45 * dice(i, j, seed, 8), 'none', L), k = g.glow || 0, one: [number, number, number, number] = [kk(1), kk(2), kk(3), kk(4)];
      m.quad([...a, z], [...b, z], [...c, z], [...d, z], lay, { glow: k, plain: true, pane: 9, k: one }); m.quad([b[0], b[1], z - 0.04], [a[0], a[1], z - 0.04], [d[0], d[1], z - 0.04], [c[0], c[1], z - 0.04], lay, { glow: k, plain: true, pane: 9, k: [one[1], one[0], one[3], one[2]] });
      wire(a, b); wire(a, d); if (i + 1 === cols || gone(i + 1, j)) wire(b, c); if (j + 1 === rows || gone(i, j + 1)) wire(d, c);
    }
    return;
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    if (gone(i, j)) continue;
    const a = q.x - q.half + i * dx, b = a + dx, y = q.sill + j * dy, ha = high(a), hb = high(b), t = dice(i, j, seed, 7), lay = mixLay(g.hue[Math.floor(t * g.hue.length)]!, g.hue[0]!, 0.35, 0.72 + 0.4 * dice(i, j, seed, 8), 'none', L);
    if (Math.max(ha, hb) < y + 0.05) continue;
    const ya = Math.min(ha, y + dy), yb = Math.min(hb, y + dy), k = g.glow || 0;
    m.quad([a, Math.min(y, ya), z], [b, Math.min(y, yb), z], [b, yb, z], [a, ya, z], lay, { glow: k, plain: true, pane: 9 }); m.quad([b, Math.min(y, yb), z - 0.04], [a, Math.min(y, ya), z - 0.04], [a, ya, z - 0.04], [b, yb, z - 0.04], lay, { glow: k, plain: true, pane: 9 });
  }
}
/** A great round window: spokes, two rows of arches, glass. `broken`: turns [from, to] in which nothing has stayed. */
export function rose(m: Mason, x: number, y: number, z: number, R: number, s: Stone, g: Glass, seed: number, broken: readonly [number, number] = [0, 0]): void {
  const spokes = 12, r = rolls(seed), out = (t: number): boolean => { const a = t - Math.floor(t); return broken[1] > broken[0] && ((a > broken[0] && a < broken[1]) || (a + 1 > broken[0] && a + 1 < broken[1])); }, bar = 0.05 * R, at = (t: number, q: number, dz = 0): V3 => [x + Math.cos(t * Math.PI * 2) * q, y + Math.sin(t * Math.PI * 2) * q, z + dz];
  const circle = (q: number, thick: number, deep: number, whole: boolean): void => { const n = 48; for (let i = 0; i < n; i += 4) { if (!whole && out((i + 2) / n)) continue; m.draw(Array.from({ length: 5 }, (_, k): V3 => at((i + k) / n, q)), OUT, [[-deep, -thick], [deep, -thick], [deep, thick], [-deep, thick], [-deep, -thick]], trimmed(s, r())); } };
  if (m.plain) { const n = 18; m.draw(Array.from({ length: n + 1 }, (_, i): V3 => at(i / n, R * 1.04, 0.3)), OUT, [[0, -R * 0.06], [0.2, 0], [0, R * 0.16]], trimmed(s, 0.2), { shut: true }); for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n; if (out((t0 + t1) / 2)) continue; for (const [a, b] of [[0.06, 0.5], [0.56, 0.96]] as const) { const lay = mixLay(g.hue[(i + (a > 0.5 ? 2 : 0)) % g.hue.length]!, g.hue[0]!, 0.3, 0.85, 'none', L); m.quad(at(t0, R * a), at(t0, R * b), at(t1, R * b), at(t1, R * a), lay, { glow: g.glow, plain: true }); m.quad(at(t1, R * a, -0.04), at(t1, R * b, -0.04), at(t0, R * b, -0.04), at(t0, R * a, -0.04), lay, { glow: g.glow, plain: true }); } } return; }
  circle(R * 1.0, bar * 1.3, 0.45, true); m.draw(Array.from({ length: 49 }, (_, i): V3 => at(i / 48, R * 1.08, 0.45)), OUT, roll(bar * 0.9), trimmed(s, 0.1), { smooth: true, shut: true }); m.draw(Array.from({ length: 49 }, (_, i): V3 => at(i / 48, R * 1.2, 0.4)), OUT, roll(bar * 0.7), trimmed(s, 0.5), { smooth: true, shut: true });
  circle(R * 0.24, bar * 0.8, 0.22, true); circle(R * 0.62, bar * 0.5, 0.18, false);
  for (let i = 0; i < spokes; i++) {
    const t = i / spokes, t2 = (i + 0.5) / spokes;
    if (!out(t)) m.beam(at(t, R * 0.24), at(t, R * (0.94)), bar * 1.5, 0.36, trimmed(s, r()));
    else if (r() > 0.4) m.beam(at(t, R * 0.24), at(t, R * (0.34 + 0.2 * r())), bar * 1.5, 0.36, trimmed(s, r()));
    if (!out(t2)) { m.beam(at(t2, R * 0.62), at(t2, R * 0.95), bar, 0.3, trimmed(s, r())); for (const [a, b] of [[0, 0.25], [0.5, 0.25], [0.5, 0.75], [1, 0.75]] as const) m.beam(at(t + a / spokes, R * 0.8), at(t + b / spokes, R * 0.93), bar * 0.8, 0.28, trimmed(s, r())); }
  }
  for (let j = 0; j < 7; j++) for (let i = 0; i < 48; i++) {
    const t0 = i / 48, t1 = (i + 1) / 48, a = R * (0.05 + 0.93 * (j / 7)), b = R * (0.05 + 0.93 * ((j + 1) / 7)), q = dice(i, j, seed, 4);
    if (out((t0 + t1) / 2) || dice(i >> 2, j >> 1, seed, 9) > g.left || q > 0.96) continue;
    const lay = mixLay(g.hue[(j * 2 + (i >> 1)) % g.hue.length]!, g.hue[0]!, 0.25, 0.7 + 0.45 * q, 'none', L);
    m.quad(at(t0, a), at(t0, b), at(t1, b), at(t1, a), lay, { glow: g.glow, plain: true, pane: 9 }); m.quad(at(t1, a, -0.04), at(t1, b, -0.04), at(t0, b, -0.04), at(t0, a, -0.04), lay, { glow: g.glow, plain: true, pane: 9 });
  }
}

// ── Vaults ──
export interface VaultBay { x0: number; x1: number; z0: number; z1: number; /** Where it springs, and how much it rises from there. */ spring: number; rise: number; /** Nothing has stayed here. */ gone?: (x: number, z: number) => boolean; ribs?: number }
const HALF = (u: number): number => archHeight(1, 1.35, u) / 1.35;
export const vaultHeight = (v: VaultBay, x: number, z: number): number => { const a = clamp(((x - v.x0) / (v.x1 - v.x0)) * 2 - 1, -1, 1), b = clamp(((z - v.z0) / (v.z1 - v.z0)) * 2 - 1, -1, 1); return v.spring + v.rise * Math.max(HALF(a), HALF(b)); };
/** One bay of a ribbed vault. The shells are drawn from below; ribs often stay when a shell has come down, and then one sees them against what is above. */
export function vault(m: Mason, v: VaultBay, s: Stone): void {
  const cx = (v.x0 + v.x1) / 2, cz = (v.z0 + v.z1) / 2, hx = (v.x1 - v.x0) / 2, hz = (v.z1 - v.z0) / 2, gone = v.gone ?? ((): boolean => false), t = v.ribs ?? 0.34;
  for (const [across, side] of [[true, 1], [true, -1], [false, 1], [false, -1]] as const) {
    const wide = across ? hx : hz, long = across ? hz : hx, M = m.plain ? 6 : Math.max(6, Math.min(14, Math.ceil(wide / 0.55))), N = m.plain ? 3 : Math.max(3, Math.min(8, Math.ceil(long / 0.8)));
    const at = (a: number, b: number): V3 => { const q = 1 - b / N, p = (-1 + (2 * a) / M) * q, x = across ? cx + p * hx : cx + side * q * hx, z = across ? cz + side * q * hz : cz + p * hz; return [x, v.spring + v.rise * HALF(p), z]; };
    for (let b = 0; b < N; b++) for (let a = 0; a < M; a++) {
      const p = at(a, b), q = at(a + 1, b), r = at(a + 1, b + 1), w = at(a, b + 1), mx = (p[0] + q[0] + r[0] + w[0]) / 4, mz = (p[2] + q[2] + r[2] + w[2]) / 4;
      if (gone(mx, mz)) continue;
      // Courses run along the shell, each stone its own shade.
      const lay = mixLay(s.pale, s.dark, 0.25 + 0.6 * chance(a, b + mx), 0.8 + 0.16 * chance(mx, mz), 'brick', L), low = clamp((((p[1] + r[1]) / 2 - v.spring) / v.rise) * 1.6, 0.55, 1), flip = across === (side > 0);
      if (flip) m.quad(p, w, r, q, lay, { plain: true, k: [low, low, low, low], pane: 9 }); else m.quad(p, q, r, w, lay, { plain: true, k: [low, low, low, low], pane: 9 });
    }
  }
  const rib = (ax: number, az: number, bx: number, bz: number, w: number, deep: number): void => {
    const l = Math.hypot(bx - ax, bz - az), n = m.plain ? 8 : Math.max(8, Math.ceil(l / 0.8)), side: V3 = [-(bz - az) / l, 0, (bx - ax) / l], line: V3[] = [];
    for (let i = 0; i <= n; i++) { const e = i / n, x = ax + (bx - ax) * e, z = az + (bz - az) * e, u = Math.abs(bx - ax) > 0.01 ? (x - cx) / hx : (z - cz) / hz; line.push([x, v.spring + v.rise * HALF(clamp(u, -1, 1)), z]); }
    // A rib is broken where the shell beside it is, but holds on a little longer.
    let run: V3[] = [];
    const flush = (): void => { if (run.length > 1) m.draw(run, side, [[w / 2, -0.1], [w / 2, deep * 0.55], [w * 0.22, deep], [-w * 0.22, deep], [-w / 2, deep * 0.55], [-w / 2, -0.1]], trimmed(s, chance(ax, bz))); run = []; }, thin = w < 0.5 && m.plain;
    if (thin) return;
    line.forEach((p, i) => { if (gone(p[0], p[2]) && dice(Math.round(ax * 3), Math.round(az * 3), i >> 2, 8) > 0.45) flush(); else run.push(p); });
    flush();
  };
  rib(v.x0, v.z0, v.x1, v.z1, t, t * 1.25); rib(v.x0, v.z1, v.x1, v.z0, t, t * 1.25);
  rib(v.x0, v.z0, v.x1, v.z0, t * 1.7, t * 1.5); rib(v.x0, v.z1, v.x1, v.z1, t * 1.7, t * 1.5);
  rib(v.x0, v.z0, v.x0, v.z1, t * 1.2, t); rib(v.x1, v.z0, v.x1, v.z1, t * 1.2, t);
  if (!gone(cx, cz)) m.round(cx, cz, [[0.05, v.spring + v.rise - t * 1.9], [t * 1.1, v.spring + v.rise - t * 1.7], [t * 1.7, v.spring + v.rise - t * 1.1], [t * 1.7, v.spring + v.rise - t * 0.4]], 8, trimmed(s, 0.05), { flat: true });
}

/** Stones that lie as they fell, the large ones below and in the middle. */
export function rubble(m: Mason, x: number, z: number, y: (x: number, z: number) => number, r: number, high: number, s: Stone, seed: number, n = Math.round(r * r * 5)): void {
  const q = rolls(seed); if (m.plain) n = Math.round(n / 4);
  for (let i = 0; i < n; i++) {
    const t = Math.sqrt(q()), a = q() * Math.PI * 2, d = t * r, px = x + Math.cos(a) * d * (0.8 + 0.4 * q()), pz = z + Math.sin(a) * d * (0.8 + 0.4 * q()), size = (0.24 + 0.62 * q() * (1.25 - t)) * (0.7 + r * 0.06), up = high * (1 - t) ** 1.3 * q();
    m.fallen(px, y(px, pz) + up + size * 0.3, pz, size * (0.8 + 0.7 * q()), size * (0.5 + 0.3 * q()), size * (0.6 + 0.4 * q()), (q() - 0.5) * 1.1, q() * 3, (q() - 0.5) * 1.1, stain(mixLay(s.pale, s.dark, q(), 0.8 + 0.3 * q(), HEWN, L), '#3a4034', 0.25 * q()));
  }
}
