import { describe, expect, it } from 'vitest';
import { BOOKS, WALL, WALLED, planOf, type RegionId } from '@frontier/shared';
import { aldermarkGround } from '../../packages/client/src/ui/logic/route/grounds.ts';
import { createSearch, type Point, type Search } from '../../packages/client/src/ui/logic/route/search.ts';
import { audit, faults } from '../../scripts/reach.ts';

/** Countries where the ground is a wall from forty degrees on (continent/walls.ts). There is no list of exceptions: what cannot be reached gets another place, or the country waits. */
const walled = Object.keys(WALLED) as RegionId[];

describe('where nobody climbs any more', () => {
  it.each(walled)('everything there is to do in %s can be reached from its town on foot, and one gets back', (id) => {
    const r = audit(id), wrong = faults(r).map((i) => `${i.kind} ${i.id} at ${i.x}/${i.z}: ${i.state}${i.at ? `, feet stop at ${i.at.x}/${i.at.z}` : ''}, ${i.secs} s, before ${i.before}`);
    expect(r.items.length).toBeGreaterThan(300); expect(wrong).toEqual([]);
  }, 400_000);

  it('the arrow on the map knows a way to every place, and none that is half as long again as it was', () => {
    const table = WALLED as Record<string, number>, find = (s: Search, a: Point, b: Point): number => { s.begin(a, b, 30); let w: Point[] | null = null; while (!w) w = s.step(1000); let l = 0; for (let i = 1; i < w.length; i++) l += Math.hypot(w[i]!.x - w[i - 1]!.x, w[i]!.z - w[i - 1]!.z); return w.length ? l : Infinity; };
    const pairs = BOOKS.filter((b) => walled.includes(b.id)).flatMap((b) => { const all = [...planOf(b.id)!.places.values()]; return all.flatMap((h) => (h.hub ? all.filter((p) => !p.hub && Math.hypot(h.hub!.square.x - p.outline.x, h.hub!.square.z - p.outline.z) <= 1000).map((p) => ({ name: `${h.row.id} > ${p.row.id}`, a: h.hub!.square, b: p.outline })) : [])); });
    const now = createSearch(aldermarkGround()), long = pairs.map((p) => find(now, p.a, p.b));
    for (const id of walled) delete table[id];
    const once = createSearch(aldermarkGround()), bad = pairs.flatMap((p, i) => { const l = long[i]!, o = find(once, p.a, p.b); return l === Infinity ? (o === Infinity ? [] : [`${p.name}: none`]) : l > 1.6 * o && l > 792 ? [`${p.name}: ${o.toFixed(0)} m, now ${l.toFixed(0)}`] : []; });
    for (const id of walled) table[id] = WALL;
    expect(pairs.length).toBeGreaterThan(30); expect(bad).toEqual([]);
  }, 300_000);
});
