import { BOSS_CAMP, CONTRIBUTION, NODES, SIEGE_CAMP, contributionScale, TOWN_RADIUS, bossPost, nodeAt, nodeSpawns, resolveCollisions, siegeEngines, siegeQuest, startDash, type EntityFull, type NodeId } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import { setNode } from '../src/dev/worldCommands.ts';
import { die } from '../src/sim/combat/death.ts';
import type { EnemyEntity, NpcEntity } from '../src/sim/entities.ts';
import { snapshotAttacker } from '../src/sim/combat/rules.ts';
import { interactMeta } from '../src/world/interact.ts';
import { strikeMult } from '../src/world/modifiers.ts';
import { offersAt } from '../src/world/questGiver.ts';
import { endSiege, setSiege } from '../src/world/siege.ts';
import { defenders } from '../src/world/siegeState.ts';
import { waveCap } from '../src/world/siegeWaves.ts';
import { siegeOverview, wireSiege } from '../src/world/siegeWire.ts';
import type { Arena, SimPlayer } from '../../../tests/bots/arena.ts';
import { GOOD, PLAY } from '../../../tests/bots/rotations.ts';
import { dress, fitForGroup } from '../../../tests/bots/balance.ts';
import { setLevel } from '../src/sim/combat/progression.ts';
import { besieged, last, type Field } from './siegeField.ts';

const soldiers = (a: Arena, node: NodeId): EnemyEntity[] => [...a.zone.enemies.values()].filter((e) => e.slot?.spawn.role === 'siege' && e.slot.spawn.node === node);
const marchers = (a: Arena): EnemyEntity[] => [...a.zone.enemies.values()].filter((e) => e.march && e.state !== 'dead');
const objects = (a: Arena, role: NpcEntity['role']): NpcEntity[] => [...a.zone.npcs.values()].filter((e) => e.role === role);
const from = (node: NodeId, e: { move: { x: number; z: number } }): number => Math.hypot(e.move.x - NODES[node].x, e.move.z - NODES[node].z);
function put(a: Arena, s: SimPlayer, x: number, z: number): void { s.p.move.x = x; s.p.move.z = z; s.p.move.y = a.zone.collision.height(x, z); a.zone.grid.update(s.p); }

describe('the army', () => {
  it('grows with the stage, stands outside the walls, and leaves when it is decided', () => {
    const { a, w, s } = besieged(2);
    const sizes: number[] = [];
    for (const day of [0.5, 1.5, 3.5, 6]) {
      setSiege(w, s.record.id, { day });
      a.run(10_000);
      const army = soldiers(a, 'millbrook');
      sizes.push(army.filter((e) => e.def.id !== 'worldboss').length);
      for (const e of army) {
        expect(from('millbrook', e), `${e.def.id} on day ${day}`).toBeGreaterThan(TOWN_RADIUS[2]! + 8);
        expect(nodeAt(e.home.x, e.home.z)).toBe('millbrook');
        const free = resolveCollisions(a.zone.collision, e.home.x, e.home.z, e.radius);
        expect(Math.hypot(free.x - e.home.x, free.z - e.home.z)).toBeLessThan(0.01);
      }
      const camps = objects(a, 'war_standard').length;
      expect(objects(a, 'war_tent')).toHaveLength(camps);
      expect(objects(a, 'siege_engine').length).toBeGreaterThanOrEqual(2);
      // No raiders among the tents.
      for (const e of a.zone.enemies.values()) if (e.slot?.spawn.role === 'raider') for (const t of objects(a, 'war_standard')) expect(Math.hypot(e.home.x - t.move.x, e.home.z - t.move.z)).toBeGreaterThan(9);
    }
    expect(sizes).toEqual([...sizes].sort((x, y) => x - y));
    expect(sizes[3]!).toBeGreaterThan(sizes[0]!);
    expect(soldiers(a, 'millbrook').filter((e) => e.def.id === 'worldboss')).toHaveLength(1);
    endSiege(w, s.record.id, 'defeat');
    a.run(200);
    expect(soldiers(a, 'millbrook')).toEqual([]);
    expect(objects(a, 'siege_engine')).toEqual([]);
    // The raiders who made way are due again.
    expect(a.zone.slots.filter((o) => o.spawn.node === 'millbrook')).toHaveLength(nodeSpawns('millbrook', w.states).length);
  });

  it('every town has room for its camps, on every side an army can come from', () => {
    for (const node of ['stonewake', 'highmoor', 'amberfield'] as NodeId[]) for (const day of [0, 3.5, 6]) {
      const { a, w, s } = besieged(3, 0, node);
      setSiege(w, s.record.id, { day });
      const engines = siegeEngines(s.record);
      expect(engines.length, `${node} on day ${day}`).toBeGreaterThanOrEqual(2);
      for (const c of engines) { const free = resolveCollisions(a.zone.collision, c.engine.x, c.engine.z, 1.2); expect(Math.hypot(free.x - c.engine.x, free.z - c.engine.z)).toBeLessThan(0.01); }
    }
  });

  it('a standard falls with its camp and is raised by the next', () => {
    const { a, team } = besieged(1, 1), p = team[0]!.p;
    a.run(10_000);
    const camp = soldiers(a, 'millbrook').filter((e) => e.slot!.spawn.camp === SIEGE_CAMP), standard = objects(a, 'war_standard').find((e) => Math.hypot(e.move.x - camp[0]!.home.x, e.move.z - camp[0]!.home.z) < 4)!;
    for (const e of camp) { e.credit.add(p.id); die(a.zone, e, p.id); }
    a.run(1000);
    expect(standard.state).toBe('dead');
    a.run(41_000);
    expect(standard.state).toBe('idle');
  });
});

