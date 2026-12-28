import { afterEach, describe, expect, it } from 'vitest';
import { setFlagsFromString } from 'node:v8';
import { runInNewContext } from 'node:vm';
import { SANDBOX, TALES, type ClassId, type ServerMsg } from '@frontier/shared';
import { captureState, type LoadedCharacter } from '../src/db/state.ts';
import { damage } from '../src/sim/combat/damage.ts';
import { die } from '../src/sim/combat/death.ts';
import { snapshotAttacker } from '../src/sim/combat/rules.ts';
import type { PlayerEntity } from '../src/sim/entities.ts';
import { createWorld, despawnPlayer, leaveCopy, movePlayer, partWith, spawnCharacter, spawnPlayer, tickWorld, zoneOf, type World } from '../src/sim/world.ts';
import { KEEP_COPY_MS, MAX_COPIES } from '../src/world/instances/copies.ts';
import { markCommand } from '../src/world/party/marks.ts';
import { partyCommand } from '../src/world/party/parties.ts';
import { flatZone } from './helpers.ts';

const YARD = { ...SANDBOX, spawns: [] };
let world: World;
const make = (): World => (world = createWorld([YARD], 3, 1000));
const join = (name: string, classId: ClassId = 'warrior'): PlayerEntity => spawnPlayer(world.startZone, name, classId);
const run = (ms: number): void => { for (let t = 0; t < ms; t += 50) tickWorld(world, world.now + 50); };
/** Everything they have been told since the last look. */
const heard = (p: PlayerEntity): ServerMsg[] => p.outbox.splice(0);
const errors = (p: PlayerEntity): string[] => heard(p).flatMap((m) => (m.t === 'notice' && m.kind === 'error' ? [m.text] : []));
const team = (...ps: PlayerEntity[]): void => { for (const p of ps.slice(1)) { partyCommand(world, ps[0]!, { k: 'invite', name: p.name }); partyCommand(world, p, { k: 'accept' }); } };
const loaded = (p: PlayerEntity): LoadedCharacter => ({ id: p.characterId!, name: p.name, classId: p.classId, lease: 'x', version: 1, rewards: [], state: captureState(p) });
const goAway = (p: PlayerEntity): void => { const zone = zoneOf(world, p); partWith(world, p); despawnPlayer(zone, p); };
afterEach(() => { world = undefined as unknown as World; });

