import { mulberry32, type Rng } from '@frontier/shared';
import { block, card, join, loft, loft4, rock, superR, tube, xf, type Paint, type Poly, type V3 } from '../materials/geo/index.ts';
import { extrude, type Detail } from '../env/kit/carpentry.ts';
import { part, type Prop } from '../env/kit/prop.ts';

/**
 * What the Vhar have had for generations: walls, gates, towers of dressed stone, held together with iron. Heavy and low, with a foot that slopes, so
 * that nobody mistakes it for a castle of the old kingdom; nothing of hide, horn or paint on it, so that nobody mistakes it for a camp. It has been
 * rained on for two hundred years: dark and green below, rust under every piece of iron, a hole somebody has filled with whatever stone there was.
 * The other set, the one that has been put up because of us, is fieldKit.ts. Outside is +z.
 */
const TAU = Math.PI * 2, dice = (n: number): number => { const s = Math.sin(n * 91.7 + 13.1) * 43758.5453; return s - Math.floor(s); };
const mixed = new Map<string, string>();
/** So much of the way from one colour to the other. */
function mix(a: string, b: string, t: number): string {
  const k = `${a}${b}${t}`; let m = mixed.get(k);
  if (!m) mixed.set(k, (m = `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('')}`)); return m;
}
const STONES = ['#82837d', '#747570', '#8f908a', '#696b69', '#7e7c73', '#777a78'] as const, MENDED = ['#a39c8b', '#968d7b', '#ada693', '#8b8373'] as const, MOSS = '#56603a', DAMP = '#33342b', DIRT = '#35322c', RUSTY = '#74492f';
const IRON: Paint = { c: (f) => (dice(f.g) > 0.86 ? '#59443a' : f.g % 5 === 1 ? '#454241' : '#3a393c'), v: 0.07, top: 0.2, surf: 'metal' }, OAK: Paint = { c: (f) => (f.g % 5 === 2 ? '#54402f' : f.g % 7 === 3 ? '#38291f' : '#463425'), v: 0.08, top: 0.1, fade: [0, 1.6, 0.72], surf: 'timber' };
const BLACK: Paint = { c: '#17161a', v: 0, top: 0, surf: 'none' }, COALS: Paint = { c: (f) => (f.g % 3 ? '#ff9a3c' : '#d8601e'), glow: 0.9, v: 0.05, top: 0, surf: 'none' };
/** Where water has run down over iron: so far to either side of `x`, from `y` down. */
type Stain = readonly [x: number, y: number];
/** Five facets to a stone (ashlar): its face, and the four slopes into the joints. Green grows from below, first in the joints; from above come the dark streaks, under every gap between two teeth. */
const aged = (seed: number, o: { from?: readonly string[]; stains?: readonly Stain[]; moss?: number; wept?: boolean } = {}): Paint => ({ v: 0.03, top: 0.1, /* Fine and grey, like granite: the pictures called stone and brick have joints of their own. */ surf: 'earth', fade: [-0.1, 2.4, 0.7], c: (f) => {
  const s = Math.floor(f.g / 5), joint = f.g % 5 > 0, a = dice(s + seed), b = dice(s * 3.7 + seed + 41), of = o.from ?? STONES, wet = Math.max(0, 1 - f.y / 2.5) * (0.75 + 0.5 * dice(Math.round(f.x * 0.9) * 3 + Math.round(f.z * 0.9) * 7 + seed)) * (o.moss ?? 1); let c: string = of[Math.floor(a * of.length)]!;
  if (joint) c = mix(c, DIRT, 0.62);
  if (f.ny > 0.75 && b < 0.6) return mix(c, MOSS, 0.6);
  if (o.stains && f.nz > 0.3) for (const [x, y] of o.stains) if (Math.abs(f.x - x) < 0.36 && f.y < y && f.y > y - 1.5) c = mix(c, RUSTY, joint ? 0.4 : 0.12);
  if (o.wept && f.y > 2.3 && Math.abs(((f.x + 25) / 1.667) % 1 - 0.5) > 0.34) c = mix(c, DAMP, 0.18 + 0.3 * a);
  if (b < wet * (joint ? 1.5 : 0.85)) c = mix(c, MOSS, joint ? 0.75 : 0.5); if (f.y < 0.5) c = mix(c, DAMP, 0.45); else if (b > 0.93) c = mix(c, '#a09b80', 0.4); else if (b > 0.83) c = mix(c, DAMP, 0.32); return c;
} });

