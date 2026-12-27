import { expect } from 'vitest';
import { DUNGEONS, SANDBOX, buildNav, groundOf, navField, wayLength, type ClassId, type DungeonId } from '@frontier/shared';
import { damage } from '../src/sim/combat/damage.ts';
import { recalcStats, setLevel } from '../src/sim/combat/progression.ts';
import { snapshotAttacker } from '../src/sim/combat/rules.ts';
import type { EnemyEntity, PlayerEntity } from '../src/sim/entities.ts';
import { teleportPlayer } from '../src/sim/teleport.ts';
import { createWorld, movePlayer, spawnPlayer, tickWorld, zoneOf, type World } from '../src/sim/world.ts';
import { interact } from '../src/world/interact.ts';
import type { DungeonLife } from '../src/world/instances/life.ts';
import { partyCommand } from '../src/world/party/parties.ts';

const YARD = { ...SANDBOX, spawns: [] };
export interface Facing { p: PlayerEntity; all: PlayerEntity[]; l: DungeonLife; e: EnemyEntity }

/** One dungeon as a server plays it, for tests of the one thing that is only in there. */
export function hallOf(id: DungeonId, level: number) {
  const def = DUNGEONS[id];
  let world: World;
  const run = (ms: number, each?: () => void): void => { for (let t = 0; t < ms; t += 50) { each?.(); tickWorld(world, world.now + 50); } };
  const life = (p: PlayerEntity): DungeonLife => zoneOf(world, p).dungeon!;
  const put = (p: PlayerEntity, x: number, z: number): void => teleportPlayer(zoneOf(world, p), p, x, z, 0);
  const bossOf = (l: DungeonLife, boss: string): EnemyEntity => l.zone.enemies.get(l.bosses.get(boss)!.entity!)!;
  const twinOf = (l: DungeonLife, boss: string): EnemyEntity | undefined => { const t = l.bosses.get(boss)!.twin.id; return t === null ? undefined : l.zone.enemies.get(t); };
  const strike = (p: PlayerEntity, e: EnemyEntity, share: number): void => { damage(zoneOf(world, p), { ...snapshotAttacker(p), crit: 0, power: 0 }, e, { base: e.stats.maxHp * share, coeff: 0, school: 'arcane', abil: null, kind: 'direct', sure: true }); };
  const whole = (p: PlayerEntity): void => { p.god = false; p.hp = p.stats.maxHp; };
  function enter(n: number, classId: ClassId = 'warrior'): PlayerEntity[] {
    world = createWorld([YARD], 3, 1000);
    const all = Array.from({ length: n }, (_, i) => { const p = spawnPlayer(world.startZone, `P${i}`, classId); setLevel(world.startZone, p, level); recalcStats(p); p.hp = p.stats.maxHp; return p; });
    for (const p of all.slice(1)) { partyCommand(world, all[0]!, { k: 'invite', name: p.name }); partyCommand(world, p, { k: 'accept' }); }
    for (const p of all) movePlayer(world, p, id);
    run(100);
    // Everybody ordinary out of the way: they have tests enough elsewhere.
    for (const r of life(all[0]!).packs.values()) for (const e of r.alive) life(all[0]!).zone.enemies.get(e)!.hp = 1;
    return all;
  }
  return {
    def, run, life, put, bossOf, twinOf, strike, whole, enter,
    world: (): World => world,
    left: (p: PlayerEntity): number => p.hp / p.stats.maxHp,
    has: (e: EnemyEntity | PlayerEntity, aura: string): boolean => e.activeAuras.some((a) => a.def.id === aura),
    /** Goes to a thing and does with it what one does. */
    use(p: PlayerEntity, thing: string): void {
      const f = def.fixtures.find((q) => q.id === thing)!, l = life(p);
      put(p, f.x + Math.sin(f.yaw) * 1.2, f.z + Math.cos(f.yaw) * 1.2); run(100); interact(l.zone, p, l.fixtures.get(thing)!.id, world.now); run(f.ms + 200);
    },
    /** Beats it down whatever it does; of two, both by turns. */
    fell(p: PlayerEntity, boss: string): void {
      const l = life(p), r = l.bosses.get(boss)!, e = bossOf(l, boss);
      p.god = true; put(p, e.move.x + 2, e.move.z);
      for (let i = 0; i < 1600 && r.state !== 'down'; i++) {
        for (const a of [...r.adds]) { const x = l.zone.enemies.get(a); if (x && x.state !== 'dead') strike(p, x, 1); }
        strike(p, e, 1 / 25);
        const two = twinOf(l, boss); if (two && two.state !== 'dead') strike(p, two, 1 / 25);
        run(50);
      }
      expect(r.state, boss).toBe('down');
      whole(p);
    },
    /** Into the fight with one of them, who does nothing but what the test asks for. `still`: not even what his script has for him. */
    facing(boss: string, n = 1, still = true): Facing {
      const all = enter(n), p = all[0]!, l = life(p), e = bossOf(l, boss), r = l.bosses.get(boss)!;
      for (const x of [e, twinOf(l, boss)]) if (x) x.def = { ...x.def, abilities: [], auto: { ...x.def.auto, range: -9 } };
      for (const q of all) { q.god = true; put(q, e.move.x + 2.5, e.move.z); }
      for (const q of all) strike(q, e, 0.001);
      run(200);
      expect(r.state).toBe('fight');
      if (still) r.again = r.again.map(() => Infinity);
      all.forEach(whole);
      return { p, all, l, e };
    },
    /** Can one walk from the entrance to him, as the gates stand now? */
    reaches(p: PlayerEntity, boss: string): boolean {
      const b = def.bosses.find((q) => q.id === boss)!, from = def.checkpoints[0]!;
      return wayLength(navField(buildNav(life(p).zone.collision, groundOf(id).inside, 0.5, true), b.x, b.z, 900), from.x, from.z) < Infinity;
    },
  };
}
