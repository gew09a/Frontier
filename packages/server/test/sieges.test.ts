import { INVENTORY_SIZE, emptyGear, AFTERMATH_DAYS, BOSS_CAMP, CUT_OFF_PRESSURE, DAILY_EFFORT, FRONTIER, OVERTIME_VALUE, STAGES, siegeReward, type ServerMsg, type SiegeStage } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import { setNode } from '../src/dev/worldCommands.ts';
import type { LoadedCharacter } from '../src/db/state.ts';
import type { PlayerEntity } from '../src/sim/entities.ts';
import { removeEntity } from '../src/sim/zone.ts';
import { spawnCharacter } from '../src/sim/world.ts';
import { advanceDays, saveAll, setClock, wireNode } from '../src/world/living.ts';
import { nodeXpMult } from '../src/world/modifiers.ts';
import { declareSiege, endSiege, escalateSiege, pushSiege, setSiege } from '../src/world/siege.ts';
import { siegeAt } from '../src/world/siegeState.ts';
import { siegesFor, wireSiege } from '../src/world/siegeWire.ts';
import { EMPTY_QUESTS } from '../src/world/types.ts';
import { NO_TALES } from '../src/world/vale/tales.ts';
import { createArena, type Arena } from '../../../tests/bots/arena.ts';
import { besieged, cries, notices, recorder } from './siegeField.ts';

/** Weeks of siege in milliseconds. The rules themselves are in shared; here they move the world. */
const standing = (p: PlayerEntity): number => p.level * 1e6 + p.self.xp;

describe('declaring', () => {
  it('needs a standing town and a stronghold within reach, one per town and two in all', () => {
    const { w } = besieged();
    expect(declareSiege(w, 'millbrook', 1, 'test')).toMatchObject({ ok: false });
    expect(declareSiege(w, 'highmoor', 1, 'test')).toEqual({ ok: false, reason: 'Highmoor is not a standing player settlement.' });
    expect(declareSiege(w, 'dawnhold', 1, 'test')).toEqual({ ok: false, reason: 'There is no enemy stronghold close enough to march on Dawnhold.' });
    setNode(w, { node: 'highmoor', tier: 1 });
    expect(declareSiege(w, 'highmoor', 1, 'test')).toMatchObject({ ok: true });
    // Both could come from the Throne; the Spire has more to lose.
    expect(siegeAt(w, 'highmoor')!.record.fromNodeId).toBe('broken_spire');
    setNode(w, { node: 'stonewake', tier: 1 });
    expect(declareSiege(w, 'stonewake', 1, 'test')).toEqual({ ok: false, reason: 'There are already 2 sieges.' });
  });
});