/** A face to lay stones on: `u` runs to the right as one stands before it, `y` up. */
type Skin = ((u: number, y: number) => V3) & { /** Where it turns, for one that runs all the way round. */ corners?: readonly number[] };
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], along = (a: V3, n: V3, k: number): V3 => [a[0] + n[0] * k, a[1] + n[1] * k, a[2] + n[2] * k];
const outward = (at: Skin, a: number, b: number, y0: number, y1: number): V3 => { const m = (a + b) / 2, h = (y0 + y1) / 2, u = sub(at(b, h), at(a, h)), v = sub(at(m, y1), at(m, y0)), n: V3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1; return [n[0] / l, n[1] / l, n[2] / l]; };
/** One stone, or one plate of iron: its face stands `out` before the skin, its edges slope back over `e` metres. */
function panel(o: Poly, at: Skin, a: number, b: number, y0: number, y1: number, e: number, out: number, tilt = 0): void {
  const n = outward(at, a, b, y0, y1), w = sub(at(b, y0), at(a, y0)), i = (e * (b - a)) / (Math.hypot(...w) || 1), k = o.p.length / 3, g = o.g.length ? o.g[o.g.length - 1]! + 1 : 0;
  for (const [u, y] of [[a, y0], [b, y0], [b, y1], [a, y1]] as const) o.p.push(...at(u, y));
  for (const [u, y, t] of [[a + i, y0 + e, -tilt], [b - i, y0 + e, tilt], [b - i, y1 - e, tilt], [a + i, y1 - e, -tilt]] as const) o.p.push(...along(at(u, y), n, out + t));
  o.f.push(k + 4, k + 5, k + 6, k + 4, k + 6, k + 7); o.g.push(g, g);
  for (let q = 0; q < 4; q++) { const r = (q + 1) % 4; o.f.push(k + q, k + r, k + 4 + r, k + q, k + 4 + r, k + 4 + q); o.g.push(g + 1 + q, g + 1 + q); }
}
const plates = (): Poly => ({ p: [], f: [], g: [], crease: 20 });
type Course = readonly [y0: number, y1: number, stones: number];
/** From one corner to the next, all the way round: a stone ends at every corner, or the courses would cut it off, each a little differently. */
const sides = (at: Skin): (readonly [number, number])[] => { const c = at.corners ?? [0.125, 0.375, 0.625, 0.875]; return c.map((a, i) => [a, i + 1 < c.length ? c[i + 1]! : c[0]! + 1] as const); };
/** Courses of dressed stone, no two of a length. `ring`: they run all the way round. `not`: where none are. */
function ashlar(r: Rng, at: Skin, u0: number, u1: number, rows: readonly Course[], o: { proud?: number; ring?: boolean; not?: (u: number, y: number) => boolean } = {}): Poly {
  const out = plates(), proud = o.proud ?? 0.05;
  const runs = o.ring ? sides(at) : [[u0, u1] as const];
  rows.forEach(([y0, y1, all], j) => runs.forEach(([a0, a1], q) => {
    const n = o.ring ? Math.max(1, Math.round(all * (a1 - a0))) : all, w = (a1 - a0) / n, cut = [a0]; for (let i = (j + q) % 2 ? 0.5 : 1; i < n - 0.1; i++) cut.push(a0 + (i + (r() - 0.5) * 0.34) * w); cut.push(a1);
    for (let i = 0; i + 1 < cut.length; i++) { const a = cut[i]!, b = cut[i + 1]!, h = r() < 0.07 ? 0.004 : proud * (0.45 + r()), t = (r() - 0.5) * 0.022; if (!o.not?.((a + b) / 2, (y0 + y1) / 2)) panel(out, at, a, b, y0, y1, 0.035 + r() * 0.02, h, t); }
  }));
  return out;
}
/** So many courses of the same height. */
const courses = (y0: number, y1: number, k: number, n: number): Course[] => Array.from({ length: k }, (_, i) => [y0 + ((y1 - y0) * i) / k, y0 + ((y1 - y0) * (i + 1)) / k, n + (i % 3 === 1 ? 1 : 0)] as const);
/** All round a tower that is neither round nor square, `u` from 0 to 1, evenly along its foot. `half`: so far to the side and to the front at a height. */
function round(half: (y: number) => readonly [number, number], sq: number, mid: readonly [number, number] = [0, 0]): Skin {
  const N = 128, [x0, z0] = half(0), on = (a: number, rx: number, rz: number): [number, number] => { const m = superR(a, sq); return [Math.sin(a) * m * rx, Math.cos(a) * m * rz]; }, len = [0];
  for (let i = 1; i <= N; i++) { const p = on(((i - 1) / N) * TAU, x0, z0), q = on((i / N) * TAU, x0, z0); len.push(len[i - 1]! + Math.hypot(q[0] - p[0], q[1] - p[1])); }
  const skin: Skin = (u, y) => { const s = (u - Math.floor(u)) * len[N]!; let i = 0; while (i < N - 1 && len[i + 1]! < s) i++; const a = ((i + (s - len[i]!) / (len[i + 1]! - len[i]!)) / N) * TAU, [rx, rz] = half(y), [x, z] = on(a, rx, rz); return [mid[0] + x, y, mid[1] + z]; };
  skin.corners = [1, 3, 5, 7].map((i) => len[(i * N) / 8]! / len[N]!); return skin;
}
/** The head of a rivet, a hand across. */
function rivet(o: Poly, at: Skin, u: number, y: number, s = 0.075, out = 0.07): void {
  const per = 0.01, n = outward(at, u - per, u + per, y - 0.02, y + 0.02), i = (s * per * 2) / (Math.hypot(...sub(at(u + per, y), at(u - per, y))) || 1), k = o.p.length / 3, g = o.g.length ? o.g[o.g.length - 1]! + 1 : 0;
  for (const [a, b] of [[-i, -s], [i, -s], [i, s], [-i, s]] as const) o.p.push(...along(at(u + a, y + b), n, out)); o.p.push(...along(at(u, y), n, out + s * 0.8));
  for (let q = 0; q < 4; q++) { o.f.push(k + q, k + ((q + 1) % 4), k + 4); o.g.push(g + q); }
}
/** A hoop of iron round a tower, in so many plates to a side, a rivet in each. */
const band = (o: Poly, at: Skin, y: number, h: number, n: number): void => { for (const [a, b] of sides(at)) for (let i = 0; i < n; i++) { const w = (b - a) / n; panel(o, at, a + i * w, a + (i + 1) * w, y, y + h, 0.012, 0.11); rivet(o, at, a + (i + 0.5) * w, y + h / 2, h * 0.32, 0.11); } };
/** What stands on a wall: broad, and sloped at the top so that nothing lies on it. Its foot at `p`, its outside to `yaw`. */
const tooth = (p: V3, w: number, h: number, t: number, yaw = 0): Poly => ({ ...xf(join(loft4([{ y: -0.05, rx: w / 2, rz: t / 2 }, { y: h * 0.6, rx: w / 2 - 0.02, rz: t / 2 - 0.01 }]), loft4([{ y: h * 0.6, rx: w / 2 + 0.05, rz: t / 2 + 0.05 }, { y: h * 0.76, rx: w / 2 + 0.05, rz: t / 2 + 0.05 }, { y: h, rx: w * 0.42, rz: t * 0.2, z: -t * 0.2 }])), { p, r: [0, yaw, 0] }), crease: 15 });
const TEETH = (seed: number): Paint => ({ ...aged(seed, { moss: 0 }), v: 0.06, c: (f) => { const i = Math.floor(f.g / 16), c = STONES[Math.floor(dice(i * 1.7 + seed + (f.g % 16 < 6 ? 0 : 9)) * STONES.length)]!; return f.ny > 0.35 && dice(i + seed) < 0.75 ? mix(c, MOSS, 0.55) : c; } });
/** Whoever builds out of carved parts (kit/modelled) lays stones of his own on every block that looks like masonry. Here they are laid already, or it is too far off to count them. */
const bare = (p: Poly): Poly => ({ ...p, made: undefined });
const far = (q: Prop[number]): Prop[number] => part(bare(q.poly), q.paint);
/** From afar: the same masses, laid in courses by their picture alone. */
const FAR = (h: number): Paint => ({ c: (f) => (f.ny > 0.7 ? '#66684f' : f.y < 0.9 ? '#575948' : f.g % 3 ? '#767771' : '#6b6c68'), v: 0.05, top: 0.12, fade: [-0.3, h * 0.4, 0.68], surf: 'brick' });
/** A basket of fire on an arm of iron, its back against the wall at `p`. */
const cresset = (p: V3, d: Detail): Prop => [part(xf(join(loft([{ y: 0, r: 0.1 }, { y: 0.16, r: 0.24 }, { y: 0.44, r: 0.31 }], { n: d ? 5 : 8, capTop: false }), ...(d ? [] : [tube([[0, -0.5, -0.62], [0, -0.32, -0.25], [0, 0.02, 0]], [0.05, 0.05, 0.05], 4), xf(block(0.26, 0.5, 0.07), { p: [0, -0.42, -0.6] })])), { p }), IRON), part(xf(rock(mulberry32(5), 0.27, { detail: d ? 0 : 1, cuts: 3, squash: [1, 0.55, 1] }), { p: [p[0], p[1] + 0.42, p[2]] }), COALS)];

