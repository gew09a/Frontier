import { giants } from '@frontier/shared';
import type { Steps } from '../../../steps.ts';
import { clamp01, dice, layerOf, lerp3, mix, patches, smooth, tone, type Skin, type Tone } from './skin.ts';

/**
 * Legs, trunk and limbs: every strand of a giant as a skin round its line. What makes it bark is shape and no picture: broad ribs that run along the strand, wander, fork
 * and close again, with grooves between them as deep as a man is high; and between two strands a fold one could hide a house in. Darkness lies where light would not get to.
 */
const TAU = Math.PI * 2;
/** How finely it is made: near by, from the road, and for machines that see 150 m. */
export interface Grade { /** Corners round a strand at its foot, in the trunk, and as a limb. */ round: readonly [number, number, number]; /** Metres from ring to ring there. */ step: readonly [number, number, number]; ribs: number; /** Younger roots that run over the old ones. */ braids: boolean }
export const GRADES: Readonly<Record<'near' | 'far' | 'plain', Grade>> = {
  near: { round: [46, 34, 13], step: [2.3, 4.6, 8], ribs: 1, braids: true }, far: { round: [14, 12, 6], step: [6, 14, 18], ribs: 0.55, braids: false }, plain: { round: [12, 10, 5], step: [6, 14, 24], ribs: 0.55, braids: false },
};
const RIDGE = tone('#b3a596'), BODY = tone('#85776c'), DEEP = tone('#3d3540'), MOSS = tone('#6f9436'), MOSS_DARK = tone('#3f6a2c'), PALE = tone('#c3c6ae'), WET = tone('#5b5560');

export interface Ring { x: number; y: number; z: number; r: number; /** Metres from the first. */ s: number; /** Which knot it is, as a share. */ t: number; tx: number; ty: number; tz: number; /** Towards what is its front: out of the trunk, and carried along from there. */ ox: number; oy: number; oz: number; bx: number; by: number; bz: number }
/** A strand in rings, so many metres apart, with a front that never jumps. */
export function ringsOf(f: giants.Form, st: giants.Strand, from: number, to: number, step: number): Ring[] {
  const p: giants.Knot = { x: 0, y: 0, z: 0, r: 0 }, fine: { x: number; y: number; z: number; r: number; t: number; s: number }[] = []; let s = 0;
  for (let t = from; ; t = Math.min(to, t + 0.06)) { giants.along(st, t, p); const l = fine[fine.length - 1]; if (l) s += Math.hypot(p.x - l.x, p.y - l.y, p.z - l.z); fine.push({ x: p.x, y: p.y, z: p.z, r: p.r, t, s }); if (t >= to) break; }
  const n = Math.max(2, Math.round(s / step)), out: Ring[] = []; let i = 0;
  for (let k = 0; k <= n; k++) { const want = (s * k) / n; while (i < fine.length - 2 && fine[i + 1]!.s < want) i++; const a = fine[i]!, b = fine[i + 1]!, m = clamp01((want - a.s) / (b.s - a.s || 1)); out.push({ x: mix(a.x, b.x, m), y: mix(a.y, b.y, m), z: mix(a.z, b.z, m), r: mix(a.r, b.r, m), t: mix(a.t, b.t, m), s: want, tx: 0, ty: 0, tz: 0, ox: 0, oy: 0, oz: 0, bx: 0, by: 0, bz: 0 }); }
  for (let k = 0; k <= n; k++) { const a = out[Math.max(0, k - 1)]!, b = out[Math.min(n, k + 1)]!, q = out[k]!, l = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) || 1; q.tx = (b.x - a.x) / l; q.ty = (b.y - a.y) / l; q.tz = (b.z - a.z) / l; }
  // The front is known where the strand stands upright, and carried from there both ways.
  let up = 0; for (let k = 0; k <= n; k++) if (Math.abs(out[k]!.ty) > Math.abs(out[up]!.ty)) up = k;
  const square = (q: Ring, x: number, y: number, z: number): void => { const d = x * q.tx + y * q.ty + z * q.tz; x -= d * q.tx; y -= d * q.ty; z -= d * q.tz; const l = Math.hypot(x, y, z) || 1; q.ox = x / l; q.oy = y / l; q.oz = z / l; q.bx = q.ty * q.oz - q.tz * q.oy; q.by = q.tz * q.ox - q.tx * q.oz; q.bz = q.tx * q.oy - q.ty * q.ox; };
  { const q = out[up]!; square(q, q.x - f.giant.x, 0, q.z - f.giant.z); }
  for (let k = up + 1; k <= n; k++) { const o = out[k - 1]!; square(out[k]!, o.ox, o.oy, o.oz); } for (let k = up - 1; k >= 0; k--) { const o = out[k + 1]!; square(out[k]!, o.ox, o.oy, o.oz); }
  return out;
}

