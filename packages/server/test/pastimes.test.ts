import { BRIARVALE, ENEMIES, pastimesOf, resolveCollisions, valeSpawns } from '@frontier/shared';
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
      const now = prey.state as string;
      if (now !== 'dead') expect(Math.hypot(prey.move.x - from.x, prey.move.z - from.z)).toBeGreaterThan(4);
      if (now === 'dead') { caught++; expect(hunters.some((e) => e.ai.doing === 'feed')).toBe(true); } else away++;
      // Afterwards everybody in sight goes back to what he was about.
      step(200);
      expect(calm(50).filter((e) => e.ai.state === 'hunt' || e.ai.state === 'flee')).toEqual([]);
    }
    console.log(`hunts: ${began} begun, ${caught} caught, ${away} got away`);
    expect(began).toBeGreaterThan(3); expect(caught).toBeGreaterThan(0);
  });
});

describe('the town', () => {
  it('has people on errands, at work, and with something to say', () => {
    teleportPlayer(zone, p, 6, 112); unseen(); p.outbox.length = 0;
    const day = zone.vale!.day, from = day.walkers.map((w) => ({ x: w.e.move.x, z: w.e.move.z })), said: string[] = []; let busy = 0, all = 0, walked = 0;
    for (let i = 0; i < 1800; i++) {
      step(1);
      for (const ev of zone.events) if ((ev.ev as { e: string }).e === 'say') said.push((ev.ev as { text: string }).text);
      if (i % 100 === 0) for (const w of day.walkers) { all++; if (w.e.doing || w.e.spd > 0) busy++; }
    }
    walked = day.walkers.filter((w, i) => Math.hypot(w.e.move.x - from[i]!.x, w.e.move.z - from[i]!.z) > 2).length;
    expect(walked).toBeGreaterThan(12); expect(busy / all).toBeGreaterThan(0.8); expect(said.length).toBeGreaterThan(2);
    // Nobody walks through a house.
    for (const w of day.walkers) { const q = resolveCollisions(zone.collision, w.e.move.x, w.e.move.z, 0.3); expect(Math.hypot(q.x - w.e.move.x, q.z - w.e.move.z)).toBeLessThan(0.15); }
    // Whoever has done something hears about it.
    p.tales = { ...p.tales, done: [...p.tales.done, 'tale:greymaw'] }; day.talkAt = 0; day.told.delete(p); said.length = 0; teleportPlayer(zone, p, 2, 118);
    for (let i = 0; i < 1200; i++) { step(1); for (const ev of zone.events) if ((ev.ev as { e: string }).e === 'say') said.push((ev.ev as { text: string }).text); }
    expect(said.some((l) => l.includes('Una killed Greymaw'))).toBe(true);
    const smith = day.posts.find((q) => q.e.person!.id === 'borin')!.e;
    expect(smith.doing).toBe('hammer'); teleportPlayer(zone, p, smith.move.x + 2, smith.move.z + 1); step(20); expect(smith.doing).toBeNull();
  });
});