describe('parties', () => {
  it('are made by asking, and answered by the one who was asked', () => {
    make();
    const a = join('Anna'), b = join('Bert');
    partyCommand(world, a, { k: 'invite', name: 'bert' });
    expect(heard(b)).toContainEqual({ t: 'partyInvite', from: 'Anna', until: expect.any(Number) });
    expect(b.party).toBeNull();
    partyCommand(world, b, { k: 'accept' });
    expect(a.party).toBe(b.party);
    run(50);
    const said = heard(b).find((m) => m.t === 'party');
    expect(said).toMatchObject({ t: 'party', party: { members: [{ name: 'Anna', here: true }, { name: 'Bert' }] } });
    // Asked for a second time there is nothing to answer.
    partyCommand(world, b, { k: 'accept' });
    expect(errors(b).length).toBe(1);
  });

  it('refuse what makes no sense', () => {
    make();
    const all = ['Ann', 'Ben', 'Cid', 'Dot', 'Eve', 'Fay'].map((n) => join(n)), [a, b, , , , f] = all as [PlayerEntity, PlayerEntity, PlayerEntity, PlayerEntity, PlayerEntity, PlayerEntity];
    partyCommand(world, a, { k: 'invite', name: 'Nobody' });
    partyCommand(world, a, { k: 'invite', name: 'Ann' });
    expect(errors(a)).toHaveLength(2);
    team(...all.slice(0, 5));
    expect(a.party!.members).toHaveLength(5);
    heard(a);
    partyCommand(world, a, { k: 'invite', name: 'Fay' });
    expect(errors(a)).toEqual(['Your party is full.']);
    partyCommand(world, b, { k: 'kick', who: a.party!.leader });
    partyCommand(world, b, { k: 'invite', name: 'Fay' });
    expect(errors(b)).toHaveLength(2);
    expect(a.party!.members).toHaveLength(5);
    expect(f.party).toBeNull();
  });

  it('change leaders, lose members and end when one is left', () => {
    make();
    const [a, b, c] = ['Ann', 'Ben', 'Cid'].map((n) => join(n)) as [PlayerEntity, PlayerEntity, PlayerEntity];
    team(a, b, c);
    const { party } = a, whoB = party!.members[1]!.who;
    partyCommand(world, a, { k: 'lead', who: whoB });
    expect(party!.leader).toBe(whoB);
    partyCommand(world, b, { k: 'leave' });
    expect(b.party).toBeNull();
    // Somebody has to.
    expect(party!.members.map((m) => m.who)).toContain(party!.leader);
    partyCommand(world, a, { k: 'leave' });
    expect(c.party).toBeNull();
    expect(world.parties.of.size).toBe(0);
  });

  it('talk among themselves', () => {
    make();
    const a = join('Ann'), b = join('Ben'), c = join('Cid');
    team(a, b);
    for (const p of [a, b, c]) heard(p);
    partyCommand(world, a, { k: 'say', text: 'left\u202e one first' });
    expect(heard(b)).toContainEqual({ t: 'chat', from: 'Ann', text: 'left one first', ch: 'party' });
    expect(heard(c)).toEqual([]);
  });

  it('keep the place of somebody whose line has dropped', () => {
    make();
    const a = join('Ann'), b = join('Ben');
    a.characterId = 'char-a'; b.characterId = 'char-b';
    team(a, b);
    const saved = loaded(b);
    goAway(b);
    run(100);
    expect(a.party!.members[1]).toMatchObject({ name: 'Ben', player: null });
    const { player: again } = spawnCharacter(world, saved);
    expect(again.party).toBe(a.party);
    expect(a.party!.members[1]!.player).toBe(again);
    // But not for ever.
    goAway(again);
    run(11 * 60_000);
    expect(a.party).toBeNull();
  });

  it('can ask others along while the one who led them is away, and he comes back to them as one of them', () => {
    make();
    const a = join('Anna'), b = join('Bert'), c = join('Cid'); a.characterId = 'hero-a'; b.characterId = 'hero-b';
    team(a, b); const { party } = b, was = loaded(a); goAway(a); run(10_000);
    partyCommand(world, b, { k: 'invite', name: 'Cid' }); expect(errors(b)).toEqual(['Only the leader can invite people.']);
    run(115_000); expect(heard(b)).toContainEqual({ t: 'chat', from: '', text: 'Bert leads the party now.', ch: 'party' });
    partyCommand(world, b, { k: 'invite', name: 'Cid' }); partyCommand(world, c, { k: 'accept' }); expect(errors(b)).toEqual([]); expect(c.party).toBe(party);
    const { player: back } = spawnCharacter(world, was); run(50); expect(back.party).toBe(party); expect(party!.leader).toBe('hero-b'); expect(party!.members).toHaveLength(3);
  });

  it('hear where somebody is together with the news that they are in another land, not a moment later', () => {
    make();
    const a = join('Ann'), b = join('Ben');
    team(a, b);
    run(300);
    // Whenever it happens between two rounds of news.
    for (let i = 0; i < 5; i++) {
      run(50); heard(a);
      movePlayer(world, b, i % 2 ? 'sandbox' : 'drowned_abbey');
      run(50);
      const news = heard(a).filter((m) => m.t === 'party' || m.t === 'partyVitals'), at = news.findIndex((m) => m.t === 'party');
      expect(at).toBeGreaterThanOrEqual(0);
      const v = news[at + 1];
      expect(v?.t === 'partyVitals' && v.v.find((x) => x[0] === b.id)?.slice(5, 7)).toEqual([Math.round(b.move.x * 10) / 10, Math.round(b.move.z * 10) / 10]);
    }
  });

  it('hear how far the others are with what they have in hand as well, whenever something has changed, and nothing else', () => {
    make();
    const a = join('Ann'), b = join('Ben'), c = join('Cid'), [one, two] = Object.keys(TALES) as [string, string];
    const has = (p: PlayerEntity, ...t: readonly (readonly [string, number])[]): void => { p.tales = { ...p.tales, active: t.map(([id, n]) => ({ id, parts: [n] })) } as PlayerEntity['tales']; };
    const told = (p: PlayerEntity): unknown[] => heard(p).flatMap((m) => (m.t === 'partyTales' ? [m.tales.map((t) => [t.who === b.party?.members[0]!.who ? 'Ann' : 'Ben', t.id, ...t.parts])] : []));
    has(a, [one, 2], [two, 0]); has(b, [one, 1]);
    team(a, b, c); run(1000);
    expect(told(a)).toEqual([[['Ben', one, 1]]]); expect(told(b)).toEqual([[['Ann', one, 2]]]); expect(told(c)).toEqual([]);
    run(2000); expect(told(a)).toEqual([]);
    has(b, [one, 3]); run(1000); expect(told(a)).toEqual([[['Ben', one, 3]]]); expect(told(b)).toEqual([]);
    // Handed in: there is nothing left to wait for.
    has(b); run(1000); expect(told(a)).toEqual([[]]);
  });

  it('tell each other how they are doing, wherever they are', () => {
    make();
    const a = join('Ann'), b = join('Ben');
    team(a, b);
    movePlayer(world, b, 'drowned_abbey');
    run(300);
    const news = heard(a), last = news.filter((m) => m.t === 'party').at(-1), v = news.filter((m) => m.t === 'partyVitals').at(-1);
    expect(last).toMatchObject({ party: { members: [{ here: true }, { here: false, zone: 'drowned_abbey' }] } });
    expect(v).toMatchObject({ v: [[a.id, Math.round(a.hp)], [b.id, Math.round(b.hp)]].map((x) => expect.arrayContaining(x)) });
  });

  it('show each other places on the map, and nobody else', () => {
    make();
    const a = join('Ann'), b = join('Ben'), c = join('Cid'), stranger = join('Sue');
    team(a, b, c);
    movePlayer(world, c, 'drowned_abbey');
    run(100);
    for (const p of [a, b, c, stranger]) heard(p);
    markCommand(world, a, { k: 'ping', zone: 'sandbox', x: 3.14159, z: -4 });
    const who = a.party!.members[0]!.who;
    expect(heard(b)).toEqual([{ t: 'partyPing', who, x: 3.1, z: -4 }]);
    // I have seen my own already. Cid is in another land, and Sue is none of us.
    for (const p of [a, c, stranger]) expect(heard(p)).toEqual([]);

    const ways = (p: PlayerEntity): unknown => { run(50); const m = heard(p).filter((x) => x.t === 'party').at(-1); return m?.party?.members.map((x) => x.way ?? null); };
    markCommand(world, a, { k: 'way', zone: 'sandbox', x: 5, z: 6 });
    expect(ways(b)).toEqual([{ zone: 'sandbox', x: 5, z: 6 }, null, null]);
    markCommand(world, a, { k: 'unway' });
    expect(ways(b)).toEqual([null, null, null]);
    markCommand(world, stranger, { k: 'way', zone: 'sandbox', x: 5, z: 6 });
    expect(heard(stranger)).toContainEqual(expect.objectContaining({ t: 'notice', kind: 'error' }));
  });

  it('cannot point at what is not there, and are told again how it is', () => {
    make();
    const a = join('Ann'), b = join('Ben');
    team(a, b);
    run(100);
    heard(a); heard(b);
    for (const at of [{ zone: 'drowned_abbey', x: 0, z: 0 }, { zone: 'sandbox', x: 4000, z: 0 }] as const) {
      markCommand(world, a, { k: 'ping', ...at });
      expect(heard(b)).toEqual([]);
      markCommand(world, a, { k: 'way', ...at });
      expect(a.party!.members[0]!.way ?? null).toBeNull();
      run(50);
      expect(heard(a).filter((m) => m.t === 'party')).toHaveLength(1);
      heard(b);
    }
  });

  it('see a waypoint in a dungeon only in the same copy of it', () => {
    make();
    const a = join('Ann'), b = join('Ben');
    team(a, b);
    movePlayer(world, a, 'drowned_abbey');
    run(100);
    markCommand(world, a, { k: 'way', zone: 'drowned_abbey', x: 0, z: 10 });
    run(50);
    const last = (p: PlayerEntity) => heard(p).filter((m) => m.t === 'party').at(-1)!.party!.members[0]!.way;
    expect(last(b)).toBeUndefined();
    movePlayer(world, b, 'drowned_abbey');
    run(50);
    expect(last(b)).toEqual({ zone: 'drowned_abbey', x: 0, z: 10 });
  });

  it('share a kill with whoever stands near, and only then', () => {
    world = createWorld([flatZone(300, [{ enemy: 'skirmisher', x: 0, z: 30, roam: 0 }])], 3, 1000);
    const [a, b, c, stranger] = ['Ann', 'Ben', 'Cid', 'Sue'].map((n) => join(n)) as [PlayerEntity, PlayerEntity, PlayerEntity, PlayerEntity];
    team(a, b, c);
    run(50);
    const foe = [...world.startZone.enemies.values()][0]!;
    c.move.x = 200;
    damage(world.startZone, { ...snapshotAttacker(a), power: 1, crit: 0 }, foe, { base: 1, coeff: 0, school: 'physical', abil: null, kind: 'direct' });
    die(world.startZone, foe, a.id);
    expect(a.self.xp).toBeGreaterThan(0);
    expect(b.self.xp).toBe(a.self.xp);
    expect(c.self.xp).toBe(0);
    expect(stranger.self.xp).toBe(0);
  });
});

