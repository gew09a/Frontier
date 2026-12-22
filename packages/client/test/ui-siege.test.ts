import { describe, expect, it } from 'vitest';
import { AFFIXES, CONTRIBUTION, createSiege, DAILY_EFFORT, HOLD_THRESHOLD, initialNodeStates, MIN_PUSH, NODES, nodeQuests, OVERTIME_VALUE, siegeQuest, STAGES, stepSiege, type WireModifier, type WireSiege } from '@frontier/shared';
import {
  bossText, driftText, effortText, HOLD_SHARE, isCapped, isCutOff, isDayDone, isHere, meterShare, modifierText, mostUrgent, nextText, points, pushOf, REASSURANCE, siegeHere, siegeNews, span, SPANS, stageName, tellSiege, toneOf, verdict, whatChanged, type Ground,
} from '../src/ui/logic/siege.ts';
import type { Nodes } from '../src/ui/logic/world.ts';
import { affixOf, affixWord } from '../src/ui/logic/levels.ts';
import { markOf, promptText } from '../src/ui/logic/quests.ts';
import { marchPath, nodePoint } from '../src/ui/map/geometry.ts';

const H = 3_600_000;
const siege = (o: Partial<WireSiege> = {}): WireSiege => ({
  id: 's1', node: 'stonewake', from: 'broken_spire', stage: 'assault', meter: 8, intensity: 2, days: 3.8, totalDays: 7, nextStageMs: 1.7 * H, driftPerHour: -3.8, boss: null, outcome: null,
  contributed: { kills: 30, quests: 40, boss: 0, mine: 7, today: 0 }, ...o,
});
const boss = { name: 'Morghul', alive: true, hp: 0.73, x: 0, z: 0 };

describe('the bar', () => {
  it('puts the ends and the hold line where the rules have them', () => {
    expect([meterShare(-100), meterShare(0), meterShare(100), meterShare(180)]).toEqual([0, 0.5, 1, 1]);
    expect(HOLD_SHARE).toBe((HOLD_THRESHOLD + 100) / 200);
  });
  it('promises exactly what the rules decide when the week runs out', () => {
    for (const meter of [HOLD_THRESHOLD - 0.1, HOLD_THRESHOLD, HOLD_THRESHOLD + 5]) {
      for (const pushed of [0, MIN_PUSH - 0.1, MIN_PUSH, 90]) {
        const s = { ...createSiege('x', 'stonewake', 'broken_spire', 1), meter, days: 6.9999999, stage: 'climax' as const, bossSpawned: true, pushed };
        stepSiege(s, 0.0000002, 0);
        const said = verdict(siege({ stage: 'climax', meter, contributed: { kills: pushed, quests: 0, boss: 0, mine: 0, today: 0 } }));
        expect(said).toMatch({ victory: /the town stands/, defeat: /it falls/, stalemate: /hardly anyone has fought/ }[s.outcome!]);
      }
    }
  });
  it('turns alarming below the line, not above it', () => {
    expect([60, 0, -24, -26, -80].map((meter) => toneOf(siege({ meter })))).toEqual(['winning', 'holding', 'holding', 'losing', 'dire']);
  });
  it('cuts the week into the four stages without gaps', () => {
    expect(SPANS.map((s) => s.stage)).toEqual(Object.keys(STAGES));
    expect(SPANS[0]!.from).toBe(0);
    expect(SPANS.at(-1)!.to).toBe(1);
    for (let i = 1; i < SPANS.length; i++) expect(SPANS[i]!.from).toBe(SPANS[i - 1]!.to);
  });
});

