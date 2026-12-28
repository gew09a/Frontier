import { giants } from '@frontier/shared';
import { blade, hang } from './runner.ts';
import { clamp01, dice, layerOf, lerp3, mix, patches, smooth, tone, type Skin } from './skin.ts';

/** The root that winds down the rock towards her: a smaller root across for every step, worn hollow in the middle, one along each side as thick as a man, and leaves behind it. */
const TREAD = tone('#a3906f'), NOSE = tone('#c4ac84'), RISER = tone('#4a3d30'), MOSS = tone('#6f8f3e'), ROOT = tone('#8d7b62'), ROOT_DEEP = tone('#43382f'), PALE = tone('#b7a48c');
const TAU = Math.PI * 2, WIDE = 2.2;
type Light = (x: number, y: number, z: number) => number;
interface Side { x: number; y: number; z: number; /** Outwards. */ ox: number; oz: number; s: number }

/** Along one side of it, a hand's breadth beyond where one walks: round the outside of a turn in a bow, and on the inside cut short. */
function sideOf(q: giants.Stair, side: number, step: number): Side[] {
  const p = q.p, out: Side[] = [], runs = p.slice(1).map((b, i) => { const a = p[i]!, l = Math.hypot(b.x - a.x, b.z - a.z); return { a, b, l, ux: (b.x - a.x) / l, uz: (b.z - a.z) / l }; });
  const free = (x: number, z: number, but: number): boolean => runs.every((r, i) => { if (i === but) return true; const s = Math.min(r.l, Math.max(0, (x - r.a.x) * r.ux + (z - r.a.z) * r.uz)); return Math.hypot(x - r.a.x - r.ux * s, z - r.a.z - r.uz * s) > WIDE - 0.02; });
  const put = (x: number, y: number, z: number, ox: number, oz: number): void => { const l = out[out.length - 1]; out.push({ x, y, z, ox, oz, s: l ? l.s + Math.hypot(x - l.x, z - l.z) : 0 }); };
  runs.forEach((r, i) => {
    const ox = r.uz * side, oz = -r.ux * side, n = Math.max(1, Math.round(r.l / step));
    for (let k = 0; k <= n; k++) { const s = (r.l * k) / n, x = r.a.x + r.ux * s + ox * WIDE, z = r.a.z + r.uz * s + oz * WIDE; if (free(x, z, i)) put(x, giants.stairHigh(r.a, r.b, s, r.l), z, ox, oz); }
    const nx = runs[i + 1]; if (!nx) return; const turn = r.ux * nx.uz - r.uz * nx.ux; if (turn * side > -0.15) return;
    // Outside of the turn.
    const mx = ox + nx.uz * side, mz = oz - nx.ux * side, l = Math.hypot(mx, mz) || 1; put(r.b.x + (mx / l) * WIDE, r.b.y, r.b.z + (mz / l) * WIDE, mx / l, mz / l);
  });
  return out;
}