describe('reinforcements', () => {
  function onDuty(players: number, day = 3.5): Field {
    const f = besieged(2, players);
    setSiege(f.w, f.s.record.id, { day });
    return f;
  }

  it('march to the gate, stop there, trade blows with the guard, and never flood the town', () => {
    const { a, w, team } = onDuty(5), cap = waveCap(2, 5);
    let most = 0, closest = Infinity, arrived = 0, frames = 0;
    // Ten minutes in which everybody is about in town, and nobody helps.
    a.run(600_000, () => {
      for (const { p } of team) p.lastInputAt = a.now;
      const m = marchers(a);
      most = Math.max(most, m.length);
      for (const e of m) { closest = Math.min(closest, from('millbrook', e)); if (e.march!.arrived) arrived++; }
      for (const e of a.zone.enemies.values()) if (from('millbrook', e) < TOWN_RADIUS[2]!) frames++;
    });
    console.log(`reinforcements in 10 min for 5 bystanders: at most ${most} alive (cap ${cap}), closest ${closest.toFixed(1)} m from the centre, safe ground ends at ${TOWN_RADIUS[2]}`);
    expect(most).toBeGreaterThan(4);
    expect(most).toBeLessThanOrEqual(cap);
    expect(arrived).toBeGreaterThan(0);
    expect(closest).toBeGreaterThanOrEqual(TOWN_RADIUS[2]!);
    expect(closest).toBeLessThan(TOWN_RADIUS[2]! + 5);
    expect(frames).toBe(0);
    // The guards thin them out, and that is nobody's merit.
    expect(a.events('dmg').some((e) => w.zone.npcs.has(e.src))).toBe(true);
    expect(w.war.sieges[0]!.tally.size).toBe(0);
    for (const { p } of team) expect(p.hp).toBe(p.stats.maxHp);
  }, 120_000);

  it('fight whoever meets them on the road, and march on when they have won', () => {
    const { a, team } = onDuty(1), s = team[0]!;
    a.run(20_000, () => marchers(a).length > 0);
    const e = marchers(a)[0]!, at = { x: e.move.x, z: e.move.z };
    a.run(5000);
    expect(Math.hypot(e.move.x - at.x, e.move.z - at.z)).toBeGreaterThan(10);
    put(a, s, e.move.x + 4, e.move.z);
    a.run(2000);
    expect(e.target).toBe(s.p.id);
    s.p.hp = 1;
    a.run(20_000, () => s.p.state === 'dead');
    expect(s.p.state).toBe('dead');
    s.do({ t: 'respawn' });
    a.run(60_000, () => e.march!.arrived);
    expect(e.march!.arrived).toBe(true);
  });

  it('do not come when nobody is there, and go home when the last one leaves', () => {
    const { a, w, s, team } = onDuty(1);
    a.run(30_000);
    expect(marchers(a).length).toBeGreaterThan(0);
    put(a, team[0]!, NODES.highmoor.x, NODES.highmoor.z + 5);
    a.run(25_000);
    expect(marchers(a)).toEqual([]);
    put(a, team[0]!, NODES.millbrook.x, NODES.millbrook.z + 5);
    a.run(100_000, () => marchers(a).length > 0);
    expect(marchers(a).length).toBeGreaterThan(0);
    endSiege(w, s.record.id, 'victory');
    a.run(100);
    expect(marchers(a)).toEqual([]);
  });
});

