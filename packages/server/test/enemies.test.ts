import { ENEMIES, SANDBOX, resolveCollisions, type EnemySpawn } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import { resetEnemies } from '../src/sim/spawner.ts';
import { createWorld, tickWorld, type World } from '../src/sim/world.ts';
import { SPAWN_SAFE_RADIUS } from '../src/sim/zone.ts';
import { flatZone } from './helpers.ts';

/** Drive the simulation on fake time: minutes of behaviour in milliseconds. */
function simulate(world: World, seconds: number, each?: () => void): void {
  for (let i = 0; i < seconds * 20; i++) { tickWorld(world, world.now + 50); each?.(); }
}

describe('enemy spawning and roaming', () => {
  it('fills every spawn slot once, with stats from the enemy table', () => {
    const world = createWorld([SANDBOX], 1, 0);
    simulate(world, 1);
    const enemies = [...world.startZone.enemies.values()];
    expect(enemies.map((e) => e.def.id).sort()).toEqual(SANDBOX.spawns.map((s) => s.enemy).sort());
    for (const e of enemies) expect(e.hp).toBe(ENEMIES[e.def.id].hp);
    const before = new Set(world.startZone.enemies.keys());
    resetEnemies(world.startZone);
    simulate(world, 0.05);
    expect(world.startZone.enemies.size).toBe(before.size);
    for (const id of world.startZone.enemies.keys()) expect(before.has(id)).toBe(false);
  });

  it.each([1, 2, 3])('wanders for ten minutes without touching rocks, leaving home or crowding the spawn (seed %i)', (seed) => {
    const world = createWorld([SANDBOX], seed, 0);
    const zone = world.startZone;
    simulate(world, 0.05);
    const travelled = new Map<number, number>(), pauses = new Map<number, number>();
    const last = new Map([...zone.enemies.values()].map((e) => [e.id, { x: e.move.x, z: e.move.z }]));
    let deepest = 0, nearestSpawn = Infinity, farthest = 0, fastest = 0, sharpestTurn = 0;
    const yaws = new Map<number, number>();
    simulate(world, 600, () => {
      for (const e of zone.enemies.values()) {
        const { x, z, yaw } = e.move, prev = last.get(e.id)!;
        const step = Math.hypot(x - prev.x, z - prev.z);
        travelled.set(e.id, (travelled.get(e.id) ?? 0) + step);
        if (step === 0) pauses.set(e.id, (pauses.get(e.id) ?? 0) + 1);
        fastest = Math.max(fastest, step * 20 / e.def.speed);
        prev.x = x; prev.z = z;
        const p = resolveCollisions(zone.collision, x, z, e.radius);
        deepest = Math.max(deepest, Math.hypot(p.x - x, p.z - z));
        nearestSpawn = Math.min(nearestSpawn, Math.hypot(x - zone.def.spawn.x, z - zone.def.spawn.z));
        farthest = Math.max(farthest, Math.hypot(x - e.home.x, z - e.home.z) - e.roam);
        const dy = yaw - (yaws.get(e.id) ?? yaw);
        sharpestTurn = Math.max(sharpestTurn, Math.abs(Math.atan2(Math.sin(dy), Math.cos(dy))));
        yaws.set(e.id, yaw);
      }
    });
    expect(deepest).toBeLessThan(1e-6);
    expect(nearestSpawn).toBeGreaterThanOrEqual(SPAWN_SAFE_RADIUS);
    expect(farthest).toBeLessThan(1.5);
    // A stroll, not a sprint; separation may add a little.
    expect(fastest).toBeLessThan(0.75);
    expect(sharpestTurn).toBeLessThan(0.4);
    for (const e of zone.enemies.values()) {
      expect(travelled.get(e.id), `${e.def.id} should be moving around`).toBeGreaterThan(e.roam < 1 ? 20 : 60);
      // Some of the time standing still, some of the time walking.
      expect(pauses.get(e.id)! / 12_000).toBeGreaterThan(0.2);
      expect(pauses.get(e.id)! / 12_000).toBeLessThan(0.9);
    }
  });

  it('spreads out a pile of enemies spawned on the same spot, then lets them rest', () => {
    const pile: EnemySpawn[] = Array.from({ length: 6 }, () => ({ enemy: 'skirmisher', x: 40, z: 40, roam: 0 }));
    const world = createWorld([flatZone(100, pile)], 5, 0);
    simulate(world, 6);
    const all = [...world.startZone.enemies.values()];
    for (const a of all) for (const b of all) {
      if (a.id < b.id) expect(Math.hypot(a.move.x - b.move.x, a.move.z - b.move.z)).toBeGreaterThan(a.radius + b.radius - 0.05);
    }
    const settled = all.map((e) => [e.move.x, e.move.z]);
    simulate(world, 2);
    expect(all.map((e) => [e.move.x, e.move.z])).toEqual(settled);
  });

  it('routes around an obstacle between home and goal', () => {
    // Ring of props around home: straight lines out of the middle are mostly blocked.
    const zone = flatZone(60, [{ enemy: 'brute', x: 30, z: 30, roam: 7 }]);
    zone.colliders = [0, 1, 2, 3, 4].map((i) => ({ k: 'circle', x: 30 + Math.sin(i * 1.257) * 3.6, z: 30 + Math.cos(i * 1.257) * 3.6, r: 0.8, h: 3 }));
    const world = createWorld([zone], 11, 0);
    let outside = 0;
    simulate(world, 300, () => {
      const e = [...world.startZone.enemies.values()][0]!;
      if (Math.hypot(e.move.x - 30, e.move.z - 30) > 5) outside++;
    });
    expect(outside).toBeGreaterThan(200);
  });

  it('keeps a crowd of hundreds cheap to simulate', () => {
    const spawns: EnemySpawn[] = Array.from({ length: 400 }, (_, i) => ({ enemy: 'skirmisher', x: (i % 20) * 10 - 95, z: Math.floor(i / 20) * 10 - 95, roam: 4 }));
    const world = createWorld([flatZone(150, spawns)], 9, 0);
    simulate(world, 5);
    const start = performance.now();
    simulate(world, 10);
    expect((performance.now() - start) / 200).toBeLessThan(8);
  });
});
