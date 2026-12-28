import { describe, expect, it } from 'vitest';
import { ENEMY_ABILITIES, dungeonZone, mulberry32, onSheet, playedOf, sheetOf, sheetOfTier, trueX, type DungeonDef, type PackDef } from '@frontier/shared';
import { DEF } from '../../shared/test/valley.ts';
import { recalcStats, setLevel } from '../src/sim/combat/progression.ts';
import { canSee, distance, inCircle } from '../src/sim/combat/rules.ts';
import { addThreatTo } from '../src/sim/combat/threat.ts';
import { warnAt } from '../src/sim/combat/telegraphs.ts';
import { enqueueCommands } from '../src/sim/control.ts';
import type { EnemyEntity, PlayerEntity } from '../src/sim/entities.ts';
import { teleportPlayer } from '../src/sim/teleport.ts';
import { createWorld, spawnPlayer, tickWorld, type World } from '../src/sim/world.ts';
import { createZone, type Zone } from '../src/sim/zone.ts';
import { createLife } from '../src/world/instances/life.ts';

/** A place with land in it and one floor over another, as the server plays it: who sees, reaches, notices and gets to whom. */
const walk = sheetOfTier(DEF, 'walk'), up = (x: number): number => onSheet(x, walk);
const pack = (id: string, room: string, x: number, z: number, tier?: string): PackDef => ({ id, room, x, z, members: [{ enemy: 'drowned_brother', dx: 0, dz: 0 }], ...(tier ? { tier } : {}) });
let world: World, zone: Zone;
const run = (ms: number, each?: () => void): void => { for (let t = 0; t < ms; t += 50) { each?.(); tickWorld(world, world.now + 50); } };
function enter(packs: readonly PackDef[]): PlayerEntity {
  const def: DungeonDef = playedOf({ ...DEF, packs, rooms: [...DEF.rooms] });
  zone = createZone(dungeonZone(def), mulberry32(5), () => 1, 1000, 'valley'); world = createWorld([zone.def], 3, 1000); zone = world.startZone;
  zone.dungeon = createLife(zone, def); zone.safe = [];
  const p = spawnPlayer(zone, 'Anna', 'warrior'); setLevel(zone, p, 14); recalcStats(p); p.hp = p.stats.maxHp; run(100);
  return p;
}
const put = (p: PlayerEntity, x: number, z: number): void => teleportPlayer(zone, p, x, z, 0);
const only = (): EnemyEntity => [...zone.enemies.values()][0]!;

describe('falling', () => {
  const dry = (): PlayerEntity => enter([]), top = sheetOfTier(DEF, 'top');
  /** Runs that way for so long, as his own keys would have it. */
  const goes = (p: PlayerEntity, mx: number, mz: number, ms: number): void => { let seq = p.control.ackSeq; run(ms, () => { enqueueCommands(p.control, [1, 2, 3].map(() => [++seq, mx, mz, 0, 0] as const), world.now); }); };
  /** From the tower's top, over its kerb. */
  const leap = (p: PlayerEntity): void => { put(p, onSheet(77, top), -51.2); run(100); expect(p.move.y).toBe(14); p.move.y += 1; p.move.grounded = false; goes(p, 0.6, 0.8, 2700); expect(p.move.y).toBeLessThan(1); };
  it('off the terrace is a leap, off a tower it hurts, and nobody dies of it', () => {
    const p = dry(); put(p, -24, -20); run(100); goes(p, 1, 0, 2500); expect(p.move.y).toBeLessThan(8); expect(p.hp).toBe(p.stats.maxHp);
    leap(p); const cost = 1 - p.hp / p.stats.maxHp; expect(cost).toBeGreaterThan(0.1); expect(cost).toBeLessThan(0.35);
    p.hp = 2; leap(p); expect(p.state).not.toBe('dead');
  });
  it('over the open side of a stair one falls, and is not set down', () => {
    // Half way up, seven metres over the floor, straight out.
    const p = dry(), stair = sheetOfTier(DEF, 'stair'), a = 0.45 * Math.PI * 2, out = [Math.sin(a), Math.cos(a)] as const; put(p, onSheet(75 + out[0] * 6, stair), -60 + out[1] * 6); run(100); const high = p.move.y; expect(high).toBeGreaterThan(5);
    let air = 0, most = 0, y = high, seq = p.control.ackSeq; run(1800, () => { enqueueCommands(p.control, [1, 2, 3].map(() => [++seq, out[0], out[1], 0, 0] as const), world.now); if (!p.move.grounded) air++; most = Math.max(most, y - p.move.y); y = p.move.y; });
    expect(p.move.y).toBe(0); expect(sheetOf(p.move.x)).toBe(0); expect(air).toBeGreaterThan(8); expect(most).toBeLessThan(1.6);
  });
  it('off the causeway one goes under, and stands on it again a second later', () => {
    const p = dry(); put(p, 110, -60); run(500); goes(p, 0, 1, 700); let deepest = p.move.y;
    for (let t = 0; t < 40; t++) { run(50); deepest = Math.min(deepest, p.move.y); }
    expect(deepest).toBeLessThan(-2); expect(p.move.y).toBe(0); expect(Math.abs(p.move.z + 60)).toBeLessThan(1.4); expect(Math.abs(p.move.x - 110)).toBeLessThan(1);
    expect(1 - p.hp / p.stats.maxHp).toBeCloseTo(0.1, 1);
  });
});

describe('one floor over another', () => {
  it('whoever stands on the walk is put there, and is seen from the street but not through its floor', () => {
    const p = enter([pack('watch', 'walk', 4, -6, 'walk')]), e = only(); p.god = true;
    expect(sheetOf(e.move.x)).toBe(walk); expect(e.move.y).toBe(11);
    put(p, 4, 8); run(50); expect(canSee(zone, p, e)).toBe(true); expect(distance(p, e)).toBeGreaterThan(14);
    put(p, 4, -5.6); run(50); expect(canSee(zone, p, e)).toBe(false);
  });
  it('comes down by the ramp when somebody below has roused it', () => {
    const p = enter([pack('watch', 'walk', 4, -6, 'walk')]), e = only(); p.god = true;
    put(p, 0, 34); run(50); addThreatTo(zone, e, p.id, 50);
    let jumped = false, high = e.move.y; run(24_000, () => { e.ai.usefulAt = world.now; jumped ||= high - e.move.y > 1; high = e.move.y; });
    expect(jumped).toBe(false);
    expect(sheetOf(e.move.x)).toBe(0); expect(Math.hypot(e.move.x - p.move.x, e.move.z - p.move.z)).toBeLessThan(5);
  });
  it('a circle on the walk strikes nobody under it, and one in the street nobody over it', () => {
    const p = enter([pack('watch', 'walk', -10, -6, 'walk')]), e = only(), abil = Object.values(ENEMY_ABILITIES).find((a) => a.telegraph?.shape.k === 'circle' && a.effects.some((f) => f.t === 'damage'))!;
    const struck = (px: number, wx: number): boolean => { put(p, px, -6); run(50); const was = p.hp; warnAt(zone, e, abil, wx, -6); run(abil.castMs + 300); const hit = p.hp < was; p.hp = p.stats.maxHp; p.activeAuras = []; return hit; };
    e.def = { ...e.def, aggroRadius: 0 };
    expect(struck(up(4), up(4))).toBe(true); expect(struck(4, 4)).toBe(true);
    expect(struck(up(4), 4)).toBe(false); expect(struck(4, up(4))).toBe(false);
    put(p, 4, -6); expect(inCircle(zone, 'player', up(4), -6, 3, 9, 11)).toEqual([]);
  });
});
