import { beforeAll, describe, expect, it } from 'vitest';
import { BOOKS, CELL_M, CONTINENT, PLAYER_SPEED, collisionForZone, createMoveState, homeOf, insideHouse, onFloor, planOf, realmHomes, regionAt, resolveCollisions, settleRealm, stepMovement, type CollisionWorld, type Home } from '@frontier/shared';
import { CRAFT_NODES, TRADES, stationsIn } from '@frontier/shared/crafts';
import { openAir } from '../src/sim/openAir.ts';
import type { NpcEntity } from '../src/sim/entities.ts';
import { respawnPoint } from '../src/sim/spawnPoint.ts';
import { createWorld } from '../src/sim/world.ts';
import { installRealLand } from '../src/world/land.ts';

/** The towns of the realm stand open, on the land as it is. */
let world: CollisionWorld;
beforeAll(() => { installRealLand(); settleRealm(); world = collisionForZone(CONTINENT); });
const at = ({ s }: Home, u: number, v: number): [number, number] => { const c = Math.cos(s.yaw), n = Math.sin(s.yaw), x = u * s.s; return [s.x + x * c + v * n, s.z - x * n + v * c]; };

describe('houses in the towns of the realm', () => {
  it('nearly all of them can be walked into from the street, and out of again', () => {
    const homes = realmHomes(), shut: string[] = []; /* Whoever sells, serves or is asked for by a tale has an open door; everybody else is at home behind a shut one. */ expect(homes.length).toBeGreaterThan(300);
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
    for (const h of realmHomes()) for (const [x0, x1, z0, z1] of h.room.floor) for (const [u, v] of [[x0 + 0.3, z0 + 0.3], [x1 - 0.3, z1 - 0.3], [(x0 + x1) / 2, (z0 + z1) / 2]] as const) expect(Math.abs(world.height(...at(h, u, v)) - h.y)).toBeLessThan(0.03);
  });
  it('behind every sign stands somebody who sells, and whoever sells from a house has a sign', () => {
    const empty: string[] = []; let signs = 0, sellers = 0;
    for (const b of BOOKS) {
      const p = planOf(b.id)!, sells = [...p.people].filter(([id]) => { const q = b.people[id]; return q && (q.vendor || q.inn || q.trainer === 'mage'); }).map(([, at]) => at); sellers += sells.length;
      for (const { hub } of p.places.values()) for (const s of hub?.structures ?? []) if (s.sign) { signs++; if (!sells.some((k) => Math.hypot(k.x - s.x, k.z - s.z) < 13)) empty.push(`${s.kind} at ${s.x.toFixed(0)}, ${s.z.toFixed(0)}`); }
    }
    // The others stand by a fire, a cart or a tent.
    expect(empty).toEqual([]); expect(signs).toBeGreaterThan(sellers * 0.7);
  });
  it('nobody lives, sells, sleeps or lies in wait inside a wall or on a table', () => {
    for (const b of BOOKS) {
      const p = planOf(b.id)!;
      for (const [id, q] of p.people) expect(insideHouse(q.x, q.z, 0.3), id).toBeNull();
      for (const q of [...p.villagers, ...p.guards, ...p.chests, ...p.things, ...p.spawns]) expect(insideHouse(q.x, q.z, 0.3), `${b.id} ${q.x.toFixed(0)}, ${q.z.toFixed(0)}`).toBeNull();
      for (const place of p.places.values()) if (place.hub) for (const q of [place.hub.wake, place.hub.stone]) expect(insideHouse(q.x, q.z, 0.3)).toBeNull();
    }
  });
  it('whoever has to appear where a house stands appears in the street before it', () => {
    const zone = createWorld([CONTINENT], 5, 0, { start: 'continent' }).zones.get('continent')!, bad: string[] = [];
    for (const h of realmHomes()) for (const [x0, x1, z0, z1] of h.room.floor) {
      const [x, z] = at(h, (x0 + x1) / 2, (z0 + z1) / 2), p = openAir(zone, x, z, 0.5), free = resolveCollisions(zone.collision, p.x, p.z, 0.5);
      if (insideHouse(p.x, p.z, 0) || Math.hypot(free.x - p.x, free.z - p.z) > 0.1 || Math.hypot(p.x - x, p.z - z) > 22) bad.push(`${h.s.kind} at ${h.s.x.toFixed(0)}, ${h.s.z.toFixed(0)}`);
    }
    expect(bad, bad.slice(0, 12).join('; ')).toEqual([]);
    // Every country has a place for every trade that is taught, and so has the one whose iron and hides one needs for the third step of the hand.
    const crafts = zone.life!.sources.find((s) => s.id === 'crafts')!, at_ = new Map<string, Set<string>>();
    for (const h of realmHomes()) for (const f of crafts.cell(Math.floor(h.s.x / CELL_M), Math.floor(h.s.z / CELL_M), zone)?.figures ?? []) { const { craft, move } = f.make(zone) as NpcEntity; if (!craft?.station) continue; const r = regionAt(move.x, move.z)!, l = at_.get(r) ?? new Set(); l.add(craft.station.trade); at_.set(r, l); }
    for (const b of BOOKS) for (const t of ['smith', 'leatherworker', 'weaver', 'woodwright']) expect(at_.get(b.id), `${b.id} ${t}`).toContain(t);
    // And where the teachers of Briarvale send one there really is one, in the town and not somewhere about it.
    const square = planOf('hollowdown')!.places.get('hollowdown:wethercross')!.hub!.square, there = realmHomes().flatMap((h) => stationsIn(h.s, 'continent')).filter((s) => Math.hypot(s.x - square.x, s.z - square.z) < 60).map((s) => s.trade);
    for (const t of ['weaver', 'woodwright'] as const) { expect(TRADES[t].where).toBe('the storehouse of Wethercross, in Hollowdown'); expect(there).toContain(t); }
    for (const c of new Set(CRAFT_NODES.filter((n) => n.zone === 'continent').map((n) => n.country))) expect(at_.has(c), c).toBe(true);
    // A whole party that has fallen: nobody of it wakes up in a parlour.
    for (const b of BOOKS) for (const w of planOf(b.id)!.wakes) for (let n = 0; n < 40; n++) { const p = respawnPoint(zone, w.x, w.z, n); expect(insideHouse(p.x, p.z, 0), `${b.id} ${w.x.toFixed(0)}, ${w.z.toFixed(0)}`).toBeNull(); }
  });
  it('farms and hamlets keep their doors shut, but for those in the middle of a place', () => {
    const towns = new Set(BOOKS.flatMap((b) => [...planOf(b.id)!.places.values()].flatMap((p) => p.hub?.structures ?? [])));
    for (const b of BOOKS) for (const s of planOf(b.id)!.structures) if (!towns.has(s) && !planOf(b.id)!.hearts.some((h) => Math.hypot(h.x - s.x, h.z - s.z) < 54)) expect(homeOf(s)).toBeNull();
  });
});
