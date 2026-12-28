import { describe, expect, it } from 'vitest';
import { PLACES, TALES, spotOf } from '@frontier/shared';
import { installRealLand } from '../src/world/land.ts';

installRealLand();

/** The stones of the continent are counted anew whenever the land is. Whoever names one by its number has to look whether it is still the same. */
describe('a goal that names a stone by its number', () => {
  const goals = Object.values(TALES).flatMap((t) => t.goals.flatMap((g) => (g.t === 'explore' && t.region && g.at && 'by' in g.at && /^waystone_\d+$/.test(g.at.by) ? [{ t, g, region: t.region, at: g.at }] : [])));
  it('is found in the place it belongs to, and not in another country', () => {
    expect(goals.length).toBeGreaterThan(0);
    for (const { t, g, region, at } of goals) { const { x, z } = spotOf(region, at), a = PLACES[g.area]; expect(Math.hypot(x - a.x, z - a.z), `${t.name}: ${g.label}`).toBeLessThan(a.r + 60); }
  });
});