/** Grass and fern that have found a joint. */
const weeds = (r: Rng, at: readonly V3[], s = 0.42): Prop => { const p = card('tussock', at[0]!, [0, 1, 0.25], [r() - 0.5, 0.1, 1], s, s); at.slice(1).forEach((q, i) => card(i % 3 === 1 ? 'frond' : 'tussock', q, [(r() - 0.5) * 0.4, 1, 0.35], [r() - 0.5, 0.1, 1], s * (0.7 + r() * 0.6), s * (0.7 + r() * 0.6), p)); return [part(p, { c: (f) => (f.g % 6 < 2 ? '#6a6f3f' : f.g % 6 < 4 ? '#55603a' : '#7b7748'), v: 0.1, top: 0 })]; };

/** Ivy, up whatever it has been let up: `n` tufts from the ground to `high`, thinner as they go. */
const ivy = (r: Rng, at: Skin, u: number, wide: number, high: number, n: number): Prop[number] => { let p: Poly | undefined; for (let i = 0; i < n; i++) { const t = ((i + r()) / n) ** 1.25, y = t * high, a = u + ((r() - 0.5) * 2 * (1 - t * 0.55) + 0.35 * Math.sin(t * 5)) * wide, q = outward(at, a - 0.01, a + 0.01, y, y + 0.05), s = 0.62 + r() * 0.42; p = card(i % 3 ? 'broadleaf' : 'bigleaf', along(at(a, y), q, 0.09 + r() * 0.06), [(r() - 0.5) * 0.9, 1, (r() - 0.5) * 0.2], [q[0] + (r() - 0.5) * 0.5, 0.25, q[2] + (r() - 0.5) * 0.5], s, s, p); } return part(p!, { c: (f) => (f.g % 8 < 2 ? '#5b6b3a' : f.g % 8 < 6 ? '#3d4c2c' : '#4b5b31'), v: 0.12, top: 0.05 }); };

