import {
  AREAS, BRIARVALE, GOODS, INVENTORY_SIZE, LESSONS, PEOPLE, SANDBOX, STARTING_ABILITIES, TICK_MS, TALES, VALE_TALES, THINGS, TOWN, VALE_RESPAWNS, VENDORS, areaAt, itemPrice, itemWorth, resolveCollisions, rollItem, VALE_STRAW, valeSpawns, vendorGear,
  type EnemyId, type PersonId, type ServerMsg, type ThingId, type WireTale,
} from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import { damage } from '../src/sim/combat/damage.ts';
import { die } from '../src/sim/combat/death.ts';
import { setLevel } from '../src/sim/combat/progression.ts';
import { refreshBuild } from '../src/world/talents.ts';
import { snapshotAttacker } from '../src/sim/combat/rules.ts';
import type { NpcEntity } from '../src/sim/entities.ts';
import { createWorld, spawnPlayer, tickWorld } from '../src/sim/world.ts';
import { interactMeta } from '../src/world/interact.ts';
import { changePurse } from '../src/world/purse.ts';
import { diffTales, taleLogFrom } from '../src/db/tales.ts';
import { acceptTale, finishTale, setTale, taleMark, talesAt } from '../src/world/vale/tales.ts';
import { teleportPlayer } from '../src/sim/teleport.ts';
import { createArena, emptyField, type Arena, type SimPlayer } from '../../../tests/bots/arena.ts';

/** Those of Briarvale. The regions have their own tests. */
const TALE_IDS = VALE_TALES.map((t) => t.id);

function setup(classId: 'warrior' | 'mage' | 'ranger' = 'warrior'): { a: Arena; s: SimPlayer } {
  const a = createArena(BRIARVALE, 3);
  const s = a.join(classId);
  a.run(100);
  return { a, s };
}
const person = (a: Arena, id: PersonId): NpcEntity => [...a.zone.npcs.values()].find((e) => e.person?.id === id)!;
const things = (a: Arena, id: ThingId): NpcEntity[] => [...a.zone.npcs.values()].filter((e) => e.thing?.id === id);
function put(a: Arena, s: SimPlayer, x: number, z: number): void {
  s.p.move.x = x; s.p.move.z = z; s.p.move.y = a.zone.collision.height(x, z);
  a.zone.grid.update(s.p);
  a.run(50);
}
const goTo = (a: Arena, s: SimPlayer, e: NpcEntity): void => put(a, s, e.move.x + 1.1, e.move.z + 1.1);
const last = <T extends ServerMsg['t']>(s: SimPlayer, t: T): Extract<ServerMsg, { t: T }> => s.messages.findLast((m): m is Extract<ServerMsg, { t: T }> => m.t === t)!;
const notices = (s: SimPlayer): string[] => s.messages.flatMap((m) => (m.t === 'notice' ? [m.text] : []));
const status = (s: SimPlayer, id: string): string | undefined => last(s, 'talk').tales.find((t) => t.id === `tale:${id}`)?.status;
const tale = (s: SimPlayer, id: string): WireTale | undefined => last(s, 'tales').log.find((t) => t.id === `tale:${id}`);
function kill(a: Arena, s: SimPlayer, enemy: EnemyId, n = 1): void {
  for (const e of [...a.zone.enemies.values()].filter((x) => x.def.id === enemy && x.state !== 'dead').slice(0, n)) { e.credit.add(s.p.id); die(a.zone, e, s.p.id); }
  a.run(50);
}
const rich = (s: SimPlayer, coins: number): void => { s.p.inv = changePurse(s.p.inv, coins); };