describe('a week of siege', () => {
  /** What each defender gets done in a game day. */
  interface Effort { kills: number; quests: number }
  interface Week { outcome: string | null; low: number; end: number; stages: SiegeStage[]; day: number }
  const NOTHING: Effort = { kills: 0, quests: 0 };
  function campaign(players: number, intensity: 1 | 2 | 3, effort: Effort): Week {
    const { w, s, team } = besieged(intensity, players), r = s.record, stages: SiegeStage[] = [r.stage];
    let low = 0;
    for (let q = 0; q < 30 && r.outcome === null; q++) {
      advanceDays(w, 0.25);
      if (r.stage !== stages.at(-1)) stages.push(r.stage);
      if (r.stage !== 'aftermath') expect(r.meter).toBeGreaterThanOrEqual(STAGES[r.stage].floor - 1e-9);
      for (const [i, { p }] of team.entries()) {
        for (let k = 0; k < effort.kills / 4; k++) pushSiege(w, s, k % 5 === 0 ? 'elite' : 'kill', [p]);
        if (effort.quests > 0 && (q + i) % Math.round(4 / effort.quests) === 0) pushSiege(w, s, 'supply', [p]);
      }
      low = Math.min(low, r.meter);
    }
    return { outcome: r.outcome, low: Math.round(low), end: Math.round(r.meter), stages, day: Math.round(r.days * 10) / 10 };
  }

  it('an empty server loses nothing asleep, an idle crowd does, and effort turns it', () => {
    const table: Record<string, Week> = {};
    for (const intensity of [1, 2, 3] as const) {
      table[`0 players, intensity ${intensity}`] = campaign(0, intensity, NOTHING);
      for (const n of [1, 5, 25]) {
        table[`${n} idle, intensity ${intensity}`] = campaign(n, intensity, NOTHING);
        table[`${n} busy, intensity ${intensity}`] = campaign(n, intensity, { kills: 20, quests: 1 });
      }
    }
    console.log(Object.entries(table).map(([k, r]) => `${k.padEnd(25)} ${r.outcome} on day ${r.day}, lowest ${r.low}, end ${r.end}`).join('\n'));
    // Holding the line takes somebody on the line.
    expect(table['0 players, intensity 1']!.outcome).toBe('stalemate');
    for (const n of [1, 5, 25]) {
      expect(table[`${n} idle, intensity 2`]!.outcome, `${n} idle`).toBe('defeat');
      expect(table[`${n} busy, intensity 1`]!.outcome, `${n} busy`).toBe('victory');
    }
    for (const r of Object.values(table)) {
      if (r.outcome !== 'defeat') continue;
      // Nobody can lose before the last stage.
      expect(r.day).toBeGreaterThan(STAGES.climax.from);
      // Looking once every quarter day, a quick end to the climax can slip by.
      expect(r.stages.filter((x) => x !== 'climax')).toEqual(['buildup', 'skirmish', 'assault', 'aftermath']);
    }
  }, 120_000);

  it('a jump over the whole week still goes through everything, in order', () => {
    const { a, w, store, s } = besieged(1, 2);
    advanceDays(w, 30);
    a.run(50);
    expect(w.war.sieges).toEqual([]);
    const history = store.saves.flatMap((x) => x.change.history ?? []);
    expect(history.map((h) => h.kind)).toEqual(['siege_declared', 'siege_stage', 'siege_stage', 'siege_stage', 'siege_boss', 'siege_resolved', 'siege_over']);
    expect(history.map((h) => h.day)).toEqual(history.map((h) => h.day).sort((x, y) => x - y));
    expect(Math.abs(history.at(-2)!.day - 7)).toBeLessThan(0.3);
    expect(Math.abs(history.at(-1)!.day - history.at(-2)!.day - AFTERMATH_DAYS)).toBeLessThan(0.3);
    expect(store.saves.at(-1)!.change.sieges).toMatchObject([{ id: s.record.id, stage: 'aftermath', endedDay: expect.any(Number) }]);
    expect(cries(w).length).toBeGreaterThanOrEqual(6);
  });

  it('can be made fiercer, but only so far', () => {
    const { w, s } = besieged(2);
    expect(escalateSiege(w, s.record.id)).toMatchObject({ ok: true });
    expect(s.record.intensity).toBe(3);
    expect(escalateSiege(w, s.record.id)).toMatchObject({ ok: false });
  });
});

