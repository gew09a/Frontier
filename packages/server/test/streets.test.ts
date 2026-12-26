import { mulberry32 } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import { createStreets } from '../src/world/day/streets.ts';

/** The ways through a town (world/day/streets.ts), against a reckoning of its own. */
const HALF = 30, W = HALF * 2 + 1;
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;
/** Houses of all sizes, somewhere. */
function plot(seed: number): (x: number, z: number) => boolean {
  const rng = mulberry32(seed), shut = new Set<string>();
  for (let h = 0; h < 45; h++) { const x = Math.floor((rng() - 0.5) * 2 * HALF), z = Math.floor((rng() - 0.5) * 2 * HALF), w = 1 + Math.floor(rng() * 7), d = 1 + Math.floor(rng() * 7); for (let i = 0; i < w; i++) for (let k = 0; k < d; k++) shut.add(`${x + i},${z + k}`); }
  return (x, z) => !shut.has(`${x},${z}`);
}
/** Five for a step, seven for one across, by going over the whole town until nothing changes. */
function distances(free: (x: number, z: number) => boolean, gx: number, gz: number): Map<string, number> {
  const far = new Map([[`${gx},${gz}`, 0]]), ok = (x: number, z: number): boolean => Math.abs(x) <= HALF && Math.abs(z) <= HALF && free(x, z);
  for (let list = [[gx, gz]]; list.length > 0;) {
    const next: number[][] = [];
    for (const [x, z] of list as [number, number][]) for (const [dx, dz] of DIRS) {
      if (!ok(x + dx, z + dz) || (dx !== 0 && dz !== 0 && (!ok(x + dx, z) || !ok(x, z + dz)))) continue;
      const d = far.get(`${x},${z}`)! + (dx !== 0 && dz !== 0 ? 7 : 5), key = `${x + dx},${z + dz}`;
      if (d < (far.get(key) ?? Infinity)) { far.set(key, d); next.push([x + dx, z + dz]); }
    }
    list = next;
  }
  return far;
}

describe('the ways through a town', () => {
  it('are the shortest there are, from everywhere, and nobody is sent where there is none', () => {
    let most = 0;
    for (let seed = 1; seed <= 6; seed++) {
      const free = plot(seed), rng = mulberry32(seed * 31), s = createStreets(0, 0, HALF, free);
      for (let n = 0; n < 5; n++) {
        let gx = 0, gz = 0; do { gx = Math.floor((rng() - 0.5) * 2 * HALF); gz = Math.floor((rng() - 0.5) * 2 * HALF); } while (!free(gx, gz));
        const far = distances(free, gx, gz);
        // A slice at a time, as a town learns them, and between two others that are being worked out.
        s.study((gx + 3) % HALF, gz, 40);
        let slices = 0; while (!s.study(gx, gz, 60)) slices++;
        most = Math.max(most, slices);
        expect(s.knows(gx, gz)).toBe(true);
        expect(s.size(gx, gz)).toBe(far.size);
        for (let i = 0; i < 80; i++) {
          let x = Math.floor((rng() - 0.5) * 2 * HALF), z = Math.floor((rng() - 0.5) * 2 * HALF); if (!free(x, z)) continue;
          const want = far.get(`${x},${z}`);
          if (want === undefined) { expect(s.next(x, z, gx, gz)).toBeNull(); expect(s.exit(x, z, gx, gz, 0.5)).toBeNull(); continue; }
          let walked = 0;
          for (let steps = 0; (x !== gx || z !== gz) && steps < W * W; steps++) {
            const to = s.next(x, z, gx, gz)!, now = far.get(`${to.x},${to.z}`)!;
            // Two squares at once.
            expect(now).toBeLessThan(far.get(`${x},${z}`)!);
            walked += far.get(`${x},${z}`)! - now; x = to.x; z = to.z;
          }
          expect([x, z, walked]).toEqual([gx, gz, want]);
        }
      }
    }
    // Not all at once.
    expect(most).toBeGreaterThan(20);
  });

  it('help whoever stands where there is none to the next square that has one', () => {
    // A garden wall all round one square.
    const s = createStreets(0, 0, 12, (x, z) => Math.max(Math.abs(x - 4), Math.abs(z)) !== 1);
    expect(s.next(4, 0, -5, 0)).toBeNull();
    const out = s.exit(4, 0, -5, 0, 4)!;
    expect(Math.max(Math.abs(out.x - 4), Math.abs(out.z))).toBe(2);
    expect(s.next(out.x, out.z, -5, 0)).not.toBeNull();
    expect(s.exit(out.x, out.z, -5, 0, 4)).toBeNull();
  });
});