describe('cliffs', () => {
  it('nobody shoots from a place enemies cannot reach', () => {
    const { a, s } = setup('ranger');
    // Any ledge will do: a place on top, and one at its foot that no player could climb up from.
    const w = a.zone.collision, { minX, maxX, minZ, maxZ } = BRIARVALE.bounds;
    let found: { x: number; z: number; ux: number; uz: number } | null = null;
    for (let x = minX + 40; x < maxX - 40 && !found; x += 3) for (let z = minZ + 40; z < maxZ - 40 && !found; z += 3) for (const [ux, uz] of [[1, 0], [0, 1], [-1, 0], [0, -1]] as const) {
      const free = (k: number) => { const p = resolveCollisions(w, x + ux * k, z + uz * k, 0.9); return Math.hypot(p.x - x - ux * k, p.z - z - uz * k) < 0.01; };
      if (w.height(x, z) - w.height(x + ux * 9, z + uz * 9) > 6 && Math.abs(w.height(x, z) - w.height(x - ux * 3, z - uz * 3)) < 1 && [0, 2, 4, 6, 8, 9, 10].every(free) && areaAt(x, z) === null) { found = { x, z, ux, uz }; break; }
    }
    expect(found).not.toBeNull();
    const { x, z, ux, uz } = found!, wolf = a.enemy('wolf');
    s.p.hp = s.p.stats.maxHp = 1e6;
    put(a, s, x, z);
    Object.assign(wolf.move, { x: x + ux * 9, z: z + uz * 9, y: w.height(x + ux * 9, z + uz * 9) });
    wolf.home.x = wolf.move.x; wolf.home.z = wolf.move.z; a.zone.grid.update(wolf);
    damage(a.zone, snapshotAttacker(s.p), wolf, { base: 1, coeff: 0, school: 'physical', abil: 'cleave', kind: 'direct' });
    // Either it comes, the long way round the rock if need be, or it soon turns its back on him, and then nothing touches it, and at home it is as well as ever: up here there is nothing to be had.
    const near = (): boolean => Math.hypot(wolf.move.x - s.p.move.x, wolf.move.z - s.p.move.z) < 3.5; let came = false, gave = -1;
    for (let t = 0; t < 14_000 && !came && gave < 0; t += 100) { a.run(100); came = near(); if (wolf.state === 'evade') gave = t; }
    expect(came || gave >= 0, `after 14 s ${wolf.state}, ${Math.hypot(wolf.move.x - s.p.move.x, wolf.move.z - s.p.move.z).toFixed(1)} m off`).toBe(true);
    if (came) return;
    expect(gave).toBeLessThan(5000);
    const hp = wolf.hp; damage(a.zone, snapshotAttacker(s.p), wolf, { base: 50, coeff: 0, school: 'physical', abil: 'cleave', kind: 'direct' }); expect(wolf.hp).toBeGreaterThanOrEqual(hp);
    a.run(11_000); expect(wolf.hp).toBe(wolf.stats.maxHp);
  });
});

describe('a new face in Larkwell', () => {
  it('knows two things, has nothing, and stands in the middle of town', () => {
    const { a, s } = setup();
    expect(Object.keys(s.p.self.known)).toEqual(STARTING_ABILITIES.warrior);
    expect(s.p.inv).toMatchObject({ coins: 0, goods: {} });
    expect(Math.hypot(s.p.move.x - TOWN.x, s.p.move.z - TOWN.z)).toBeLessThan(TOWN.safe);
    const fourth = LESSONS.warrior.find((l) => l.rank === 1)!.abil;
    setLevel(a.zone, s.p, 10);
    const req = s.cast(fourth, null);
    a.run(100);
    expect(s.result(req)).toBe('untrained');
  });

  it('meets no enemy inside the walls, whatever it brings along', () => {
    const { a, s } = setup();
    const boar = a.enemy('boar');
    put(a, s, boar.move.x + 2, boar.move.z);
    a.run(1500);
    expect(boar.state).toBe('combat');
    put(a, s, TOWN.x, TOWN.z + 8);
    a.run(8000);
    expect(Math.hypot(boar.move.x - TOWN.x, boar.move.z - TOWN.z)).toBeGreaterThan(TOWN.safe - 1);
    expect(boar.state).not.toBe('combat');
  });

  it('wakes at the nearest grave after dying, not in the middle of the map', () => {
    const { a, s } = setup();
    const far = VALE_RESPAWNS.at(-1)!, die = (): void => {
      damage(a.zone, snapshotAttacker(a.enemy('boar')), s.p, { base: 1e6, coeff: 0, school: 'fire', abil: 'cleave', kind: 'direct' });
      a.run(100);
      expect(s.p.state).toBe('dead');
      s.do({ t: 'respawn' });
      a.run(100);
    };
    setLevel(a.zone, s.p, far.from);
    put(a, s, far.x + 12, far.z);
    die();
    expect(Math.hypot(s.p.move.x - far.x, s.p.move.z - far.z)).toBeLessThan(8);
    // A beginner who has strayed that far wakes up among things they can fight. (Nobody can be hurt just after waking.)
    a.run(12_000);
    setLevel(a.zone, s.p, 1);
    put(a, s, far.x + 12, far.z);
    die();
    const woke = VALE_RESPAWNS.reduce((b, r) => (Math.hypot(r.x - s.p.move.x, r.z - s.p.move.z) < Math.hypot(b.x - s.p.move.x, b.z - s.p.move.z) ? r : b));
    expect(woke.from).toBe(1);
  });

  it('finds places once each, for a little experience', () => {
    const { a, s } = setup();
    const { xp } = s.p.self;
    a.run(600);
    expect(s.p.seen).toEqual(['larkwell']);
    const at = a.enemy('boar').move;
    put(a, s, at.x, at.z);
    a.run(600);
    expect(s.p.seen).toContain('goldmeadow');
    expect(s.p.self.xp).toBeGreaterThan(xp);
    expect(last(s, 'places').seen).toEqual(s.p.seen);
    const n = a.events('discovered').length;
    a.run(1200);
    expect(a.events('discovered')).toHaveLength(n);
  });
});