describe('outcomes', () => {
  it('defeat costs the town a tier and the players nothing', () => {
    const { a, w, store, s, team } = besieged(2, 3), people = team.map((t) => t.p);
    people[0]!.level = 7;
    people[0]!.self.xp = 123;
    pushSiege(w, s, 'champion', [people[0]!]);
    const before = people.map((p) => ({ standing: standing(p), inv: p.inv }));
    a.run(50);
    store.saves.length = 0;
    expect(endSiege(w, s.record.id, 'defeat')).toMatchObject({ ok: true });
    a.run(50);
    expect(w.states.millbrook).toMatchObject({ tier: 1, xp: 0, ruined: false, owner: 'player' });
    expect(wireNode(w, 'millbrook').damage).toBe(3);
    people.forEach((p, i) => {
      expect(p.inv.gear).toEqual(before[i]!.inv.gear);
      expect(p.inv.bag).toEqual(expect.arrayContaining(before[i]!.inv.bag));
      expect(standing(p)).toBeGreaterThanOrEqual(before[i]!.standing);
    });
    // Only who fought is paid: with the outcome and the town, in one transaction.
    expect(standing(people[0]!)).toBeGreaterThan(before[0]!.standing);
    expect(standing(people[1]!)).toBe(before[1]!.standing);
    const [save] = store.saves;
    expect(save!.change.sieges).toMatchObject([{ outcome: 'defeat', stage: 'aftermath' }]);
    expect(save!.change.nodes.map((n) => n.id)).toContain('millbrook');
    expect(save!.characters).toEqual(['hero-0']);

    // A village has nothing left to lose but itself.
    advanceDays(w, 3);
    expect(wireNode(w, 'millbrook').damage).toBe(0);
    const again = declareSiege(w, 'millbrook', 1, 'test');
    if (!again.ok) throw new Error(again.reason);
    endSiege(w, again.id, 'defeat');
    expect(w.states.millbrook).toMatchObject({ tier: 0, ruined: true });
  });

  it('victory shrinks the stronghold and starts the counter-offensive, for two days', () => {
    const { a, w, s } = besieged(2, 1);
    setNode(w, { node: 'broken_spire', stronghold: 2 });
    endSiege(w, s.record.id, 'victory');
    a.run(50);
    expect(w.states.millbrook.tier).toBe(2);
    expect(w.states.broken_spire.stronghold).toBe(1);
    expect(w.war.modifiers).toMatchObject([{ kind: 'counter_offensive', node: null }]);
    advanceDays(w, 1.75);
    expect(nodeXpMult(w, 'dawnhold')).toBe(1.5);
    advanceDays(w, 0.5);
    expect(nodeXpMult(w, 'dawnhold')).toBe(1);
    expect(w.war.sieges).toEqual([]);
  });

  it('beating the Heartland back costs it nothing', () => {
    const { w } = besieged();
    setNode(w, { node: 'broken_spire', owner: 'neutral' });
    setNode(w, { node: 'highmoor', tier: 1 });
    const r = declareSiege(w, 'highmoor', 1, 'test');
    if (!r.ok) throw new Error(r.reason);
    expect(siegeAt(w, 'highmoor')!.record.fromNodeId).toBe('cinder_throne');
    endSiege(w, r.id, 'victory');
    expect(w.states.cinder_throne).toMatchObject({ owner: 'ai', stronghold: 3 });
  });
});

describe('nobody there', () => {
  it('a week without a fight ends in nothing at all, on either side', () => {
    const { a, w, store, s, team } = besieged(1, 1), p = team[0]!.p, id = s.record.id;
    setNode(w, { node: 'broken_spire', stronghold: 2 });
    pushSiege(w, s, 'supply', [p]);
    a.run(50);
    const before = { ...w.states.millbrook }, standingBefore = standing(p);
    setSiege(w, id, { day: 6.9, meter: 0 });
    a.run(50);
    store.saves.length = 0;
    advanceDays(w, 0.25);
    a.run(1000);
    expect(s.record).toMatchObject({ outcome: 'stalemate', stage: 'aftermath' });
    expect(w.states.millbrook).toMatchObject({ tier: before.tier, ruined: false, owner: 'player' });
    expect(w.states.broken_spire.stronghold).toBe(2);
    expect(w.war.modifiers).toEqual([]);
    expect(standing(p)).toBe(standingBefore);
    expect(p.inv.bag).toEqual([]);
    expect(store.saves.flatMap((x) => x.change.rewards ?? [])).toEqual([]);
    expect(cries(w).some((t) => t.startsWith('Hardly a sword was raised for Millbrook'))).toBe(true);
    expect(notices(team[0]!).filter((t) => /experience/.test(t))).toEqual([]);
  });
});

describe('an army without supplies', () => {
  it('is told apart the moment its stronghold falls, presses less, and has nothing left to raze', () => {
    const { a, w, s } = besieged(2, 1), id = s.record.id;
    setSiege(w, id, { day: 3.5, meter: 0 });
    a.run(1500);
    const drift = wireSiege(w, s).driftPerHour;
    setNode(w, { node: 'broken_spire', owner: 'neutral' });
    a.run(1500);
    expect(s.record.cutOff).toBe(true);
    expect(wireSiege(w, s).driftPerHour).toBeCloseTo(drift * CUT_OFF_PRESSURE, 1);
    expect(w.announcements.filter((m) => m.t === 'notice' && /supply is cut/.test(m.text))).toHaveLength(1);
    // What the enemy builds there later is not theirs.
    setNode(w, { node: 'broken_spire', owner: 'ai', stronghold: 2 });
    a.run(1500);
    expect(s.record.cutOff).toBe(true);
    endSiege(w, id, 'victory');
    a.run(50);
    expect(w.states.broken_spire).toMatchObject({ owner: 'ai', stronghold: 2 });
    expect(w.war.modifiers).toMatchObject([{ kind: 'counter_offensive' }]);
  });
});

