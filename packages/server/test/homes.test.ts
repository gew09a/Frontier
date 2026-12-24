import { beforeAll, describe, expect, it } from 'vitest';
import { BOOKS, CONTINENT, PLAYER_SPEED, collisionForZone, createMoveState, homeOf, insideHouse, onFloor, planOf, realmHomes, settleRealm, stepMovement, type CollisionWorld, type Home } from '@frontier/shared';
import { installRealLand } from '../src/world/land.ts';

/** The towns of the realm stand open, on the land as it is. */
let world: CollisionWorld;
beforeAll(() => { installRealLand(); settleRealm(); world = collisionForZone(CONTINENT); });
const at = ({ s }: Home, u: number, v: number): [number, number] => { const c = Math.cos(s.yaw), n = Math.sin(s.yaw), x = u * s.s; return [s.x + x * c + v * n, s.z - x * n + v * c]; };

describe('houses in the towns of the realm', () => {
  it('nearly all of them can be walked into from the street, and out of again', () => {
    const homes = realmHomes(), shut: string[] = []; expect(homes.length).toBeGreaterThan(600);
    for (const h of homes) {
      const { room, front, s } = h, door = room.door[0], street = at(h, door, front + 1.4), move = createMoveState(...street, 0, world); let n = 0;
      const go = ([x, z]: [number, number]): boolean => { for (let i = 0; i < 260; i++, n++) { const dx = x - move.x, dz = z - move.z, l = Math.hypot(dx, dz); if (l < 0.3) return true; stepMovement(move, { seq: n, mx: dx / l, mz: dz / l, yaw: 0, jump: false }, PLAYER_SPEED, world); } return false; };
      const deep = room.floor.reduce((m, f) => (f[0] < door && f[1] > door ? Math.max(m, f[3]) : m), -9);
      const inside = go(at(h, door, front + 0.5)) && go(at(h, door, deep - 0.8)) && onFloor(s, room, move.x, move.z) && Math.abs(move.y - h.y) < 0.2;
      if (!inside || !go(street)) shut.push(`${s.kind} at ${s.x.toFixed(0)}, ${s.z.toFixed(0)}`);
    }
    // Here and there a lamp post stands in the straight line; whoever has eyes walks round it.
    expect(shut.length, shut.join('; ')).toBeLessThan(homes.length * 0.01);
  });
  it('the floor is level, and no ground looks through it', () => {
    for (const h of realmHomes()) for (const [x0, x1, z0, z1] of h.room.floor) for (const [u, v] of [[x0 + 0.3, z0 + 0.3], [x1 - 0.3, z1 - 0.3], [(x0 + x1) / 2, (z0 + z1) / 2]] as const) expect(world.height(...at(h, u, v))).toBeCloseTo(h.y, 3);
  });
  it('nobody lives, sells, sleeps or lies in wait inside a wall or on a table', () => {
    for (const b of BOOKS) {
      const p = planOf(b.id)!;
      for (const [id, q] of p.people) expect(insideHouse(q.x, q.z, 0.3), id).toBeNull();
      for (const q of [...p.villagers, ...p.guards, ...p.chests, ...p.things, ...p.spawns]) expect(insideHouse(q.x, q.z, 0.3), `${b.id} ${q.x.toFixed(0)}, ${q.z.toFixed(0)}`).toBeNull();
      for (const place of p.places.values()) if (place.hub) for (const q of [place.hub.wake, place.hub.stone]) expect(insideHouse(q.x, q.z, 0.3)).toBeNull();
    }
  });
  it('farms and hamlets keep their doors shut', () => {
    const towns = new Set(BOOKS.flatMap((b) => [...planOf(b.id)!.places.values()].flatMap((p) => p.hub?.structures ?? [])));
    for (const b of BOOKS) for (const s of planOf(b.id)!.structures) if (!towns.has(s)) expect(homeOf(s)).toBeNull();
  });
});
