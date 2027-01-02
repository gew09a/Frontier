import { describe, expect, it } from 'vitest';
import { readLand } from '../src/world/land.ts';

// Where the rivers of the coast run into the sea (scripts/worldgen/frontmouths.py). They used to run on for seventy metres, with a bed, banks and a round end out on the open water.
const land = readLand(new URL('../../shared/assets/frontline/', import.meta.url)), mouths = land.rivers.filter((r) => r.mouth === 'sea' && r.points.at(-1)!.open);

describe('the mouths of the coast', () => {
  it('are five, and every river that says it ends in the sea opens into it or into a river that does', () => {
    expect(mouths.map((r) => r.name).sort()).toEqual(['Camp Brook', 'Mill Stream', 'North Brook', 'Reed Brook', 'Saltmouth River']);
    for (const r of land.rivers) if (r.mouth === 'sea' && !mouths.includes(r)) { const e = r.points.at(-1)!; expect(land.rivers.some((o) => o !== r && o.points.some((p) => Math.hypot(p.x - e.x, p.z - e.z) < p.half + 14)), r.name).toBe(true); }
  });
  it('end at the shore, open, at the height of the sea and under water', () => {
    for (const r of mouths) { const e = r.points.at(-1)!, w = land.water(e.x, e.z); expect(e.open, r.name).toBe(1); expect(e.level, r.name).toBe(0); expect(w?.level, r.name).toBe(0); expect(w!.depth, r.name).toBeGreaterThan(0.3); }
  });
  it('have no bank round them out on the water: from the last point of the river one sees open sea', () => {
    for (const r of mouths) {
      const e = r.points.at(-1)!; let widest = 0, run = 0;
      for (let k = 0; k < 144; k++) { const a = ((k % 72) * Math.PI) / 36; let clear = true; for (let d = 4; d <= 110 && clear; d += 3) { const w = land.water(e.x + Math.sin(a) * d, e.z + Math.cos(a) * d); clear = w !== null && w.level === 0 && w.depth > 0.1; } run = clear ? run + 5 : 0; widest = Math.max(widest, run); }
      expect(widest, `${r.name}: degrees of open water`).toBeGreaterThan(70);
    }
  });
});
