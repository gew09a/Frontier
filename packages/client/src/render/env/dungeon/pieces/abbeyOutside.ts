import { ABBEY_OUTLINES } from '@frontier/shared';
import { block, join, loft, rock, tube, warp, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { apex, archStones, pointed, wall } from '../../kit/places/masonry.ts';
import { carver, type Detail } from '../../kit/carpentry.ts';
import type { Heap } from '../../kit/modelled/heap.ts';
import type { Cut } from '../../kit/modelled/piece.ts';
import { part, type Prop } from '../../kit/prop.ts';
import { slates } from './carving.ts';
import { dice, type Piece } from './common.ts';

/**
 * The houses on Orla's rock from outside. Each stands round the outline of its own floor (shared/dungeons/abbey/layout.ts), a wall's thickness out:
 * none has a right angle, and none was built by whoever built the next. Outlines are in the world's metres; a piece stands at `at`.
 */
const { WASHING, DORTER, REFECTORY, KITCHEN, LIBRARY } = ABBEY_OUTLINES;
type Pt = readonly [x: number, z: number];
interface Shell {
  at: Pt; outline: readonly Pt[];
  /** Heights over the foot of the piece: where the wall begins, its eaves, how much the roof rises. */
  from: number; eaves: number; rise: number;
  windows?: { /** Seen from within only where this says so; elsewhere somebody has nailed boards over them. */ within?: (x: number, z: number) => boolean; sill: number; w: number; h: number; every: number; lit: number }; buttress?: number;
  /** Doorways: place in the world, width, height to where the arch springs, and how high its sill is. */
  doors?: readonly (readonly [x: number, z: number, w: number, spring: number, sill?: number])[];
  /** It has slid: radians about the x axis, about the line z = `hinge`. */
  slid?: { lean: number; hinge: number }; roof?: string; seed: number;
}
const stoneOf = (from: number, k = 0): Paint => ({ c: (f) => { const y = f.y - from; return y < 1.6 && f.ny < 0.7 ? (f.g % 3 ? '#5b5d4c' : '#4c4f41') : f.g % 5 === k ? '#a39a86' : f.g % 3 ? '#8f8775' : '#7f7868'; }, v: 0.06, top: 0.12, fade: [from, from + 5, 0.62], surf: 'brick' });
const trim: Paint = { c: (f) => (f.g % 4 === 1 ? '#b9b09b' : '#a49b87'), v: 0.05, top: 0.14, surf: 'stone' }, dark: Paint = { c: '#12181a', v: 0, top: 0, surf: 'none' }, river: Paint = { c: (f) => (f.g % 5 === 0 ? '#86aaa2' : '#5f8682'), glow: 0.4, v: 0.05, top: 0 }, glass: Paint = { c: (f) => (f.g % 4 === 0 ? '#ffc979' : '#f0a94e'), glow: 0.72, v: 0.05, top: 0 };

/** Pushed out by `d` all round, corners sharp. */
export function pushed(s: readonly Pt[], d: number): Pt[] {
  let area = 0; s.forEach(([x, z], i) => { const [a, b] = s[(i + 1) % s.length]!; area += x * b - a * z; }); const p = area > 0 ? s : [...s].reverse(), n = p.length;
  const nor = p.map(([x, z], i): Pt => { const [a, b] = p[(i + 1) % n]!, l = Math.hypot(a - x, b - z); return [(b - z) / l, -(a - x) / l]; });
  return p.map(([x, z], i): Pt => { const u = nor[(i + n - 1) % n]!, v = nor[i]!, k = d / Math.max(0.35, 1 + u[0] * v[0] + u[1] * v[1]); return [x + (u[0] + v[0]) * k, z + (u[1] + v[1]) * k]; });
}
/** The line a roof has its ridge on: along the longest way through the outline, drawn in at both ends. */
function ridge(s: readonly Pt[], drawn: number): [Pt, Pt] {
  const cx = s.reduce((n, p) => n + p[0], 0) / s.length, cz = s.reduce((n, p) => n + p[1], 0) / s.length; let xx = 0, xz = 0, zz = 0; for (const [x, z] of s) { xx += (x - cx) ** 2; xz += (x - cx) * (z - cz); zz += (z - cz) ** 2; }
  const a = 0.5 * Math.atan2(2 * xz, xx - zz), c = Math.cos(a), n = Math.sin(a); let lo = Infinity, hi = -Infinity; for (const [x, z] of s) { const t = (x - cx) * c + (z - cz) * n; lo = Math.min(lo, t); hi = Math.max(hi, t); }
  const cut = Math.min(drawn, (hi - lo) * 0.42); return [[cx + c * (lo + cut), cz + n * (lo + cut)], [cx + c * (hi - cut), cz + n * (hi - cut)]];
}
/** A roof of slates over any outline: every eave runs up to the ridge. */
function hipped(s: readonly Pt[], eaves: number, rise: number, d: Detail, seed: number): Poly {
  const out = pushed(s, 0.7), [a, b] = ridge(s, 4), dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz || 1, q = dice(seed), up = (x: number, z: number): V3 => { const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L)); return [a[0] + dx * t, eaves + rise - Math.sin(t * Math.PI) * 0.35, a[1] + dz * t]; };
  const p: number[] = [], f: number[] = [], g: number[] = [], rows = d ? 1 : Math.max(5, Math.round(Math.hypot(rise, 6) / 0.62)); let id = 0;
  for (let i = 0; i < out.length; i++) {
    const [x0, z0] = out[i]!, [x1, z1] = out[(i + 1) % out.length]!, r0 = up(x0, z0), r1 = up(x1, z1), cols = d ? 1 : Math.max(2, Math.round(Math.hypot(x1 - x0, z1 - z0) / 2.4));
    const at = (u: number, v: number): V3 => { const ex = x0 + (x1 - x0) * u, ez = z0 + (z1 - z0) * u, rx = r0[0] + (r1[0] - r0[0]) * u, ry = r0[1] + (r1[1] - r0[1]) * u, rz = r0[2] + (r1[2] - r0[2]) * u; return [ex + (rx - ex) * v, eaves - 0.25 + (ry - eaves + 0.25) * v, ez + (rz - ez) * v]; };
    // Course over course, each hanging a hand over the one below.
    for (let j = 0; j < rows; j++) for (let k = 0; k < cols; k++) { const lift = d ? 0 : 0.07 + q() * 0.05, c = [at(k / cols, j / rows), at((k + 1) / cols, j / rows), at((k + 1) / cols, (j + 1.06) / rows), at(k / cols, (j + 1.06) / rows)], n = p.length / 3; p.push(c[0]![0], c[0]![1] + lift, c[0]![2], c[1]![0], c[1]![1] + lift, c[1]![2], ...c[2]!, ...c[3]!, c[0]![0], c[0]![1] - 0.05, c[0]![2], c[1]![0], c[1]![1] - 0.05, c[1]![2]); f.push(n, n + 2, n + 1, n, n + 3, n + 2, n, n + 1, n + 5, n, n + 5, n + 4); g.push(id, id, id + 1, id + 1); id += 2; }
  }
  return { p, f, g, crease: 20 };
}

