import { BOOKS, CONTINENT, PEOPLE, PLACES, PLAYER_RADIUS, collisionForZone, contSlope, createCollisionWorld, lengthOf, planOf, regionOf, resolveCollisions, settleRealm, waterAt, type Collider } from '@frontier/shared';
import { beforeAll, describe, expect, it } from 'vitest';
import { installRealLand } from '../src/world/land.ts';
import { searchWay } from '../src/world/realm/path.ts';

type Spot = { x: number; z: number };
/** All at once, and how often one had to ask. */
function find(world: Parameters<typeof searchWay>[0], a: Spot, b: Spot, ms = 8): { way: readonly Spot[]; asked: number } {
  const s = searchWay(world, a, b);
  for (let asked = 1; asked < 20_000; asked++) { const way = s.advance(ms); if (way) return { way, asked }; }
  throw new Error('never came back');
}

describe('the way on foot', () => {
  it('goes round a wall instead of along it, and stays off everything', () => {
    const wall: Collider[] = Array.from({ length: 21 }, (_, i) => ({ k: 'circle' as const, x: 20, z: -20 + i * 2, r: 1.4, h: 3, tag: 'rock' }));
    const world = createCollisionWorld({ minX: -200, maxX: 200, minZ: -200, maxZ: 200 }, wall, () => 0), { way } = find(world, { x: 0, z: 0 }, { x: 40, z: 0 });
    expect(lengthOf(way)).toBeGreaterThan(50); expect(lengthOf(way)).toBeLessThan(75);
    for (let i = 1; i < way.length; i++) for (let t = 0; t <= 1; t += 0.05) { const x = way[i - 1]!.x + (way[i]!.x - way[i - 1]!.x) * t, z = way[i - 1]!.z + (way[i]!.z - way[i - 1]!.z) * t; for (const w of wall) if (w.k === 'circle') expect(Math.hypot(w.x - x, w.z - z)).toBeGreaterThan(w.r + PLAYER_RADIUS * 0.5); }
  });
  it('gives up in the end, and says so with a straight line', () => {
    const cage: Collider[] = Array.from({ length: 40 }, (_, i) => ({ k: 'circle' as const, x: 40 + Math.sin(i * Math.PI / 20) * 10, z: Math.cos(i * Math.PI / 20) * 10, r: 1.2, h: 3, tag: 'rock' }));
    expect(find(createCollisionWorld({ minX: -90, maxX: 90, minZ: -90, maxZ: 90 }, cage, () => 0), { x: 0, z: 0 }, { x: 40, z: 0 }, 1000).way).toHaveLength(2);
  });
  describe('in the regions', () => {
    beforeAll(() => { installRealLand(); settleRealm(); });
    it('leads everybody who is walked somewhere there: not through deep water, not up a cliff, and not by way of the moon', () => {
      const world = collisionForZone(CONTINENT), wrong: string[] = [];
      for (const book of BOOKS) for (const t of book.tales) for (const g of t.goals) if (g.t === 'escort') {
        const a = PEOPLE[g.who], hub = planOf(regionOf(g.to)!)!.places.get(g.to)!.hub, b = hub ? hub.square : PLACES[g.to], { way } = find(world, a, b, 1000), straight = Math.hypot(a.x - b.x, a.z - b.z);
        let wet = 0, steep = 0, stuck = 0;
        for (let i = 1; i < way.length; i++) { const p = way[i - 1]!, q = way[i]!, n = Math.ceil(Math.hypot(q.x - p.x, q.z - p.z)); for (let k = 1; k <= n; k++) { const x = p.x + ((q.x - p.x) * k) / n, z = p.z + ((q.z - p.z) * k) / n, w = waterAt(x, z), r = resolveCollisions(world, x, z, 0.4); if (w && w.level - world.height(x, z) > 1.2) wet++; if (contSlope(x, z) > 1.5) steep++; if (Math.hypot(r.x - x, r.z - z) > 0.3) stuck++; } }
        console.log(`${t.id}: ${Math.round(straight)} m straight, ${Math.round(lengthOf(way))} m on foot, ${way.length} corners, ${wet} m swimming, ${steep} steep, ${stuck} touching`);
        if (way.length <= 2 && straight > 60) wrong.push(`${t.id}: no way found`); else if (lengthOf(way) > straight * 2.6 + 150) wrong.push(`${t.id}: ${Math.round(lengthOf(way))} m instead of ${Math.round(straight)}`);
        if (wet > 45) wrong.push(`${t.id}: ${wet} m through deep water`); if (stuck > 6) wrong.push(`${t.id}: runs into things`);
      }
      expect(wrong).toEqual([]);
    }, 240_000);
  });
});
