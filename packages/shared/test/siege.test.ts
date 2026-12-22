import { describe, expect, it } from 'vitest';
import {
  CONTRIBUTION, STAGES, bossHpScale, bossPowerScale, contribute, createSiege, initialNodeStates, siegeSource, stepSiege, type ContributionKind, type SiegeState,
} from '../src/index.ts';

/** The balance of a whole campaign, from the pure rules alone. */

/** A decent evening: what one active player gets done per game day. */
const DECENT = { quests: 2, kills: 15 };
interface Crowd { players: number; intensity: 1 | 2 | 3; /** Share of a decent effort. */ share: number; boss: boolean }

/** Work is spread evenly over the day; every fifth kill is an elite, and the three errands take turns. */
function campaign({ players, intensity, share, boss }: Crowd): SiegeState {
  const s = createSiege('t', 'millbrook', 'broken_spire', intensity), STEPS = 24, errands: ContributionKind[] = ['supply', 'sabotage', 'clear'];
  let quests = 0, kills = 0, questsDone = 0, killsDone = 0;
  while (s.outcome === null) {
    stepSiege(s, 1 / STEPS, players);
    quests += (DECENT.quests * share * players) / STEPS;
    kills += (DECENT.kills * share * players) / STEPS;
    while (questsDone < Math.floor(quests)) contribute(s, errands[questsDone++ % 3]!, players);
    while (killsDone < Math.floor(kills)) contribute(s, ++killsDone % 5 === 0 ? 'elite' : 'kill', players);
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
      // A week-long siege, not a long weekend. A crowd with a gentle siege may be done a little early; a proper one waits for Morghul.
      expect(s.days, line).toBeGreaterThan(5);
      if (intensity === allowed(players).at(-1)) expect(s.bossSpawned, line).toBe(true);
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
    for (const intensity of [1, 2, 3] as const) expect(campaign({ players: 0, intensity, share: 0, boss: false }).outcome).toBe('victory');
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

  it('armies come from the strongest stronghold within two steps, the Heartland last', () => {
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