describe('errands', () => {
  const elder = (a: Arena, node: NodeId): NpcEntity => objects(a, 'elder').find((e) => e.node === node)!;
  function visit(a: Arena, s: SimPlayer, e: { move: { x: number; z: number } }): void { put(a, s, e.move.x + 1.3, e.move.z + 1.3); a.run(100); }
  const siegeOffers = (f: Field, s: SimPlayer): string[] => offersAt(f.w, s.p, 'millbrook').filter((o) => o.def.siegeId).map((o) => `${o.def.kind}:${o.status}`);

  it('the elder always has one of each kind, and one is played through from offer to meter', () => {
    const f = besieged(1, 2), { a, w, s, team } = f, [hero, other] = team as [SimPlayer, SimPlayer];
    hero.p.god = true;
    visit(a, hero, elder(a, 'millbrook'));
    expect(siegeOffers(f, hero)).toEqual(['siege_supply:available', 'siege_sabotage:available', 'siege_clear:available']);
    const id = s.quests.find((q) => q.open && q.def.kind === 'siege_sabotage')!.def.id;
    hero.do({ t: 'quest', action: 'accept', questId: id });
    a.run(1200);
    // The arrow points at an engine that stands.
    const goal = last(hero, 'quests')!.log[0]!.goal!;
    const engine = objects(a, 'siege_engine').find((e) => Math.hypot(e.move.x - goal.x, e.move.z - goal.z) < 0.1)!;
    expect(engine).toBeDefined();
    expect(interactMeta(a.zone, hero.p, engine)).toMatchObject({ use: 'burn', usable: true, ms: 3000 });
    expect(interactMeta(a.zone, other.p, engine)).toMatchObject({ use: null, usable: false });

    for (let i = 0; i < 2; i++) {
      const target = objects(a, 'siege_engine').find((e) => e.state !== 'dead')!;
      visit(a, hero, target);
      hero.do({ t: 'interact', id: target.id });
      a.run(3200, () => { for (const e of a.zone.enemies.values()) e.threat.entries.delete(hero.p.id); });
      // Soldiers knock the torch out of a careless hand: clear the camp first, like everyone has to.
      for (let tries = 0; tries < 4 && target.state !== 'dead'; tries++) {
        for (const e of [...a.zone.enemies.values()]) if (Math.hypot(e.move.x - target.move.x, e.move.z - target.move.z) < 30) die(a.zone, e, null);
        hero.do({ t: 'interact', id: target.id });
        a.run(3300);
      }
      expect(target.state).toBe('dead');
      expect((target.wire as EntityFull).st).toBe('dead');
    }
    expect(hero.p.quests.active).toMatchObject([{ status: 'ready', progress: 2 }]);
    // Burned down, cleared away, and another one brought up.
    const standing = (): number => objects(a, 'siege_engine').filter((e) => e.state !== 'dead').length, all = siegeEngines(s.record).length;
    expect(standing()).toBe(all - 2);
    a.run(60_000);
    expect(standing()).toBe(all);

    const meter = s.record.meter, xp = hero.p.self.xp + hero.p.level * 1e6;
    visit(a, hero, elder(a, 'millbrook'));
    hero.do({ t: 'quest', action: 'turnin', questId: id });
    a.run(50);
    expect(s.record.meter - meter).toBeCloseTo(CONTRIBUTION.sabotage * contributionScale(2), 1);
    expect(hero.p.self.xp + hero.p.level * 1e6).toBeGreaterThan(xp);
    expect(s.tally.get('hero-0')!.quests).toBeCloseTo(CONTRIBUTION.sabotage * contributionScale(2), 1);
    // The next one of its kind is on offer at once, for everybody.
    expect(siegeOffers(f, hero)).toEqual(expect.arrayContaining(['siege_sabotage:available']));
    expect(s.quests.find((q) => q.open && q.def.kind === 'siege_sabotage')!.def.id).not.toBe(id);
    expect(s.quests.filter((q) => q.open)).toHaveLength(3);
    expect(w.store).toBeDefined();
  });

  it('one errand of a kind at a time; what somebody else has renewed can still be finished', () => {
    const f = besieged(1, 2), { a, s, team } = f, [one, two] = team as [SimPlayer, SimPlayer];
    // Until the camps are manned there are not enough enemies for two errands.
    a.run(10_000);
    const first = s.quests.find((q) => q.open && q.def.kind === 'siege_clear')!.def;
    for (const t of team) { visit(a, t, elder(a, 'millbrook')); t.do({ t: 'quest', action: 'accept', questId: first.id }); a.run(50); }
    const kill = (t: SimPlayer): void => { for (const e of [...a.zone.enemies.values()].filter((o) => o.slot?.spawn.node === 'millbrook' && o.state !== 'dead').slice(0, 8)) { e.credit.add(t.p.id); die(a.zone, e, t.p.id); } a.run(50); };
    kill(one);
    one.do({ t: 'quest', action: 'turnin', questId: first.id });
    a.run(50);
    expect(one.p.quests.active).toEqual([]);
    const next = s.quests.find((q) => q.open && q.def.kind === 'siege_clear')!.def;
    expect(next.id).not.toBe(first.id);
    two.do({ t: 'quest', action: 'accept', questId: next.id });
    a.run(50);
    expect(two.p.quests.active.map((q) => q.def.id)).toEqual([first.id]);
    kill(two);
    const before = s.record.meter;
    two.do({ t: 'quest', action: 'turnin', questId: first.id });
    a.run(50);
    expect(s.record.meter).toBeGreaterThan(before + 1.5);
    expect(s.quests.filter((q) => q.open)).toHaveLength(3);
  });

  it('end with the siege; finished ones are still paid', () => {
    const { a, w, s, team } = besieged(1, 1), hero = team[0]!, id = s.record.id;
    const done = siegeQuest(id, 90, 'clear', 'millbrook'), open = siegeQuest(id, 91, 'supply', 'millbrook');
    hero.p.quests = { active: [{ def: done, progress: 8, status: 'ready' }, { def: open, progress: 0, status: 'active' }], cooldowns: {} };
    hero.p.carrying = open.id;
    endSiege(w, id, 'defeat');
    expect(hero.p.quests.active.map((q) => q.def.id)).toEqual([done.id]);
    expect(hero.p.carrying).toBeNull();
    visit(a, hero, elder(a, 'millbrook'));
    const xp = hero.p.self.xp + hero.p.level * 1e6;
    hero.do({ t: 'quest', action: 'turnin', questId: done.id });
    a.run(50);
    expect(hero.p.self.xp + hero.p.level * 1e6).toBeGreaterThan(xp);
    expect(s.record.outcome).toBe('defeat');
  });
});

