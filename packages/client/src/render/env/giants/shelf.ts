import { giants } from '@frontier/shared';
import type { Steps } from '../../../steps.ts';
import { fern, limb, SHADE, stand } from './houses.ts';
import { shapeOn, type P3 } from './shape.ts';
import { cardOf, clamp01, dice, layerOf, lerp3, mix, patches, smooth, tone, type Light, type Skin, type Tone } from './skin.ts';

/**
 * The shelf half way up: a flange of her own wood, torn off at its edge long ago and healed since. One walks on bark. Moss has the damp places, roots of hers come up through it and go under
 * again, where it has sunk ferns stand and leaves lie; and from the road to the doors goes a way that has been worn down to the wood.
 */
const TAU = Math.PI * 2;
const BARK = tone('#8b7862'), BARK_DEEP = tone('#4b3e37'), BARK_GREY = tone('#8f8a80'), WOOD = tone('#9c8262'), WOOD_DEEP = tone('#6f5a43'), MOSS_DEEP = tone('#2d3f26'), MOSS = tone('#526b35'), MOSS_PALE = tone('#838c50'), WET = tone('#2c2720'), TORN = tone('#957d5e'), TORN_DEEP = tone('#4f3d30');
/** So much further than one can walk on it the shelf goes. */
const LIP_M = 3.1, FLAT = 0.86;

/** What the shelf has to know about its place again and again. */
interface Lie { s: giants.Shelf; X: number; Z: number; /** Which way the road comes in, and how much of an edge there is in a direction: none there. */ way: number; open(a: number): number; huts: readonly giants.Hut[]; bark(x: number, z: number): number }
const lies = new WeakMap<giants.Form, Lie>();
function lieOf(f: giants.Form): Lie {
  const known = lies.get(f); if (known) return known;
  const r = f.runner!, s = r.shelf, X = f.giant.x, Z = f.giant.z, o = giants.runnerOut(r, r.to), way = Math.atan2(X + Math.sin(r.to - 0.05) * o - s.x, Z + Math.cos(r.to - 0.05) * o - s.z), step = 0.05, from = s.turn - 0.7, outs = Array.from({ length: 29 }, (_, i) => giants.barkOut(f, from + i * step, s.y + 0.4));
  const l: Lie = { s, X, Z, way, open: (a) => 1 - smooth(0.45, 0.22, Math.abs(giants.between(a, way))), huts: giants.hutsOf(f), /** Metres from her bark. */ bark: (x, z) => { const q = (giants.between(from, Math.atan2(x - X, z - Z)) / step), i = Math.floor(q); return i < 0 || i > 27 ? 20 : Math.hypot(x - X, z - Z) - mix(outs[i]!, outs[i + 1]!, q - i); } };
  lies.set(f, l); return l;
}
const toHuts = (l: Lie, x: number, z: number): number => { let d = 99; for (const h of l.huts) d = Math.min(d, giants.toHut(h, x, z)); return d; };

