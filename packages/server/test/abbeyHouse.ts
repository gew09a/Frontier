import { expect } from 'vitest';
import { DUNGEONS, SANDBOX, createMoveState, groundOf, placed, playedOf, stepMovement, type ClassId, type CollisionWorld } from '@frontier/shared';
import { damage } from '../src/sim/combat/damage.ts';
import { recalcStats, setLevel } from '../src/sim/combat/progression.ts';
import { snapshotAttacker } from '../src/sim/combat/rules.ts';
import type { EnemyEntity, PlayerEntity } from '../src/sim/entities.ts';
import { teleportPlayer } from '../src/sim/teleport.ts';
import { createWorld, movePlayer, spawnPlayer, tickWorld, zoneOf, type World } from '../src/sim/world.ts';
import { removeEntity } from '../src/sim/zone.ts';
import { interact } from '../src/world/interact.ts';
import type { DungeonLife } from '../src/world/instances/life.ts';
import { partyCommand } from '../src/world/party/parties.ts';

/**
 * The Drowned Abbey for tests, as a server plays it. Places are asked for by their names (a room, a mark, a lever, a boss), so that
 * a wall that moves a metre moves nobody's test: what is written down here in metres is what the engine promises, not what the house measures.
 */
export const ABBEY = DUNGEONS.drowned_abbey, YARD = { ...SANDBOX, spawns: [] };
/** As it is played: every storey on its own sheet. */
export const HOUSE = playedOf(ABBEY);
export interface House {
  readonly world: World; readonly all: PlayerEntity[]; readonly p: PlayerEntity; readonly l: DungeonLife;
  run(ms: number, each?: () => void): void;
  put(p: PlayerEntity, x: number, z: number): void;
  /** Into the middle of a room, wherever there is one. */
  room(p: PlayerEntity, id: string): void;
  boss(id: string): EnemyEntity;
  strike(p: PlayerEntity, e: EnemyEntity, amount: number): void;
  fell(p: PlayerEntity, id: string): void;
  /** Walks up to a lever, a chest or a page and puts his hand on it. */
  use(p: PlayerEntity, id: string): void;
  /** Everybody ordinary out of the way. */
  empty(): void;
}
export function house(n: number, o: { classId?: ClassId; level?: number; seed?: number } = {}): House {
  const world = createWorld([YARD], o.seed ?? 3, 1000);
  const run = (ms: number, each?: () => void): void => { for (let t = 0; t < ms; t += 50) { each?.(); tickWorld(world, world.now + 50); } };
  const all = Array.from({ length: n }, (_, i) => { const p = spawnPlayer(world.startZone, `P${i}`, o.classId ?? 'warrior'); setLevel(world.startZone, p, o.level ?? 12); recalcStats(p); p.hp = p.stats.maxHp; return p; });
  for (const p of all.slice(1)) { partyCommand(world, all[0]!, { k: 'invite', name: p.name }); partyCommand(world, p, { k: 'accept' }); }
  for (const p of all) movePlayer(world, p, 'drowned_abbey');
  run(100);
  const l = zoneOf(world, all[0]!).dungeon!;
  const put = (p: PlayerEntity, x: number, z: number): void => teleportPlayer(zoneOf(world, p), p, x, z, 0);
  const boss = (id: string): EnemyEntity => l.zone.enemies.get(l.bosses.get(id)!.entity!)!;
  const strike = (p: PlayerEntity, e: EnemyEntity, amount: number): void => { damage(zoneOf(world, p), { ...snapshotAttacker(p), crit: 0, power: 0 }, e, { base: amount * 3, coeff: 0, school: 'arcane', abil: null, kind: 'direct' }); };
  return {
    world, all, p: all[0]!, l, run, put, boss, strike,
    room(p, id) { const at = l.inRoom(id, false); if (!at) throw new Error(`no room called ${id}`); put(p, at.x, at.z); },
    fell(p, id) {
      const e = boss(id), god = p.god;
      p.god = true; put(p, e.move.x + 2.5, e.move.z + 2.5);
      for (let i = 0; i < 900 && l.bosses.get(id)!.state !== 'down'; i++) { for (const a of [...l.bosses.get(id)!.adds]) { const x = l.zone.enemies.get(a); if (x && x.state !== 'dead') strike(p, x, 1e5); } strike(p, e, e.stats.maxHp / 60); run(50); }
      expect(l.bosses.get(id)!.state, id).toBe('down');
      p.god = god;
    },
    use(p, id) { const e = l.fixtures.get(id)!, f = ABBEY.fixtures.find((q) => q.id === id)!; if (!e) throw new Error(`${id} is not there`); put(p, e.move.x + Math.sin(e.move.yaw) * 1.2, e.move.z + Math.cos(e.move.yaw) * 1.2); run(100); interact(l.zone, p, e.id, world.now); run(f.ms + 300); },
    empty() { for (const r of l.packs.values()) for (const id of [...r.alive]) removeEntity(l.zone, id); },
  };
}
/** A place of the plan, on the sheet of its storey. */
export const spot = (q: { x: number; z: number; tier?: string }): { x: number; z: number } => ({ x: placed(ABBEY, q), z: q.z });
export const ground = groundOf('drowned_abbey');

/** Somebody's own feet, straight for a place, sliding along what is in the way. How near he got. */
export function feetTo(world: CollisionWorld, from: { x: number; z: number }, to: { x: number; z: number }, near = 0.5, seconds = 60): { x: number; y: number; z: number; off: number } {
  const m = createMoveState(from.x, from.z, 0, world);
  for (let i = 0; i < seconds * 60 && Math.hypot(m.x - to.x, m.z - to.z) > near; i++) { const l = Math.hypot(to.x - m.x, to.z - m.z) || 1; stepMovement(m, { seq: i, mx: (to.x - m.x) / l, mz: (to.z - m.z) / l, yaw: 0, jump: false }, 6, world); }
  return { x: m.x, y: m.y, z: m.z, off: Math.hypot(m.x - to.x, m.z - to.z) };
}