describe('private copies', () => {
  it('are one for a party, and another for everybody else', () => {
    make();
    const [a, b, c] = ['Ann', 'Ben', 'Cid'].map((n) => join(n)) as [PlayerEntity, PlayerEntity, PlayerEntity];
    team(a, b);
    for (const p of [a, b, c]) movePlayer(world, p, 'drowned_abbey');
    expect(a.zoneKey).toBe(b.zoneKey);
    expect(c.zoneKey).not.toBe(a.zoneKey);
    expect(a.zoneKey).toMatch(/^drowned_abbey#\d+$/);
    expect(heard(a)).toContainEqual(expect.objectContaining({ t: 'zone', zone: 'drowned_abbey' }));
    expect(zoneOf(world, a).dungeon!.size).toBe(2);
    expect(zoneOf(world, c).dungeon!.size).toBe(1);
  });

  it('begun alone go on together', () => {
    make();
    const a = join('Ann'), b = join('Ben');
    movePlayer(world, a, 'drowned_abbey');
    const { zoneKey } = a;
    team(a, b);
    movePlayer(world, b, 'drowned_abbey');
    expect(b.zoneKey).toBe(zoneKey);
  });

  it('put people back where they came from', () => {
    make();
    const a = join('Ann'), at = { x: a.move.x, z: a.move.z };
    movePlayer(world, a, 'drowned_abbey');
    run(200);
    expect(a.outside).toMatchObject({ zone: 'sandbox', ...at });
    leaveCopy(world, a);
    expect(a.zoneKey).toBe('sandbox');
    expect(Math.hypot(a.move.x - at.x, a.move.z - at.z)).toBeLessThan(0.01);
    expect(a.outside).toBeNull();
    expect(heard(a)).toContainEqual({ t: 'dungeon', state: null });
  });

  it('are left through the way out, but not in the middle of a fight', () => {
    make();
    const a = join('Ann');
    movePlayer(world, a, 'drowned_abbey');
    const zone = zoneOf(world, a), exit = zone.dungeon!.fixtures.get('exit')!;
    a.move.x = exit.move.x; a.move.z = exit.move.z - 1;
    a.self.combat = true;
    zone.dungeon!.use(a, exit, world.now);
    expect(zone.departures).toHaveLength(0);
    a.self.combat = false;
    zone.dungeon!.use(a, exit, world.now);
    run(50);
    expect(a.zoneKey).toBe('sandbox');
  });

  it('are never saved as a place, and remember where somebody stood', () => {
    make();
    const a = join('Ann');
    a.characterId = 'char-a';
    const door = { x: a.move.x, z: a.move.z };
    movePlayer(world, a, 'drowned_abbey');
    run(200);
    const life = zoneOf(world, a).dungeon!, { zoneKey } = a;
    a.move.x = 18; a.move.z = 62;
    const saved = loaded(a);
    expect(saved.state).toMatchObject({ zone: 'sandbox', at: door });
    goAway(a);
    run(60_000);
    const { player, zone } = spawnCharacter(world, saved);
    expect(zone.key).toBe(zoneKey);
    expect(zone.dungeon).toBe(life);
    expect(Math.hypot(player.move.x - 18, player.move.z - 62)).toBeLessThan(0.6);
    expect(captureState(player)).toMatchObject({ zone: 'sandbox', at: door });
    // The copy is gone by the time they come back: they stand before the door.
    goAway(player);
    run(KEEP_COPY_MS + 1000);
    expect(world.copies.all.size).toBe(0);
    const late = spawnCharacter(world, loaded(player));
    expect(late.zone.key).toBe('sandbox');
    expect(Math.hypot(late.player.move.x - door.x, late.player.move.z - door.z)).toBeLessThan(1.6);
  });

  it('are forgotten when the leader says so, but not over the heads of those inside', () => {
    make();
    const a = join('Ann'), b = join('Ben');
    team(a, b);
    movePlayer(world, a, 'drowned_abbey');
    movePlayer(world, b, 'drowned_abbey');
    const first = a.zoneKey;
    leaveCopy(world, a);
    heard(a); heard(b);
    partyCommand(world, b, { k: 'reset' });
    expect(errors(b)).toEqual(['Only the leader can do that.']);
    partyCommand(world, a, { k: 'reset' });
    expect(errors(a)).toEqual(['Somebody is still inside.']);
    leaveCopy(world, b);
    partyCommand(world, a, { k: 'reset' });
    expect(errors(a)).toEqual([]);
    movePlayer(world, a, 'drowned_abbey');
    expect(a.zoneKey).not.toBe(first);
  });

  it('show whoever has left the party the door', () => {
    make();
    const a = join('Ann'), b = join('Ben'), c = join('Cid');
    team(a, b, c);
    for (const p of [a, b, c]) movePlayer(world, p, 'drowned_abbey');
    partyCommand(world, a, { k: 'kick', who: a.party!.members[1]!.who });
    run(20_000);
    expect(b.zoneKey).toBe(a.zoneKey);
    run(15_000);
    expect(b.zoneKey).toBe('sandbox');
    expect(a.zoneKey).toBe(c.zoneKey);
    // The two that are left part as friends: whoever stays inside keeps the copy.
    const { zoneKey } = c;
    leaveCopy(world, a);
    partyCommand(world, a, { k: 'leave' });
    run(40_000);
    expect(c.zoneKey).toBe(zoneKey);
    expect(world.copies.all.get(zoneKey)).toMatchObject({ party: null, owner: `#${c.id}` });
  });

  it('stay with the one of two who stays, whoever went in first', () => {
    for (const goes of [0, 1]) {
      make();
      const two = [join('Ann'), join('Ben')] as const;
      team(...two);
      for (const p of two) movePlayer(world, p, 'drowned_abbey');
      run(1000);
      const inside = zoneOf(world, two[0]), left = two[goes]!, stays = two[1 - goes]!;
      expect(zoneOf(world, two[1])).toBe(inside);
      partyCommand(world, left, { k: 'leave' });
      heard(stays);
      run(31_000);
      expect(heard(stays).filter((m) => m.t === 'notice')).toEqual([]);
      expect(zoneOf(world, stays)).toBe(inside);
      expect(zoneOf(world, left)).not.toBe(inside);
    }
  });

  it('are limited in number, and the oldest empty one makes room', () => {
    make();
    world.copies.max = 2;
    const [a, b, c] = ['Ann', 'Ben', 'Cid'].map((n) => join(n)) as [PlayerEntity, PlayerEntity, PlayerEntity];
    movePlayer(world, a, 'drowned_abbey');
    movePlayer(world, b, 'drowned_abbey');
    run(100);
    movePlayer(world, c, 'drowned_abbey');
    expect(c.zoneKey).toBe('sandbox');
    expect(errors(c)).toHaveLength(1);
    leaveCopy(world, a);
    run(100);
    movePlayer(world, c, 'drowned_abbey');
    expect(c.zoneKey).toMatch(/^drowned_abbey#/);
    expect(world.copies.all.size).toBe(2);
    expect(MAX_COPIES).toBeGreaterThan(20);
  });

  it('leave nothing behind', async () => {
    make();
    setFlagsFromString('--expose_gc');
    const gc = runInNewContext('gc') as () => void, refs: WeakRef<object>[] = [], a = join('Ann');
    for (let i = 0; i < 30; i++) {
      movePlayer(world, a, 'drowned_abbey');
      run(150);
      const zone = zoneOf(world, a);
      refs.push(new WeakRef(zone), new WeakRef(zone.dungeon!), new WeakRef(zone.collision), new WeakRef([...zone.enemies.values()][0]!));
      leaveCopy(world, a);
      partyCommand(world, a, { k: 'reset' });
    }
    expect(world.zones.size).toBe(1);
    heard(a);
    await new Promise((r) => { setTimeout(r, 20); });
    gc(); gc();
    // The very last one may still be held by something on the stack.
    expect(refs.slice(0, -4).filter((r) => r.deref() !== undefined).length).toBe(0);
  });

  it('stand still while nobody is there, and go on where they were', () => {
    make();
    const a = join('Ann');
    movePlayer(world, a, 'drowned_abbey');
    run(100);
    const zone = zoneOf(world, a), walker = zone.enemies.get([...zone.dungeon!.packs.get('carriers')!.alive][0]!)!;
    leaveCopy(world, a);
    run(15_000);
    const { x, z } = walker.move;
    run(20_000);
    expect(walker.move).toMatchObject({ x, z });
    movePlayer(world, a, 'drowned_abbey');
    expect(zoneOf(world, a)).toBe(zone);
    // They stand about for a moment at either end of their round.
    run(9000);
    expect(Math.hypot(walker.move.x - x, walker.move.z - z)).toBeGreaterThan(1);
  });
});
