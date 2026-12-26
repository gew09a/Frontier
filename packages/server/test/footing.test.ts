import { BRIARVALE, CONTINENT, SANDBOX, SWIM_DEPTH, contRoadDistance, createCollisionWorld, getsUp, insideHouse, isWall, mulberry32, planOf, regionAt, resolveCollisions, valeRoadDistance, walkOver, waystoneAt, waystoneSites, type CollisionWorld, type RegionId } from '@frontier/shared';
import { beforeAll, describe, expect, it } from 'vitest';
import { sureGround } from '../src/sim/footing.ts';
import { createZone, type Zone } from '../src/sim/zone.ts';
import { createWorld, spawnCharacter, type World } from '../src/sim/world.ts';
import type { LoadedCharacter } from '../src/db/state.ts';
import { createPlayer } from '../src/sim/entities.ts';
import { captureState } from '../src/db/state.ts';
import { installRealLand } from '../src/world/land.ts';

/** Characters are saved with a place, and the land is worked over between two versions. Whoever logs in again can walk away from where he stands. */

let world: World;
beforeAll(() => { installRealLand(); world = createWorld([SANDBOX, BRIARVALE, CONTINENT], 3, 0, { start: 'briarvale' }); }, 300_000);
const zone = (id: string): Zone => world.zones.get(id)!;
const swims = (w: CollisionWorld, x: number, z: number): boolean => { const q = w.water?.(x, z); return q != null && q.level - SWIM_DEPTH > w.height(x, z); };
const lava = (w: CollisionWorld, x: number, z: number): boolean => { const q = w.water?.(x, z); return q != null && q.kind === 'lava' && q.depth > 0.2; };

/** Worked out by other means than the search itself: walks on a grid from there, and looks whether a road or 60 m of distance comes under his feet. */
function getsAway(w: CollisionWorld, road: (x: number, z: number) => number, x: number, z: number): boolean {
  // Deep water carries, and there the walls end.
  const feet: CollisionWorld = { ...w, height: (px, pz) => (swims(w, px, pz) ? w.water!(px, pz)!.level - SWIM_DEPTH : w.height(px, pz)) };
  const R = 90, free = (px: number, pz: number): boolean => { if (lava(w, px, pz)) return false; const p = resolveCollisions(w, px, pz, 0.4); return Math.hypot(p.x - px, p.z - pz) < 0.8; };
  // A way a coarse grid steps over is still a way: each finer one gets its turn.
  for (const cell of [1.5, 1, 0.75]) {
    const g = { minX: x - R, minZ: z - R, maxX: x + R, maxZ: z + R, cell, world: feet, free }, walk = walkOver(g, [{ x, z }]);
    for (let i = 0; i < walk.out.length; i++) { if (!walk.out[i]) continue; const px = g.minX + ((i % walk.cols) + 0.5) * g.cell, pz = g.minZ + (Math.floor(i / walk.cols) + 0.5) * g.cell; if (road(px, pz) < 1 || Math.hypot(px - x, pz - z) > 60) return true; }
  }
  return false;
}
const holds = (w: CollisionWorld, x: number, z: number): boolean => { const p = resolveCollisions(w, x, z, 0.45); return Math.hypot(p.x - x, p.z - z) < 0.1 && !isWall(w, x, z) && !swims(w, x, z) && !lava(w, x, z); };