describe('plain words', () => {
  it('tells time the way people do', () => {
    expect([-5, 20_000, 12 * 60_000, 2 * H + 10 * 60_000, 2 * H + 60_000, 7 * H + 40 * 60_000, 30 * H, 49 * H, 7 * 24 * H].map(span)).toEqual(['a moment', '1 min', '12 min', '2 h 10 min', '2 h', '8 h', '30 h', '2 days', '7 days']);
    expect(nextText(siege(), 1.7 * H)).toBe('The final push begins in 1 h 42 min');
    expect(nextText(siege({ stage: 'climax' }), 40 * 60_000)).toBe('Decided in 40 min');
    expect(nextText(siege(), null)).toBe('');
  });
  it('says how fast it slips, and when it cannot slip further', () => {
    expect(driftText(siege())).toBe('Falling ~4 an hour');
    expect(driftText(siege({ driftPerHour: 0.2 }))).toBe('Holding steady');
    expect(driftText(siege({ meter: STAGES.assault.floor }))).toBe('Cannot fall further yet');
    expect(driftText(siege({ stage: 'climax', meter: -99 }))).toBe('Falling ~4 an hour');
    expect(driftText(siege({ stage: 'aftermath', outcome: 'victory' }))).toBe('');
  });
  it('shows small pushes, and rounds big ones', () => {
    expect([0.35, 1, 12.4, -3.26, 0, 0.01].map(points)).toEqual(['+0.4', '+1', '+12', '−3.3', '0', '0']);
  });
  it('weighs my part against everybody\'s', () => {
    expect(effortText(siege())).toBe('You +7, 10% of the effort');
    expect(effortText(siege(), true)).toBe('You +7 (10%)');
    expect(effortText(siege({ contributed: { kills: 5, quests: 0, boss: 0, mine: 5, today: 5 } }))).toBe('You +5, all of it');
    expect(effortText(siege({ contributed: { kills: 5, quests: 0, boss: 0, mine: 0, today: 0 } }))).toBe('Together +5. Your turn.');
    expect(effortText(siege({ contributed: { kills: 0, quests: 0, boss: 0, mine: 0, today: 0 } }))).toBe('Nobody has pushed back yet');
  });
  it('only gives the health of the boss when it is a share', () => {
    expect(bossText(boss)).toBe('Morghul is at the gates with 73% health');
    expect(bossText({ ...boss, hp: 26_000 })).toBe('Morghul is at the gates');
    expect(bossText({ ...boss, alive: false, hp: 0 })).toBe('Morghul is dead');
  });
});

describe('a stage holds the meter', () => {
  it('says why pushing no longer shows, and until when', () => {
    expect(verdict(siege({ stage: 'skirmish', meter: STAGES.skirmish.ceiling }))).toBe('Pushed back as far as it goes until the assault begins');
    expect(verdict(siege({ stage: 'buildup', meter: STAGES.buildup.ceiling }))).toBe('Pushed back as far as it goes until the skirmishes begin');
    expect(verdict(siege({ stage: 'skirmish', meter: STAGES.skirmish.ceiling - 1 }))).toBe('Past the line, the town stands');
    expect(isCapped(siege({ stage: 'climax', meter: 100 }))).toBe(false);
  });
  it('tells when my day is done, and promises less from then on', () => {
    const today = (t: number) => siege({ contributed: { kills: 30, quests: 40, boss: 0, mine: 7, today: t } });
    expect([0, DAILY_EFFORT - 1, DAILY_EFFORT, DAILY_EFFORT + 9].map((t) => isDayDone(today(t)))).toEqual([false, false, true, true]);
    const q = siegeQuest('s1', 1, 'supply', 'stonewake');
    expect(pushOf(q, DAILY_EFFORT)).toBeCloseTo(CONTRIBUTION.supply * OVERTIME_VALUE);
    expect(pushOf(q)).toBe(CONTRIBUTION.supply);
  });
  it('knows an army that has lost the stronghold behind it', () => {
    const nodes = (from: object) => new Map([['broken_spire', { owner: 'ai', stronghold: 2, ...from }]]) as unknown as Nodes;
    expect([isCutOff(siege(), nodes({})), isCutOff(siege(), nodes({ owner: 'neutral', stronghold: 0 })), isCutOff(siege({ stage: 'aftermath', outcome: 'victory' }), nodes({ owner: 'neutral' }))]).toEqual([false, true, false]);
  });
});

describe('which siege', () => {
  it('is the one I stand in or next to', () => {
    const s = siege(), n = NODES.stonewake, edge = n.x + n.influence;
    expect(siegeHere([s], 'stonewake', 9999, 9999)).toBe(s);
    expect(siegeHere([s], null, edge + 20, n.z)).toBe(s);
    expect(siegeHere([siege({ stage: 'aftermath', outcome: 'victory' })], 'stonewake', n.x, n.z)).toBeNull();
    expect(siegeHere([s], 'dawnhold', NODES.dawnhold.x, NODES.dawnhold.z)).toBeNull();
  });
  it('reminds me of the one that is going worst, never of one that is over', () => {
    const a = siege({ id: 'a', meter: 10 }), b = siege({ id: 'b', meter: -30 }), over = siege({ id: 'c', meter: -100, stage: 'aftermath', outcome: 'defeat' });
    expect(mostUrgent([a, over, b])).toBe(b);
    expect(mostUrgent([over])).toBeNull();
  });
});