// ── The wall ────────────────────────────────────────────────────────────────────
const DECK = 4.95, foot = (y: number): number => (y < 2 ? 1.44 - (y + 1.1) * 0.142 : 1.0 - (y - 2) * 0.03), FRONT: Skin = (u, y) => [u, y, foot(y)], BACK: Skin = (u, y) => [-u, y, -0.95], LEDGE: Skin = (u, y) => [u, y, 1.12 - (y - 2) * 0.5], BREAST: Skin = (u, y) => [u, y, 1.32];
/** What is behind the stones, `k` metres in, and its two ends where nothing goes on. Well behind: from afar a finger's breadth is no distance at all. */
const body = (k: number): Poly => join(extrude([[1.39 - k, -0.7], [0.98 - k, 2.05], [k - 0.95, 2.05], [k - 0.95, -0.7]], -2.49, 2.49), extrude([[0.98 - k, 2.0], [0.9 - k, DECK + 0.06], [k - 0.95, DECK + 0.06], [k - 0.95, 2.0]], -2.49, 2.49), extrude([[1.31 - k * 0.6, DECK], [1.31 - k * 0.6, 5.5], [0.74, 5.5], [0.74, DECK]], -2.5, 2.5));
/** Five metres of it. 0 iron clamps from the ledge to the breastwork, 1 mended where somebody once came through, 2 a pier and two anchors, 3 a slit, and a tooth that has gone. */
export function oldWall(v: number, d: Detail): Prop {
  const r = mulberry32(v + 4711), out: Prop = [], teeth = [-1.667, 0, 1.667];
  if (d) return [part(bare(body(0)), FAR(5)), part(bare(join(...teeth.map((x) => tooth([x, 5.5, 1.04], 1.06, 1.02, 0.56)))), FAR(30))];
  const clamps = v === 0 ? [-1.3, 1.3] : v === 1 ? [-1.95] : v === 3 ? [1.75] : [], ties: readonly (readonly [number, number])[] = v === 2 ? [[-1.55, 3.3], [0.35, 3.3]] : v === 1 ? [[2.0, 3.15]] : [];
  const hole = (x: number, y: number): boolean => v === 1 && ((x - 0.3) / 1.3) ** 2 + ((y - 2.7) / 1.45) ** 2 < 0.55 + 0.75 * dice(Math.round(x * 3) + Math.round(y * 5) * 7), stains: Stain[] = [...clamps.map((x): Stain => [x, 2.4]), ...ties.map(([x, y]): Stain => [x, y - 0.4])];
  out.push(part(body(0.13), { ...FAR(5), surf: 'earth', c: (f) => (f.ny > 0.7 ? '#6a6b5c' : '#4a4a46') }));
  out.push(part(join(ashlar(r, FRONT, -2.5, 2.5, [[-1.1, 0.3, 4], [0.3, 0.92, 4], [0.92, 1.48, 4], [1.48, 2.02, 5], ...courses(2.2, 4.62, 5, 5)], { not: hole, proud: 0.065 }), ashlar(r, LEDGE, -2.5, 2.5, [[1.98, 2.22, 3]], { not: hole, proud: 0.03 }), ashlar(r, BREAST, -2.5, 2.5, [[DECK, 5.5, 4]])), aged(v * 31 + 3, { stains, wept: true })));
  out.push(part(ashlar(r, BACK, -2.5, 2.5, [[-1.1, 0.6, 3], ...courses(0.6, 4.95, 6, 4)], { proud: 0.04 }), aged(v * 17 + 9))); 
  out.push(part(join(...Array.from({ length: 6 }, (_, i) => extrude([[0.88, 4.3], [1.3, 4.74], [1.3, 4.97], [0.88, 4.97]], -2.27 + i * 0.833, -1.93 + i * 0.833))), { ...aged(77), c: (f) => (f.ny < -0.3 ? '#494a47' : '#777872') }));
  out.push(part(join(...teeth.filter((_, i) => v !== 3 || i !== 1).map((x) => tooth([x + (r() - 0.5) * 0.06, 5.5, 1.04], 1.06, 1.02 + (r() - 0.5) * 0.08, 0.56, (r() - 0.5) * 0.04))), TEETH(v + 5)));
  const iron = plates(), HIGH: Skin = (u, y) => [u, y, foot(y) + 0.05], TOP: Skin = (u, y) => [u, y, 1.36];
  for (const x of clamps) { panel(iron, HIGH, x - 0.18, x + 0.18, 2.3, 4.34, 0.02, 0.08); panel(iron, TOP, x - 0.18, x + 0.18, DECK + 0.02, 5.52, 0.02, 0.08); for (const y of [2.46, 2.94, 3.42, 3.9, 4.22]) rivet(iron, HIGH, x, y, 0.1, 0.08); rivet(iron, TOP, x, 5.24, 0.1, 0.08); }
  if (iron.p.length) out.push(part(iron, IRON));
  if (clamps.length) out.push(part(join(...clamps.map((x) => xf(block(0.36, 0.07, 0.72, { bev: 0 }), { p: [x, 5.53, 1.06] }))), IRON));
  // An anchor: the end of a bar that goes right through the wall, and the cross that holds it.
  for (const [x, y] of ties) { out.push(part(join(...[-1, 1].map((s) => xf(block(0.19, 1.2, 0.08, { bev: 0 }), { p: [x, y, foot(y) + 0.13], r: [0, 0, s * 0.785] })), xf(loft([{ y: 0, r: 0.2 }, { y: 0.16, r: 0.07 }], { n: 4 }), { r: [Math.PI / 2, 0, 0], p: [x, y, foot(y) + 0.15] })), IRON)); }
  if (v === 0) out.push(ivy(r, FRONT, 0.35, 0.75, 4.3, 26)); if (v === 3) out.push(ivy(r, FRONT, -1.75, 0.6, 3.0, 18));
  out.push(...weeds(r, [[-2.1 + v * 0.3, 2.2, 1.06], [0.9 - v * 0.5, 2.22, 1.05], [1.9, 5.5, 1.2], [-1.2, 0, 1.4], [0.4 + v * 0.4, 0, 1.42], [2.2, 0, 1.4], [-2.2, 0.6, 1.24]]));
  if (v === 1) {
    // Smaller stone, paler, from another quarry; cramps along its edge, and what was left over lies at the foot.
    const IN: Skin = (u, y) => [u, y, foot(y) - 0.09]; out.push(part(ashlar(r, IN, -1.75, 2.35, courses(0.92, 4.62, 11, 8), { proud: 0.06 }), aged(90, { from: MENDED, moss: 0.5 })));
    out.push(part(join(...[[-0.85, 2.45, 0.3], [-0.35, 3.75, -0.5], [1.2, 3.5, 0.6], [1.35, 1.95, -0.2]].map(([x, y, a]) => xf(join(block(0.62, 0.075, 0.05, { bev: 0 }), ...[-0.29, 0.29].map((q) => xf(block(0.09, 0.16, 0.08, { bev: 0 }), { p: [q, 0, 0] }))), { p: [x!, y!, foot(y!) + 0.09], r: [0, 0, a!] }))), IRON));
    out.push(part(join(...[[0.7, 1.55, 0.2], [1.15, 1.62, 0.17], [-0.1, 1.66, 0.14]].map(([x, z, s]) => xf(block(s! * 2, s! * 1.3, s! * 1.6, { bev: 0.03 }), { p: [x!, s! * 0.5, z!], r: [0.1, x! * 3, 0.12] }))), aged(12, { from: MENDED })));
  }
  if (v === 2) { const pier: Skin = (u, y) => [1.85 + u * 0.52, y, 1.95 - (y + 1.1) * 0.16]; out.push(part(join(ashlar(r, pier, -1, 1, [[-1.1, 0.35, 1], ...courses(0.35, 4.3, 6, 2)], { proud: 0.06 }), ...[-1, 1].map((s) => ashlar(r, (u, y): V3 => [1.85 + s * 0.52, y, (s > 0 ? 1 - u : u) * (1.95 - (y + 1.1) * 0.16 - 0.8) + 0.8], 0, 1, [[-1.1, 0.35, 1], ...courses(0.35, 4.3, 6, 1)], { proud: 0.05 }))), aged(140)), part(extrude([[0.85, 4.25], [1.14, 4.25], [0.85, 4.7]], 1.3, 2.4), TEETH(3))); }
  if (v === 3) {
    out.push(part(xf(block(0.17, 1.15, 0.1, { bev: 0 }), { p: [-0.45, 3.35, foot(3.35) + 0.05] }), BLACK), part(join(...[-1, 1].map((s) => xf(block(0.2, 1.4, 0.16), { p: [-0.45 + s * 0.2, 3.35, foot(3.35) + 0.05] })), xf(block(0.66, 0.2, 0.18), { p: [-0.45, 4.06, foot(4) + 0.05] })), aged(61, { moss: 0 })));
    out.push(part(join(xf(tooth([0, 0, 0], 0.7, 0.3, 0.5), { p: [0.05, 5.52, 1.02], r: [0, 0.1, 0] }), xf(rock(r, 0.34, { detail: 0, cuts: 5 }), { p: [0.3, 0.12, 1.72] }), xf(rock(r, 0.22, { detail: 0, cuts: 5 }), { p: [-0.35, 0.08, 1.68] })), aged(66)));
  }
  return out;
}

