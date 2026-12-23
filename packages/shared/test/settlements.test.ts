import { describe, expect, it } from 'vitest';
import {
  ABSENT_DAYS, BUILDINGS, BUILDING_IDS, CLAIM_STANDING, DAY_MS, LOSE_DAYS, SHUT_DAYS, STAGE_DEFS, STAGES, TOP_TAX, TRACK_IDS, WORK_PER_POINT_MS, aThing, advanceWorks, boonsOf, canClaim, countsToday, credit, crowdFactor, cutOf, decay,
  growthFactor, handsOf, incomeOf, liveliness, newSettlement, progressOf, setStage, settleAccounts, shadeOf, stageCap, stageFor, stageName, taxFactor, townNameProblem, tidyTownName, upkeepOf, worthOf,
  type Deed, type Neighbour, type SettlementState, type Stage,
} from '../src/settlements/index.ts';

const place = (stage: Stage = 0): SettlementState => { const s = newSettlement({ id: 'test', origin: 'site', x: 0, z: 0, yaw: 0, region: 'hollowdown', name: 'Testing' }); if (stage) setStage(s, stage); return s; };
const fresh = (): Deed => ({ total: 0, day: 0, today: 0 });
/** What an hour of ordinary play is worth: a kill every half minute, two quests, a notice and some new ground (see stages.ts). */
const HOUR_POINTS = 120 * 1 + 2 * 20 + 2 * 18 + 6 * 8;

/** `players` play `hours` a day for `days` days, one after the other; returns the stage at the end of each day. */
function live(s: SettlementState, players: number, hours: number, days: number, near: readonly Neighbour[] = []): Stage[] {
  const deeds = Array.from({ length: players }, fresh), out: Stage[] = [];
  for (let d = 0; d < days; d++) {
    for (let h = 0; h < hours; h++) for (const deed of deeds) for (let k = 0; k < 24; k++) credit(s, deed, HOUR_POINTS / 24, d, handsOf(deeds.filter((x) => x.total > 0), d), near);
    decay(s, 1);
    out.push(s.stage);
  }
  return out;
}

describe('what a day of play is worth', () => {
  it('counts less and less for the same person', () => {
    expect(countsToday(0, 300)).toBe(300);
    expect(countsToday(300, 300)).toBe(150);
    expect(countsToday(0, 2000)).toBeCloseTo(300 + 150 + 150 + 80);
    // In many small pieces it is the same.
    let at = 0, sum = 0; for (let i = 0; i < 200; i++) { sum += countsToday(at, 10); at += 10; }
    expect(sum).toBeCloseTo(680);
  });
  it('counts more with many hands, up to a point', () => {
    expect(crowdFactor(1)).toBe(1);
    expect(crowdFactor(6)).toBeCloseTo(1.6);
    expect(crowdFactor(500)).toBe(2.5);
    expect(handsOf([{ total: 5, day: 10, today: 1 }, { total: 5, day: 2, today: 1 }], 10)).toBe(1);
  });
  it('does not pay for stepping on rats', () => {
    expect(worthOf('kill', { level: 20, foe: 5 })).toBeCloseTo(0.1);
    expect(worthOf('kill', { level: 20, foe: 16 })).toBe(1);
    expect(worthOf('quest', { level: 50, foe: 1 })).toBe(20);
  });
});