/** `boards`: what one walks on; `skin`: what stands on it. */
export function shelf(f: giants.Form, boards: Skin, skin: Skin, fine: boolean, close: boolean, light: Light): void {
  const l = lieOf(f), { s, X, Z } = l, bark = layerOf('bark'), moss_ = layerOf('moss'), A = fine ? 84 : 24, FLOOR = s.r * FLAT, tear = (a: number): number => 0.55 * Math.sin(a * 5 + 1) + 0.35 * Math.sin(a * 11) + 1.1 * (dice(Math.floor(a * 9.55)) - 0.5);
  const radii = fine ? [0, 2.4, 4.6, 6.4, 8, 9.6, 11.1, 12.6, 14, 15.4, 16.8, 18.2, FLOOR, 21.2, 22.4, 23.1, 24.4, 25.4] : [0, 10, FLOOR, 22.9, 25.4], hollows = giants.shelfHollows(f);
  const place = (a: number, r: number): readonly [number, number, number, number] => { let q = r; if (r > s.r - 0.3) q = mix(s.r - 0.3, r + tear(a) * clamp01((r - s.r) / LIP_M), l.open(a)); const x = s.x + Math.sin(a) * q, z = s.z + Math.cos(a) * q, i = Math.min(q, s.r * 0.998); return [x, Math.max(s.y - 0.5, giants.shelfTop(f, s.x + Math.sin(a) * i, s.z + Math.cos(a) * i, false)) - (q > s.r ? 0.11 * (q - s.r) ** 2 : 0), z, q]; };
  // For every place: how much moss, and the colour. Grain and plates run away from her, as if she had only leaned a flank of her bark over.
  const spot = (x: number, z: number, r: number): { moss: number; c: Tone; plates: number } => {
    const way = 1 - smooth(0.35, 1.5, giants.toShelfWay(f, x, z) + (patches(x * 0.8, z * 0.8) - 0.5) * 1.3), hut = toHuts(l, x, z), her = l.bark(x, z), edge = smooth(17.5, 22, r); let sunk = 0; for (const h of hollows) sunk = Math.max(sunk, 1 - smooth(0.35, 1.05, Math.hypot(x - h.x, z - h.z) / h.r));
    const broad = patches(x * 0.19 + 3, z * 0.19 + 8), small = patches(x * 0.62 + 7, z * 0.62), moss = clamp01(smooth(0.44, 0.66, broad * 0.58 + small * 0.42 + sunk * 0.4 + (1 - smooth(0, 2.4, Math.min(hut, her))) * 0.22 - edge * 0.10) - way * 1.2), own = 0.5 + 0.5 * Math.sin(Math.atan2(x - X, z - Z) * 92 + Math.sin(r * 0.5) * 1.2);
    let c: Tone = lerp3(lerp3(BARK_DEEP, BARK, 0.30 + 0.70 * own), BARK_GREY, smooth(0.45, 0.85, patches(x * 0.33 + 20, z * 0.33)) * 0.7); c = lerp3(c, lerp3(lerp3(MOSS_DEEP, MOSS, smooth(0.25, 0.7, small)), MOSS_PALE, smooth(0.72, 0.95, small * 0.6 + broad * 0.5) * 0.7), smooth(0.15, 0.75, moss)); c = lerp3(c, WET, sunk * 0.55); c = lerp3(c, lerp3(WOOD_DEEP, WOOD, 0.35 + 0.5 * small), way * 0.85);
    // Where a wall or her own foot stands, light does not get to.
    return { moss, c: lerp3(c, c, 0, mix(0.42, 1, smooth(-0.3, 2.0, hut)) * mix(0.5, 1, smooth(-0.5, 3.5, her))), plates: 0.95 * (1 - 0.42 * moss) * (1 - 0.55 * way) };
  };
  const grid = radii.map((r) => Array.from({ length: A }, (_, i) => { const a = (i / A) * TAU, [x, y, z, q] = place(a, r), k = spot(x, z, q); return { x, y, z, a, ...k, at: [-1, -1] as [number, number] }; }));
  const corner = (j: number, i: number, green: 0 | 1): number => { const p = grid[j]![j ? i % A : 0]!; if (p.at[green] >= 0) return p.at[green]; const t = Math.atan2(p.x - X, p.z - Z), o = Math.hypot(p.x - X, p.z - Z); p.at[green] = boards.corner(p.x, p.y, p.z, p.c, p.x * 0.5, p.z * 0.5, t * 9, o / 11, p.plates, green ? moss_ : bark, light(p.x, p.y, p.z)); if (p.at[1 - green]! >= 0) boards.seam(p.at[0], p.at[1]); return p.at[green]; };
  for (let j = 1; j < grid.length; j++) for (let i = 0; i < A; i++) { const m = (grid[j - 1]![j > 1 ? i : 0]!.moss + grid[j]![i]!.moss + grid[j]![(i + 1) % A]!.moss) / 3 > 0.5 ? 1 : 0, a = corner(j - 1, i, m), b = corner(j, i, m), c = corner(j, i + 1, m); if (j === 1) boards.face(a, b, c); else boards.square(a, b, c, corner(j - 1, i + 1, m)); }
  // Over the lip and back in underneath: her bark again, in thick folds, dark towards the trunk.
  const under = (fine ? [[LIP_M, -0.75, 0.95], [LIP_M - 0.5, -1.7, 0.72], [LIP_M - 3, -2.6, 0.55], [-9, -4.4, 0.42], [-22.6, -9, 0.25]] : [[LIP_M, -0.9, 0.85], [-9, -4.4, 0.45], [-22.6, -9, 0.25]]) as [number, number, number][], rows = under.map(([o, d, lit], j) => { const row: number[] = []; for (let i = 0; i <= A; i++) { const a = ((i % A) / A) * TAU, r0 = s.r + o + (j < 2 ? tear(a) : 0), r = r0 > s.r - 0.3 ? mix(s.r - 0.3, r0, l.open(a)) : r0, in_ = (1 - Math.max(0, r) / s.r) * 9 * (r < s.r ? 1 : 0), x = s.x + Math.sin(a) * r - Math.sin(s.turn) * in_, z = s.z + Math.cos(a) * r - Math.cos(s.turn) * in_, fold = 0.5 + 0.5 * Math.sin(a * 42 + Math.sin(a * 5) * 3 + j * 0.4), y = s.y + d - 0.5 * fold * (j < 3 ? 1 : 0) - (j === 1 ? 2.6 * dice((i % A) * 3.7) ** 2 : j ? 0 : 0.5 * dice((i % A) * 5.3)); // teeth of bark hang down from it
     row.push(boards.corner(x, y, z, lerp3(lerp3(BARK_DEEP, lerp3(BARK, BARK_GREY, dice(i)), 0.2 + 0.8 * fold), MOSS, j ? 0 : 0.45 * patches(a * 7, 2), lit), i * 0.9, j * 1.6, a * 4.2, r / 11, 1, bark, light(x, y, z) * 0.6)); } boards.seam(row[0]!, row[A]!); return row; });
  const last = grid.length - 1; for (let j = 0; j < rows.length; j++) for (let i = 0; i < A; i++) { const p = j ? rows[j - 1]! : null; boards.square(p ? p[i]! : corner(last, i, 0), rows[j]![i]!, rows[j]![i + 1]!, p ? p[i + 1]! : corner(last, i + 1, 0)); }
  if (!close) return;
  torn(l, skin, fine, light);
  // Her roots, up through the floor and under again; and many as thick as an arm that only creep over it.
  const on = shapeOn(boards, light), knots = (p: readonly { x: number; z: number }[], sink: number): P3[] => p.map((q, i): P3 => [q.x, giants.shelfTop(f, q.x, q.z) - (i === p.length - 1 ? sink * 1.5 : sink), q.z]);
  giants.shelfRoots(f).forEach((q, k) => { const fineLine: { x: number; z: number }[] = []; for (let i = 1; i < q.p.length; i++) for (let j = 0; j < 3; j++) { const a = q.p[i - 1]!, b = q.p[i]!; fineLine.push({ x: mix(a.x, b.x, j / 3), z: mix(a.z, b.z, j / 3) }); } fineLine.push(q.p[q.p.length - 1]!); limb(on, knots(fineLine, q.r * 0.92), fine ? fineLine.length + 1 : 5, (t) => q.r * mix(1.08, 0.75, t), fine ? 7 : 4, k * 3.7, 0.85); });
  if (fine) for (let i = 0, made = 0; i < 90 && made < 14; i++) {
    let x = s.x + (dice(i * 3.1) - 0.5) * 38, z = s.z + (dice(i * 4.7) - 0.5) * 38, a = Math.atan2(x - X, z - Z) + (dice(i * 5.3) - 0.5) * 1.6; if (Math.hypot(x - s.x, z - s.z) > 18 || toHuts(l, x, z) < 0.3 || l.bark(x, z) < 0.5) continue; const p = [{ x, z }]; let ok = true;
    for (let j = 0; j < 4; j++) { a += (dice(i * 7 + j) - 0.5) * 1.3; x += Math.sin(a) * 1.15; z += Math.cos(a) * 1.15; if (Math.hypot(x - s.x, z - s.z) > 20 || toHuts(l, x, z) < 0.2 || giants.toShelfWay(f, x, z) < 0.9) { ok = false; break; } p.push({ x, z }); }
    if (!ok) continue; made++; const r = 0.08 + 0.09 * dice(i * 9); limb(on, knots(p, r * 0.35), 7, (t) => r * (1.3 - t), 5, i, 0.9);
  }
}
const TEAR = [1, 0.62, 0.74, 0.22];
/** The edge: bark and wood split along the grain and standing up in slabs, high behind the houses, low where one looks out. Pale where it tore, mossed at the foot. */
function torn(l: Lie, skin: Skin, fine: boolean, light: Light): void {
  const { s, way } = l, sh = shapeOn(skin, light, 1), room = TAU - 0.86, each = fine ? 1.5 : 4.0, n = Math.round((room * s.r) / each), M = fine ? 3 : 2;
  for (let i = 0; i < n; i++) {
    const mid = way + 0.43 + ((i + 0.5 + 0.25 * (dice(i * 3.3) - 0.5)) / n) * room, west = smooth(1.05, 0.55, Math.abs(giants.between(mid, s.view))), hx = s.x + Math.sin(mid) * s.r, hz = s.z + Math.cos(mid) * s.r, home = 1 - smooth(1.5, 5.5, toHuts(l, hx, hz)), her = l.bark(hx, hz); if (her < -0.5) continue;
    const high = mix(1.25 + 2.2 * dice(i * 5.1) ** 2 + (0.6 + 1.3 * dice(i * 6.3)) * home, 0.95 + 0.65 * dice(i * 7.7) ** 1.5, west) * Math.min(1, 0.3 + i / 6, 0.3 + (n - 1 - i) / 6), half = (each * (0.62 + 0.22 * dice(i * 9.1))) / s.r, foot = s.r + 0.10 + 0.35 * dice(i * 11), lean = (0.10 + 0.30 * dice(i * 13)) * high, thick = 0.26 + 0.16 * dice(i * 15), skew = (dice(i * 17) - 0.5) * 0.35, peak = dice(i * 19), own = 0.82 + 0.34 * dice(i * 21);
    const cols = Array.from({ length: M + 1 }, (_, q) => {
      // Split along the grain: every slab is high on one side and runs out on the other, with a splinter between.
      const t = q / M, a = mid + (t * 2 - 1) * half, up = high * mix(TEAR[peak > 0.5 ? q : M - q]! * (0.88 + 0.24 * dice(i * 23 + q)), 0.45 + 0.55 * dice(i * 25 + q), west), bow = 0.22 * (1 - (2 * t - 1) ** 2), P = (r: number, y: number): P3 => { const w = a + (skew * Math.max(0, y)) / s.r, x = s.x + Math.sin(w) * r, z = s.z + Math.cos(w) * r; return [x, s.y + y, z]; }, u = t * each, moss = smooth(0.3, 0.7, patches(i * 0.7 + t, 4));
      const c = (y: number): Tone => lerp3(lerp3(TORN_DEEP, WOOD, 0.35 + 0.4 * (q % 2)), TORN, smooth(0.45, 1, y / high) * 0.75, own), o = (y: number): Tone => lerp3(lerp3(BARK_DEEP, lerp3(BARK, BARK_GREY, dice(i)), 0.35 + 0.5 * (q % 2)), MOSS, moss * 0.6 * (1 - y / high), own * 0.95);
      return [sh.put(P(foot + bow, -0.1), lerp3(c(0), MOSS_DEEP, 0.75), u, 0, { plates: 0.55, bu: a * 7, bv: 0 }), sh.put(P(foot + bow + lean, up), c(high), u, up, { plates: 0.35, bu: a * 7, bv: up / 6 }), sh.put(P(foot + bow + lean + 0.07, up - 0.03), o(high), u, up, { plates: 0.8, bu: a * 5, bv: up / 5 }), sh.put(P(foot + bow + thick + 0.3, -0.7), o(0), u, -0.7, { plates: 0.9, bu: a * 5, bv: -0.1 })];
    });
    // The inner side looks at whoever stands on the shelf, the outer one down.
    const inner: P3 = [s.x + Math.sin(mid) * (foot + 9), s.y - 1, s.z + Math.cos(mid) * (foot + 9)], outer: P3 = [s.x + Math.sin(mid) * (foot - 9), s.y - 1, s.z + Math.cos(mid) * (foot - 9)];
    for (let q = 0; q < M; q++) for (let j = 0; j < 3; j++) sh.quad(cols[q]![j]!, cols[q]![j + 1]!, cols[q + 1]![j + 1]!, cols[q + 1]![j]!, j < 1 ? inner : outer);
  }
  // Ribs of what was once a limb as broad as the shelf: they still stand out of the edge, bent like fingers, none before the view.
  for (let i = 0; i < 13; i++) {
    const a = way + 0.55 + ((i + 0.35 * dice(i * 3 + 1)) / 13) * (TAU - 1.1); if (Math.abs(giants.between(a, s.view)) < 0.62 || l.bark(s.x + Math.sin(a) * s.r, s.z + Math.cos(a) * s.r) < 1) continue;
    const high = 3.0 + 3.8 * dice(i * 7 + 3), out = 1.0 + 1.3 * dice(i * 5), side = (dice(i * 11) - 0.5) * 0.10, P = (r: number, y: number, w: number): P3 => [s.x + Math.sin(a + w) * r, s.y + y, s.z + Math.cos(a + w) * r]; limb(sh, [P(s.r - 0.6, -0.8, -side), P(s.r + 0.5, 0.3, 0), P(s.r + 0.6 + out, high * 0.55, side), P(s.r + 0.5 + out * 0.7, high, side * 2.2)], fine ? 6 : 3, (t) => (0.26 + 0.05 * high) * (1.12 - t) ** 0.8, fine ? 5 : 4, i * 5 + 60, 0.85);
  }
}