describe('Morghul', () => {
  it('is measured by the crowd, beaten by five, and does not come back', () => {
    const { a, w, s, team } = besieged(1, 5);
    setNode(w, { node: 'millbrook', tier: 2 });
    setSiege(w, s.record.id, { day: 5.6 });
    for (const t of team) { dress(t.p, 7); setLevel(a.zone, t.p, 7); fitForGroup(t.p); }
    a.run(12_000, () => soldiers(a, 'millbrook').some((e) => e.def.id === 'worldboss'));
    const boss = soldiers(a, 'millbrook').find((e) => e.def.id === 'worldboss')!;
    a.run(1000);
    expect(boss.level).toBe(7);
    expect(boss.measuredFor).toBe(5);
    const five = boss.stats.maxHp;
    // The guards at the gate leave him alone.
    const add = (): EnemyEntity | null => [...a.zone.enemies.values()].find((e) => e.state === 'combat' && e !== boss && Math.hypot(e.move.x - boss.move.x, e.move.z - boss.move.z) < 25) ?? null;
    const begin = a.now;
    team.forEach((t, i) => put(a, t, boss.move.x + (i - 2) * 2, boss.move.z + 14));
    a.run(12 * 60_000, () => {
      team.forEach((t, i) => {
        if (t.p.state === 'dead') { t.do({ t: 'respawn' }); return; }
        const classId = t.p.classId;
        PLAY[classId](a, t, i === 0 ? { target: () => (boss.state === 'dead' ? null : boss), tank: true } : { target: () => add() ?? (boss.state === 'dead' ? null : boss), friends: () => team }, GOOD);
      });
      return boss.state === 'dead';
    });
    console.log(`Morghul on the frontier, five heroes of his level: ${boss.state === 'dead' ? 'down' : `${Math.round((boss.hp / boss.stats.maxHp) * 100)}% left`} after ${Math.round((a.now - begin) / 1000)} s, ${five} health`);
    expect(boss.state).toBe('dead');
    expect(s.record.bossKilled).toBe(true);
    expect([...s.tally.values()].reduce((sum, c) => sum + c.boss, 0)).toBeGreaterThan(10);
    a.run(60_000);
    expect(a.zone.slots.some((o) => o.spawn.camp === BOSS_CAMP)).toBe(false);
  }, 180_000);
});