describe('tales', () => {
  it('strings together: talk, talk, kill, paid', () => {
    const { a, s } = setup();
    goTo(a, s, person(a, 'alda'));
    expect(interactMeta(a.zone, s.p, person(a, 'alda'))).toMatchObject({ use: 'talk', usable: true, who: 'alda', quest: 'available', mark: '!' });
    s.do({ t: 'interact', id: person(a, 'alda').id });
    a.run(50);
    expect(last(s, 'talk')).toMatchObject({ who: 'alda' });
    expect(status(s, 'welcome')).toBe('available');
    // Not offered yet, and not by asking for it either.
    s.do({ t: 'quest', action: 'accept', questId: 'tale:farm' });
    a.run(50);
    expect(s.p.tales.active).toEqual([]);
    s.do({ t: 'quest', action: 'accept', questId: 'tale:welcome' });
    a.run(50);
    expect(status(s, 'welcome')).toBe('active');
    expect(tale(s, 'welcome')).toMatchObject({ status: 'ready', parts: [0], goals: [{ x: PEOPLE.hobb.x, z: PEOPLE.hobb.z }] });
    // Alda is not the one to hand it in to.
    s.do({ t: 'quest', action: 'turnin', questId: 'tale:welcome' });
    a.run(50);
    expect(notices(s)).toContain(`${PEOPLE.hobb.name} is waiting to hear about that.`);

    goTo(a, s, person(a, 'hobb'));
    const before = s.p.self.xp;
    s.do({ t: 'quest', action: 'turnin', questId: 'tale:welcome' });
    a.run(50);
    expect(s.p.tales.done).toEqual(['tale:welcome']);
    expect(s.p.self.xp - before).toBe(TALES['tale:welcome']!.rewards.xp);
    expect(s.p.inv.coins).toBe(TALES['tale:welcome']!.rewards.coins);
    expect(status(s, 'lesson')).toBe('available');
    setTale(s.p, 'tale:lesson', 'done');
    goTo(a, s, person(a, 'alda'));
    s.do({ t: 'interact', id: person(a, 'alda').id });
    a.run(50);
    expect(status(s, 'farm')).toBe('available');
    s.do({ t: 'quest', action: 'accept', questId: 'tale:farm' });
    a.run(50);
    goTo(a, s, person(a, 'odo'));
    s.do({ t: 'quest', action: 'turnin', questId: 'tale:farm' });
    s.do({ t: 'quest', action: 'accept', questId: 'tale:boars' });
    a.run(100);
    expect(tale(s, 'boars')).toMatchObject({ status: 'active', parts: [0] });
    kill(a, s, 'wolf', 2);
    expect(s.p.tales.active[0]!.parts).toEqual([0]);
    kill(a, s, 'boar', 12);
    const boars = TALES['tale:boars']!.goals[0]!;
    expect(tale(s, 'boars')).toMatchObject({ status: 'ready', parts: [boars.t === 'kill' ? boars.count : NaN] });
    s.p.inv = { ...s.p.inv, bag: Array.from({ length: INVENTORY_SIZE }, (_, i) => rollItem('sword', 1, 'common', () => 0.5, `x${i}`)) };
    s.do({ t: 'quest', action: 'turnin', questId: 'tale:boars' });
    a.run(50);
    expect(notices(s)).toContain('Your bag is full. Make room for the reward first.');
    expect(s.p.tales.done).not.toContain('tale:boars');
    s.p.inv = { ...s.p.inv, bag: [] };
    s.do({ t: 'quest', action: 'turnin', questId: 'tale:boars' });
    s.do({ t: 'quest', action: 'turnin', questId: 'tale:boars' });
    a.run(50);
    expect(s.p.inv.bag).toHaveLength(1);
    expect(s.p.tales.done.filter((t) => t === 'tale:boars')).toHaveLength(1);
  });

  it('sends each class to its own trainer', () => {
    for (const [classId, who] of [['warrior', 'ysolde'], ['mage', 'quillon'], ['ranger', 'tamsin']] as const) {
      const { a, s } = setup(classId);
      setTale(s.p, 'tale:lesson', 'ready');
      a.run(50);
      goTo(a, s, person(a, who));
      s.do({ t: 'interact', id: person(a, who).id });
      a.run(50);
      expect(status(s, 'lesson')).toBe('ready');
      expect(last(s, 'talk').services).toContain('train');
    }
  });

  it('puts things to work, which take their time to come back', () => {
    const { a, s } = setup();
    const sack = things(a, 'seed_sack')[0]!;
    goTo(a, s, sack);
    expect(interactMeta(a.zone, s.p, sack)).toMatchObject({ usable: false });
    s.do({ t: 'interact', id: sack.id });
    a.run(100);
    expect(s.p.casting).toBeNull();
    setTale(s.p, 'tale:seed', 'active');
    a.run(50);
    expect(interactMeta(a.zone, s.p, sack)).toMatchObject({ use: 'work', usable: true, prompt: THINGS.seed_sack.verb });
    expect(tale(s, 'seed')!.goals.length).toBeGreaterThan(1);
    s.do({ t: 'interact', id: sack.id });
    a.run(THINGS.seed_sack.ms + 200);
    expect(s.p.tales.active[0]!.parts).toEqual([1]);
    expect(sack.state).toBe('dead');
    s.do({ t: 'interact', id: sack.id });
    a.run(THINGS.seed_sack.ms + 200);
    expect(s.p.tales.active[0]!.parts).toEqual([1]);
    a.run(THINGS.seed_sack.backMs);
    expect(sack.state).toBe('idle');
  });

  it('counts those of the level of the quest, and not whatever has the same name', () => {
    const { a, s } = setup(), boars = [...a.zone.enemies.values()].filter((e) => e.def.id === 'boar'), fell = (level: number): void => { const e = boars.find((x) => x.level === level && x.state !== 'dead')!; e.credit.add(s.p.id); die(a.zone, e, s.p.id); a.run(50); };
    setTale(s.p, 'tale:boars', 'active');
    fell(2); expect(tale(s, 'boars')!.parts).toEqual([1]);
    fell(6); expect(tale(s, 'boars')!.parts, 'one from the moor in the north').toEqual([1]);
    fell(1); expect(tale(s, 'boars')!.parts).toEqual([2]);
  });

  it('leads to the place from afar, and once one is there to the nearest that is still alive', () => {
    const { a, s } = setup(), at = AREAS.southwood, wolves = [...a.zone.enemies.values()].filter((e) => e.def.id === 'wolf' && Math.hypot(e.home.x - at.x, e.home.z - at.z) < at.r), goal = (): { x: number; z: number; r: number } => tale(s, 'pelts')!.goals[0]!;
    setTale(s.p, 'tale:pelts', 'active'); s.p.god = true;
    teleportPlayer(a.zone, s.p, 0, 131); a.run(1500); expect(goal()).toEqual({ x: at.x, z: at.z, r: Math.round(at.r * 0.85), g: 0 });
    teleportPlayer(a.zone, s.p, at.x, at.z); a.run(1500);
    for (let i = 0; i < 3; i++) {
      const g = goal(), near = wolves.filter((e) => e.state !== 'dead' && e.level >= 3 && e.level <= 6).sort((x, y) => Math.hypot(x.home.x - s.p.move.x, x.home.z - s.p.move.z) - Math.hypot(y.home.x - s.p.move.x, y.home.z - s.p.move.z))[0]!;
      expect(Math.hypot(near.home.x - g.x, near.home.z - g.z)).toBeLessThan(1.5); expect(g.r).toBe(12);
      for (const e of wolves) if (Math.hypot(e.home.x - g.x, e.home.z - g.z) < 3 && e.state !== 'dead') { e.credit.add(s.p.id); die(a.zone, e, s.p.id); }
      a.run(1500);
    }
  });
  it('leaves nobody without luck for long', () => {
    const { a, s } = setup();
    const t = Object.values(TALES).find((x) => x.goals[0]!.t === 'collect')!, g = t.goals[0]!;
    if (g.t !== 'collect') throw new Error('unreachable');
    setTale(s.p, t.id, 'active');
    a.zone.rng = () => 0.999;
    kill(a, s, g.from[0]!, 4); expect(s.p.tales.active[0]!.parts).toEqual([0]);
    kill(a, s, g.from[0]!, 1); expect(s.p.tales.active[0]!.parts).toEqual([1]);
    // And never more of them than a third over the average: with nine they have all the wax, however the dice fall.
    kill(a, s, g.from[0]!, Math.round((g.count / g.chance) * 1.3) - 5); expect(s.p.tales.active[0]!.parts).toEqual([g.count]);
    // The next time one begins anew.
    setTale(s.p, t.id, 'active'); kill(a, s, g.from[0]!, 1); expect(s.p.tales.active[0]!.parts).toEqual([0]);
  });

  it('calls nobody back for what he has outgrown, still gives it to whoever asks, and lets him go on to the next page', () => {
    const { a, s } = setup(), p = s.p, at = (who: 'marta' | 'odo'): string[] => talesAt(p, who).map((o) => `${o.id} ${o.status}`);
    p.tales = { active: [], done: ['tale:welcome', 'tale:lesson', 'tale:drill_warrior', 'tale:farm'] };
    p.level = 2; expect(at('marta')).toContain('tale:seed available'); expect(taleMark(p, 'marta')).toBe('available'); expect(at('odo')).toEqual(['tale:boars available']);
    p.level = 5; expect(at('marta')).toContain('tale:seed past'); expect(taleMark(p, 'marta')).toBeNull();
    expect(at('odo')).toEqual(['tale:bees available', 'tale:boars past']); expect(taleMark(p, 'odo')).toBe('available');
    goTo(a, s, person(a, 'marta')); s.do({ t: 'quest', action: 'accept', questId: 'tale:seed' }); a.run(50);
    expect(tale(s, 'seed')).toMatchObject({ status: 'active' });
  });

  it('can be put down and taken up again', () => {
    const { a, s } = setup();
    setTale(s.p, 'tale:boars', 'active');
    kill(a, s, 'boar', 3);
    s.do({ t: 'quest', action: 'abandon', questId: 'tale:boars' });
    a.run(50);
    expect(last(s, 'tales').log).toEqual([]);
    goTo(a, s, person(a, 'odo'));
    s.do({ t: 'quest', action: 'accept', questId: 'tale:boars' });
    a.run(50);
    expect(tale(s, 'boars')!.parts).toEqual([0]);
  });

  it('can all be done, in some order, with nothing but the map and the people in it', () => {
    const { a, s } = setup();
    // What a trainer asks, he asks of his own.
    const mine = TALE_IDS.filter((id) => [undefined, 'warrior'].includes(TALES[id]!.classId)), left = new Set<string>(mine);
    for (let round = 0; left.size > 0 && round < 60; round++) {
      const before = left.size;
      for (const id of [...left]) {
        const t = TALES[id]!;
        // Whoever has outgrown a place goes on without its work, and setTale below fills in what lies behind.
        if (s.p.tales.done.includes(id)) { left.delete(id); continue; }
        if (s.p.level < t.minLevel) setLevel(a.zone, s.p, t.minLevel);
        if (!talesAt(s.p, t.giver).some((o) => o.id === id && (o.status === 'available' || o.status === 'past'))) continue;
        expect(acceptTale(s.p, t.giver, id)).toBe(true);
        for (const g of t.goals) {
          if (g.t === 'use') expect(things(a, g.thing).length, `${id}: ${g.thing}`).toBeGreaterThanOrEqual(g.count);
          if (g.t === 'kill') expect([...valeSpawns(), ...VALE_STRAW].filter((e) => g.enemies.includes(e.enemy)).length, id).toBeGreaterThanOrEqual(Math.min(g.count, 6));
          if (g.t === 'collect') expect(valeSpawns().some((e) => g.from.includes(e.enemy)), id).toBe(true);
        }
        setTale(s.p, id, 'ready');
        s.p.inv = { ...s.p.inv, bag: [] };
        const ender = typeof t.ender === 'string' ? t.ender : t.ender.warrior;
        expect(finishTale(a.zone, s.p, ender, id), id).toBe(true);
        left.delete(id);
      }
      expect(left.size, `stuck with ${[...left].join()}`).toBeLessThan(before);
    }
    expect(s.p.tales).toMatchObject({ active: [] });
    expect(s.p.tales.done.filter((id) => !id.includes('#'))).toHaveLength(mine.length);
  });

  it('is told in rows, and read back from them', () => {
    const log = { active: [{ id: 'tale:boars', parts: [3] }], done: ['tale:welcome', 'tale:farm'] };
    const all = diffTales(null, log);
    expect(all.remove).toBe('others');
    expect(taleLogFrom(all.put)).toEqual(log);
    expect(diffTales(log, log)).toEqual({ remove: [], put: [] });
    const next = { active: [{ id: 'tale:seed', parts: [0] }], done: ['tale:welcome', 'tale:farm', 'tale:boars'] };
    const d = diffTales(log, next);
    expect(d.remove).toEqual([]);
    expect(d.put.map((r) => [r.tale_id, r.status])).toEqual([['tale:boars', 'done'], ['tale:seed', 'active']]);
    // Somebody who was half way round before the way was laid anew: what no longer exists goes, what asks for something else now starts over, and what he has done he has done.
    const old = taleLogFrom([...['welcome', 'lesson', 'farm', 'boars', 'wolves', 'trapper'].map((id) => ({ tale_id: `tale:${id}`, status: 'done' as const, parts: null })), { tale_id: 'tale:wolves#home', status: 'done', parts: null }, { tale_id: 'tale:bounds', status: 'active', parts: [1, 0, 0, 1, 0] }, { tale_id: 'tale:lake', status: 'active', parts: [0] }, { tale_id: 'tale:snares', status: 'active', parts: [4] }]);
    expect(old.done).toContain('tale:wolves#home'); expect(old.active).toEqual([{ id: 'tale:lake', parts: [0, 0] }, { id: 'tale:snares', parts: [4] }]);
    // From an older or a newer version of the game.
    expect(taleLogFrom([{ tale_id: 'tale:gone', status: 'done', parts: null }, { tale_id: 'tale:boars', status: 'active', parts: [3, 4] }, { tale_id: 'tale:seed', status: 'active', parts: [900] }])).toEqual({ done: [], active: [{ id: 'tale:boars', parts: [0] }, { id: 'tale:seed', parts: [6] }] });
  });
});

