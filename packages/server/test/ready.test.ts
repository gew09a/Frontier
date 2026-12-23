import { BRIARVALE, CLASS_IDS, CONTINENT, REGIONS, pointsSpent, talentPoints } from '@frontier/shared';
import { beforeAll, describe, expect, it } from 'vitest';
import { countryFor } from '../src/dev/ready.ts';
import { runDevCommand } from '../src/dev/commands.ts';
import { grantXp } from '../src/sim/combat/progression.ts';
import { spawnPlayer } from '../src/sim/world.ts';
import { createWorld, zoneOf } from '../src/sim/world.ts';
import { installRealLand } from '../src/world/land.ts';

beforeAll(() => { installRealLand(); });

describe('trying a level out without playing up to it', () => {
  it('knows the right country', () => {
    expect(countryFor(5)).toBeNull(); expect(countryFor(8)).toBe('hollowdown'); expect(countryFor(20)).toBe('highmarch');
    for (let l = 8; l <= 50; l++) { const [lo, hi] = REGIONS[countryFor(l)!].levels; expect(l).toBeGreaterThanOrEqual(lo); expect(l).toBeLessThanOrEqual(hi); }
  });
  for (const classId of CLASS_IDS) it(`makes a ${classId} of 5, 20 and 50`, () => {
    const world = createWorld([BRIARVALE, CONTINENT], 1, 1000, { start: 'briarvale' }), p = spawnPlayer(world.zones.get('briarvale')!, 'Una', classId);
    for (const level of [5, 20, 50]) {
      runDevCommand(world, p, { k: 'ready', level });
      expect(p.level).toBe(level); expect(pointsSpent(p.talents)).toBe(talentPoints(level)); expect(p.hp).toBe(p.stats.maxHp); expect(p.state).not.toBe('dead');
      expect(Object.values(p.inv.gear).filter(Boolean).length).toBeGreaterThan(9);
      expect(Object.keys(p.skills ?? {}).length).toBeGreaterThan(level === 5 ? 1 : 6);
    }
    expect(p.outbox.some((m) => m.t === 'notice' && m.kind === 'error')).toBe(false);
  });
  it('gives more experience to whoever asks for it', () => {
    const world = createWorld([BRIARVALE], 1, 1000, { start: 'briarvale' }), p = spawnPlayer(world.zones.get('briarvale')!, 'Una', 'mage');
    grantXp(zoneOf(world, p), p, 10, 'kill'); expect(p.self.xp).toBe(10);
    runDevCommand(world, p, { k: 'xp', factor: 5 }); grantXp(zoneOf(world, p), p, 10, 'kill'); expect(p.self.xp).toBe(60);
  });
});