/** The back of a rib is broad and its groove narrow: 0 in the groove, 1 on the back. */
const rib = (t: number): number => { const q = Math.abs(2 * (t - Math.floor(t)) - 1); return 1 - q * q * q; };
interface Mid { x: number; z: number; r: number }
/** Where every strand is at a height, for whoever wants to know whether something of one lies inside another. */
function crossings(f: giants.Form): (y: number) => readonly (Mid | null)[] {
  const STEP = 3, known = new Map<number, (Mid | null)[]>(), lines = f.strands.map((s) => ringsOf(f, s, Math.max(0, s.closes - 3), s.leaves + 1, 2.5));
  return (y) => { const k = Math.round(y / STEP); let l = known.get(k); if (!l) known.set(k, (l = lines.map((q) => { for (let i = 1; i < q.length; i++) { const a = q[i - 1]!, b = q[i]!; if ((a.y - k * STEP) * (b.y - k * STEP) <= 0) { const m = clamp01((k * STEP - a.y) / (b.y - a.y || 1)); return { x: mix(a.x, b.x, m), z: mix(a.z, b.z, m), r: mix(a.r, b.r, m) }; } } return null; }))); return l; };
}

export function* trunkSteps(f: giants.Form, skin: Skin, g: Grade, ground: (x: number, z: number) => number, light: (x: number, y: number, z: number) => number): Steps<void> {
  const layer = layerOf('bark'), at = crossings(f), { x: X, z: Z, high } = f.giant, k0 = f.giant.thick / 57;
  let n = 0;
  for (const st of f.strands) {
    const id = ++n, whole = ringsOf(f, st, 0, st.knots.length - 1, 3), length = whole[whole.length - 1]!.s, sAt = (t: number): number => { let i = 1; while (i < whole.length - 1 && whole[i]!.t < t) i++; const a = whole[i - 1]!, b = whole[i]!; return mix(a.s, b.s, clamp01((t - a.t) / (b.t - a.t || 1))); };
    const middle = st.closes + 0.45, parts: readonly (readonly [number, number, 0 | 1 | 2])[] = [[0, middle, 0], [middle, st.leaves + 0.6, 1], [st.leaves + 0.6, st.knots.length - 1, 2]], warm = 0.93 + dice(id * 3.1) * 0.14, green = dice(id * 7.7);
    for (const [from, to, part] of parts) {
      const rings = ringsOf(f, st, from, to, g.step[part]), round = g.round[part], s0 = sAt(from), rows: number[][] = [], inside: boolean[][] = [], ribs = part === 2 ? 4 : 8;
      for (const q of rings) {
        const s = s0 + q.s, row: number[] = [], hid: boolean[] = [], others = part < 2 || q.t < st.leaves + 1 ? at(q.y) : [], thin = Math.min(1, q.r / (6 * k0)), lobes = 0.075 * q.r, deep = Math.min(2.1, 0.19 * q.r) * g.ribs, above = q.y - f.y;
        for (let i = 0; i <= round; i++) {
          const a = (i % round) / round, w = a * TAU, wander = 0.055 * Math.sin(s * 0.052 + id * 2.1 + w) + 0.03 * Math.sin(s * 0.131 + id * 5.3 - w * 2), one = rib(a * ribs + (wander * ribs) + id * 0.37), two = rib(a * (ribs + 5) - wander * 6 + s * 0.021 + id * 0.71), h = Math.min(one, 0.32 + 0.68 * two);
          const lobe = Math.sin(w * 2 + id + s * 0.018) + 0.6 * Math.sin(w * 3 - id * 2 - s * 0.027), r = q.r + lobes * lobe * 0.7 + deep * (h - 0.72), c = Math.cos(w), d = Math.sin(w), nx = q.ox * c + q.bx * d, ny = q.oy * c + q.by * d, nz = q.oz * c + q.bz * d, x = q.x + nx * r, y = q.y + ny * r, z = q.z + nz * r;
          // In the fold between two strands it is dark, and what lies inside another one is not there at all.
          let fold = 1, within = false;
          for (let o = 0; o < others.length; o++) { const m = others[o]; if (!m || o === id - 1) continue; const e = Math.hypot(x - m.x, z - m.z) - m.r; if (e < -1.7) within = true; fold = Math.min(fold, smooth(-1.6, 3.4, e)); }
          const out = Math.hypot(x - X, z - Z), hall = above < 62 && out < 27 * k0 && nx * (x - X) + nz * (z - Z) < 0 ? mix(0.55, 1, smooth(18, 27, out / k0)) : 1; if (above > 47 && out < 11 * k0) within = true;
          const over = y - ground(x, z), foot = part === 0 ? 1 - smooth(1, 15, over) : 0, wetness = patches(w * 1.4 + id * 9, s * 0.045), moss = clamp01((smooth(0.1, 0.75, ny) * (1 - smooth(70, 190, above)) + foot * 0.75 + smooth(0.58, 0.8, wetness) * 0.55 * (1 - smooth(60, 160, above))) * (0.55 + 0.9 * patches(x * 0.21 + z * 0.07, y * 0.12 + z * 0.17)) * (0.6 + 0.6 * green) * mix(0.45, 1, h));
          let c3: Tone = lerp3(lerp3(DEEP, BODY, smooth(0.05, 0.62, h)), RIDGE, smooth(0.6, 1, h) * 0.8); if (wetness < 0.3) c3 = lerp3(c3, WET, (0.3 - wetness) * 1.8); if (wetness > 0.74) c3 = lerp3(c3, PALE, (wetness - 0.74) * 1.5 * h);
          c3 = lerp3(c3, lerp3(MOSS_DARK, MOSS, h), moss * 0.86, warm * mix(0.40, 1, fold) * hall * mix(1, 0.86, foot) * mix(0.62, 1, smooth(-0.1, 0.55, h)) * mix(1, 0.8, smooth(high * 0.5, high * 0.9, above)));
          row.push(skin.corner(x, y, z, c3, a * (part === 2 ? 12 : 27), s * 0.5, a * (part === 2 ? 3 : 6), s / 19, thin * (1 - moss * 0.45), layer, above < 170 && fold > 0.2 ? light(x, y, z) * 0.9 : 0)); hid.push(within);
        }
        rows.push(row); inside.push(hid);
      }
      for (let j = 1; j < rows.length; j++) for (let i = 0; i < round; i++) { if (inside[j - 1]![i] && inside[j - 1]![i + 1] && inside[j]![i] && inside[j]![i + 1]) continue; skin.square(rows[j - 1]![i]!, rows[j - 1]![i + 1]!, rows[j]![i + 1]!, rows[j]![i]!); }
      yield (id - 1) / f.strands.length;
    }
    if (g.braids) yield* braids(f, st, id, length, skin, ground);
  }
  if (g.braids) { vault(f, skin); yield 1; }
}

