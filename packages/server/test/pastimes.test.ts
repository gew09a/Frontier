import { BRIARVALE, ENEMIES, pastimesOf, valeSpawns } from '@frontier/shared';
import { beforeAll, describe, expect, it } from 'vitest';
import { begin } from '../src/sim/ai/hunt.ts';
import { addThreatTo } from '../src/sim/combat/threat.ts';
import type { EnemyEntity, PlayerEntity } from '../src/sim/entities.ts';
import { teleportPlayer } from '../src/sim/teleport.ts';
import { createWorld, spawnPlayer, tickWorld, type World } from '../src/sim/world.ts';
import type { Zone } from '../src/sim/zone.ts';

let world: World, zone: Zone, p: PlayerEntity;
const step = (n: number): void => { for (let i = 0; i < n; i++) tickWorld(world, world.now + 50); };
const calm = (m: number): EnemyEntity[] => [...zone.enemies.values()].filter((e) => e.state === 'idle' && Math.hypot(e.move.x - p.move.x, e.move.z - p.move.z) < m);
/** Nobody notices them, so nobody stops what he is doing. */
const unseen = (): void => { p.god = true; p.mods = { ...p.mods, taken: 0 }; };
beforeAll(() => { world = createWorld([BRIARVALE], 3, 0, { start: 'briarvale' }); zone = [...world.zones.values()][0]!; p = spawnPlayer(zone, 'Una', 'ranger'); });

describe('what they do while nobody disturbs them', () => {
  it('is something for four out of five of them, everywhere in the vale', () => {
    let busy = 0, all = 0;
    for (const [x, z] of [[-150, 200], [118, 190], [0, 10], [250, 60], [-190, -150], [120, -180], [-60, -190]] as const) {
      teleportPlayer(zone, p, x, z); unseen(); step(300);
      const near = calm(60); expect(near.length, `${x},${z}`).toBeGreaterThan(3);
      all += near.length; busy += near.filter((e) => e.ai.doing !== null || e.spd > 0.3).length;
    }
    expect(busy / all).toBeGreaterThan(0.78);
  });

  it('is told to the client, and dropped when somebody attacks', () => {
    teleportPlayer(zone, p, -200, 240); unseen(); step(200);
    const e = calm(60).find((q) => q.ai.doing !== null)!;
    expect(e.wire.meta).toMatchObject({ doing: e.ai.doing });
    p.god = false; p.mods = { ...p.mods, taken: 1 }; addThreatTo(zone, e, p.id, 5); step(2);
    expect(e.ai.doing).toBeNull(); expect(e.wire.meta?.doing).toBeUndefined();
    e.threat.entries.clear(); unseen();
  });

  it('every kind in the vale has something to do, but nobody finds a king asleep', () => {
    for (const s of valeSpawns()) if (ENEMIES[s.enemy].rank === 'normal') expect(pastimesOf(ENEMIES[s.enemy]).length, s.enemy).toBeGreaterThan(1);
    expect(pastimesOf(ENEMIES.greymaw).some((q) => q.doing === 'sleep')).toBe(false);
  });

  it('wolves hunt, and now and then they really catch something', () => {
    let began = 0, caught = 0, away = 0;
    for (const [x, z] of [[118, 236], [70, 40], [-20, 6], [60, 0], [150, 230], [30, -20], [-60, 10], [90, 200]] as const) {
      teleportPlayer(zone, p, x, z); unseen(); step(120);
      const prey = begin(zone, p);
      if (!prey) continue;
      began++;
      const hunters = [...zone.enemies.values()].filter((e) => e.ai.state === 'hunt' && Math.hypot(e.move.x - prey.move.x, e.move.z - prey.move.z) < 45), from = { ...prey.move };
      step(230);
      expect(Math.hypot(prey.move.x - from.x, prey.move.z - from.z)).toBeGreaterThan(4);
      const now = prey.state as string;
      if (now === 'dead') { caught++; expect(hunters.some((e) => e.ai.doing === 'feed')).toBe(true); } else away++;
      // Afterwards everybody in sight goes back to what he was about.
      step(200);
      expect(calm(50).filter((e) => e.ai.state === 'hunt' || e.ai.state === 'flee')).toEqual([]);
    }
    console.log(`hunts: ${began} begun, ${caught} caught, ${away} got away`);
    expect(began).toBeGreaterThan(3); expect(caught).toBeGreaterThan(0);
  });
});
