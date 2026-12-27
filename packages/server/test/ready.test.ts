import { BRIARVALE, CLASS_IDS, CONTINENT, REGIONS, pagesOf, pointsSpent, talentPoints } from '@frontier/shared';
import { beforeAll, describe, expect, it } from 'vitest';
import { countryFor } from '../src/dev/ready.ts';
import { runDevCommand } from '../src/dev/commands.ts';
import { grantXp } from '../src/sim/combat/progression.ts';
import { spawnPlayer } from '../src/sim/world.ts';
import { createWorld, zoneOf } from '../src/sim/world.ts';
import { installRealLand } from '../src/world/land.ts';
import { talesAt } from '../src/world/vale/tales.ts';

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
  it('goes to any page of a country\'s thread, with everything before it done and nothing of that country besides', () => {
    const world = createWorld([BRIARVALE, CONTINENT], 1, 1000, { start: 'continent' }), p = spawnPlayer(world.zones.get('continent')!, 'Una', 'ranger'), pages = pagesOf('hollowdown'), said = (): string => p.outbox.flatMap((m) => (m.t === 'notice' ? [m.text] : [])).at(-1)!;
    p.tales = { done: ['tale:boars', 'tale:hollowdown:bell'], active: [{ id: 'tale:hollowdown:t_strays', parts: [0] }] };
    for (const n of [5, 1, pages.length]) {
      const t = pages[n - 1]!; runDevCommand(world, p, { k: 'page', n, land: 'Hollowdown' });
      expect(said()).toContain(`notch ${n} of ${pages.length}`); expect(p.level).toBe(t.level); expect(p.tales.active).toEqual([]); expect(p.tales.done).toContain('tale:boars'); expect(p.tales.done).not.toContain('tale:hollowdown:bell');
      for (const a of t.after) expect(p.tales.done, t.name).toContain(a); expect(talesAt(p, t.giver).find((o) => o.id === t.id)?.status, t.name).toBe('available');
    }
    runDevCommand(world, p, { k: 'page', n: 40, land: 'hollowdown' }); expect(said()).toMatch(/has \d+ pages/); runDevCommand(world, p, { k: 'page', n: 1, land: 'nowhere' }); expect(said()).toContain('Hollowdown');
  });
  it('gives more experience to whoever asks for it', () => {
    const world = createWorld([BRIARVALE], 1, 1000, { start: 'briarvale' }), p = spawnPlayer(world.zones.get('briarvale')!, 'Una', 'mage');
    grantXp(zoneOf(world, p), p, 10, 'kill'); expect(p.self.xp).toBe(10);
    runDevCommand(world, p, { k: 'xp', factor: 5 }); grantXp(zoneOf(world, p), p, 10, 'kill'); expect(p.self.xp).toBe(60);
  });
});
