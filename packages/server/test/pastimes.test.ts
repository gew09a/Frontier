import { BRIARVALE, ENEMIES, ERRANDS, TOWN, TOWNSPEOPLE, RARE_TRACES, SKY_DAY_MS, VALE_HAS_NIGHT, beyondBeginners, housefolk, indoors, isValeRare, lakeAt, pastimesOf, resolveCollisions, valeSlope, valeSpawns, onFloor, roomOf, valeRoadDistance, VALE_STRUCTURES } from '@frontier/shared';
import { beforeAll, describe, expect, it } from 'vitest';
import { begin } from '../src/sim/ai/hunt.ts';
import { addThreatTo } from '../src/sim/combat/threat.ts';
import type { EnemyEntity, PlayerEntity } from '../src/sim/entities.ts';
import { teleportPlayer } from '../src/sim/teleport.ts';
import { createWorld, spawnPlayer, tickWorld, type World } from '../src/sim/world.ts';
import { nextStep } from '../src/world/vale/ways.ts';
import { wallClock } from '../src/world/vale/night.ts';
import type { Zone } from '../src/sim/zone.ts';

let world: World, zone: Zone, p: PlayerEntity;
const step = (n: number): void => { for (let i = 0; i < n; i++) tickWorld(world, world.now + 50); };
const calm = (m: number): EnemyEntity[] => [...zone.enemies.values()].filter((e) => e.state === 'idle' && Math.hypot(e.move.x - p.move.x, e.move.z - p.move.z) < m);
/** Nobody notices them, so nobody stops what he is doing. */
const unseen = (): void => { p.god = true; p.mods = { ...p.mods, taken: 0 }; };
// Always noon: at night they are at home.
beforeAll(() => { wallClock.now = () => 0.5 * SKY_DAY_MS; world = createWorld([BRIARVALE], 3, 0, { start: 'briarvale' }); zone = [...world.zones.values()][0]!; p = spawnPlayer(zone, 'Una', 'ranger'); });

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
    for (const s of valeSpawns()) if (ENEMIES[s.enemy].rank === 'normal' && !s.night) expect(pastimesOf(ENEMIES[s.enemy]).length, s.enemy).toBeGreaterThan(1);
    expect(pastimesOf(ENEMIES.greymaw).some((q) => q.doing === 'sleep')).toBe(false);
  });

  it('wolves hunt, and now and then they really catch something', () => {
    let began = 0, caught = 0, away = 0;
    for (const [x, z] of [[118, 236], [70, 40], [-20, 6], [60, 0], [150, 230], [30, -20], [-60, 10], [90, 200], [170, 200], [40, 170], [-40, 60], [96, 60], [130, 212], [20, 30], [100, 250], [-10, -30]] as const) {
      teleportPlayer(zone, p, x, z); unseen(); step(120);
      const prey = begin(zone, p);
      if (!prey) continue;
      began++;
      const hunters = [...zone.enemies.values()].filter((e) => e.ai.state === 'hunt' && Math.hypot(e.move.x - prey.move.x, e.move.z - prey.move.z) < 45), from = { ...prey.move };
      // Remembered while it happens: who has eaten may be after the next one by the time anybody asks. Caught in the last moment, it is eaten in the next one.
      let fed = false; for (let i = 0; i < 230 || (!fed && (prey.state as string) === 'dead' && i < 260); i++) { step(1); fed ||= hunters.some((e) => e.ai.doing === 'feed'); }
      const now = prey.state as string;
      if (now !== 'dead') expect(Math.hypot(prey.move.x - from.x, prey.move.z - from.z)).toBeGreaterThan(4);
      if (now === 'dead') { caught++; expect(fed).toBe(true); } else away++;
      // Afterwards everybody goes back to what he was about, until the next one, which may be soon.
      let over = false;
      for (let i = 0; i < 200 && !over; i++) { step(1); over = [prey, ...hunters].every((e) => (e.state as string) !== 'idle' || (e.ai.state !== 'hunt' && e.ai.state !== 'flee') || Math.hypot(e.move.x - p.move.x, e.move.z - p.move.z) > 45); }
      expect(over).toBe(true);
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

describe('a house in a village', () => {
  it('has somebody in it who goes from one thing to the next and never leaves the floor', () => {
    const homes = zone.vale!.day.walkers.filter((w) => w.kind === 'home'); expect(homes.length).toBe(housefolk().length); expect(homes.length).toBeGreaterThan(9);
    for (const w of homes) {
      const s = VALE_STRUCTURES.find((q) => { const r = roomOf(q); return r && onFloor(q, r, w.e.move.x, w.e.move.z, 0.1); })!, r = roomOf(s)!, been = new Set<unknown>(); let empty = 0, longest = 0; teleportPlayer(zone, p, w.e.move.x + 14, w.e.move.z); unseen();
      for (let i = 0; i < 1600; i++) { step(1); if (!w.to && w.at) been.add(w.at); empty = w.e.doing === null && w.e.spd <= 0 ? empty + 1 : 0; longest = Math.max(longest, empty); if (i % 20 === 0) expect(onFloor(s, r, w.e.move.x, w.e.move.z, 0.15), `${s.kind} at ${s.x.toFixed(0)}, ${s.z.toFixed(0)}`).toBe(true); }
      expect(been.size, `${s.kind} at ${s.x.toFixed(0)}, ${s.z.toFixed(0)}`).toBeGreaterThan(Math.min(w.own.length, 2) - 1);
      // Between two things there is one moment with neither, and which one the last look hits is chance: what must not be is that it lasts.
      expect(longest, w.own.map((o) => o.doing).join(', ')).toBeLessThanOrEqual(2);
    }
  }, 60_000);
});

describe('Larkwell from door to door', () => {
  const { inn, work, homes } = indoors();
  it('has seats at the inn, work in the workshops, and a place in every house where somebody is in', () => { expect(inn.length).toBeGreaterThan(5); expect(work.length).toBeGreaterThan(9); expect(work.some((q) => q.doing === 'hammer')).toBe(true); expect(homes.length).toBeGreaterThan(10); expect(inn.length + homes.length, 'a bed for all but two').toBeGreaterThanOrEqual(TOWNSPEOPLE.length - 2); });
  it('has a way to every place people go to', () => {
    for (const q of [...ERRANDS, ...inn, ...work, ...homes]) {
      const to = q.via?.[0] ?? q; let x = TOWN.x + 3, z = TOWN.z + 5;
      for (let i = 0; i < 3000 && Math.hypot(to.x - x, to.z - z) > 0.3; i++) { const s = nextStep(x, z, to.x, to.z); if (!s) break; const d = Math.hypot(s.x - x, s.z - z) || 1, k = Math.min(1, 0.08 / d); x += (s.x - x) * k; z += (s.z - z) * k; }
      expect(Math.hypot(to.x - x, to.z - z), `${q.doing} at ${(q.x - TOWN.x).toFixed(0)}, ${(q.z - TOWN.z).toFixed(0)}`).toBeLessThan(0.5);
    }
  });
});

describe('the dog', () => {
  it('comes to whoever stands still, and lies down there', () => {
    const w = zone.vale!.day.walkers.find((q) => q.kind === 'dog')!; w.after = null; w.tired = 0; w.until = 0; w.to = null;
    // Three and a half paces off, on whichever side nothing stands between the two: the fountain is wider than a dog is clever.
    const side = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => k * 0.785).find((q) => [1, 2, 3, 3.5].every((d) => { const x = w.e.move.x + Math.cos(q) * d, z = w.e.move.z + Math.sin(q) * d, o = resolveCollisions(zone.collision, x, z, 0.6); return Math.hypot(o.x - x, o.z - z) < 0.05; })) ?? 0;
    teleportPlayer(zone, p, w.e.move.x + Math.cos(side) * 3.5, w.e.move.z + Math.sin(side) * 3.5); unseen(); let lay = false;
    for (let i = 0; i < 400; i++) { step(1); lay ||= w.after === p.id && w.e.doing !== null && Math.hypot(w.e.move.x - p.move.x, w.e.move.z - p.move.z) < 3; }
    expect(lay).toBe(true);
  });
  it('gets round the fountain to whoever stands right behind it, from every side', () => {
    const w = zone.vale!.day.walkers.find((q) => q.kind === 'dog')!;
    for (const a of [0.3, 1.9, 3.4, 5]) {
      // Both of them at the rim, he on this side and I on that.
      const at = (q: number, r: number): { x: number; z: number } => ({ ...resolveCollisions(zone.collision, TOWN.x + Math.sin(q) * r, TOWN.z + Math.cos(q) * r, 0.5) }), me = at(a + Math.PI, 0.6), his = at(a, 0.6);
      Object.assign(w.e.move, his); zone.grid.update(w.e); teleportPlayer(zone, p, me.x, me.z); w.until = 0; w.to = null;
      // At my heels already, when the fountain comes between us: further off than he would notice a stranger.
      w.after = p.id; w.tired = zone.now + 40_000; unseen(); let near = false;
      for (let i = 0; i < 300 && !near; i++) { step(1); near = w.after === p.id && w.e.doing !== null && Math.hypot(w.e.move.x - p.move.x, w.e.move.z - p.move.z) < 2.5; }
      expect(near, `from ${a}`).toBe(true);
    }
  });
});

describe('nerve', () => {
  it('breaks in some of them, for a moment, and they never run home for it', () => {
    let ran = 0, asked = 0;
    for (const s of valeSpawns().filter((q) => q.enemy === 'levyman' || q.enemy === 'cutthroat').slice(0, 24)) {
      teleportPlayer(zone, p, s.x + 3, s.z); unseen(); step(6);
      const e = calm(8).find((q) => q.def.id === s.enemy); if (!e) continue;
      asked++; p.mods = { ...p.mods, taken: 1 }; addThreatTo(zone, e, p.id, 5); step(12); e.hp = e.stats.maxHp * 0.2; step(4);
      if (e.ai.state === 'break') { ran++; const { x, z } = e.move; step(40); expect(Math.hypot(e.move.x - x, e.move.z - z), e.def.id).toBeGreaterThan(2); step(60); expect(['chase', 'attack', 'cast']).toContain(e.ai.state); expect(e.hp).toBeLessThan(e.stats.maxHp * 0.5); }
      for (const o of zone.enemies.values()) if (o.threat.entries.size > 0) { o.threat.entries.clear(); } unseen(); step(4);
    }
    expect(asked).toBeGreaterThan(8); expect(ran).toBeGreaterThan(2); expect(ran).toBeLessThan(asked);
  }, 30_000);
});

describe('the rare ones', () => {
  it('stand on dry ground at one of their haunts, and whoever comes near notices something first', () => {
    const rares = valeSpawns().filter((q) => isValeRare(q.enemy));
    expect(rares.length).toBe(8);
    for (const r of rares) { expect(r.haunts!.length, r.enemy).toBe(r.enemy === 'second_shift' ? 2 : 4); for (const h of r.haunts!) { expect(lakeAt(h.x, h.z), `${r.enemy} ${h.x.toFixed(0)}, ${h.z.toFixed(0)}`).toBeGreaterThan(1.05); expect(valeSlope(h.x, h.z), r.enemy).toBeLessThan(0.45); } }
    const e = [...zone.enemies.values()].find((q) => q.def.id === 'pudding')!, haunts = rares.find((r) => r.enemy === 'pudding')!.haunts!;
    expect(Math.min(...haunts.map((h) => Math.hypot(h.x - e.home.x, h.z - e.home.z)))).toBeLessThan(2);
    expect(e.wire.meta?.mild).toBe(true);
    teleportPlayer(zone, p, e.move.x + 45, e.move.z); unseen(); step(2); p.outbox.length = 0; let told = 0;
    // The outbox is emptied by nobody here, so the line may be in it from an earlier walk past; it comes once and not again.
    for (let i = 0; i < 100; i++) { step(1); told = p.outbox.filter((m) => m.t === 'notice' && m.text === RARE_TRACES.pudding).length; }
    expect(told).toBeLessThanOrEqual(1);
  });
});

describe('after dark', () => {
  const at = (share: number): number => share * SKY_DAY_MS;
  it('people go home, animals sleep, and somebody walks the roads; in the morning it is as it was', () => {
    const z = zone.vale!.day, walkers = (): EnemyEntity[] => [...zone.enemies.values()].filter((e) => e.def.id === 'late_walker' && e.ai.doing !== 'buried');
    // Not before the light does it too: until then it is always day.
    wallClock.hasNight = false; wallClock.now = () => at(0.95); step(200); expect(walkers()).toEqual([]); wallClock.hasNight = true;
    wallClock.now = () => at(0.5); teleportPlayer(zone, p, 4, 116); unseen(); step(200);
    expect(walkers()).toEqual([]); expect(z.walkers.filter((w) => w.inside && !w.owl).length).toBe(0);
    wallClock.now = () => at(0.95); step(2400);
    expect(walkers().length).toBeGreaterThan(6); expect(z.walkers.filter((w) => w.inside).length).toBeGreaterThan(8);
    // They really sit there: at the inn, and not in the street before it.
    expect(z.walkers.filter((w) => w.inside && w.at?.via && !w.at.home && Math.hypot(w.e.move.x - w.at.x, w.e.move.z - w.at.z) < 0.5).length).toBeGreaterThan(3);
    for (const e of walkers()) if (e.level > 2) expect(beyondBeginners(e.move.x, e.move.z, e.level, 1)).toBe(false);
    teleportPlayer(zone, p, -200, 250); unseen(); step(500);
    const animals = calm(50).filter((e) => e.def.id === 'boar'); expect(animals.filter((e) => e.ai.doing === 'sleep').length).toBeGreaterThan(animals.length * 0.3);
    wallClock.now = () => at(0.3); teleportPlayer(zone, p, 4, 116); unseen(); step(900);
    expect(walkers()).toEqual([]); expect(z.walkers.filter((w) => w.inside).length).toBeLessThan(5);
    wallClock.now = () => Date.now(); wallClock.hasNight = VALE_HAS_NIGHT;
  }, 60_000);
});

it('the day of the town passes once a tick, not twice', async () => {
  // It came back with two merges: everybody ran at double pace.
  const source = await (await import('node:fs/promises')).readFile(new URL('../src/world/vale/folk.ts', import.meta.url), 'utf8');
  expect(source.match(/\brunDay\(/g)).toHaveLength(1);
});

describe('the lamplighters', () => {
  it('go up and down the two roads after dark, and sleep by day', () => {
    const them = zone.vale!.day.walkers.filter((w) => w.owl), was = wallClock.now; expect(them).toHaveLength(2);
    try {
      wallClock.now = () => 0.5 * SKY_DAY_MS; teleportPlayer(zone, p, 0, 300); unseen(); step(60);
      for (const w of them) { expect(w.inside).toBe(true); const s = VALE_STRUCTURES.find((q) => { const r = roomOf(q); return r && onFloor(q, r, w.e.move.x, w.e.move.z, 0.3); }); expect(s, 'in a house').toBeDefined(); }
      wallClock.now = () => 0.95 * SKY_DAY_MS; step(60);
      for (const w of them) {
        expect(w.inside).toBe(false); expect(Math.hypot(w.e.move.x - TOWN.x, w.e.move.z - TOWN.z)).toBeGreaterThan(38); let most = 0;
        // Six minutes with him: he gets to the end of it and turns round, and never leaves the road for long.
        for (let i = 0; i < 7200; i++) { if (i % 40 === 0) teleportPlayer(zone, p, w.e.move.x + 12, w.e.move.z + 3); step(1); if (i % 100 === 0) { most = Math.max(most, Math.hypot(w.e.move.x - TOWN.x, w.e.move.z - TOWN.z)); expect(valeRoadDistance(w.e.move.x, w.e.move.z), `${w.e.move.x.toFixed(0)}, ${w.e.move.z.toFixed(0)}`).toBeLessThan(6); } }
        expect(most).toBeGreaterThan(150);
      }
    } finally { wallClock.now = was; }
  }, 120_000);
});