describe('news', () => {
  const kinds = (a: WireSiege[], b: WireSiege[]) => siegeNews(a, b).map((n) => n.t);
  it('tells each turn of a siege once', () => {
    const s = siege();
    expect(kinds([], [s])).toEqual(['declared']);
    expect(kinds([s], [{ ...s, meter: 4 }])).toEqual([]);
    expect(kinds([siege({ stage: 'skirmish' })], [s])).toEqual(['stage']);
    expect(kinds([s], [siege({ stage: 'climax', boss })])).toEqual(['boss']);
    expect(kinds([siege({ stage: 'climax', boss })], [siege({ stage: 'climax', boss: { ...boss, alive: false } })])).toEqual(['bossDead']);
    expect(kinds([siege({ stage: 'climax', boss })], [siege({ stage: 'aftermath', outcome: 'victory', boss: { ...boss, alive: false } })])).toEqual(['resolved']);
    expect(kinds([s], [])).toEqual([]);
  });
  it('gives the deadline in the player\'s own time', () => {
    const n = { t: 'declared', s: siege() } as const;
    expect(tellSiege(n, 24 * H).text).toContain('hold for 7 days');
    expect(tellSiege(n, H).text).toContain('hold for 7 h');
  });
  it('lists only what really changed on the map', () => {
    const nodes = initialNodeStates(), g = (town: object, from: object): Ground => ({ town: { ...nodes.stonewake, ...town }, from: { ...nodes.broken_spire, ...from } }) as Ground;
    const s = siege({ stage: 'aftermath', outcome: 'defeat' }), was = g({ owner: 'player', tier: 2, ruined: false }, { stronghold: 2 });
    expect(whatChanged(s, was, was)).toEqual([]);
    expect(whatChanged(s, was, g({ owner: 'player', tier: 1 }, { stronghold: 2 }))).toEqual(['Stonewake shrinks from a Town to a Village']);
    expect(whatChanged(s, was, g({ owner: 'player', tier: 0, ruined: true }, { stronghold: 2 }))).toEqual(['Stonewake lies in ruins. It can be rebuilt.']);
    expect(whatChanged(s, was, g({ owner: 'player', tier: 2 }, { stronghold: 1 }))).toEqual(['Broken Spire shrinks from a Keep to an Outpost']);
    expect(whatChanged(s, was, g({ owner: 'player', tier: 2 }, { owner: 'neutral', stronghold: 0 }))).toEqual(['The stronghold at Broken Spire is gone']);
    expect(whatChanged(s, null, was)).toEqual([]);
  });
  it('does not call a siege nobody fought a win', () => {
    const s = siege({ stage: 'aftermath', outcome: 'stalemate' });
    expect(tellSiege({ t: 'resolved', s }, H)).toMatchObject({ tone: 'still', title: 'The army has gone home', text: 'Nobody won. Stonewake stays as it was.' });
    expect(stageName(s)).toBe('Undecided');
  });
  it('always tells losers what they keep', () => {
    expect(REASSURANCE).toBe('Your gear and experience are safe.');
    expect(stageName(siege({ stage: 'aftermath', outcome: 'defeat' }))).toBe('Lost');
  });
});

describe('siege quests, effects and the march', () => {
  it('knows how far a quest pushes, and that others do not', () => {
    expect((['supply', 'sabotage', 'clear'] as const).map((t) => pushOf(siegeQuest('s1', 1, t, 'stonewake')))).toEqual([CONTRIBUTION.supply, CONTRIBUTION.sabotage, CONTRIBUTION.clear]);
    expect(pushOf(nodeQuests('dawnhold', { ruined: false, owner: 'player' })[0]!)).toBe(0);
  });
  it('marks what there is to destroy, only while I can', () => {
    const e = { kind: 'object', def: 'siege_engine', name: 'Siege Engine', lootable: false };
    expect(markOf({ ...e, meta: { use: 'sabotage' } }, false, false)).toBe('fire');
    expect(markOf({ ...e, meta: { use: null } }, false, false)).toBe('');
    expect(promptText({ ...e, meta: { use: 'sabotage' } })).toBe('Burn the siege engine');
  });
  it('explains an effect and where it counts', () => {
    const m: WireModifier = { id: 'm', node: null, kind: 'counter_offensive', label: 'Counter-offensive', untilDay: 3 };
    expect(modifierText(m)).toBe('+10% damage on enemy ground, +50% town growth');
    expect(modifierText({ ...m, kind: 'affix', node: 'stonewake', label: AFFIXES.armored.label })).toBe('Enemies near Stonewake take 35% less physical damage');
    expect(affixOf({ meta: { affix: 'burning' } })).toBe('burning');
    expect([affixOf({ meta: {} }), affixOf({ meta: { affix: 'toString' } }), affixOf({ meta: { affix: 'rainbow' } })]).toEqual([null, null, null]);
    expect(affixWord('frenzied')).toBe('Frenzied');
    expect(isHere(m, null)).toBe(true);
    expect(isHere({ ...m, node: 'stonewake' }, 'dawnhold')).toBe(false);
  });
  it('marches along the roads, all the way', () => {
    const p = marchPath('cinder_throne', 'dawnhold');
    const near = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y) < 45;
    expect(near(p[0]!, nodePoint('cinder_throne'))).toBe(true);
    expect(near(p.at(-1)!, nodePoint('dawnhold'))).toBe(true);
    expect(p.length).toBeGreaterThan(4);
  });
});