const VIOLET = tone('#7a45d8'), LILAC = tone('#b48cf0'), STEM = tone('#2f5528'), STEM_UP = tone('#5f8238'), TUFT = tone('#293f24'), TUFT_UP = tone('#56703a');
const LITTER = ['#6e4a2a', '#80552a', '#553a25', '#74402a', '#86692f', '#5e5030'].map(tone);
/** Ferns where it has sunk and at the foot of the edge, leaves where the wind leaves them, and here and there at the rim something violet. Nothing on the way, and little before the view. */
export function* shelfFlora(f: giants.Form, green: Skin, share: number, light: Light): Steps<void> {
  const l = lieOf(f), { s } = l, floor = (x: number, z: number): number => giants.shelfTop(f, x, z), hollows = giants.shelfHollows(f), desk = giants.tableSpot(f)!, sight = (x: number, z: number): number => Math.abs(giants.between(Math.atan2(x - s.x, z - s.z), s.view));
  const free = (x: number, z: number, way: number, hut = 0.35): boolean => { const r = Math.hypot(x - s.x, z - s.z); return r < s.r - 0.4 && giants.runnerTop(f, x, z) < -1e9 && giants.toShelfWay(f, x, z) > way && toHuts(l, x, z) > hut && l.bark(x, z) > 0.1 && Math.hypot(x - desk.x, z - desk.z) > 2; };
  hollows.forEach((h, k) => { for (let i = 0; i < Math.round(4.6 * h.r * share); i++) { const a = i * 2.4 + k, o = h.r * 0.95 * Math.sqrt(dice(i * 3 + k * 7)), x = h.x + Math.sin(a) * o, z = h.z + Math.cos(a) * o; if (free(x, z, 0.8)) fern(green, x, floor(x, z) - 0.06, z, mix(1.30, 0.70, o / h.r) * (0.85 + 0.3 * dice(i + k * 3)), i * 5 + k * 31, light, SHADE); } });
  for (let i = 0; i < 74 * share; i++) { const a = dice(i * 3.3) * TAU, o = s.r * mix(0.83, 0.965, dice(i * 5.7)), x = s.x + Math.sin(a) * o, z = s.z + Math.cos(a) * o; if (sight(x, z) > 0.6 && free(x, z, 1.2)) fern(green, x, floor(x, z) - 0.06, z, 0.6 + 0.7 * dice(i * 13), i + 900, light, SHADE); }
  yield 0;
  const bells = cardOf('bells'), clover = cardOf('clover'), litter = cardOf('litter');
  for (let k = 0; k < 11; k++) { const a = s.view + 0.62 + k * 0.46 + 0.3 * dice(k * 3), o = s.r * 0.90; for (let i = 0; i < 5 * share + 1; i++) { const x = s.x + Math.sin(a) * o + (dice(i * 3 + k * 11) - 0.5) * 2.6, z = s.z + Math.cos(a) * o + (dice(i * 5 + k * 13) - 0.5) * 2.6; if (free(x, z, 1)) stand(green, bells, x, floor(x, z) - 0.05, z, 0.95, 0.75, dice(i * 9 + k) * 3.1, STEM, STEM_UP, dice(i * 11 + k) > 0.6 ? LILAC : VIOLET, light, 2, 0.04); } }
  // Low green on the moss, never in rows; and leaves in drifts: against roots and walls, in the hollows, along the edge.
  for (let i = 0; i < 210 * share; i++) { const a = dice(i * 2.3 + 5) * TAU, o = s.r * 0.94 * Math.sqrt(dice(i * 4.7)), x = s.x + Math.sin(a) * o, z = s.z + Math.cos(a) * o; if (patches(x * 0.19 + 3, z * 0.19 + 8) < 0.44 || !free(x, z, 0.8, 0.1)) continue; const big = 0.5 + 0.6 * dice(i * 6.1); stand(green, clover, x, floor(x, z) - 0.05, z, 0.95 * big, 0.36 * big, dice(i * 8.9) * 3.1, TUFT, TUFT_UP, null, light, 2, 0.02); }
  const drifts: { x: number; z: number; r: number }[] = []; for (const q of giants.shelfRoots(f)) for (let i = 1; i < q.p.length; i++) { const a = q.p[i - 1]!, b = q.p[i]!, m = Math.hypot(b.x - a.x, b.z - a.z) || 1; for (const t of [0.25, 0.75]) drifts.push({ x: mix(a.x, b.x, t) + ((b.z - a.z) / m) * 0.75, z: mix(a.z, b.z, t) - ((b.x - a.x) / m) * 0.75, r: 0.8 }); }
  for (const h of l.huts) for (const [u, v] of [[0.5, 1.7], [0.5, -1.8], [-1.5, 1.25], [-1.5, -1.25], [-3.8, 1.2], [-3.8, -1.2]] as const) drifts.push({ ...giants.hutSpot(h, u, Math.abs(v) > 1.5 ? v : v * (h.wide + 0.5)), r: 0.9 }); for (const h of hollows) drifts.push({ x: h.x, z: h.z, r: h.r }); for (let i = 0; i < 16; i++) { const a = l.way + 0.5 + i * 0.34; drifts.push({ x: s.x + Math.sin(a) * 21, z: s.z + Math.cos(a) * 21, r: 1.4 }); }
  drifts.forEach((d, k) => { for (let i = 0; i < 5 * share; i++) {
    const n = k * 17 + i, a = dice(n) * TAU, o = d.r * 1.25 * Math.sqrt(dice(n * 3.1)), x = d.x + Math.sin(a) * o, z = d.z + Math.cos(a) * o; if (!free(x, z, 0.35, 0.05)) continue; const c = LITTER[Math.floor(dice(n * 5.1) * LITTER.length)]!, own = 0.8 + 0.4 * dice(n * 6.3);
    // Two in three lie flat, a handful to a picture; one in three is a leaf of its own, curled up.
    const w = i % 3 < 2 ? 0.55 + 0.45 * dice(n * 7) : 0.17 + 0.14 * dice(n * 7), b = dice(n * 8.3) * TAU, ux = Math.sin(b) * w, uz = Math.cos(b) * w, lift = 0.045 + 0.05 * dice(n * 9), lamp = light(x, s.y + 0.3, z);
    if (i % 3 < 2) { const q = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([p, v]) => { const px = x + ux * p + uz * v, pz = z + uz * p - ux * v, j = green.corner(px, Math.max(floor(px, pz), s.y - 0.4) + lift, pz, lerp3(c, c, 0, own), (p + 1) / 2, (v + 1) / 2, 0, 0, 0, 0, lamp); green.picture(j, litter, null); return j; }); green.square(q[0]!, q[1]!, q[2]!, q[3]!); }
    else { const y = floor(x, z) + 0.05, p = (u: number, v: number, h: number, m: number): number => green.corner(x + ux * u + uz * v, y + h, z + uz * u - ux * v, lerp3(c, c, 0, m * own), 0, 0, 0, 0, 0, 0, lamp), m = [p(-1, 0, 0.07, 0.8), p(-0.1, 0.42, 0.05, 1), p(-0.1, 0, 0, 0.85), p(-0.1, -0.42, 0.06, 1.05), p(1, 0, 0.09, 1)]; green.face(m[0]!, m[1]!, m[2]!); green.face(m[0]!, m[2]!, m[3]!); green.face(m[1]!, m[4]!, m[2]!); green.face(m[2]!, m[4]!, m[3]!); }
  } });
}
