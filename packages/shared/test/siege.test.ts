import { describe, expect, it } from 'vitest';
import {
  CONTRIBUTION, DAILY_EFFORT, STAGES, bossHpScale, bossPowerScale, contribute, createSiege, initialNodeStates, siegeSource, stepSiege, type ContributionKind, type SiegeState,
} from '../src/index.ts';

/** The balance of a whole campaign, from the pure rules alone. */

/** A decent evening: what one active player gets done per game day. */
const DECENT = { quests: 2, kills: 15 };
interface Crowd { players: number; intensity: 1 | 2 | 3; /** Share of a decent effort. */ share: number; boss: boolean }

/** Work is spread evenly over the day; every fifth kill is an elite, and the three errands take turns. */
function campaign({ players, intensity, share, boss }: Crowd): SiegeState {
  const s = createSiege('t', 'millbrook', 'broken_spire', intensity), STEPS = 24, errands: ContributionKind[] = ['supply', 'sabotage', 'clear'];
  let quests = 0, kills = 0, questsDone = 0, killsDone = 0;
  // Everybody's deeds of the present day. The work goes round.
  const today: number[] = Array.from({ length: Math.max(1, players) }, () => 0);
  let turn = 0, day = 0;
  const deed = (kind: ContributionKind): void => { const who = turn++ % today.length; today[who]! += contribute(s, kind, players, today[who]).effort; };
  while (s.outcome === null) {
    stepSiege(s, 1 / STEPS, players);
    if (Math.floor(s.days) !== day) { day = Math.floor(s.days); today.fill(0); }
    quests += (DECENT.quests * share * players) / STEPS;
    kills += (DECENT.kills * share * players) / STEPS;
    while (questsDone < Math.floor(quests)) deed(errands[questsDone++ % 3]!);
    while (killsDone < Math.floor(kills)) deed(++killsDone % 5 === 0 ? 'elite' : 'kill');
    // They need half a day to get him down.
    if (boss && !s.bossKilled && s.days > STAGES.climax.from + 0.5) contribute(s, 'boss', players);
  }
  return s;
}