describe('a day is a day', () => {
  it('one night of grinding neither wins the siege nor makes a champion', () => {
    const { a, w, s, team } = besieged(1, 1), p = team[0]!.p;
    for (let i = 0; i < 300; i++) pushSiege(w, s, 'elite', [p]);
    a.run(50);
    expect(s.record).toMatchObject({ outcome: null, stage: 'buildup', meter: STAGES.buildup.ceiling });
    const c = s.tally.get('hero-0')!;
    expect(c.today).toBeCloseTo(DAILY_EFFORT + (150 - DAILY_EFFORT) * OVERTIME_VALUE, 5);
    const mine = (siegesFor(w, p) as Extract<ServerMsg, { t: 'sieges' }>).sieges[0]!.contributed;
    expect(mine.today).toBeCloseTo(c.today!, 1);
    // Work that the ceiling swallowed is still theirs.
    expect(mine.mine).toBeGreaterThan(20);
    w.day++;
    pushSiege(w, s, 'elite', [p]);
    expect(s.tally.get('hero-0')).toMatchObject({ day: Math.floor(w.day), today: 0.5 });
  });

  it('a tired group is not made fresh by one friend who has just got up', () => {
    const push = (tired: number): number => {
      const { w, s, team } = besieged(1, 4), all = team.map((t) => t.p);
      for (const p of all.slice(0, tired)) for (let i = 0; i < 22; i++) pushSiege(w, s, 'elite', [p]);
      const before = s.record.pushed;
      pushSiege(w, s, 'elite', all);
      return s.record.pushed - before;
    };
    const fresh = push(0);
    expect(push(4)).toBeCloseTo(fresh * OVERTIME_VALUE, 6);
    expect(push(3)).toBeCloseTo(fresh * (0.25 + 0.75 * OVERTIME_VALUE), 6);
  });
});

describe('rewards', () => {
  const saved = (id: string, rewards: LoadedCharacter['rewards'], bag = 0): LoadedCharacter => ({
    id, name: 'Asta', classId: 'mage', lease: 'l', version: 1, rewards,
    state: {
      level: 5, xp: 0, zone: 'frontier', at: null, hp: 50, resource: 50, bank: [], quests: EMPTY_QUESTS, tales: NO_TALES, skills: null, seen: [], ways: [], finds: {}, crafts: { trades: {}, now: [], made: [], taken: {} }, talents: {}, bar: null, claimed: [],
      inv: { bag: Array.from({ length: bag }, (_, i) => ({ uid: `u${i}`, base: 'x', name: 'x', slot: 'trinket' as const, rarity: 'common' as const, ilvl: 1, req: 1, stats: {}, look: 'trinket/jewel/iron', bind: 'none' as const })), gear: emptyGear(), total: {}, coins: 0, goods: {} },
    },
  });

  it('wait for those who are away, and are paid once when they return', () => {
    const { a, w, store, s, team } = besieged(1, 2), [here, away] = [team[0]!.p, team[1]!.p];
    // Half a week's work, and not half a night's.
    for (let i = 0; i < 15; i++) { if (i % 5 === 0) w.day++; pushSiege(w, s, 'clear', [here, away]); }
    removeEntity(a.zone, away.id);
    a.run(50);
    store.saves.length = 0;
    endSiege(w, s.record.id, 'victory');
    a.run(50);
    expect(here.inv.bag).toMatchObject([{ rarity: 'epic' }]);
    const { change, characters } = store.saves[0]!, row = change.rewards![0]!;
    expect(change.rewards).toHaveLength(1);
    expect(row).toMatchObject({ characterId: 'hero-1', payload: { outcome: 'victory', bracket: 3, node: 'millbrook' } });
    expect(characters).toEqual(['hero-0']);

    const { player } = spawnCharacter(a.world, saved('hero-1', [row]));
    expect(player.claimedRewards).toEqual([row.id]);
    expect(player.inv.bag).toHaveLength(1);
    expect(standing(player)).toBeGreaterThan(5e6);
    expect(player.outbox.some((m) => m.t === 'notice' && m.kind === 'siege' && m.text.startsWith('Champion of Millbrook'))).toBe(true);
    // No room: it stays where it is.
    const full = spawnCharacter(a.world, saved('hero-2', [row], INVENTORY_SIZE)).player;
    expect(full.claimedRewards).toEqual([]);
    expect(full.self.xp).toBe(0);
    expect(siegeReward(3, 'defeat', 5).xp).toBeLessThan(siegeReward(3, 'victory', 5).xp);
  });
});

