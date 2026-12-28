// The last page of a country's thread opens the stables of the next one: whoever has finished it is driven there, though he has never been.
import { CONTINENT, PEOPLE, TALES, wayById, type PersonId, type PlaceId } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import { createArena } from '../../../tests/bots/arena.ts';
import { teleportPlayer } from '../src/sim/teleport.ts';
import { stableWay, takeWay } from '../src/world/aldermark/ways.ts';
import { installRealLand } from '../src/world/land.ts';
import { finishTale, setTale } from '../src/world/vale/tales.ts';

installRealLand();
const opening = Object.values(TALES).filter((t) => t.opens);

describe('a page that opens the next country', () => {
  it('leads to stables there are, in another country, and stands at the end of a thread', () => {
    expect(opening.length).toBeGreaterThan(0);
    for (const t of opening) { expect(t.page, t.name).toBeDefined(); expect(t.opens!.split(':')[0]).not.toBe(t.region); expect(Object.values(PEOPLE).some((p) => p.stable && p.area === t.opens), t.name).toBe(true); }
  });
  it('every stables with a stone beside it goes by the name of that stone, so that coaches find it', () => {
    createArena(CONTINENT, 5, { start: 'continent' }); const lost = Object.values(PEOPLE).filter((p) => p.stable && !wayById(stableWay(p.area as PlaceId))).map((p) => p.id);
    // Hubs without a stone of their own; a coach goes from there, and none goes there.
    expect(lost.length, lost.join(', ')).toBeLessThan(6);
  });
  it.each(opening.map((t) => [t.id, t] as const))('%s: nobody is driven there before it is handed in, and everybody after', (_, t) => {
    const a = createArena(CONTINENT, 5, { start: 'continent' }), s = a.join('warrior'), { p } = s, way = stableWay(t.opens! as PlaceId); p.god = true; p.level = t.level;
    const home = Object.values(PEOPLE).find((o) => o.stable && o.id.startsWith(`${t.region}:`))!, stand = (id: PersonId): void => { teleportPlayer(a.zone, p, PEOPLE[id].x + 1.2, PEOPLE[id].z + 1.2); a.run(400); };
    stand(home.id); const from = { x: p.move.x, z: p.move.z }; expect(p.ways).not.toContain(way);
    takeWay(a.zone, p, way); a.run(3000); expect(Math.hypot(p.move.x - from.x, p.move.z - from.z)).toBeLessThan(6);
    setTale(p, t.id, 'ready'); const ender = (typeof t.ender === 'string' ? t.ender : t.ender.warrior) as PersonId; stand(ender);
    expect(finishTale(a.zone, p, ender, t.id)).toBe(true); expect(p.ways).toContain(way);
    stand(home.id); takeWay(a.zone, p, way); a.run(6000);
    const there = Object.values(PEOPLE).find((o) => o.stable && o.area === t.opens)!; expect(Math.hypot(p.move.x - there.x, p.move.z - there.z), 'near the stables of the next country').toBeLessThan(160);
  }, 120_000);
});