// ── Towers ──────────────────────────────────────────────────────────────────────
interface Keep { /** Its middle. */ at?: readonly [number, number]; sq: number; half: (y: number) => readonly [number, number]; /** Where the slope of its foot ends, where its head begins and ends. */ foot: number; neck: number; top: number; /** How far its head stands out. */ out: number; /** Stones round it, teeth on it. */ stones: number; teeth: number; bands: readonly number[]; slits: readonly (readonly [u: number, y: number])[]; seed: number }
/** A tower as they build it: a sloped foot, a trunk that draws in, bands of iron round it, a heavy head on corbels. */
function tower(k: Keep, d: Detail): Prop {
  const r = mulberry32(k.seed), at = round(k.half, k.sq, k.at), wide = (y: number): readonly [number, number] => { const [x, z] = k.half(y); return [x + k.out, z + k.out]; }, head = round(() => wide(k.neck), k.sq, k.at), [mx, mz] = k.at ?? [0, 0], out: Prop = [], ring = (y: number, more: number): { y: number; rx: number; rz: number; sq: number } => { const [x, z] = y >= k.neck + 0.4 ? wide(k.neck) : k.half(y); return { y, rx: x + more, rz: z + more, sq: k.sq }; };
  const teeth = (paint: Paint): Prop[number] => part(join(...Array.from({ length: k.teeth }, (_, i) => { const u = (i + 0.5) / k.teeth, p = head(u, 0), n = outward(head, u - 0.02, u + 0.02, 0, 1); return tooth([p[0] - n[0] * 0.3, k.top, p[2] - n[2] * 0.3], 1.12, 1.02, 0.56, Math.atan2(n[0], n[2])); }).map(bare)), paint);
  if (d) return [part(bare(xf(loft([ring(-1.1, 0), ring(k.foot, 0), ring(k.neck, 0), ring(k.neck + 0.45, 0), ring(k.top, 0)], { n: 8, cut: true, phase: 0 }), { p: [mx, 0, mz] })), FAR(k.top)), teeth(FAR(40))];
  const h = (k.neck - k.foot - 0.2) / 0.56, rows = Math.max(3, Math.round(h)), LIP = round((y) => { const [x, z] = k.half(k.foot); return [x + 0.14 - (y - k.foot) * 0.5, z + 0.14 - (y - k.foot) * 0.5]; }, k.sq, k.at);
  out.push(part(join(ashlar(r, at, 0, 1, [[-1.1, 0.3, k.stones - 2], ...courses(0.3, k.foot, Math.max(2, Math.round(k.foot / 0.66)), k.stones - 2)], { ring: true, proud: 0.07 }), ashlar(r, LIP, 0, 1, [[k.foot - 0.02, k.foot + 0.22, k.stones - 3]], { ring: true, proud: 0.03 }), ashlar(r, at, 0, 1, courses(k.foot + 0.2, k.neck, rows, k.stones), { ring: true }), ashlar(r, head, 0, 1, courses(k.neck + 0.45, k.top, 2, k.stones - 1), { ring: true })), aged(k.seed)));
  // Where the courses do not quite meet one looks into the dark, and not through it. It ends higher than the stones do: by that whoever measures (kit/base.ts) knows where the tower stands.
  out.push(part(xf(loft([ring(-0.7, -0.06), ring(k.foot, -0.06), ring(k.neck, -0.06), ring(k.neck + 0.46, -0.06), ring(k.top - 0.05, -0.06)], { n: 16, cut: true, phase: 0 }), { p: [mx, 0, mz] }), { c: '#3b3b38', v: 0.05, surf: 'earth' }));
  // What carries the head, and what one stands on up there.
  out.push(part(xf(join(loft([ring(k.neck, -0.02), { ...ring(k.neck + 0.52, 0.0) }], { n: 16, cut: true, phase: 0, capTop: false, capBot: false }), loft([ring(k.top - 0.32, -0.3), ring(k.top - 0.3, -0.3)], { n: 16, cut: true, phase: 0 }), loft([ring(k.top - 0.02, 0.0), ring(k.top + 0.03, -0.03)], { n: 16, cut: true, phase: 0 })), { p: [mx, 0, mz] }), { ...FAR(k.top), surf: 'earth', c: (f) => (f.ny < -0.2 ? '#474844' : '#6a6b64') }), teeth(TEETH(k.seed)));
  const iron = plates(); for (const y of k.bands) band(iron, at, y, 0.3, Math.round(k.stones / 3)); if (k.bands.length) out.push(part(iron, IRON));
  const dark = plates(), jamb = plates(); for (const [u, y] of k.slits) { const w = 0.012; panel(jamb, at, u - w * 2.2, u + w * 2.2, y - 0.72, y + 0.72, 0.05, 0.12); panel(dark, (a, b) => along(at(a, b), outward(at, u - w, u + w, y - 0.1, y + 0.1), 0.11), u - w * 0.9, u + w * 0.9, y - 0.56, y + 0.56, 0.01, 0.012); } if (k.slits.length) out.push(part(jamb, { ...aged(k.seed + 5), c: '#7c7d76' }), part(dark, BLACK));
  return out;
}
const lean = (r0: number, foot: number, r1: number, top: number, r2: number) => (y: number): readonly [number, number] => { const r = y < foot ? r0 + ((r1 - r0) * Math.max(-1.1, y)) / foot : r1 + ((r2 - r1) * (Math.min(y, top) - foot)) / (top - foot); return [r, r]; };
/** Where a wall turns, or ends: hardly taller than it, and as broad as a house. */
export function oldTower(v: number, d: Detail): Prop {
  const out = tower({ sq: 0.62, half: lean(2.72, 2.1, 2.32, 6.4, 2.16), foot: 2.1, neck: 6.4, top: 7.9, out: 0.4, stones: 15, teeth: 8, bands: v ? [4.2] : [3.2, 5.5], slits: [[0, 4.9], [0.25, 4.9], [0.75, 4.9]].map(([u, y]) => [u! + 0.0001, v ? y! - 1.4 : y! - 0.55] as const), seed: 300 + v * 13 }, d);
  if (v) out.push(...cresset([0, 6.6, 3.0], d)); else if (!d) out.push(ivy(mulberry32(71), round(lean(2.72, 2.1, 2.32, 6.4, 2.16), 0.62), 0.09, 0.055, 6.2, 34)); return out;
}
/** Over a pass: twice the height, on four piers, and on top a fire that the next one can see. */
export function oldWatchtower(v: number, d: Detail): Prop {
  const T = 11.6, half = lean(2.62, 2.4, 2.12, 9.9, 1.72), out = tower({ sq: 0.4, half, foot: 2.4, neck: 9.9, top: T, out: 0.44, stones: 13, teeth: 7, bands: [3.4, 6.2, 9.0], slits: [[0.001, 7.6], [0.5, 7.6], [0.25, 5.0], [0.75, 5.0]], seed: 500 + v * 7 }, d), r = mulberry32(v + 77), piers: Poly[] = [];
  for (let i = 0; i < 4; i++) { const a = (i + 0.5) * (TAU / 4), deep = (y: number): number => 3.12 - Math.max(0, y) * 0.19, turned = (p: Poly): Poly => xf(p, { r: [0, a, 0] }); if (d) { piers.push(turned(extrude([[3.2, -1.1], [2.05, 5.7], [1.4, 5.7], [1.4, -1.1]], -0.42, 0.42))); continue; }
    piers.push(turned(ashlar(r, (u, y) => [u * 0.42, y, deep(y)], -1, 1, [[-1.1, 0.4, 1], ...courses(0.4, 5.6, 7, 1)], { proud: 0.05 })), ...[-1, 1].map((s) => turned(ashlar(r, (u, y) => [s * 0.42, y, (s > 0 ? 1 - u : u) * (deep(y) - 1.5) + 1.5], 0, 1, [[-1.1, 0.4, 1], ...courses(0.4, 5.6, 7, 1)], { proud: 0.045 })))); }
  out.push(part(d ? bare(join(...piers)) : join(...piers), d ? FAR(6) : aged(510)));
  if (!d) out.push(part(join(...[0, 1, 2, 3].map((i) => xf(extrude([[2.1, 5.55], [1.6, 5.55], [1.6, 6.4]], -0.44, 0.44), { r: [0, (i + 0.5) * (TAU / 4), 0] }))), TEETH(8)));
  // A door one has to climb to, bound with iron; the ladder is drawn up at night.
  out.push(part(xf(block(1.25, 2.15, 0.3, { bev: 0 }), { p: [0, 3.95, 2.02] }), OAK)); if (!d) { const DOOR: Skin = (u, y) => [u, y, 2.18], iron = plates(); for (const y of [3.2, 3.95, 4.7]) { panel(iron, DOOR, -0.6, 0.6, y - 0.08, y + 0.08, 0.01, 0.04); for (const x of [-0.45, 0, 0.45]) rivet(iron, DOOR, x, y, 0.05, 0.04); }
    out.push(part(iron, IRON), part(join(...[-1, 1].map((s) => xf(block(0.32, 2.4, 0.3), { p: [s * 0.8, 3.95, 2.12] })), xf(block(2.0, 0.4, 0.36), { p: [0, 5.25, 2.12] }), xf(block(1.9, 0.26, 0.8), { p: [0, 2.72, 2.4] })), aged(520, { moss: 0 })), part(join(...[-0.3, 0.3].map((x) => tube([[x, -0.4, 3.35], [x, 3.4, 2.62]], [0.05, 0.05], 4)), ...Array.from({ length: 8 }, (_, i) => xf(block(0.6, 0.055, 0.055, { bev: 0 }), { p: [0, 0.3 + i * 0.4, 3.22 - i * 0.077] }))), IRON)); }
  // The fire.
  out.push(part(join(loft([{ y: T - 0.1, r: 0.3 }, { y: T + 0.7, r: 0.42 }, { y: T + 1.35, r: 1.0 }, { y: T + 1.75, r: 1.12 }], { n: d ? 6 : 10, capTop: false }), ...(d ? [] : [0, 1, 2, 3, 4].map((i) => { const a = (i / 5) * TAU; return tube([[Math.sin(a) * 1.0, T - 0.2, Math.cos(a) * 1.0], [Math.sin(a) * 0.62, T + 0.75, Math.cos(a) * 0.62], [Math.sin(a) * 1.16, T + 2.0, Math.cos(a) * 1.16]], [0.06, 0.055, 0.04], 4); }))), IRON), part(xf(rock(r, 1.0, { detail: d ? 0 : 1, cuts: 4, squash: [1, 0.42, 1] }), { p: [0, T + 1.62, 0] }), COALS));
  return d ? out.map(far) : out;
}