describe('Morghul arrives', () => {
  // A soak with 30 bots found it: two leaps at once ended metres from where the player saw himself.
  it('leaves alone who is leaping away already, and throws the one standing next to him', () => {
    const { a, w, s, team } = besieged(1, 2), [leaping, standing] = team as [SimPlayer, SimPlayer], post = bossPost('millbrook', 'broken_spire');
    put(a, leaping, post.x + 1, post.z);
    put(a, standing, post.x, post.z + 1);
    startDash(leaping.p.move, 1, 0, 9, 0.42, 4.6);
    const { dashVx, dashVz } = leaping.p.move;
    setSiege(w, s.record.id, { day: 5.6 });
    a.run(50);
    expect(soldiers(a, 'millbrook').some((e) => e.def.id === 'worldboss')).toBe(true);
    expect(leaping.p.move).toMatchObject({ dashVx, dashVz });
    expect(standing.p.move.dashT).toBeGreaterThan(0);
    a.run(700);
    expect(leaping.p.move.x - post.x).toBeGreaterThan(7);
  });

  it('when he is due, whoever stands in his place; they are thrown clear and get three seconds', () => {
    const { a, w, s, team } = besieged(1, 4), post = bossPost('millbrook', 'broken_spire');
    // One exactly on the spot, two at his feet, one a little way off, all of them fragile.
    [[0, 0], [1, 0.5], [-1.5, 1], [6, 0]].forEach(([x, z], i) => put(a, team[i]!, post.x + x!, post.z + z!));
    for (const t of team) t.p.hp = t.p.stats.maxHp;
    const from = a.now, far = { x: team[3]!.p.move.x, z: team[3]!.p.move.z };
    setSiege(w, s.record.id, { day: 5.6 });
    a.run(100);
    const boss = soldiers(a, 'millbrook').find((e) => e.def.id === 'worldboss')!;
    expect(boss, 'he is there at once').toBeDefined();
    expect(boss.measuredFor).toBe(4);
    a.run(700);
    for (const { p } of team.slice(0, 3)) expect(Math.hypot(p.move.x - boss.move.x, p.move.z - boss.move.z), 'clear of his body').toBeGreaterThan(boss.radius + p.radius + 0.8);
    expect(Math.hypot(team[3]!.p.move.x - far.x, team[3]!.p.move.z - far.z)).toBeLessThan(0.1);
    // Not a blow, not a spell, not a warning on the ground, and not a step.
    const at = { ...boss.move };
    a.run(2100 - (a.now - from - 800));
    const his = a.log.filter((e) => ('src' in e && e.src === boss.id));
    expect(his).toEqual([]);
    expect(Math.hypot(boss.move.x - at.x, boss.move.z - at.z)).toBeLessThan(0.5);
    // Then he means it.
    a.run(6000, () => a.log.some((e) => 'src' in e && e.src === boss.id));
    const first = a.log.find((e) => 'src' in e && e.src === boss.id)!;
    expect(first.t - from).toBeGreaterThanOrEqual(3000);
  });
});