describe('trade', () => {
  const smith = (Object.values(PEOPLE).find((p) => p.vendor && vendorGear(p.vendor, 'warrior').length > 0))!, cook = Object.values(PEOPLE).find((p) => p.vendor && VENDORS[p.vendor].goods.length > 0)!;

  it('opens only at the counter, and closes when you walk off', () => {
    const { a, s } = setup();
    const e = person(a, smith.id);
    s.do({ t: 'service', npc: e.id, what: 'trade' });
    a.run(50);
    expect(s.p.shop).toBeNull();
    goTo(a, s, e);
    s.do({ t: 'service', npc: e.id, what: 'trade' });
    a.run(50);
    expect(last(s, 'shop')).toMatchObject({ npc: e.id, vendor: smith.vendor });
    put(a, s, TOWN.x, TOWN.z);
    expect(last(s, 'shop')).toMatchObject({ npc: e.id, vendor: null });
    s.do({ t: 'trade', action: 'buy', id: vendorGear(smith.vendor!, 'warrior')[0]!.uid });
    a.run(50);
    expect(s.p.inv.bag).toEqual([]);
  });

  it('closes for whoever travels, and serves nobody from afar', () => {
    const { a, s } = setup();
    const e = person(a, smith.id);
    goTo(a, s, e);
    s.do({ t: 'service', npc: e.id, what: 'trade' });
    rich(s, 9999);
    a.run(50);
    expect(s.p.shop).not.toBeNull();
    // Gone and asking in the same moment.
    s.p.move.x = 200; s.p.move.z = 200;
    s.do({ t: 'trade', action: 'buy', id: vendorGear(smith.vendor!, 'warrior')[0]!.uid });
    a.run(50);
    expect(s.p.inv.bag).toEqual([]);
    expect(s.p.shop).toBeNull();
  });

  it('keeps a storehouse, as every town does', () => {
    const { a, s } = setup();
    const chest = [...a.zone.npcs.values()].find((e) => e.role === 'storehouse_chest')!, it = rollItem('sword', 3, 'rare', () => 0.5, 'mine');
    s.p.inv = { ...s.p.inv, bag: [it] };
    goTo(a, s, chest);
    expect(interactMeta(a.zone, s.p, chest)).toMatchObject({ use: 'bank', usable: true });
    s.do({ t: 'interact', id: chest.id });
    a.run(50);
    s.do({ t: 'bank', action: 'deposit', uid: 'mine' });
    a.run(50);
    expect(s.p.bank).toEqual([it]);
  });

  it('takes the price, once per click, and never more than there is', () => {
    const { a, s } = setup();
    const e = person(a, smith.id), piece = vendorGear(smith.vendor!, 'warrior')[0]!, price = itemPrice(piece);
    goTo(a, s, e);
    s.do({ t: 'service', npc: e.id, what: 'trade' });
    rich(s, price * 2 - 1);
    const { coins } = s.p.inv;
    s.do({ t: 'trade', action: 'buy', id: piece.uid });
    s.do({ t: 'trade', action: 'buy', id: piece.uid });
    a.run(50);
    expect(s.p.inv.coins).toBe(coins - price);
    expect(s.p.inv.bag).toHaveLength(1);
    expect(s.p.inv.bag[0]!.uid).not.toBe(piece.uid);

    const mine = s.p.inv.bag[0]!;
    s.do({ t: 'trade', action: 'sell', id: mine.uid });
    s.do({ t: 'trade', action: 'sell', id: mine.uid });
    a.run(50);
    expect(s.p.inv).toMatchObject({ bag: [], coins: coins - price + itemWorth(mine) });
    expect(last(s, 'shop').buyback).toEqual([mine]);
    s.do({ t: 'trade', action: 'buyback', id: mine.uid });
    s.do({ t: 'trade', action: 'buyback', id: mine.uid });
    a.run(50);
    expect(s.p.inv).toMatchObject({ bag: [mine], coins: coins - price });
    expect(last(s, 'shop').buyback).toEqual([]);
  });

  it('pays less for a thing than it asks for it', () => {
    for (const v of Object.values(PEOPLE)) if (v.vendor) for (const c of ['warrior', 'mage', 'ranger'] as const) for (const i of vendorGear(v.vendor, c)) expect(itemWorth(i)).toBeLessThan(itemPrice(i));
    for (const g of Object.values(GOODS)) if (g.price > 0) expect(g.worth).toBeLessThan(g.price);
  });

  it('sells goods by the handful and buys everything nobody needs', () => {
    const { a, s } = setup();
    const e = person(a, cook.id), id = VENDORS[cook.vendor!].goods[0]!, def = GOODS[id]!;
    goTo(a, s, e);
    s.do({ t: 'service', npc: e.id, what: 'trade' });
    rich(s, def.price * 5);
    s.do({ t: 'trade', action: 'buy', id, n: 3 });
    a.run(50);
    expect(s.p.inv).toMatchObject({ goods: { [id]: 3 }, coins: def.price * 2 });
    const junk = Object.values(GOODS).find((g) => g.kind === 'junk')!;
    s.p.inv = changePurse(s.p.inv, 0, { [junk.id]: 4 });
    s.do({ t: 'sellJunk' });
    a.run(50);
    expect(s.p.inv).toMatchObject({ goods: { [id]: 3 }, coins: def.price * 2 + junk.worth * 4 });
    s.do({ t: 'trade', action: 'sell', id, n: 99 });
    a.run(50);
    expect(s.p.inv.goods).toEqual({});
  });
});