describe('on the wire', () => {
  it('tells a slow meter at most once a second, news at once, and everyone their own share', () => {
    const { a, w, s, team } = besieged(3, 2), [p, q] = [team[0]!.p, team[1]!.p];
    const count = (ms: number, each?: () => void): number => { let n = 0; a.run(ms, () => { each?.(); if (w.war.fresh) n++; w.war.fresh = false; }); return n; };
    count(2000);
    expect(count(5000, () => { pushSiege(w, s, 'kill', [p]); })).toBeLessThanOrEqual(6);
    count(1100);
    const msg = (o: PlayerEntity): Extract<ServerMsg, { t: 'sieges' }> => siegesFor(w, o) as Extract<ServerMsg, { t: 'sieges' }>;
    expect(msg(p).sieges[0]!.contributed.mine).toBeCloseTo(msg(p).sieges[0]!.contributed.kills, 1);
    expect(msg(q).sieges[0]!.contributed.mine).toBe(0);
    expect(msg(p).sieges[0]).toMatchObject({ node: 'millbrook', from: 'broken_spire', stage: 'buildup', totalDays: 7, boss: null, outcome: null });
    setSiege(w, s.record.id, { day: 6, meter: -75 });
    a.run(50);
    expect(w.war.fresh).toBe(true);
    expect(msg(q).sieges[0]).toMatchObject({ stage: 'climax', boss: { name: 'Morghul', alive: true, hp: 1 } });
    // One day is an hour: 13 x 1.6 x 1.6 x (0.35 + 0.16).
    expect(msg(q).sieges[0]!.driftPerHour).toBeCloseTo(-17, 1);
    expect(Math.abs(msg(q).sieges[0]!.nextStageMs! - 3_600_000)).toBeLessThan(2000);
    setClock(w, 86_400_000);
    a.run(50);
    expect(msg(q).sieges[0]!.driftPerHour).toBeCloseTo(-17 / 24, 1);
    setClock(w, null);
    expect(w.dayMs).toBe(3_600_000);
    expect(wireNode(w, 'millbrook').damage).toBe(3);
  });

  it('comes back from the database as it was', () => {
    const { a, w, store, s, team } = besieged(2, 2);
    pushSiege(w, s, 'supply', [team[0]!.p]);
    setSiege(w, s.record.id, { day: 6, meter: -30 });
    setClock(w, 1_800_000);
    a.run(100);
    saveAll(w);
    const all = store.saves.map((x) => x.change), latest = all.at(-1)!;
    const quests = new Map(all.flatMap((c) => c.siegeQuests ?? []).map((q) => [q.def.id, q])), tally = new Map(all.flatMap((c) => c.contributions ?? []).map((c) => [c.characterId, c]));
    const b = createArena(FRONTIER, 5, { store: recorder(), dayMs: 3_600_000, snapshot: { ...latest, siegeQuests: [...quests.values()], contributions: [...tally.values()] } }), w2 = b.world.living!;
    const s2 = siegeAt(w2, 'millbrook')!;
    expect(s2.record).toMatchObject({ id: s.record.id, stage: 'climax', bossSpawned: true, bossKilled: false, intensity: 2 });
    expect(Math.abs(s2.record.meter - s.record.meter)).toBeLessThan(0.1);
    expect(s2.tally.get('hero-0')).toEqual(s.tally.get('hero-0'));
    expect(s2.quests.filter((q) => q.open).map((q) => q.def.id)).toEqual(s.quests.filter((q) => q.open).map((q) => q.def.id));
    expect(w2.dayMs).toBe(1_800_000);
    b.run(100);
    const camps = (x: Arena): string[] => x.zone.slots.filter((o) => o.spawn.role === 'siege').map((o) => `${o.spawn.camp}:${o.spawn.enemy}:${o.spawn.x.toFixed(2)}`).sort();
    expect(camps(b)).toEqual(camps(a));
    // Nobody waits for an army that was there before the restart.
    expect(b.zone.slots.find((o) => o.spawn.camp === BOSS_CAMP)!.entityId).not.toBeNull();
    expect(notices(b.join('mage'))).toEqual([]);
  });
});