// ── Gates ───────────────────────────────────────────────────────────────────────
/** One leaf, hinged at x = 0 and reaching to x = `w`, its outside to +z: boards a hand thick, four bands, rivets in rows. */
function leaf(w: number, h: number, d: Detail): Prop {
  const n = d ? 1 : 5, front: Skin = (u, y) => [u, y, 0.11], back: Skin = (u, y) => [w - u, y, -0.11], iron = plates(), out: Prop = [part(join(...Array.from({ length: n }, (_, i) => xf(block(w / n - 0.015, h, 0.22, { y0: 0, bev: d ? 0 : 0.02 }), { p: [((i + 0.5) * w) / n, 0, 0] }))), OAK)];
  for (const y of d ? [0.9, 3.2] : [0.45, 1.6, 2.75, h - 0.5]) for (const s of d ? [front] : [front, back]) { panel(iron, s, 0.02, w - 0.02, y - 0.13, y + 0.13, 0.015, 0.05); if (!d && s === front) for (let i = 0; i < n; i++) rivet(iron, s, ((i + 0.5) * w) / n, y, 0.075, 0.05); }
  if (!d) { for (const x of [0.03, w - 0.23]) panel(iron, front, x, x + 0.2, 0.02, h - 0.02, 0.015, 0.035); } out.push(part(iron, IRON)); return out;
}
/** Bars as thick as an arm, with points. `up`: how far it has been drawn into the wall. */
function portcullis(half: number, z: number, up: number, top: number, d: Detail): Prop {
  const n = d ? 5 : 9, bars: Poly[] = []; for (let i = 0; i < n; i++) { const x = -half + 0.12 + ((half * 2 - 0.24) * i) / (n - 1); bars.push(xf(block(0.13, top - up - 0.3, 0.13, { bev: 0, y0: 0 }), { p: [x, up + 0.3, z] }), xf(loft4([{ y: 0, r: 0.015 }, { y: 0.32, r: 0.075 }]), { p: [x, up, z] })); }
  for (let y = up + 0.55; y < top; y += d ? 1.6 : 0.78) bars.push(xf(block(half * 2, 0.16, 0.09, { bev: 0 }), { p: [0, y, z + 0.06] })); return [part(join(...bars), IRON)];
}
const CLEAR = 4.7;
/** Two squat towers and what holds them together. `shut`: the bars are down and the leaves barred behind them. */
function gatehouse(shut: boolean, d: Detail): Prop {
  const out: Prop = [], r = mulberry32(41), half = (y: number): readonly [number, number] => { const k = y < 2.1 ? (2.1 - Math.max(-1.1, y)) * 0.14 : (2.1 - Math.min(y, 7.6)) * 0.02; return [1.5 + k * 0.7, 2.35 + k]; };
  for (const s of [-1, 1]) out.push(...tower({ at: [s * 4.85, 0], sq: 0.72, half, foot: 2.1, neck: 7.6, top: 9.1, out: 0.34, stones: 14, teeth: 8, bands: [3.4, 6.3], slits: [[0.0001, 5.0]], seed: 700 + s }, d), ...cresset([s * 4.85, 3.15 + 1.1, 3.25], d));
  // Over the way: a lintel of whole oaks in iron, two courses of stone under a breastwork, and a chamber for the windlass.
  const HEAD: Skin = (u, y) => [u, y, 1.95], REAR: Skin = (u, y) => [-u, y, -1.95], teeth = (p: Paint): Prop[number] => part(bare(join(...[-2.4, -0.8, 0.8, 2.4].flatMap((x) => [tooth([x, 8.05, 1.98], 1.02, 1.0, 0.54), ...(d ? [] : [tooth([x, 8.05, -1.72], 1.02, 0.9, 0.46, Math.PI)])]))), p);
  out.push(part(bare(xf(block(6.9, 2.95, d ? 3.86 : 3.6, { bev: 0, y0: 0 }), { p: [0, CLEAR + 0.3, 0] })), d ? FAR(20) : { ...FAR(20), surf: 'earth', c: '#454540' }), part(bare(xf(block(7.0, 0.52, d ? 4.5 : 4.26, { bev: 0, y0: 0 }), { p: [0, 7.55, 0.03] })), d ? FAR(30) : { ...FAR(30), surf: 'earth', c: '#666760' }), teeth(d ? FAR(40) : TEETH(9)));
  out.push(part(join(...(d ? [2.08] : [2.02, -2.02]).map((z) => xf(block(6.9, 0.62, 0.5, { bev: d ? 0 : 0.04, y0: 0 }), { p: [0, CLEAR - 0.02, z] }))), OAK));
  // Whoever is under it sees that the stones step inwards to carry it.
  out.push(part(bare(join(...[-1, 1].map((s) => xf(extrude([[s * 3.7, CLEAR + 0.02], [s * 2.35, CLEAR + 0.02], [s * 3.3, CLEAR - 1.05], [s * 3.7, CLEAR - 1.05]], -1.9, 1.9), { r: [0, Math.PI / 2, 0] })))), d ? FAR(5) : { ...aged(711, { moss: 0 }), v: 0.06 }));
  out.push(...portcullis(3.25, 1.55, shut ? 0.02 : 3.75, CLEAR + 0.3, d));
  const hung = shut ? { p: [-3.06, 0.05, 0.75] as V3 } : { p: [-2.92, 0.05, 1.05] as V3, r: [0, Math.PI / 2 - 0.05, 0] as V3 };
  for (const q of leaf(3.04, shut ? CLEAR + 0.2 : CLEAR - 0.25, d)) { const p = xf(q.poly, hung); out.push(part(join(p, xf(p, { s: [-1, 1, 1] })), q.paint)); }
  if (d) return out.map(far);
  out.push(part(join(ashlar(r, HEAD, -3.4, 3.4, courses(CLEAR + 0.6, 7.6, 4, 7)), ashlar(r, REAR, -3.4, 3.4, courses(CLEAR + 0.6, 7.6, 4, 6)), ashlar(r, (u, y) => [u, y, 2.27], -3.45, 3.45, [[7.55, 8.1, 6]])), aged(720, { moss: 0, stains: [[-2.4, 5.6], [0, 5.6], [2.4, 5.6]] })));
  const iron = plates(), LINTEL: Skin = (u, y) => [u, y, 2.27]; for (const x of [-2.75, -1.65, -0.55, 0.55, 1.65, 2.75]) { panel(iron, LINTEL, x - 0.13, x + 0.13, CLEAR - 0.04, CLEAR + 0.62, 0.015, 0.05); for (const y of [CLEAR + 0.14, CLEAR + 0.44]) rivet(iron, LINTEL, x, y, 0.07, 0.05); }
  for (const x of [-1.7, 1.7]) { panel(iron, HEAD, x - 0.13, x + 0.13, 5.5, 7.5, 0.02, 0.1); for (const y of [5.7, 6.2, 6.8, 7.3]) rivet(iron, HEAD, x, y, 0.075, 0.1); } out.push(part(iron, IRON));
  out.push(part(join(...[-0.55, 0.55].map((x) => xf(block(0.2, 1.1, 0.1, { bev: 0 }), { p: [x, 6.45, 2.02] }))), BLACK));
  return out;
}
export const oldGate = (_v: number, d: Detail): Prop => gatehouse(false, d);
export const oldShutGate = (_v: number, d: Detail): Prop => gatehouse(true, d);