/** Where a line through the outline goes in and comes out. */
function across(s: readonly Pt[], at: Pt, dir: Pt): [Pt, Pt] | null {
  const hits: number[] = []; s.forEach(([ax, az], i) => { const [bx, bz] = s[(i + 1) % s.length]!, ex = bx - ax, ez = bz - az, det = dir[0] * ez - dir[1] * ex; if (Math.abs(det) < 1e-6) return; const u = ((ax - at[0]) * ez - (az - at[1]) * ex) / det, w = ((ax - at[0]) * dir[1] - (az - at[1]) * dir[0]) / det; if (w >= 0 && w < 1) hits.push(u); });
  const lo = Math.max(...hits.filter((u) => u <= 0)), hi = Math.min(...hits.filter((u) => u > 0)); return Number.isFinite(lo) && Number.isFinite(hi) ? [[at[0] + dir[0] * lo, at[1] + dir[1] * lo], [at[0] + dir[0] * hi, at[1] + dir[1] * hi]] : null;
}
/** The roof from below: boards, rafters, beams from wall to wall with a post on each. */
function beneath(s: readonly Pt[], eaves: number, rise: number, d: Detail, seed: number): Prop {
  const inn = pushed(s, -0.2), [a, b] = ridge(s, 4), dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1, q = dice(seed + 3), low = eaves - 0.15, up = (x: number, z: number): V3 => { const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (L * L))); return [a[0] + dx * t, eaves + rise - 0.5 - Math.sin(t * Math.PI) * 0.35, a[1] + dz * t]; };
  const p: number[] = [], f: number[] = [], g: number[] = [], wood: Poly[] = [];
  for (let i = 0; i < inn.length; i++) { const [x0, z0] = inn[i]!, [x1, z1] = inn[(i + 1) % inn.length]!, cols = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 2.2)); for (let k = 0; k < cols; k++) { const at = (u: number): V3 => [x0 + (x1 - x0) * u, low, z0 + (z1 - z0) * u], c0 = at(k / cols), c1 = at((k + 1) / cols), r0 = up(c0[0], c0[2]), r1 = up(c1[0], c1[2]), n = p.length / 3; p.push(...c0, ...c1, ...r1, ...r0); f.push(n, n + 1, n + 2, n, n + 2, n + 3); g.push(k, k); if (!d) wood.push(tube([[c0[0], c0[1] - 0.1, c0[2]], [r0[0], r0[1] - 0.14, r0[2]]], [0.13], 4)); } }
  const boards: Prop = [part({ p, f, g, crease: 20 }, { c: (k) => (k.g % 3 ? '#35291e' : '#2b2119'), v: 0.1, top: 0, surf: 'timber' })]; if (d) return boards;
  const ex: Pt = [-dz / L, dx / L], many = Math.max(2, Math.round(L / 4.6));
  for (let k = 0; k <= many; k++) { const t = k / many, m: Pt = [a[0] + dx * t, a[1] + dz * t], c = across(inn, m, ex); if (!c) continue; const [l, r] = c, y = eaves - 0.55 - q() * 0.12; wood.push(tube([[l[0], y, l[1]], [m[0], y - 0.12, m[1]], [r[0], y, r[1]]], [0.26], 4), tube([[m[0], y, m[1]], [m[0], eaves + rise - 0.8, m[1]]], [0.2], 4)); for (const e of [l, r]) { const v: V3 = [e[0] + (m[0] - e[0]) * 0.05, y - 2, e[1] + (m[1] - e[1]) * 0.05]; wood.push(tube([v, [e[0] + (m[0] - e[0]) * 0.3, y - 0.1, e[1] + (m[1] - e[1]) * 0.3]], [0.15], 4)); } }
  return [...boards, part(join(...wood), { c: (k) => (k.g % 4 === 0 ? '#5a4630' : '#4a3927'), v: 0.1, top: 0.1, surf: 'timber' })];
}

