import { AREAS, PLAYER_SPEED, TICK_MS, VALE_BOUNDS, areaAt, valeSpawns } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import { VALE_ROADS } from '../../shared/src/vale/terrain.ts';
import { OPEN_ROAD, earOf, nearestOpenRoad } from '../../shared/src/vale/wild.ts';
import { play } from './realmPlay.ts';

/** "Roads should be relatively safe from enemy mobs" (the owner, 24 December). */
const hostile = valeSpawns().filter((e) => !e.mild), whereabouts = (e: (typeof hostile)[number]) => e.route ?? e.haunts ?? [e];

describe('the roads of Briarvale', () => {
  it('nobody hears a traveller two levels below him, wherever he has wandered', () => {
    const near = hostile.flatMap((e) => whereabouts(e).filter((p) => nearestOpenRoad(p.x, p.z) < earOf(e)).map((p) => `${e.enemy} ${e.level} at ${p.x.toFixed(0)},${p.z.toFixed(0)}`));
    expect(near).toEqual([]);
  });
  it('they stand back from every road a cart can use, and are still there to be seen from it', () => {
    const wide = OPEN_ROAD.filter((s) => s.half >= 1.7), mid = (x: number, z: number): number => Math.min(...wide.map((s) => { const t = Math.max(0, Math.min(1, ((x - s.ax) * s.dx + (z - s.az) * s.dz) / s.l2)); return Math.hypot(x - s.ax - s.dx * t, z - s.az - s.dz * t); }));
    const d = hostile.flatMap((e) => whereabouts(e).map((p) => mid(p.x, p.z)));
    // Those by the lake, and those with a place of their own, stand nearer and hear less.
    expect(d.filter((x) => x < 27.9).length, 'nearer than 28 m').toBeLessThanOrEqual(10);
    expect(hostile.length).toBeGreaterThan(420);
    // From the middle of the road, every so often: is anybody in sight at all?
    const seen = wide.filter((s) => { const a = areaAt(s.ax, s.az); return a !== 'larkwell' && a !== 'northwatch'; }).map((s) => valeSpawns().filter((e) => Math.hypot(e.x - s.ax, e.z - s.az) < 62).length);
    expect(seen.filter((n) => n < 3).length / seen.length, 'stretches with hardly anybody in sight').toBeLessThan(0.12);
  });
  it('one walks every one of them, at the level of the place it leads to, and is never set upon', () => {
    const g = play('briarvale', 'mage'), { zone, p } = g, set: string[] = []; let walked = 0;
    for (const [i, road] of VALE_ROADS.entries()) {
      const end = road.points.at(-1)!, to = areaAt(end.x, end.z), level = Math.max(1, to && AREAS[to].levels ? AREAS[to].levels[0] : 1);
      p.level = level; g.go(road.points[0]!.x, road.points[0]!.z);
      for (let k = 1; k < road.points.length; k++) {
        const a = road.points[k - 1]!, b = road.points[k]!, l = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(l / (PLAYER_SPEED * (TICK_MS / 1000) * 2)); walked += l;
        // The last stretch before somebody's gate is his.
        if (nearestOpenRoad((a.x + b.x) / 2, (a.z + b.z) / 2) > -0.5) break;
        for (let j = 1; j <= n; j++) {
          p.level = level; p.hp = p.stats.maxHp; p.move.x = a.x + ((b.x - a.x) * j) / n; p.move.z = a.z + ((b.z - a.z) * j) / n; p.move.y = zone.collision.height(p.move.x, p.move.z); zone.grid.update(p); g.run(TICK_MS * 2);
          // Those of an event come with a bell and a drum, and are nobody's pack.
          for (const e of zone.enemies.values()) if (e.slot && e.target === p.id && e.state !== 'dead') { set.push(`road ${i} level ${level}: ${e.def.id} ${e.level} from ${e.home.x.toFixed(0)},${e.home.z.toFixed(0)}, me at ${p.move.x.toFixed(0)},${p.move.z.toFixed(0)}`); zone.enemies.delete(e.id); }
        }
      }
    }
    expect(set).toEqual([]); expect(walked).toBeGreaterThan(2000); void VALE_BOUNDS;
  }, 300_000);
});
