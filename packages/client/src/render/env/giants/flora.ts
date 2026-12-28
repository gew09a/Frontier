import { giants } from '@frontier/shared';
import type { Steps } from '../../../steps.ts';
import type { Gap } from './crown.ts';
import { fern, stand } from './houses.ts';
import { blade } from './runner.ts';
import { cardOf, clamp01, dice, lerp3, mix, patches, smooth, tone, type Skin } from './skin.ts';

/**
 * What grows at her foot. Not strewn: bells stand in drifts along the way and where the sun comes down, leaves as large as a man in the corners between her roots, ferns on their backs; and
 * between the drifts there is grass as everywhere. All of it one skin, seen from both sides, one call.
 */
const VIOLET = tone('#8a4fe6'), LILAC = tone('#c79bff'), ROSE = tone('#f07ab8'), STEM = tone('#3f6b2e'), STEM_UP = tone('#7fa63f'), WHITE = tone('#f4efff');
export function* floraSteps(f: giants.Form, green: Skin, gaps: readonly Gap[], share: number, ground: (x: number, z: number) => number, light: (x: number, y: number, z: number) => number): Steps<void> {
  if (!f.runner || share <= 0) return; const { x: X, z: Z } = f.giant, way = [...giants.giantWays()].filter((p) => Math.hypot(p.x - X, p.z - Z) < 118), walls = giants.collidersOf(f).filter((c) => c.k === 'circle' && c.tag === 'giant' && c.r > 1.1), bells = cardOf('bells'), clover = cardOf('clover'), wild = cardOf('wildflower');
  const cells = new Map<number, { x: number; z: number; r: number }[]>(), key = (x: number, z: number): number => Math.floor((x - X) / 8 + 64) * 256 + Math.floor((z - Z) / 8 + 64); for (const p of way) { const l = cells.get(key(p.x, p.z)); if (l) l.push(p); else cells.set(key(p.x, p.z), [p]); }
  const toWay = (x: number, z: number): number => { let d = 14; for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) for (const p of cells.get(key(x + i * 8, z + k * 8)) ?? []) d = Math.min(d, Math.hypot(p.x - x, p.z - z) - p.r); return d; };
  const STEP = 1.25, N = Math.floor(98 / STEP); let n = 0;
  for (let i = -N; i <= N; i++) {
    for (let k = -N; k <= N; k++) {
      n++; const x = X + (i + dice(n * 1.3) - 0.5) * STEP, z = Z + (k + dice(n * 2.7) - 0.5) * STEP, out = Math.hypot(x - X, z - Z); if (out > 98) continue; if (giants.giantFloor(x, z) > -1e9) continue;
      const d = toWay(x, z); if (d < 0.25) continue; let wall = 9; for (const c of walls) { const e = Math.hypot(c.x - x, c.z - z) - (c as { r: number }).r; if (e < wall) wall = e; if (wall < 0.3) break; } if (wall < 0.3) continue;
      const y = ground(x, z), steep = Math.hypot(ground(x + 1, z) - y, ground(x, z + 1) - y); if (steep > 1.1) continue;
      let sun = 0; for (const g of gaps) sun = Math.max(sun, 1 - smooth(0.5, 1.25, Math.hypot(x - X - g.x, z - Z - g.z) / g.r));
      const near = 1 - smooth(2, 12, d), root = 1 - smooth(1, 5.5, wall), drift = patches(x * 0.085 + 3, z * 0.085), much = clamp01(near * 0.95 + sun * 0.9 + root * 0.45) * smooth(0.28, 0.44, drift + near * 0.20 + sun * 0.3), roll = dice(n * 5.1);
      if (roll > share) continue; const q = roll / share, own = 0.85 + 0.3 * dice(n * 7.7);
      if (q < much * 0.95) { const kind = patches(x * 0.05 + 40, z * 0.05), c = kind > 0.66 ? ROSE : dice(n * 9.1) > 0.7 ? LILAC : VIOLET, big = 0.75 + 0.6 * dice(n * 11.3); stand(green, bells, x, y - 0.06, z, 1.25 * big, 0.95 * big, dice(n * 13) * 3.1, lerp3(STEM, STEM, 0, own), lerp3(STEM_UP, STEM_UP, 0, own), c, light, 2, 0.05); }
      else if (dice(n * 15.7) < root * 0.26 + near * 0.04) { const m = 2 + Math.floor(dice(n * 17) * 3), violet = dice(n * 19) > 0.74; for (let j = 0; j < m; j++) { const a = (j / m) * 6.283 + dice(n * 21), high = mix(1.5, 2.9, dice(n * 23 + j)); blade(green, x + Math.sin(a) * 0.25, y - 0.15, z + Math.cos(a) * 0.25, a, high, high * 0.24, 0.7 + 0.9 * dice(n * 25 + j), n * 7 + j, light, 4, violet); } }
      else if (dice(n * 27.1) < 0.05 + root * 0.30 + near * 0.08) fern(green, x, y - 0.06, z, 0.8 + 0.9 * dice(n * 29), n, light);
      else if (sun > 0.4 && dice(n * 33) < 0.4) stand(green, wild, x, y - 0.05, z, 0.9, 0.8, dice(n * 35) * 3.1, STEM, STEM_UP, WHITE, light, 2, 0.06);
    }
    if (i % 6 === 0) yield (i + N) / (2 * N);
  }
  // And on the shelf, along its rim and round the houses, a few of each.
  const s = f.runner.shelf, huts = giants.hutsOf(f), desk = giants.tableSpot(f)!; for (let i = 0; i < 190 * share; i++) {
    const a = dice(i * 3.3) * 6.283, o = s.r * mix(0.72, 0.965, Math.sqrt(dice(i * 5.7))), x = s.x + Math.sin(a) * o, z = s.z + Math.cos(a) * o, top = giants.shelfTop(f, x, z); if (!(top > -1e9) || giants.runnerTop(f, x, z) > -1e9 || Math.abs(giants.between(a, s.view)) < 0.55 || Math.hypot(desk.x - x, desk.z - z) < 2.2 || huts.some((h) => Math.hypot(h.x - x, h.z - z) < h.r + 0.6)) continue; if (Math.hypot(x - X, z - Z) < giants.barkOut(f, Math.atan2(x - X, z - Z), top + 1) + 0.3) continue;
    if (dice(i * 7.1) < 0.62) stand(green, bells, x, top - 0.05, z, 1.0, 0.75, dice(i * 9) * 3.1, STEM, STEM_UP, dice(i * 11) > 0.6 ? LILAC : VIOLET, light, 2, 0.04); else fern(green, x, top - 0.05, z, 0.6 + 0.5 * dice(i * 13), i + 900, light);
  }
  for (let i = 0; i < 260 * share; i++) { const a = dice(i * 2.3 + 5) * 6.283, o = s.r * 0.95 * Math.sqrt(dice(i * 4.7)), x = s.x + Math.sin(a) * o, z = s.z + Math.cos(a) * o; if (patches(x * 0.31, z * 0.31) < 0.42 || huts.some((h) => Math.hypot(h.x - x, h.z - z) < h.r + 0.3) || Math.hypot(x - X, z - Z) < 41) continue; const big = 0.5 + 0.5 * dice(i * 6.1); stand(green, clover, x, giants.shelfTop(f, x, z) - 0.04, z, 0.9 * big, 0.42 * big, dice(i * 8.9) * 3.1, STEM, lerp3(STEM_UP, LILAC, dice(i * 12.7) > 0.8 ? 0.5 : 0), i % 9 === 0 ? WHITE : null, light, 2, 0.02); }
  // Leaves of hers that have come down, on the shelf, the road and in the hall: each as long as an arm, and no two lie alike.
  const r = f.runner; for (let i = 0; i < 780 * share; i++) {
    let x: number, z: number, y: number; if (i % 5 < 3) { const a = dice(i * 1.7) * 6.283, o = s.r * Math.sqrt(dice(i * 2.9)) * 0.95; x = s.x + Math.sin(a) * o; z = s.z + Math.cos(a) * o; y = giants.shelfTop(f, x, z); } else if (i % 5 === 3) { const a = mix(r.from + 0.1, r.to, dice(i * 1.9)), o = giants.runnerOut(r, a) + (dice(i * 2.3) - 0.5) * 9; x = X + Math.sin(a) * o; z = Z + Math.cos(a) * o; y = giants.runnerTop(f, x, z); } else { const a = dice(i * 1.1) * 6.283, o = 30 * Math.sqrt(dice(i * 2.1)); x = X + Math.sin(a) * o; z = Z + Math.cos(a) * o; y = ground(x, z); }
    if (!(y > -1e9) || huts.some((h) => Math.hypot(h.x - x, h.z - z) < h.r + 0.2)) continue; const c = FALLEN[Math.floor(dice(i * 3.1) * FALLEN.length)]!, a = dice(i * 4.3) * 6.283, L = 0.15 + 0.20 * dice(i * 5.9), ux = Math.sin(a), uz = Math.cos(a), curl = 0.03 + 0.07 * dice(i * 6.7), l = light(x, y + 0.3, z), p = (u: number, v: number, h: number, k: number): number => green.corner(x + ux * u * L + uz * v * L, y + 0.03 + h, z + uz * u * L - ux * v * L, lerp3(c, c, 0, k), 0, 0, 0, 0, 0, 0, l), m = [p(-1, 0, curl, 0.8), p(-0.1, 0.42, curl * 0.8, 1), p(-0.1, 0, 0, 0.85), p(-0.1, -0.42, curl * 0.8, 1.05), p(1, 0, curl * 1.4, 1)];
    green.face(m[0]!, m[1]!, m[2]!); green.face(m[0]!, m[2]!, m[3]!); green.face(m[1]!, m[4]!, m[2]!); green.face(m[2]!, m[4]!, m[3]!);
  }
  yield 1;
}
const FALLEN = ['#d9a441', '#c9782f', '#a9b84a', '#8aa53c', '#b5532f', '#e0c25a'].map(tone);