describe('growth', () => {
  it('shows one player alone a hamlet within the hour', () => {
    const s = place(), d = fresh();
    for (let k = 0; k < 24; k++) credit(s, d, HOUR_POINTS / 24, 0, 1, []);
    expect(s.stage).toBe(3);
  });
  it('gives one evening player a village in the first weeks, and no city', () => {
    const after = live(place(), 1, 2, 60);
    expect(after.indexOf(4)).toBeGreaterThan(1);
    expect(after.indexOf(4)).toBeLessThan(10);
    expect(after.at(-1)).toBeLessThanOrEqual(5);
    expect(after.at(-1)).toBeGreaterThanOrEqual(4);
  });
  it('gives five of them a town within three weeks, and keeps it alive', () => {
    const s = place(), after = live(s, 5, 2, 60);
    expect(after.indexOf(5)).toBeGreaterThan(1);
    expect(after.indexOf(5)).toBeLessThan(21);
    expect(after.at(-1)).toBeGreaterThanOrEqual(5);
    expect(after.at(-1)).toBeLessThan(7);
  });
  it('gives fifty of them a metropolis, but not in the first week', () => {
    const after = live(place(), 50, 2, 40);
    expect(after.indexOf(6)).toBeGreaterThan(0);
    expect(after.indexOf(7)).toBeGreaterThan(6);
    expect(after.at(-1)).toBe(7);
  });
  it('never skips back and forth over a threshold in one evening', () => {
    const s = place(4); s.pulse = 0;
    expect(decay(s, 1)).toBeNull();
    expect(s.stage).toBe(4);
  });
  it('is slow to forget: a village that nobody visits any more is a hamlet after a week or so, and gone after months', () => {
    const s = place(4); let days = 0; while (s.stage === 4) { decay(s, 1); days++; }
    expect(days).toBeGreaterThan(6); expect(days).toBeLessThan(30);
    while (s.stage > 0 && days < 1000) { decay(s, 1); days++; }
    expect(days).toBeGreaterThan(60); expect(days).toBeLessThan(400);
  });
  it('forgets the same in small steps as in long ones', () => {
    const a = place(5), b = place(5); decay(a, 0.25);
    for (let i = 0; i < 2500; i++) decay(b, 0.0001);
    expect(a.xp / b.xp).toBeCloseTo(1, 3);
  });
  it('works for every number of points', () => {
    for (const s of STAGES) { expect(stageFor(STAGE_DEFS[s]!.xp)).toBe(s); const p = progressOf(STAGE_DEFS[s]!.xp, s); expect(p.have).toBe(0); }
  });
});

describe('neighbours', () => {
  const near = (stage: Stage, away: number): Neighbour => ({ id: 'n', stage, away });
  it('hold each other down by the size of the smaller one', () => {
    expect(stageCap([])).toEqual({ cap: 7, by: null });
    const beside = stageCap([near(5, 800)]);
    expect(beside.cap).toBe(4); expect(beside.by).toBe('n');
    expect(stageCap([near(3, 800)]).cap).toBeGreaterThan(beside.cap);
    expect(stageCap([near(7, 10_000)]).cap).toBe(7);
  });
  it('send what one of them cannot use to the other', () => {
    const s = place(4), d = fresh(); s.xp = STAGE_DEFS[5]!.xp - 1;
    const r = credit(s, d, 100, 0, 1, [near(5, 800)]);
    expect(s.stage).toBe(4); expect(r.spill).toBeGreaterThan(0); expect(r.cappedBy).toBe('n');
    expect(s.xp).toBeLessThanOrEqual(STAGE_DEFS[5]!.xp);
  });
  it('draw people away from small places next door', () => {
    expect(shadeOf(3, [near(6, 900)])).toBeLessThan(shadeOf(3, [near(4, 500)]));
    expect(shadeOf(3, [near(2, 100)])).toBe(1);
    expect(shadeOf(3, [near(7, 100), near(7, 100), near(7, 100)])).toBeGreaterThanOrEqual(0.3);
  });
});