describe('trainers', () => {
  it('teach their own class, in order, for money, at the right level', () => {
    const { a, s } = setup('mage');
    const e = person(a, 'quillon'), first = LESSONS.mage[0]!;
    s.do({ t: 'train', abil: first.abil });
    goTo(a, s, person(a, 'ysolde'));
    s.do({ t: 'service', npc: person(a, 'ysolde').id, what: 'train' });
    a.run(50);
    expect(s.p.trainerOpen).toBeNull();
    goTo(a, s, e);
    s.do({ t: 'service', npc: e.id, what: 'train' });
    s.do({ t: 'train', abil: first.abil });
    a.run(50);
    expect(last(s, 'trainer')).toEqual({ t: 'trainer', npc: e.id, open: true });
    expect(s.p.self.known[first.abil] ?? 0).toBe(first.rank - 1);
    setLevel(a.zone, s.p, first.level);
    rich(s, first.cost);
    s.do({ t: 'train', abil: first.abil });
    s.do({ t: 'train', abil: first.abil });
    a.run(50);
    expect(s.p.self.known[first.abil]).toBe(first.rank);
    expect(s.p.inv.coins).toBe(0);
    expect(a.events('learned')).toHaveLength(1);
  });

  it('make abilities stronger, also what they leave behind', () => {
    // Nothing in the way of a clear shot.
    const a = createArena(emptyField([{ enemy: 'boar', x: 0, z: 0, roam: 0, level: 1 }])), s = a.join('mage', 0, 14);
    setLevel(a.zone, s.p, 10);
    const boar = a.enemy('boar');
    const hits = (rank: number): number => {
      s.p.skills = { firebolt: rank };
      refreshBuild(s.p);
      boar.hp = 1e6;
      a.zone.rng = () => 0.5;
      put(a, s, boar.move.x + 12, boar.move.z);
      s.p.target = boar.id;
      s.face(boar.id);
      const from = a.log.length, req = s.cast('firebolt', boar.id);
      a.run(4000, () => { s.p.hp = s.p.stats.maxHp; return false; });
      expect(s.result(req)).toBeNull();
      const e = a.log.slice(from).find((x) => x.e === 'dmg' && x.abil === 'firebolt');
      return e?.e === 'dmg' ? e.amt : 0;
    };
    const one = hits(1), four = hits(4);
    expect(one).toBeGreaterThan(0);
    expect(four / one).toBeCloseTo(1.21, 1);
  });
});