describe('who counts', () => {
  it('only people who have done something in the last five minutes', () => {
    const { a, w, s, team } = besieged(1, 3), [walker, caster, sleeper] = team as [SimPlayer, SimPlayer, SimPlayer];
    for (const t of team) t.p.god = true;
    expect(defenders(w)).toBe(3);
    a.run(290_000);
    expect(defenders(w)).toBe(3);
    // Looking around is not enough, neither is a target that the client picks by itself.
    sleeper.input.yaw = 1;
    sleeper.do({ t: 'target', id: null });
    walker.input.mx = 1;
    // Even a cast that is refused was pressed by someone.
    caster.cast('firebolt', 999_999);
    a.run(200);
    walker.halt();
    a.run(15_000);
    expect(defenders(w)).toBe(2);
    expect(siegeOverview(w).defenders).toBe(2);
    expect(s.record.stage).toBe('buildup');
    const drift = (): number => wireSiege(w, s).driftPerHour, two = drift();
    a.run(300_000);
    // Everybody has dozed off: the tide is as gentle as on an empty server, and no reinforcements come.
    expect(defenders(w)).toBe(0);
    expect(drift() / two).toBeCloseTo(0.08 / (0.35 + 0.16), 2);
    setSiege(w, s.record.id, { day: 3.5 });
    a.run(60_000);
    expect(marchers(a)).toEqual([]);
    walker.input.jump = true;
    // Not longer than it takes: the guards would have finished the first wave.
    a.run(60_000, () => marchers(a).length > 0);
    expect(defenders(w)).toBe(1);
    expect(marchers(a).length).toBeGreaterThan(0);
  }, 60_000);

  it('sleepers next to Morghul do not make him tougher', () => {
    const { a, w, s, team } = besieged(1, 4);
    team[2]!.p.lastInputAt = team[3]!.p.lastInputAt = a.now - 6 * 60_000;
    setSiege(w, s.record.id, { day: 5.6 });
    a.run(1000);
    expect(a.enemy('worldboss').measuredFor).toBe(2);
  });
});

describe('counter-offensive', () => {
  it('sharpens blades on enemy ground, and nowhere else', () => {
    const { a, w, s, team } = besieged(1, 1), by = snapshotAttacker(team[0]!.p);
    const there = [...a.zone.enemies.values()].find((e) => e.slot?.spawn.node === 'broken_spire')!, here = [...a.zone.enemies.values()].find((e) => e.slot?.spawn.node === 'millbrook')!;
    setNode(w, { node: 'broken_spire', stronghold: 2 });
    expect(strikeMult(a.zone, by, there)).toBe(1);
    endSiege(w, s.record.id, 'victory');
    expect(strikeMult(a.zone, by, there)).toBe(1.1);
    expect(strikeMult(a.zone, by, here)).toBe(1);
    expect(strikeMult(a.zone, snapshotAttacker(there), team[0]!.p)).toBe(1);
  });
});

describe('fights that were lost', () => {
  it('are counted once when somebody big goes home after killing one of them, and not when they only ran', () => {
    const { a, w, team } = besieged(2, 1), s = team[0]!, counted: string[] = [];
    w.store.count = (kind, node, detail) => { if (kind === 'fights_lost') counted.push(`${node}:${detail}`); };
    setSiege(w, w.war.sieges[0]!.record.id, { day: 3.5 });
    a.run(12_000, () => { s.p.lastInputAt = a.now; });
    const captain = soldiers(a, 'millbrook').find((e) => e.def.rank === 'champion')!;
    const meet = (): void => { s.p.state = 'idle'; s.p.hp = s.p.stats.maxHp; put(a, s, captain.home.x + 3, captain.home.z); a.run(1500); };
    meet();
    expect(captain.target).toBe(s.p.id);
    put(a, s, NODES.dawnhold.x, NODES.dawnhold.z + 4);
    a.run(12_000, () => captain.state === 'idle');
    expect(counted).toEqual([]);
    meet();
    s.p.hp = 1;
    a.run(20_000, () => s.p.state === 'dead');
    expect(s.p.state).toBe('dead');
    a.run(20_000, () => captain.state === 'idle');
    expect(counted.filter((c) => c === 'millbrook:champion')).toHaveLength(1);
  });
});