/** Where a bridge begins: two stumps of towers beside the road, breastworks from them to the water, a chain for whoever has not paid. The river is behind it. */
export function oldBridgehead(_v: number, d: Detail): Prop {
  const out: Prop = [], r = mulberry32(83), half = (y: number): readonly [number, number] => { const k = y < 1.5 ? (1.5 - Math.max(-1.1, y)) * 0.13 : (1.5 - Math.min(y, 4.4)) * 0.03; return [0.98 + k * 0.7, 1.08 + k]; };
  for (const s of [-1, 1]) {
    const x = s * 4.45, at = round(half, 0.7, [x, 1.35]), rail = (k: number): Skin => (u, y) => [x - s * 0.35 + k * (0.36 - (y + 1.1) * 0.02), y, k > 0 ? 1.0 - u : u - 3.4], cap = loft4([{ y: 4.4, rx: 1.08, rz: 1.16 }, { y: 4.72, rx: 1.12, rz: 1.2 }, { y: 5.35, rx: 0.42, rz: 0.46 }]);
    if (d) out.push(part(bare(join(xf(loft([{ y: -1.1, rx: 1.24, rz: 1.45, sq: 0.8 }, { y: 1.5, rx: 0.98, rz: 1.08, sq: 0.8 }, { y: 4.4, rx: 0.92, rz: 1.0, sq: 0.8 }], { n: 8, cut: true, phase: 0 }), { p: [x, 0, 1.35] }), xf(cap, { p: [x, 0, 1.35] }), xf(block(0.66, 2.35, 3.2, { y0: -1.1, bev: 0 }), { p: [x - s * 0.35, 0, -1.7] }))), FAR(4)));
    else {
      out.push(part(join(ashlar(r, at, 0, 1, [[-1.1, 0.3, 8], ...courses(0.3, 1.5, 2, 8), ...courses(1.5, 4.4, 5, 8)], { ring: true, proud: 0.06 }), ashlar(r, rail(1), 0, 4.4, [[-1.1, 0.3, 4], [0.3, 0.72, 4], [0.72, 1.1, 4]]), ashlar(r, rail(-1), 0, 4.4, [[-1.1, 0.3, 4], [0.3, 0.72, 4], [0.72, 1.1, 4]])), aged(800 + s)));
      out.push(part(xf(loft([-0.7, 1.5, 4.42].map((y) => { const [rx, rz] = half(y); return { y, rx: rx - 0.06, rz: rz - 0.06, sq: 0.7 }; }), { n: 16, cut: true, phase: 0 }), { p: [x, 0, 1.35] }), { c: '#3b3b38', v: 0.05, surf: 'earth' }), part(xf(cap, { p: [x, 0, 1.35] }), TEETH(4)), part(join(xf(block(0.92, 0.24, 4.3, { bev: 0.05 }), { p: [x - s * 0.35, 1.2, -1.4], r: [0, 0.01, 0.01] }), xf(block(0.8, 2.0, 0.5, { y0: -0.7 }), { p: [x - s * 0.35, 0, -3.35] })), { ...aged(810), c: (f) => (f.ny > 0.7 ? '#696c50' : '#767770') }));
      const iron = plates(); for (const y of [2.0, 3.7]) band(iron, at, y, 0.24, 2); out.push(part(iron, IRON));
    }
    out.push(...cresset([x, 3.0, 3.0], d));
  }
  if (d) return out.map(far);
  // The chain, let down: it hangs from a ring in one tower to a post on the other side and lies in the road between.
  const link = Array.from({ length: 23 }, (_, i): V3 => { const t = i / 22; return [-3.35 + 6.7 * t, Math.max(0.05, 1.5 * Math.abs(t * 2 - 1) ** 3.2), 1.9 + Math.sin(t * 9) * 0.06]; });
  out.push(part(join(...link.slice(0, -1).map((a, i) => { const b = link[i + 1]!; return xf(block(0.3, 0.11, 0.055, { bev: 0 }), { p: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, a[2]], r: [i % 2 ? 1.3 : 0, 0, Math.atan2(b[1] - a[1], b[0] - a[0])] }); }), ...[-1, 1].map((s) => xf(block(0.12, 0.34, 0.34, { bev: 0.02 }), { p: [s * 3.4, 1.5, 1.9] }))), IRON));
  return out;
}