describe('food, drink and a bed', () => {
  it('heals over a meal, unless somebody comes', () => {
    const { a, s } = setup();
    s.p.hp = 1;
    s.p.inv = changePurse(s.p.inv, 0, { bread: 3 });
    s.do({ t: 'useGood', id: 'bread' });
    a.run(3000);
    expect(s.p.inv.goods).toEqual({ bread: 2 });
    expect(s.p.hp).toBeGreaterThan(s.p.stats.maxHp * 0.08);
    expect(s.p.activeAuras.map((x) => x.def.id)).toContain('eating');
    const boar = a.enemy('boar');
    put(a, s, boar.move.x + 2, boar.move.z);
    a.run(2500);
    expect(s.p.self.combat).toBe(true);
    expect(s.p.activeAuras.map((x) => x.def.id)).not.toContain('eating');
    s.do({ t: 'useGood', id: 'bread' });
    a.run(50);
    expect(s.p.inv.goods).toEqual({ bread: 2 });
    expect(notices(s)).toContain('Not while you are fighting.');
  });

  it('gives one potion at a time', () => {
    const { a, s } = setup();
    s.p.hp = 1;
    s.p.inv = changePurse(s.p.inv, 0, { potion: 2 });
    s.do({ t: 'useGood', id: 'potion' });
    a.run(50);
    const { hp } = s.p;
    expect(hp).toBeGreaterThan(20);
    s.p.hp = 1;
    s.do({ t: 'useGood', id: 'potion' });
    a.run(50);
    expect(s.p.hp).toBeLessThan(hp);
    expect(s.p.inv.goods).toEqual({ potion: 1 });
    expect(a.events('consume')).toHaveLength(1);
  });

  it('makes a night at the inn pay', () => {
    const { a, s } = setup();
    const inn = Object.values(PEOPLE).find((p) => p.inn)!;
    kill(a, s, 'boar', 1);
    const plain = a.events('xp').at(-1)!.amt;
    goTo(a, s, person(a, inn.id));
    s.do({ t: 'service', npc: person(a, inn.id).id, what: 'rest' });
    a.run(50);
    expect(s.p.activeAuras.map((x) => x.def.id)).toContain('rested');
    kill(a, s, 'boar', 1);
    expect(a.events('xp').filter((e) => e.reason === 'kill').at(-1)!.amt).toBeGreaterThan(plain * 1.1);
  });
});

