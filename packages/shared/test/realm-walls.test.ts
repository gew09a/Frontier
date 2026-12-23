import { describe, expect, it } from 'vitest';
import { mulberry32 } from '../src/rng.ts';
import { beside, beyondBox, sizeOf, type Box, type Street } from '../src/realm/boxes.ts';
import type { Spot } from '../src/realm/ground.ts';
import { enclose, within } from '../src/realm/walls.ts';

/** A street that bends in the middle, houses on both sides of it, some on one side only, and a few in a back lane. */
function village(seed: number): { boxes: Box[]; streets: Street[]; middle: Spot } {
  const rng = mulberry32(seed), middle = { x: -2200, z: 1300 }, turn = rng() * 6, bend = 0.4 + rng() * 1.4, points: Spot[] = [], boxes: Box[] = [];
  for (let d = -70; d <= 70; d += 2) { const a = d < 0 ? turn + bend : turn, k = Math.abs(d) * (d < 0 ? -1 : 1); points.push({ x: middle.x + Math.sin(a) * k, z: middle.z + Math.cos(a) * k }); }
  for (let i = 14; i < points.length - 14; i += 5) for (const side of [-1, 1]) {
    const p = points[i]!, q = points[i + 1]!, l = Math.hypot(q.x - p.x, q.z - p.z), off = (9 + rng() * 2 + (rng() < 0.2 ? 11 : 0)) * side, x = p.x - ((q.z - p.z) / l) * off, z = p.z + ((q.x - p.x) / l) * off;
    if (Math.hypot(x - middle.x, z - middle.z) < 14 || rng() < 0.25 || (side > 0 && i > 45)) continue;
    boxes.push({ x, z, hx: 2.6 + rng() * 2, hz: 2.6 + rng() * 2, yaw: Math.atan2(p.x - x, p.z - z) });
  }
  return { boxes: boxes.filter((b, i) => !boxes.slice(0, i).some((o) => Math.hypot(o.x - b.x, o.z - b.z) < 11)), streets: [{ points, half: 2 }], middle };
}
const crosses = (a: Spot, b: Spot, c: Spot, d: Spot): boolean => { const s = (p: Spot, q: Spot, r: Spot): number => Math.sign((q.x - p.x) * (r.z - p.z) - (q.z - p.z) * (r.x - p.x)); return s(a, b, c) * s(a, b, d) < 0 && s(c, d, a) * s(c, d, b) < 0; };

describe('walls round a place', () => {
  const seeds = Array.from({ length: 24 }, (_, i) => i + 1);
  it('have every house inside, with a yard behind it, and never cross themselves', () => {
    for (const seed of seeds) {
      const v = village(seed), w = enclose('palisade', v.middle, v.boxes, v.streets, 8, mulberry32(seed)), n = w.line.length;
      for (const b of v.boxes) for (const [i, k] of [[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const) expect(within(w.line, beside(b, b.hx * i, b.hz * k)), `house in ${seed}`).toBe(true);
      for (let i = 0; i < n; i++) for (let k = i + 2; k < n; k++) if ((k + 1) % n !== i) expect(crosses(w.line[i]!, w.line[i + 1]!, w.line[k]!, w.line[(k + 1) % n]!), `${seed}: ${i} and ${k}`).toBe(false);
      for (const p of w.pieces) { const f = sizeOf(p.kind, p.s); for (const b of v.boxes) expect(beyondBox(b, p.x, p.z), `piece in a house of ${seed}`).toBeGreaterThan(Math.min(0.4, f.hz)); }
    }
  });
  it('are no rings: they have corners, straight runs and bays', () => {
    let bays = 0;
    for (const seed of seeds) {
      const v = village(seed), { line } = enclose('stone_wall', v.middle, v.boxes, v.streets, 8, mulberry32(seed)), n = line.length;
      let area = 0, round = 0, sharpest = 0;
      line.forEach((a, i) => { const b = line[(i + 1) % n]!, c = line[(i + 2) % n]!, t = (b.x - a.x) * (c.z - b.z) - (b.z - a.z) * (c.x - b.x); area += (a.x * b.z - b.x * a.z) / 2; round += Math.hypot(b.x - a.x, b.z - a.z); sharpest = Math.max(sharpest, Math.atan2(t, (b.x - a.x) * (c.x - b.x) + (b.z - a.z) * (c.z - b.z))); if (t < 0) bays++; });
      // A circle has 1, a slim ellipse 0.9.
      expect((4 * Math.PI * Math.abs(area)) / round ** 2, `${seed} is round`).toBeLessThan(0.88);
      expect(sharpest, `${seed} has no corner`).toBeGreaterThan(0.6);
    }
    expect(bays).toBeGreaterThan(seeds.length / 2);
  });
  it('open where the street goes through, square to it, and nowhere else', () => {
    for (const seed of seeds) {
      const v = village(seed), w = enclose('palisade', v.middle, v.boxes, v.streets, 8, mulberry32(seed)), way = v.streets[0]!.points;
      expect(w.gates.length, `gates of ${seed}`).toBeGreaterThan(0);
      for (const g of w.gates) {
        const i = way.reduce((m, p, k) => (Math.hypot(p.x - g.x, p.z - g.z) < Math.hypot(way[m]!.x - g.x, way[m]!.z - g.z) ? k : m), 0), a = way[Math.max(0, i - 1)]!, b = way[Math.min(way.length - 1, i + 1)]!, l = Math.hypot(b.x - a.x, b.z - a.z);
        expect(Math.abs(((b.x - a.x) * Math.sin(g.yaw) + (b.z - a.z) * Math.cos(g.yaw)) / l), `gate of ${seed}`).toBeGreaterThan(0.8);
        // It looks out into the country.
        expect(within(w.line, { x: g.x + Math.sin(g.yaw) * 3, z: g.z + Math.cos(g.yaw) * 3 })).toBe(false);
      }
      for (const p of w.pieces) if (p.kind === 'palisade') { const f = sizeOf(p.kind, p.s); for (const q of way) expect(beyondBox({ x: p.x, z: p.z, ...f, yaw: p.yaw }, q.x, q.z), `across the street of ${seed}`).toBeGreaterThan(0.4); }
    }
  });
});