export function stairs(f: giants.Form, skin: Skin, boards: Skin, green: Skin, fine: boolean, ground: (x: number, z: number) => number, light: Light): void {
  const bark = layerOf('bark'); let k = 0;
  for (const q of giants.stairsOf(f)) {
    const across = fine ? [-2.15, -1.5, -0.75, 0, 0.75, 1.5, 2.15] : [-2.15, 0, 2.15];
    for (let r = 1; r < q.p.length; r++) {
      const a = q.p[r - 1]!, b = q.p[r]!, long = Math.hypot(b.x - a.x, b.z - a.z), ux = (b.x - a.x) / long, uz = (b.z - a.z) / long, flat = Math.min(1.1, long * 0.2), drop = a.y - b.y, n = Math.max(1, Math.round(Math.abs(drop) / (fine ? 0.4 : 0.8))), high = drop / n, edge = (i: number): number => (i < 0 ? -0.1 : i >= n ? long + 0.1 : flat + ((long - 2 * flat) * (i + 0.5)) / n), rows: number[][] = [];
      // Every step: back of the tread, its edge, over the edge, and down to the next.
      for (let i = 0; i <= n; i++) {
        const y = a.y - high * i + 0.02, s0 = edge(i - 1) + 0.03, s1 = edge(i), last = i === n; k++;
        for (const [t, s, d, c, m] of (last ? [[0, s0, 0, TREAD, 0.85], [1, s1, 0, TREAD, 1]] : fine ? [[0, s0, 0, TREAD, 0.8], [1, s1 - 0.10, 0.025, TREAD, 1], [1, s1 + 0.03, -0.05, NOSE, 1], [1, s1, -0.55 * high, RISER, 0.9], [1, s1 + 0.02, -high - 0.02, RISER, 0.6]] : [[0, s0, 0, TREAD, 0.9], [1, s1, 0, NOSE, 1], [1, s1 + 0.02, -high, RISER, 0.7]]) as [number, number, number, typeof TREAD, number][]) {
          const row: number[] = [], v = s - d * 1.0 + i * high;
          for (const e of across) {
            const bend = t && !last ? 0.16 * (dice(k * 3.1) - 0.5) * (e / 2) + 0.09 * Math.sin(e * 1.7 + k * 2.4) : 0, x = a.x + ux * (s + bend) + uz * e, z = a.z + uz * (s + bend) - ux * e, worn = 1 - smooth(0.4, 1.7, Math.abs(e + 0.3 * Math.sin(k))), mossy = clamp01(patches(e * 0.9 + k, i * 0.5) * 1.3 - worn);
            row.push(boards.corner(x, y + d - 0.05 * worn + 0.05 * (1 - worn), z, lerp3(lerp3(c, NOSE, worn * (c === RISER ? 0.1 : 0.55)), MOSS, mossy * 0.8, m * (0.9 + 0.2 * dice(k * 7))), e * 0.7, v * 0.7, v / 2.6 + k * 0.37, e / 7 + k * 0.21, 0.35, bark, light(x, y, z)));
          }
          rows.push(row);
        }
      }
      for (let j = 1; j < rows.length; j++) for (let i = 1; i < across.length; i++) boards.square(rows[j - 1]![i - 1]!, rows[j]![i - 1]!, rows[j]![i]!, rows[j - 1]![i]!);
      // Where it turns, a round place to stand on.
      if (r < q.p.length - 1) { const N = fine ? 14 : 8, mid = boards.corner(b.x, b.y + 0.02, b.z, NOSE, 0, 0, 0, 0, 0.3, bark, light(b.x, b.y, b.z)), ring = Array.from({ length: N }, (_, i) => { const w = (i / N) * TAU, x = b.x + Math.sin(w) * WIDE, z = b.z + Math.cos(w) * WIDE; return boards.corner(x, b.y + 0.05, z, lerp3(TREAD, MOSS, 0.7 * patches(i * 0.8, k)), Math.sin(w) * 1.5, Math.cos(w) * 1.5, Math.sin(w) * 0.7, Math.cos(w) * 0.24, 0.3, bark, light(x, b.y, z)); }); for (let i = 0; i < N; i++) boards.face(mid, ring[i]!, ring[(i + 1) % N]!); }
    }
    for (const side of [1, -1]) {
      const line = sideOf(q, side, fine ? 0.95 : 3.6), all = line[line.length - 1]!.s, N = fine ? 7 : 4, ring: number[][] = [], foot: number[][] = [], seed = side * 1.7;
      line.forEach((l, j) => {
        const p = line[Math.max(0, j - 1)]!, o = line[Math.min(line.length - 1, j + 1)]!, tl = Math.hypot(o.x - p.x, o.z - p.z) || 1; let nx = (o.z - p.z) / tl, nz = -(o.x - p.x) / tl; if (nx * l.ox + nz * l.oz < 0) { nx = -nx; nz = -nz; }
        const end = Math.min(1, l.s / 2.6, (all - l.s) / 2.6), wave = 0.16 + 0.16 * Math.sin(l.s * 0.62 + seed), x = l.x + nx * wave, z = l.z + nz * wave, g = ground(x, z), r = (0.16 + 0.36 * end) * (0.9 + 0.22 * Math.sin(l.s * 0.9 + seed * 2)), y = Math.max(mix(g - 0.25, l.y + 0.22 + 0.10 * Math.sin(l.s * 0.8 + seed), smooth(0, 1, end)), g + r * (end * 0.9 - 0.8)), row: number[] = [];
        for (let i = 0; i <= N; i++) { const w = ((i % N) / N) * TAU, up = Math.cos(w), rib = 0.9 + 0.13 * Math.abs(Math.sin(w * 2 + l.s * 0.5)), px = x + nx * side * Math.sin(w) * r * rib, pz = z + nz * side * Math.sin(w) * r * rib, moss = clamp01(smooth(0.1, 0.9, up) * (0.25 + patches(l.s * 0.7, seed))); row.push(skin.corner(px, y + up * r * rib, pz, lerp3(lerp3(PALE, ROOT, 0.45 - 0.45 * up), MOSS, moss * 0.75, mix(0.75, 1.15, clamp01(up * 0.5 + 0.5))), i * 0.6, l.s * 0.6, (i / N) * 0.5, l.s / 9, 0.3, bark, light(px, y, pz))); }
        skin.seam(row[0]!, row[N]!); ring.push(row);
        // What is open under it, a curtain of roots closes.
        const ix = x - nx * 0.12, iz = z - nz * 0.12, low = Math.min(g, ground(ix, iz)) - 0.6, under = Math.min(low, y - 0.1), lit = light(x, y - 1.5, z); foot.push([skin.corner(ix, y, iz, lerp3(ROOT_DEEP, ROOT, 0.2), 0, l.s * 0.6, l.s / 3, 0, 0.6, bark, lit), skin.corner(ix, under, iz, lerp3(ROOT_DEEP, ROOT, 0.1, 0.6), y - under, l.s * 0.6, l.s / 3, (y - under) / 9, 0.6, bark, lit * 0.5)]);
        if (fine && y - g > 0.9) for (let h = 0; h < 2; h++) { const d = dice(j * 7 + h + seed) * 0.8, out = 0.22 + 0.2 * h, hx = x + nz * d + nx * out, hz = z - nx * d + nz * out; hang(skin, hx, y - 0.45, hz, y - 0.45 - ground(hx, hz) + 0.3, 0.14 + 0.26 * dice(j * 3 + h + seed) ** 1.5, j * 5 + h + (side > 0 ? 0 : 400), light, 3); }
        // Leaves on the outside, so that one sees from afar which way it goes.
        if (end > 0.4) for (let h = 0; h < (fine ? 4 : 2); h++) { const m = j * 9 + h * 3 + (side > 0 ? 0 : 700), d = (dice(m) - 0.5) * (fine ? 1 : 3), e = 0.35 + 0.5 * dice(m * 3), lx = x + nx * e + nz * d, lz = z + nz * e - nx * d; if (dice(m * 5) > 0.3) blade(green, lx, Math.max(ground(lx, lz) - 0.1, y - 0.6), lz, Math.atan2(nx, nz) + (dice(m * 7) - 0.5) * 1.6, 0.9 + 1.0 * dice(m * 11), (0.17 + 0.13 * dice(m * 13)) * (fine ? 1 : 1.6), 0.5 + 0.9 * dice(m * 17), m, light, fine ? 3 : 2, dice(m * 19) > 0.95); }
      });
      for (let j = 1; j < ring.length; j++) { for (let i = 0; i < N; i++) skin.square(ring[j - 1]![i]!, ring[j - 1]![i + 1]!, ring[j]![i + 1]!, ring[j]![i]!); const p = foot[j - 1]!, o = foot[j]!; if (side > 0) skin.square(p[0]!, o[0]!, o[1]!, p[1]!); else skin.square(p[0]!, p[1]!, o[1]!, o[0]!); }
    }
  }
}
