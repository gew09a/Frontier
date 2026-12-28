import { createMoveState, collisionForZone, DUNGEONS, dungeonZone, groundOf, inConvex, PLAYER_SPEED, SANDBOX, stepMovement } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import { recalcStats, setLevel } from '../src/sim/combat/progression.ts';
import { teleportPlayer } from '../src/sim/teleport.ts';
import { createWorld, movePlayer, spawnPlayer, tickWorld, zoneOf } from '../src/sim/world.ts';

/** One can leap off nearly everything in the abbey. Wherever one comes down, one gets away from there again, on foot or because the place gives one back. */
const def = DUNGEONS.drowned_abbey, gaps = def.deeps!.filter((d) => d.shapes && !d.until);
const w = collisionForZone(dungeonZone(def)), g = groundOf(def.id).tiers[0]!;
/** Eight ways, on foot and with a hop: does he get anywhere from here? */
const free = (x: number, z: number): boolean => { for (let k = 0; k < 16; k++) { const a = ((k * 3) % 8) * (Math.PI / 4) + 0.1, m = createMoveState(x, z, 0, w); m.y += 0.3; m.grounded = false; for (let i = 0; i < 50; i++) { stepMovement(m, { seq: i, mx: i < 8 ? 0 : Math.sin(a), mz: i < 8 ? 0 : Math.cos(a), yaw: a, jump: k > 7 && i % 12 === 9 }, PLAYER_SPEED, w); if (Math.hypot(m.x - x, m.z - z) > 1.6) return true; } } return false; };

describe('nobody is left standing in a gap', () => {
  it('whoever comes down in one stands again where he last stood well, if he does not get out by himself', () => {
    const world = createWorld([{ ...SANDBOX, spawns: [] }], 3, 1000), p = spawnPlayer(world.startZone, 'Anna', 'warrior'), run = (ms: number): void => { for (let t = 0; t < ms; t += 50) tickWorld(world, world.now + 50); };
    setLevel(world.startZone, p, 14); recalcStats(p); p.hp = p.stats.maxHp; movePlayer(world, p, 'drowned_abbey'); run(300);
    let back = 0; for (const d of gaps) {
      teleportPlayer(zoneOf(world, p), p, 66, 92, 0); run(500); p.hp = p.stats.maxHp; const y = p.move.y, s = d.shapes![0]!, x = s.reduce((n, q) => n + q[0], 0) / s.length, z = s.reduce((n, q) => n + q[1], 0) / s.length;
      teleportPlayer(zoneOf(world, p), p, x, z, 0); expect(p.move.y, d.id).toBeLessThan(d.y); run(3200);
if (free(p.move.x, p.move.z) && Math.hypot(p.move.x - 66, p.move.z - 92) > 1) continue; back++;
      expect([Math.round(p.move.x), Math.round(p.move.z), Math.round(p.move.y)], d.id).toEqual([66, 92, Math.round(y)]); expect(p.hp, d.id).toBe(p.stats.maxHp);
    }
    expect(back).toBeGreaterThan(gaps.length / 2);
  }, 60_000);
  it('and whoever only walks by the edge of one goes on', () => {
    const world = createWorld([{ ...SANDBOX, spawns: [] }], 3, 1000), p = spawnPlayer(world.startZone, 'Anna', 'warrior'), run = (ms: number): void => { for (let t = 0; t < ms; t += 50) tickWorld(world, world.now + 50); };
    movePlayer(world, p, 'drowned_abbey'); run(300); const zone = zoneOf(world, p), [x, z] = gaps[3]!.shapes![0]![0]!;
    teleportPlayer(zone, p, x + 0.2, z + 0.1, 0); run(500); p.move.x = -3; p.move.z = 29; p.move.y = zone.collision.height(-3, 29); run(3200); expect(Math.hypot(p.move.x + 3, p.move.z - 29)).toBeLessThan(1);
  });
  it('there is no other place under open sky that holds anybody', () => {
    const held: string[] = [], STEP = 0.6;
    for (let z = 20; z < 140; z += STEP) for (let x = -115; x < 105; x += STEP) {
      if (!g.inside(x, z) || gaps.some((d) => w.height(x, z) < d.y && inConvex(d.shapes![0]!, x, z))) continue;
      if (!free(x, z)) held.push(`${x.toFixed(1)}, ${z.toFixed(1)}`);
    }
    expect(held).toEqual([]);
  }, 120_000);
});