/** In its plain dress a wall with doorways is the very faces it has, painted as masonry: a slow machine shows it to whoever goes through them. */
const asBuilt = (p: Poly, d: Detail): Poly => (d && carver.told ? { ...p, made: undefined } : p);
/** The same roof out of carved slates, side by side round its outline. */
function roofed(h: Heap, o: Shell): void {
  const s = pushed(o.outline, 1).map(([x, z]): Pt => [x - o.at[0], z - o.at[1]]), out = pushed(s, 0.7), [a, b] = ridge(s, 4), dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz || 1, up = (x: number, z: number): V3 => { const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L)); return [a[0] + dx * t, o.eaves + o.rise - Math.sin(t * Math.PI) * 0.35, a[1] + dz * t]; };
  if (o.slid) { const { lean, hinge } = o.slid, c = Math.cos(lean), e = Math.sin(lean), k = hinge - o.at[1]; h.over = (x, y, z) => (z < k ? [x, y, z] : [x, y * c - (z - k) * e, k + (z - k) * c + y * e]); }
  out.forEach(([x0, z0], i) => { const [x1, z1] = out[(i + 1) % out.length]!, many = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 9)), at = (t: number): Pt => [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t]; for (let k = 0; k < many; k++) { const p = at(k / many), q = at((k + 1) / many); slates(h, [q[0], o.eaves - 0.2, q[1]], [p[0], o.eaves - 0.2, p[1]], up(...p), up(...q), o.roof ?? '#475057', { sag: 0.05 }); } });
  h.over = null;
}
function shell(o: Shell, d: Detail): Prop {
  const s = pushed(o.outline, 1).map(([x, z]): Pt => [x - o.at[0], z - o.at[1]]), n = s.length, walls: Poly[] = [], cut: Poly[] = [], panes: Poly[] = [], blind: Poly[] = [], within: Poly[] = [], boarded: Poly[] = [], q = dice(o.seed), T = 0.45;
  for (let i = 0; i < n; i++) {
    const [ax, az] = s[i]!, [bx, bz] = s[(i + 1) % n]!, len = Math.hypot(bx - ax, bz - az), nx = (bz - az) / len, nz = -(bx - ax) / len, yaw = Math.atan2(nx, nz), mx = (ax + bx) / 2, mz = (az + bz) / 2, put = (w: Poly): Poly => xf(w, { r: [0, yaw, 0], p: [mx, 0, mz] });
    // x runs along the wall, z out of it.
    const local = (x: number, z: number): [number, number] => { const ux = x - o.at[0] - mx, uz = z - o.at[1] - mz; return [ux * nz - uz * nx, ux * nx + uz * nz]; };
    const doors = (o.doors ?? []).map(([x, z, w, spring, sill = 0]) => { const [u, v] = local(x, z); return { u, v, w, spring, sill }; }).filter((k) => Math.abs(k.v) < 2.4 && Math.abs(k.u) < len / 2);
    const lo = (x: number): number => { for (const k of doors) if (Math.abs(x - k.u) < k.w / 2) return k.sill + k.spring + pointed(k.w, x - k.u); return o.from; }, cuts = doors.flatMap((k) => [k.u - k.w / 2 - 0.001, k.u - k.w / 2, k.u + k.w / 2, k.u + k.w / 2 + 0.001]);
    const xs = [-len / 2 - 0.2, ...cuts.filter((x) => x > -len / 2 && x < len / 2), len / 2 + 0.2].sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k++) { const a = xs[k]!, b = xs[k + 1]!, inDoor = doors.some((e) => a >= e.u - e.w / 2 - 1e-6 && b <= e.u + e.w / 2 + 1e-6); if (b - a < 0.01) continue; /* The first and the last corner over a doorway belong to it, or a wedge of wall hangs down into it. */ const over = inDoor && carver.told ? (x: number): number => lo(Math.max(a + 0.004, Math.min(b - 0.004, x))) : lo; walls.push(put(wall(a, b, inDoor ? (d ? 4 : 10) : 1, over, () => o.eaves + 0.1, -T, T))); }
    for (const e of doors) { if (e.sill > o.from + 1) walls.push(put(wall(e.u - e.w / 2, e.u + e.w / 2, 1, () => o.from, () => e.sill, -T, T))); if (!d) for (const r of [0, 1]) cut.push(...archStones(e.w + r * 0.6, e.sill + e.spring, T + 0.1 - r * 0.06, 0.3, 0.5, 7).map((c) => put(xf(c, { p: [e.u, 0, 0] }))), ...[-1, 1].map((k) => put(xf(loft([{ y: e.sill - 0.2, r: 0.26 }, { y: e.sill + 0.3, r: 0.19 }, { y: e.sill + e.spring - 0.25, r: 0.18 }, { y: e.sill + e.spring, r: 0.28 }], { n: 7 }), { p: [e.u + k * (e.w / 2 + 0.14 + r * 0.3), 0, T + 0.12 - r * 0.06] })))); }
    const w = o.windows;
    if (w && len > w.every * 0.9) { const m = Math.max(1, Math.floor((len - 1.6) / w.every)); for (let k = 0; k < m; k++) { const x = (k - (m - 1) / 2) * w.every; if (doors.some((e) => Math.abs(e.u - x) < e.w / 2 + w.w / 2 + 0.4 && e.sill + e.spring + apex(e.w) > w.sill)) continue; const spring = w.sill + w.h, lit = q() < w.lit; (lit ? panes : blind).push(put(wall(x - w.w / 2, x + w.w / 2, d ? 2 : 6, () => w.sill, (u) => spring + pointed(w.w, u - x), T - 0.1, T + 0.03)));
      (!w.within || w.within(mx + o.at[0], mz + o.at[1]) ? within : boarded).push(put(wall(x - w.w / 2, x + w.w / 2, d ? 2 : 6, () => w.sill, (u) => spring + pointed(w.w, u - x), -T - 0.03, -T + 0.1)));
      if (d) continue; cut.push(...archStones(w.w, spring, T + 0.06, 0.2, 0.24, 5).map((c) => put(xf(c, { p: [x, 0, 0] }))), ...[-1, 1].map((e) => put(xf(block(0.2, w.h, 0.24, { y0: w.sill }), { p: [x + e * (w.w / 2 + 0.1), 0, T + 0.06] }))), put(xf(block(w.w + 0.7, 0.2, 0.42), { p: [x, w.sill - 0.1, T + 0.12] })), put(xf(block(0.09, w.h + apex(w.w) * 0.9, 0.12, { y0: w.sill, bev: 0 }), { p: [x, 0, T + 0.04] }))); } }
    if (o.buttress && len > 5) { const m = Math.max(1, Math.round(len / o.buttress)), h = o.eaves - o.from; for (let k = 0; k <= m; k++) { const x = -len / 2 + (len * k) / m; if (doors.some((e) => Math.abs(e.u - x) < e.w / 2 + 0.7)) continue; walls.push(put(xf(block(0.9, h * 0.52, 1.5, { y0: o.from, bev: d ? 0 : 0.05 }), { p: [x, 0, T + 0.5] })), put(xf(block(0.8, h * 0.36, 0.95, { y0: o.from + h * 0.5, tz: 0.5, bev: d ? 0 : 0.05 }), { p: [x, 0, T + 0.25] }))); } }
    if (!d) cut.push(put(xf(block(len + 0.5, 0.26, 0.5), { p: [0, o.eaves - 0.1, T + 0.05] })), put(xf(block(len + 0.4, 0.3, 0.4, { bev: 0.04 }), { p: [0, o.from + 1.7, T + 0.04] })));
  }
  const out: Prop = [part(asBuilt(join(...walls), d), stoneOf(o.from, o.seed % 5)), ...(carver.told ? [] : [part(hipped(s, o.eaves, o.rise, d, o.seed), { c: (f) => { const c = o.roof ?? '#475057'; return f.g % 9 === 0 ? '#566066' : f.g % 7 === 0 ? '#3b4348' : c; }, v: 0.08, top: 0.08, surf: 'slate' })])];
  if (cut.length) out.push(part(join(...cut), trim)); if (panes.length) out.push(part(join(...panes), glass)); if (blind.length) out.push(part(join(...blind), dark)); if (within.length) out.push(part(join(...within), river)); if (boarded.length) out.push(part(join(...boarded), { c: (f) => (f.g % 3 ? '#3f3428' : '#4f4232'), v: 0.12, top: 0.05, surf: 'timber' })); out.push(...beneath(s, o.eaves, o.rise, d, o.seed));
  if (!d) { const [a, b] = ridge(s, 4); out.push(part(tube([[a[0], o.eaves + o.rise, a[1]], [(a[0] + b[0]) / 2, o.eaves + o.rise - 0.33, (a[1] + b[1]) / 2], [b[0], o.eaves + o.rise, b[1]]], [0.16], 5), { c: '#5b666c', v: 0.06, surf: 'metal' })); }
  if (!o.slid) return out;
  const { lean, hinge } = o.slid, c = Math.cos(lean), e = Math.sin(lean), h = hinge - o.at[1]; return out.map((k) => part(warp(k.poly, (x, y, z) => (z < h ? [x, y, z] : [x, y * c - (z - h) * e, h + (z - h) * c + y * e])), k.paint));
}

