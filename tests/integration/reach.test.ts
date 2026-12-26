import { describe, expect, it } from 'vitest';
import { SHAPED, WALLED, onFoot, planOf, type RegionId } from '@frontier/shared';
import { audit, faults } from '../../scripts/reach.ts';
import { arrowIn } from '../../scripts/settle/arrow.ts';

/** Countries where the ground is a wall from forty degrees on (continent/walls.ts). There is no list of exceptions: what cannot be reached gets another place, or the country waits. */
const walled = Object.keys(WALLED) as RegionId[];

describe('where nobody climbs any more', () => {
  it.each(walled)('everything there is to do in %s can be reached from its town on foot, and one gets back', (id) => {
    const r = audit(id), wrong = faults(r).map((i) => `${i.kind} ${i.id} at ${i.x}/${i.z}: ${i.state}${i.at ? `, feet stop at ${i.at.x}/${i.at.z}` : ''}, ${i.secs} s, before ${i.before}`);
    expect(r.items.length).toBeGreaterThan(300); expect(wrong).toEqual([]);
  }, 400_000);

  it('nobody stands or walks his round where feet do not get to, on land that was made for it', () => {
    const off = SHAPED.flatMap((id) => { const f = onFoot(id); return planOf(id)!.spawns.flatMap((s) => [s, ...(s.route ?? [])].filter((p) => !f.reach(p.x, p.z, 3)).map((p) => `${s.enemy} at ${Math.round(p.x)}/${Math.round(p.z)}${s.route ? ', on his round' : ''}`)); });
    expect(SHAPED.length).toBeGreaterThan(2); expect(off).toEqual([]);
  }, 120_000);

  it('the arrow on the map knows a good way to every place from the settlements round it', () => {
    // On old land none that is half as long again as it was; on land made anew, where nothing ever was, twice the straight line from one of them (scripts/settle/arrow.ts).
    let places = 0; const bad = walled.flatMap((id) => { const arrow = arrowIn(id); return [...planOf(id)!.places.values()].flatMap((p) => { if (p.hub) return []; places++; const w = arrow.wrong(p.outline, p.row.levels?.[0] ?? 30); return w ? [`${p.row.id}, ${w}`] : []; }); });
    expect(places).toBeGreaterThan(60); expect(bad).toEqual([]);
  }, 300_000);
});
