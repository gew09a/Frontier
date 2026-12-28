import { describe, expect, it } from 'vitest';
import { DUNGEONS, SANDBOX, copyMoveState, createMoveState, dungeonZone, groundOf, mulberry32, placed, stepMovement, PLAYER_RADIUS, PLAYER_SPEED, type MoveCommand, type WireDungeon } from '@frontier/shared';
import { createDungeonCollision } from '../../packages/client/src/game/party/dungeonCollision.ts';
import { createWorld, movePlayer, spawnPlayer, tickWorld, zoneOf } from '../../packages/server/src/sim/world.ts';

describe('indoors both sides walk alike', () => {
  it('through every room, past every door, whichever stand open', () => {
    const world = createWorld([{ ...SANDBOX, spawns: [] }], 3, 1000), p = spawnPlayer(world.startZone, 'Anna', 'warrior'), id = 'drowned_abbey' as const, def = DUNGEONS[id], ground = groundOf(id), rnd = mulberry32(5);
    movePlayer(world, p, id);
    for (let i = 0; i < 4; i++) tickWorld(world, world.now + 50);
    const life = zoneOf(world, p).dungeon!, here = createDungeonCollision(dungeonZone(def)), there = life.zone.collision;
    let steps = 0;
    for (let round = 0; round < 60; round++) {
      // Somebody has been at the levers.
      for (const g of def.gates) if (rnd() < 0.3) life.setGate(g.id, rnd() < 0.5);
      const state: Pick<WireDungeon, 'open'> = { open: [...life.open] };
      here.apply(state as WireDungeon);
      const f = def.floors[Math.floor(rnd() * def.floors.length)]!, [ax, az] = f.shape[0]!, [bx, bz] = f.shape[2]!, t = 0.2 + rnd() * 0.6, x = placed(def, { x: ax + (bx - ax) * t, ...(f.tier ? { tier: f.tier } : {}) }), z = az + (bz - az) * t;
      if (!ground.inside(x, z)) continue;
      const a = createMoveState(x, z, 0, there), b = createMoveState(x, z, 0, here.world);
      expect(copyMoveState(b, createMoveState(0, 0, 0, there))).toMatchObject({ x: a.x, z: a.z, y: a.y });
      let mx = 0, mz = 1;
      for (let i = 0; i < 240; i++) {
        if (i % 40 === 0) { const an = rnd() * Math.PI * 2; mx = Math.sin(an); mz = Math.cos(an); }
        const cmd = { seq: i, mx, mz, yaw: Math.atan2(mx, mz), jump: rnd() < 0.02 } satisfies MoveCommand;
        stepMovement(a, cmd, PLAYER_SPEED, there, PLAYER_RADIUS); stepMovement(b, cmd, PLAYER_SPEED, here.world, PLAYER_RADIUS);
        steps++;
        if (a.x !== b.x || a.y !== b.y || a.z !== b.z) throw new Error(`apart after ${i} steps from ${x.toFixed(1)}, ${z.toFixed(1)}: ${a.x},${a.y},${a.z} and ${b.x},${b.y},${b.z}`);
      }
      // Where the plan ends in water that gives everybody back, both may have gone in, and both to the same place.
      expect(ground.inside(a.x, a.z) || (def.deeps?.some((d) => !d.shapes && a.y < d.y) ?? false), `${a.x}, ${a.z}`).toBe(true);
    }
    expect(steps).toBeGreaterThan(8000);
  });
});