const SHELLS: Readonly<Record<string, Shell>> = {
  // The small lit door in its south wall is the one the lines in the sky begin over.
  abbey_out_washing: { at: [1, -49], outline: WASHING, from: -2.4, eaves: 6.4, rise: 5.4, windows: { within: (x) => x > 8.6, sill: 2.6, w: 1.1, h: 1.7, every: 4.4, lit: 0.8 }, buttress: 5.6, doors: [[0.8, -38, 3.6, 2.2], [10.6, -52, 3, 2.4], [-8.6, -51, 3, 2.4]], roof: '#4a5258', seed: 21 },
  abbey_out_dorter: { at: [-51, -49], outline: DORTER, from: -6, eaves: 4.4, rise: 4, windows: { sill: 1.4, w: 0.8, h: 1.1, every: 3.2, lit: 0.35 }, doors: [[-44.6, -52.4, 2.6, 2]], roof: '#434c50', seed: 32 },
  abbey_out_refectory: { at: [-73, -49], outline: REFECTORY, from: -7, eaves: 8.4, rise: 6.4, windows: { sill: 2.4, w: 1.5, h: 3.6, every: 5, lit: 0.85 }, buttress: 5.4, doors: [[-88, -58, 2.8, 2.2], [-64.9, -64.5, 2.9, 2.3]], slid: { lean: 0.13, hinge: -54 }, roof: '#4d5559', seed: 43 },
  abbey_out_kitchen: { at: [-95.4, -56.6], outline: KITCHEN, from: -4, eaves: 6.6, rise: 5.6, windows: { sill: 2.2, w: 0.9, h: 1.2, every: 4, lit: 0.5 }, doors: [[-90, -58, 2.8, 2.2], [-97.4, -50, 2.6, 2]], roof: '#474d50', seed: 54 },
  abbey_out_library: { at: [-92, -104], outline: LIBRARY, from: -14, eaves: 25, rise: 9.5, windows: { sill: 4, w: 1.7, h: 15.4, every: 4.4, lit: 0.95 }, buttress: 6.4, doors: [[-104.6, -90, 4.6, 2.6], [-76.8, -94.4, 3.6, 2.6]], roof: '#454e54', seed: 65 },
};
/** The gatehouse: a passage between two towers that are not the same age. */
function gatehouse(_v: number, d: Detail): Prop {
  const out: Prop = [], tower = (x: number, w: number, h: number, seed: number): void => { const q = dice(seed); out.push(part(join(xf(block(w, h + 6, w, { y0: -6, tx: 0.95, tz: 0.95, bev: d ? 0 : 0.08 }), { p: [x, 0, 0], r: [0, (q() - 0.5) * 0.16, 0] })), stoneOf(-3, seed % 5)), part(xf(loft([{ y: h - 0.2, r: w * 0.76 }, { y: h + 0.3, r: w * 0.74 }, { y: h + w * 0.95, r: 0.1 }], { n: 4, cut: true }), { p: [x, 0, 0] }), { c: '#465057', v: 0.09, top: 0.1, surf: 'slate' })); for (const y of [3.4, 7]) if (y < h - 1) for (const s of [-1, 1]) out.push(part(xf(block(0.5, 1.5, 0.12), { p: [x, y, s * (w / 2) * 0.99] }), s > 0 && y > 5 ? glass : dark)); };
  tower(-5.6, 4.4, 10.4, 7); tower(5.4, 5, 13.4, 9);
  for (const s of [-1, 1]) out.push(part(asBuilt(xf(wall(-3.6, 3.6, d ? 8 : 24, (x) => (Math.abs(x) < 2.7 ? 3 + pointed(5.4, x) : -2), () => 9.6, -0.6, 0.6), { p: [0, 0, s * 4.4] }), d), stoneOf(-2, 2)), ...(d ? [] : [part(xf(join(...archStones(5.4, 3, 0, 0.42, 1.5, 11)), { p: [0, 0, s * 4.4] }), trim)]));
  out.push(part(xf(block(7.4, 0.5, 9.4), { p: [0, 9.8, 0] }), trim), part(xf(block(8.4, 0.3, 6), { p: [0, 11.6, 2.4], r: [0.72, 0, 0] }), { c: '#4a5359', v: 0.09, surf: 'slate' }), part(xf(block(8.4, 0.3, 6), { p: [0, 11.6, -2.4], r: [-0.72, 0, 0] }), { c: '#4a5359', v: 0.09, surf: 'slate' }));
  // Two shoes in stone over the arch, on the side one comes from.
  if (!d) out.push(part(join(...[-0.34, 0.34].map((x) => xf(loft([{ y: 0, rx: 0.24, rz: 0.52 }, { y: 0.18, rx: 0.22, rz: 0.46 }, { y: 0.24, rx: 0.19, rz: 0.18, z: -0.26 }, { y: 0.5, rx: 0.15, rz: 0.16, z: -0.3 }], { n: 9 }), { p: [x, 8.1, 5.2], r: [-0.5, 0, 0] })), xf(block(1.7, 0.2, 1.1, { bev: 0.04 }), { p: [0, 7.95, 5.2] }), xf(block(1.7, 1.5, 0.2, { y0: 7.9 }), { p: [0, 0, 4.95] })), trim));
  return out;
}
/** The foot of the rock where the gutter ends: polished, wet, a shade paler than anything round it. */
function gutter(_v: number, d: Detail): Prop {
  const n = d ? 4 : 14, p: number[] = [], f: number[] = [], g: number[] = []; const prof: readonly (readonly [number, number])[] = [[-1.25, 0.5], [-0.9, 0.52], [-0.6, 0.12], [0, 0], [0.6, 0.12], [0.9, 0.52], [1.25, 0.5]];
  for (let i = 0; i <= n; i++) { const t = i / n, z = t * 8.6, y = -7.3 * (0.75 * t + 0.25 * t * t); for (const [x, h] of prof) p.push(x + Math.sin(t * 2) * 0.35, y + h + 0.12, z); }
  for (let i = 0; i < n; i++) for (let k = 0; k + 1 < prof.length; k++) { const a = i * prof.length + k, b = a + prof.length; f.push(a, b, b + 1, a, b + 1, a + 1); g.push(k, k); }
  const out: Prop = [part({ p, f, g, crease: 70 }, { c: (q) => (q.g === 2 || q.g === 3 ? '#b3b8ab' : '#8c8b7b'), v: 0.03, top: 0.16, surf: 'none' })];
  if (!d) { const q = dice(5); out.push(part(join(...Array.from({ length: 9 }, (_, i) => xf(rock(q, 0.7 + q() * 0.8, { cuts: 6 }), { p: [(i % 2 ? 1 : -1) * (1.6 + q()), -7.3 * (i / 9) - 0.4, i * 0.95], r: [0, q() * 6, 0] }))), stoneOf(-7, 1))); }
  return out;
}
const piece = (make: (v: number, d: Detail) => Prop, lod = 80, cut?: Cut): Piece => ({ build: (v) => make(v, 0), plain: (v) => make(v, 1), bake: true, hide: 400, lod, ...(cut ? { cut } : {}) });
export const OUTSIDE_PIECES: Readonly<Record<string, Piece>> = { ...Object.fromEntries(Object.entries(SHELLS).map(([k, o]) => [k, piece((_v, d) => shell(o, d), 80, { heavy: true, lod: 36, moss: 1.1, reach: 2.2, also: (h) => roofed(h, o) })])), abbey_gatehouse: piece(gatehouse, 80, { heavy: true, lod: 42, moss: 1.3, tide: 2.2 }), abbey_gutter: piece(gutter, 60) };
/** Where each of them stands, and over which floor. */
export const OUTSIDE_AT: readonly { kind: string; x: number; z: number; y: number; yaw?: number }[] = [
  { kind: 'abbey_out_washing', x: 1, z: -49, y: 5 }, { kind: 'abbey_out_dorter', x: -51, z: -49, y: 8.4 }, { kind: 'abbey_out_refectory', x: -73, z: -49, y: 6 }, { kind: 'abbey_out_kitchen', x: -95.4, z: -56.6, y: 6 }, { kind: 'abbey_out_library', x: -92, z: -104, y: 18 },
  { kind: 'abbey_gatehouse', x: 28.6, z: -43, y: 5, yaw: 0.6 }, { kind: 'abbey_gutter', x: 1, z: -34.2, y: 5 },
];