describe('spoils', () => {
  it('come with coins, and nothing is taken twice', () => {
    const { a, s } = setup();
    const before = s.p.inv.coins;
    for (let i = 0; i < 6; i++) {
      const e = a.enemy('cutthroat', i);
      put(a, s, e.move.x + 1, e.move.z);
      e.credit.add(s.p.id);
      die(a.zone, e, s.p.id);
      s.p.hp = s.p.stats.maxHp;
      s.do({ t: 'loot', id: e.id });
      s.do({ t: 'loot', id: e.id });
      a.run(50);
    }
    const got = a.events('loot').reduce((n, e) => n + (e.coins ?? 0), 0);
    expect(got).toBeGreaterThan(0);
    expect(s.p.inv.coins - before).toBe(got);
  });
});

describe('ways out', () => {
  it('leads from the training ground to Larkwell and back', async () => {
    const world = createWorld([SANDBOX, BRIARVALE], 1, 1000, { start: 'briarvale' });
    const vale = world.zones.get('briarvale')!, yard = world.zones.get('sandbox')!;
    const p = spawnPlayer(vale, 'Asta', 'warrior');
    const step = (n: number): void => { for (let i = 0; i < n; i++) tickWorld(world, world.now + TICK_MS); };
    const use = (zone: typeof vale, to: string): void => {
      const stone = [...zone.npcs.values()].find((e) => e.role === 'waystone' && e.to?.zone === to)!;
      p.move.x = stone.move.x + 1.2; p.move.z = stone.move.z + 1.2;
      zone.grid.update(p);
      const { queueAction } = queue;
      queueAction(p.control, { t: 'interact', id: stone.id }, world.now);
      step(3);
    };
    const queue = await import('../src/sim/control.ts');
    step(2);
    use(vale, 'sandbox');
    expect(yard.players.has(p.id)).toBe(true);
    use(yard, 'briarvale');
    expect(vale.players.has(p.id)).toBe(true);
    // Nothing leads to a zone that is not there.
    expect([...yard.npcs.values(), ...vale.npcs.values()].some((e) => e.to?.zone === 'frontier')).toBe(false);
    expect(vale.coach).toBeNull();
  });
});