describe('a saved place', () => {
  it('on a wall, in a river, in lava or in something solid: the nearest ground one gets away from, in every country', () => {
    const rng = mulberry32(11), seen: Record<string, number> = {}, bad: string[] = [];
    for (const id of ['briarvale', 'continent'] as const) {
      const z0 = zone(id), w = z0.collision, b = w.bounds, road = id === 'briarvale' ? valeRoadDistance : contRoadDistance, vale = id === 'briarvale';
      for (let n = 0, found = 0; n < 60_000 && found < (vale ? 40 : 110); n++) {
        const x = b.minX + rng() * (b.maxX - b.minX), z = b.minZ + rng() * (b.maxZ - b.minZ);
        if (!vale && (!regionAt(x, z) || contRoadDistance(x, z) > 250)) continue;
        const kind = lava(w, x, z) ? 'lava' : swims(w, x, z) ? 'water' : isWall(w, x, z) ? 'wall' : null;
        if (!kind || (seen[`${id} ${kind}`] ?? 0) >= 45) continue;
        found++; seen[`${id} ${kind}`] = (seen[`${id} ${kind}`] ?? 0) + 1;
        const at = sureGround(z0, x, z);
        // Far out on the water he swims, as he did.
        if (at && at.x === x && at.z === z && kind === 'water') continue;
        if (!at || !holds(w, at.x, at.z) || !getsAway(w, road, at.x, at.z)) bad.push(`${id} ${kind} ${x.toFixed(1)},${z.toFixed(1)} -> ${at ? `${at.x.toFixed(1)},${at.z.toFixed(1)}` : 'nowhere'}`);
      }
    }
    expect(bad).toEqual([]);
    expect(Object.keys(seen)).toEqual(expect.arrayContaining(['briarvale wall', 'briarvale water', 'continent wall', 'continent water']));
  }, 300_000);

  it('where nothing is wrong stays what it is: at the stones, in the streets, in the woods, in the houses', () => {
    const rng = mulberry32(12), z0 = zone('continent'), w = z0.collision, moved: string[] = [];
    let n = 0, indoors = 0;
    const look = (what: string, x: number, z: number): void => { const p = { ...resolveCollisions(w, x, z, 0.5) }; if (Math.hypot(p.x - x, p.z - z) > 1 || !holds(w, p.x, p.z)) return; n++; if (insideHouse(p.x, p.z)) indoors++; const at = sureGround(z0, p.x, p.z); if (!at || Math.hypot(at.x - p.x, at.z - p.z) > 0.05) moved.push(`${what} ${p.x.toFixed(1)},${p.z.toFixed(1)} -> ${at ? `${at.x.toFixed(1)},${at.z.toFixed(1)}` : 'nowhere'}`); };
    for (const s of waystoneSites()) { const at = waystoneAt(s); for (let i = 0; i < 6; i++) look(s.id, at.x + (rng() - 0.5) * 90, at.z + (rng() - 0.5) * 90); }
    expect(n).toBeGreaterThan(150);
    expect(indoors).toBeGreaterThan(3);
    // One in a hundred may stand in a corner so narrow that the grid finds no way out of it.
    expect(moved.length, moved.join('\n')).toBeLessThan(n / 50);
  }, 300_000);

  it('at the bottom of a pit or a long crack: up on the rim; in the middle of a great one: nowhere near', () => {
    // A meadow with a hole of ten metres across, and a crack 300 m long and eight wide that is closed at both ends.
    // Far from every road there is.
    const S = 5000, height = (x0: number, z0: number): number => { const x = x0 - S, z = z0 - S, pit = Math.hypot(x - 100, z) - 5, crack = Math.max(Math.abs(x + 100) - 4, Math.abs(z) - 150), wide = Math.hypot(x, z - 700) - 90, d = Math.min(pit, crack, wide); return d < 0 ? -12 : d < 2 ? -12 + 6 * d : 0; };
    const w = createCollisionWorld({ minX: S - 900, maxX: S + 900, minZ: S - 900, maxZ: S + 900 }, [], height, 1.2, undefined, { cliff: 0.84 });
    const flat = { ...createZone(BRIARVALE, mulberry32(1), () => 1, 0), collision: w };
    for (const [dx, dz] of [[100, 0], [103, 2], [-100, 0], [-98, 120], [-101, -140]] as const) {
      const x = S + dx, z = S + dz;
      const at = sureGround(flat, x, z)!;
      expect(at, `${x},${z}`).not.toBeNull();
      expect(height(at.x, at.z)).toBeGreaterThan(-0.5);
      expect(Math.hypot(at.x - x, at.z - z)).toBeLessThan(12);
      expect(getsUp(w, x, z, at.x, at.z)).toBe(false);
    }
    expect(sureGround(flat, S, S + 700)).toBeNull();
    expect(sureGround(flat, S + 300, S + 300)).toEqual({ x: S + 300, z: S + 300 });
  });
});

describe('a saved character', () => {
  const saved = (over: Partial<LoadedCharacter['state']>, awayMs: number | null = 1000): LoadedCharacter => {
    const p = createPlayer(1, 'Late', 'warrior', 20, 0, 0, 0, zone('briarvale').collision);
    p.zoneId = 'continent';
    return { id: `c${Math.random()}`, name: 'Late', classId: 'warrior', lease: 'x', version: 1, rewards: [], awayMs, state: { ...captureState(p), hp: 50, ...over } };
  };

  it('comes back beside the river that is there now, alive, and on his own feet', () => {
    const w = zone('continent').collision, rng = mulberry32(5);
    let n = 0;
    for (let i = 0; i < 40_000 && n < 12; i++) {
      const x = (rng() - 0.5) * 9000, z = (rng() - 0.5) * 9000;
      if (!regionAt(x, z) || contRoadDistance(x, z) > 120 || !(swims(w, x, z) || isWall(w, x, z))) continue;
      const { player } = spawnCharacter(world, saved({ zone: 'continent', at: { x, z, yaw: 1 } }));
      // Too far out at sea for any shore: he swims.
      if (swims(w, x, z) && player.move.x === x && player.move.z === z) continue;
      n++;
      expect(holds(w, player.move.x, player.move.z), `${x.toFixed(1)},${z.toFixed(1)}`).toBe(true);
      expect(Math.hypot(player.move.x - x, player.move.z - z)).toBeLessThan(62);
      expect(player.hp).toBe(50);
      expect(player.move.y).toBeCloseTo(w.height(player.move.x, player.move.z), 3);
    }
    expect(n).toBe(12);
  }, 120_000);

  it('who died wakes up on ground that holds as well', () => {
    const w = zone('continent').collision;
    for (const region of ['riven', 'hollowdown', 'stormcrown', 'jadewater', 'wyrmspine'] as RegionId[]) {
      const at = [...planOf(region)!.places.values()][0]!.outline, { player } = spawnCharacter(world, saved({ zone: 'continent', hp: 0, at: { x: at.x + 40, z: at.z + 40, yaw: 0 } }));
      expect(holds(w, player.move.x, player.move.z), region).toBe(true);
    }
  }, 120_000);
});