describe('a steward', () => {
  const who = (more: Partial<Parameters<typeof canClaim>[1]> = {}) => ({ id: 'a', standing: CLAIM_STANDING, coins: 1e9, runs: null, ...more });
  it('has to have done something there, can pay, and runs one place only', () => {
    const s = place(4);
    expect(canClaim(s, who(), 0)).toMatchObject({ ok: true, cost: STAGE_DEFS[4]!.claim });
    expect(canClaim(s, who({ standing: CLAIM_STANDING - 1 }), 0).ok).toBe(false);
    expect(canClaim(s, who({ coins: 5 }), 0).ok).toBe(false);
    expect(canClaim(s, who({ runs: 'Elsewhere' }), 0).ok).toBe(false);
    expect(canClaim(place(2), who(), 0).ok).toBe(false);
    s.steward = { id: 'b', name: 'B', since: 0, seenAt: 0 };
    expect(canClaim(s, who(), 0).ok).toBe(false);
  });
  it('who founded it has the first word, for nothing, for two weeks', () => {
    const s = place(3); s.founder = { id: 'f', name: 'F' };
    expect(canClaim(s, who(), DAY_MS).ok).toBe(false);
    expect(canClaim(s, who({ id: 'f' }), DAY_MS)).toMatchObject({ ok: true, cost: 0 });
    expect(canClaim(s, who(), 15 * DAY_MS).ok).toBe(true);
  });
  it('can live on taxes with a few buildings, at every size', () => {
    for (const stage of [4, 5, 6, 7] as const) {
      const s = place(stage); s.steward = { id: 'a', name: 'A', since: 0, seenAt: 0 }; s.tax = 10;
      s.built = BUILDING_IDS.filter((b) => BUILDINGS[b].from < stage).map((kind) => ({ kind, lot: 'x' }));
      expect(incomeOf(s), stageName(stage)).toBeGreaterThan(upkeepOf(s) * 0.6);
      s.tax = TOP_TAX;
      expect(incomeOf(s), stageName(stage)).toBeGreaterThan(upkeepOf(s));
    }
  });
  it('who does not pay finds the doors closed, then somebody else', () => {
    const s = place(5); s.steward = { id: 'a', name: 'A', since: 0, seenAt: 0 }; s.tax = 0; s.built = [{ kind: 'well', lot: 'green' }, { kind: 'inn', lot: 'm1' }];
    let shut = 0, lost = 0;
    for (let d = 1; d <= LOSE_DAYS; d++) { const r = settleAccounts(s, 1); if (r.shut) shut = d; if (r.lost) lost = d; }
    expect(shut).toBe(SHUT_DAYS); expect(lost).toBe(LOSE_DAYS);
    expect(s.built.find((b) => b.kind === 'inn')!.shut).toBe(true); expect(s.built.find((b) => b.kind === 'well')!.shut).toBeUndefined();
    s.treasury = 1e6;
    expect(settleAccounts(s, 0.1).reopened).toBe(true);
    expect(s.built.every((b) => !b.shut)).toBe(true); expect(s.owed).toBe(0);
  });
  it('gets a share of what merchants sell, and only then', () => {
    const s = place(5); s.tax = 12;
    expect(cutOf(s, 1000)).toBe(0);
    s.steward = { id: 'a', name: 'A', since: 0, seenAt: 0 };
    expect(cutOf(s, 1000)).toBe(120);
  });
  it('has works finished sooner where people are busy', () => {
    const s = place(5), whole = BUILDINGS.smithy.minutes * 60_000; s.works = [{ kind: 'smithy', lot: 'm1', left: whole, whole }];
    expect(advanceWorks(s, whole - 1)).toEqual([]);
    expect(advanceWorks(s, 200 * WORK_PER_POINT_MS)).toEqual(['smithy']);
    expect(s.built).toEqual([{ kind: 'smithy', lot: 'm1' }]); expect(s.works).toEqual([]);
  });
  it('taxes slow a place down', () => {
    expect(taxFactor(20, false)).toBeLessThan(taxFactor(5, false)); expect(taxFactor(20, true)).toBeGreaterThan(taxFactor(20, false));
    const s = place(5), free = growthFactor(s); s.steward = { id: 'a', name: 'A', since: 0, seenAt: 0 }; s.tax = 20;
    expect(growthFactor(s)).toBeLessThan(free);
  });
  it('absence is measured generously', () => { expect(ABSENT_DAYS).toBeGreaterThanOrEqual(30); });
});

describe('details', () => {
  it('policies give small things, and all of them something', () => {
    const none = boonsOf({});
    for (const t of TRACK_IDS) for (const step of [1, 2, 3]) { const b = boonsOf({ [t]: step }); expect(b.damage).toBeLessThanOrEqual(1.06); expect(b.xp).toBeLessThanOrEqual(1.1); expect(b.coins).toBeLessThanOrEqual(1.15); if (!(t === 'faith' && step === 3)) expect(JSON.stringify(b), `${t} ${step}`).not.toBe(JSON.stringify(none)); }
  });
  it('names are names', () => {
    const none = new Set<string>();
    expect(tidyTownName('  New   Haven ')).toBe('New Haven');
    expect(townNameProblem('Harrow\'s Rest', none)).toBeNull();
    for (const bad of ['', 'ab', 'x'.repeat(40), 'Fort 7', '<b>', 'Adm\u200bin', '---']) expect(townNameProblem(bad, none), bad).not.toBeNull();
  });
  it('an inn is an inn', () => { expect(aThing('Inn')).toBe('an inn'); expect(aThing('Smithy')).toBe('a smithy'); });
  it('a place is as lively as what is done there', () => { const s = place(4); expect(liveliness(s)).toBe(1); s.pulse = 0; expect(liveliness(s)).toBe(0); });
});