describe('a campaign', () => {
  /** What the dungeon master's guardrails allow for a crowd of this size. */
  const allowed = (players: number): readonly (1 | 2 | 3)[] => (players < 5 ? [1] : players < 15 ? [1, 2] : [1, 2, 3]);
  const SIZES = [1, 2, 3, 4, 5, 8, 14, 15, 20, 25, 40];

  it('is won by a decent effort at every intensity a crowd can be given', () => {
    for (const players of SIZES) for (const intensity of allowed(players)) {
      const s = campaign({ players, intensity, share: 1, boss: true }), most = campaign({ players, intensity, share: 0.8, boss: true });
      const line = `${String(players).padStart(2)} players, intensity ${intensity}: ${s.outcome} on day ${s.days.toFixed(1)} at ${s.meter.toFixed(0)}; with 80% of it: ${most.outcome} at ${most.meter.toFixed(0)}`;
      expect(s.outcome, line).toBe('victory');
      // A week-long siege, not a long weekend: nobody wins before Morghul has shown himself.
      expect(s.days, line).toBeGreaterThan(STAGES.climax.from);
      expect(s.bossSpawned, line).toBe(true);
      expect(most.outcome, line).toBe('victory');
    }
  });

  it('is lost by half the effort at the fiercest, even without Morghul', () => {
    for (const players of [15, 20, 25, 40]) for (const boss of [true, false]) {
      const s = campaign({ players, intensity: 3, share: 0.5, boss });
      expect(s.outcome, `${players} players, boss ${boss ? 'killed' : 'alive'}, ended at ${s.meter.toFixed(0)}`).toBe('defeat');
    }
  });

  it('is lost by people who only watch, and never by an empty server', () => {
    for (const players of [1, 5, 25]) expect(campaign({ players, intensity: 1, share: 0, boss: false }).outcome, `${players} watching`).toBe('defeat');
    for (const intensity of [1, 2, 3] as const) expect(campaign({ players: 0, intensity, share: 0, boss: false }).outcome).toBe('stalemate');
  });

  it('lasts its week however hard one side pushes on the first night', () => {
    // An audit found that one level 12 bot could finish a siege in 17 minutes.
    const s = createSiege('t', 'millbrook', 'broken_spire', 1);
    let today = 0;
    for (let i = 0; i < 2000; i++) today += contribute(s, i % 3 === 0 ? 'sabotage' : 'elite', 1, today).effort;
    expect(s.outcome).toBeNull();
    expect(s.meter).toBe(STAGES.buildup.ceiling);
    for (let day = 0; day < 5; day++) { stepSiege(s, 1, 1); for (let i = 0; i < 500; i++) contribute(s, 'boss', 1); }
    expect(s.outcome).toBeNull();
    expect(s.meter).toBe(STAGES.assault.ceiling);
    stepSiege(s, 0.6, 1);
    contribute(s, 'boss', 1);
    expect(s.outcome).toBe('victory');
  });

  it('a day of one person is worth a day: overtime counts a quarter, the boss always in full', () => {
    const s = createSiege('t', 'millbrook', 'broken_spire', 1);
    let today = 0;
    while (today < DAILY_EFFORT) today += contribute(s, 'kill', 1, today).effort;
    expect(contribute(s, 'supply', 1, today).effort).toBeCloseTo(CONTRIBUTION.supply / 4);
    expect(contribute(s, 'boss', 1, today).effort).toBe(CONTRIBUTION.boss);
    // Straddling the line: the part below it counts in full.
    expect(contribute(s, 'supply', 1, DAILY_EFFORT - 1).effort).toBeCloseTo(1 + (CONTRIBUTION.supply - 1) / 4);
  });

  it('players who log in but do nothing get no victory', () => {
    const s = createSiege('t', 'millbrook', 'broken_spire', 1);
    // Five of them, four hours a day.
    for (let hour = 0; s.outcome === null; hour++) stepSiege(s, 1 / 24, hour % 24 < 4 ? 5 : 0);
    expect(s.outcome).toBe('stalemate');
  });

  it('an army that is cut off presses less', () => {
    const a = createSiege('a', 'millbrook', 'broken_spire', 2), b = { ...createSiege('b', 'millbrook', 'broken_spire', 2), cutOff: true };
    stepSiege(a, 4, 5); stepSiege(b, 4, 5);
    expect(b.meter).toBeGreaterThan(a.meter + 5);
  });
});

describe('small print', () => {
  it('every kind of work moves the meter, and the boss most of all', () => {
    for (const kind of Object.keys(CONTRIBUTION) as ContributionKind[]) {
      const s = createSiege('t', 'millbrook', 'broken_spire', 1);
      expect(contribute(s, kind, 5).gained, kind).toBeGreaterThan(0);
      expect(CONTRIBUTION[kind]).toBeLessThanOrEqual(CONTRIBUTION.boss);
    }
  });

  it('Morghul grows with the crowd, never the other way round', () => {
    for (let n = 1; n < 40; n++) {
      expect(bossHpScale(n + 1), `${n}`).toBeGreaterThan(bossHpScale(n));
      expect(bossPowerScale(n + 1), `${n}`).toBeGreaterThanOrEqual(bossPowerScale(n));
    }
  });

  it('a Keep reaches Dawnhold, an Outpost does not, and razing the front makes the south safe', () => {
    const states = initialNodeStates();
    states.broken_spire.stronghold = 2;
    expect(siegeSource(states, 'dawnhold')).toBe('broken_spire');
    Object.assign(states.broken_spire, { owner: 'neutral', stronghold: 0 });
    for (const id of ['dawnhold', 'millbrook', 'amberfield'] as const) expect(siegeSource(states, id), id).toBeNull();
  });

  it('armies come from the strongest stronghold within reach, the Heartland last', () => {
    const states = initialNodeStates();
    expect(siegeSource(states, 'dawnhold')).toBeNull();
    expect(siegeSource(states, 'millbrook')).toBe('broken_spire');
    Object.assign(states.ashen_ford, { owner: 'ai', stronghold: 2 });
    expect(siegeSource(states, 'stonewake')).toBe('ashen_ford');
    Object.assign(states.ashen_ford, { owner: 'neutral', stronghold: 0 });
    Object.assign(states.broken_spire, { owner: 'neutral', stronghold: 0 });
    expect(siegeSource(states, 'stonewake')).toBe('cinder_throne');
  });
});