/** Younger roots that came down over the old ones, thick as a house is high, and grew into them. */
function* braids(f: giants.Form, st: giants.Strand, id: number, _length: number, skin: Skin, ground: (x: number, z: number) => number): Steps<void> {
  const layer = layerOf('bark'), top = Math.min(st.leaves, st.closes + 4);
  for (let b = 0; b < 3; b++) {
    const from = b === 2 ? st.closes - 1.2 : 1.2 + dice(id * 5 + b) * 1.2, to = b === 1 ? st.closes + 1.4 + dice(id + b * 3) * 1.4 : top + 0.4, rings = ringsOf(f, st, from, Math.min(st.knots.length - 1.01, to), 3.1), thick = 0.10 + 0.06 * dice(id * 2.3 + b * 4.1), a0 = (dice(id * 11 + b * 3) - 0.5) * 2.1, a1 = (dice(id * 13 + b * 5) - 0.5) * 2.6, rows: number[][] = [], N = 9;
    rings.forEach((q, j) => {
      const m = j / (rings.length - 1), w = mix(a0, a1, m) + 0.22 * Math.sin(q.s * 0.09 + id * 3 + b), c = Math.cos(w), d = Math.sin(w), nx = q.ox * c + q.bx * d, ny = q.oy * c + q.by * d, nz = q.oz * c + q.bz * d, r = Math.min(1.7, q.r * thick) * Math.min(1, 0.2 + 5 * m, 0.12 + 4 * (1 - m)) * (1 + 0.16 * Math.sin(q.s * 0.35 + b)), sx = q.ty * nz - q.tz * ny, sy = q.tz * nx - q.tx * nz, sz = q.tx * ny - q.ty * nx, row: number[] = [];
      for (let i = 0; i <= N; i++) { const v = (i % N) / N * TAU, e = Math.cos(v), k = Math.sin(v), lift = q.r * 1.0 + r * 0.25, px = q.x + nx * (lift + e * r) + sx * k * r, py = q.y + ny * (lift + e * r) + sy * k * r, pz = q.z + nz * (lift + e * r) + sz * k * r, up = ny * e + sy * k, moss = clamp01(smooth(0, 0.7, up) * 0.8 + 0.5 * patches(q.s * 0.2, id + b) * (1 - smooth(40, 120, py - f.y))), shade = mix(0.45, 1, smooth(-0.5, 0.35, e)); void ground; row.push(skin.corner(px, py, pz, lerp3(lerp3(BODY, RIDGE, 0.35 + 0.4 * e), lerp3(MOSS_DARK, MOSS, 0.6), moss * 0.8, shade), (i / N) * 4.5, q.s * 0.5, (i / N) * 1, q.s / 12, 0.5, layer)); }
      rows.push(row);
    });
    for (let j = 1; j < rows.length; j++) for (let i = 0; i < N; i++) skin.square(rows[j - 1]![i]!, rows[j - 1]![i + 1]!, rows[j]![i + 1]!, rows[j]![i]!);
  }
  yield 0;
}

/** What one sees over oneself in the hall between her legs: roots that meet, and dark. */
function vault(f: giants.Form, skin: Skin): void {
  const layer = layerOf('bark'), { x: X, z: Z, thick } = f.giant, R = 21 * (thick / 57), rows: number[][] = [], A = 40, B = 7;
  for (let j = 0; j <= B; j++) { const row: number[] = [], m = j / B; for (let i = 0; i <= A; i++) { const a = ((i % A) / A) * TAU, h = rib(a / TAU * 11 + m * 0.7), r = R * m, y = f.y + 53 - 9 * m * m - 2.4 * h * smooth(0.05, 0.4, m); row.push(skin.corner(X + Math.sin(a) * r, y, Z + Math.cos(a) * r, lerp3(DEEP, BODY, h * 0.7, 0.42), (i / A) * 27, r * 0.5, (i / A) * 6, r / 19, 0.8, layer)); } rows.push(row); }
  for (let j = 1; j <= B; j++) for (let i = 0; i < A; i++) skin.square(rows[j - 1]![i]!, rows[j - 1]![i + 1]!, rows[j]![i + 1]!, rows[j]![i]!);
}
