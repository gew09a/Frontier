import { BRIARVALE, CONTINENT, HOLDS, holdLayout } from '@frontier/shared';
import { expect, it } from 'vitest';
import { createWorld } from '../src/sim/world.ts';
import { installRealLand } from '../src/world/land.ts';
import { layAhead } from '../src/world/war/life.ts';

/** They are remembered by identity: the same object again means nothing was worked out. */
it('the strongholds are laid out before anybody comes near one, and are still known when all of them have been', () => {
  installRealLand();
  const w = createWorld([BRIARVALE, CONTINENT], 1, 0, { start: 'briarvale' }).zones.get('continent')!.war!, large = HOLDS.filter((d) => ['stronghold', 'fort', 'kiln'].includes(d.kind));
  layAhead(w);
  const laid = large.map((d) => { const h = w.holds.get(d.id)!; return holdLayout(d, h.s.owner, h.s.strength); });
  layAhead(w);
  expect(large.length).toBeGreaterThan(20); expect(large.length).toBeLessThan(90);
  expect(large.filter((d, i) => { const h = w.holds.get(d.id)!; return holdLayout(d, h.s.owner, h.s.strength) !== laid[i]; })).toEqual([]);
}, 120_000);
