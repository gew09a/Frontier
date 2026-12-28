import { describe, expect, it } from 'vitest';
import { DUNGEONS, folkAt, groundOf, trueX, type FolkNow } from '@frontier/shared';
import { house } from './abbeyHouse.ts';

/** Whoever is nobody's enemy must not be taken for one: he does not look like one, and never stands among those who are. */
const def = DUNGEONS.drowned_abbey, g = groundOf('drowned_abbey'), there = def.folk!.filter((f) => f.look !== 'none' && !f.waits), now: FolkNow = { x: 0, z: 0, yaw: 0, walks: false, doing: null };
describe('pilgrims', () => {
  it('look like nobody who has to be fought', () => { const foes = new Set(def.packs.flatMap((p) => p.members.map((m) => m.enemy as string))); expect(there.length).toBeGreaterThan(15); for (const f of there) { expect(foes.has(f.look), f.id).toBe(false); expect(f.look).toMatch(/^pilgrim/); expect(f.says?.length ?? 1).toBeGreaterThan(0); } });
  it('are never nearer to a pack than nine metres, whatever the hour', () => {
    const h = house(5), { l } = h; h.all.forEach((p) => { p.god = true; }); const near = new Map<string, string>();
    for (let t = 0; t < 190_000; t += 1000) { const since = l.zone.now - l.startedAt; for (const f of there) { folkAt(f, since, now); for (const run of l.packs.values()) { if (run.def.friend || (run.def.tier ?? '') !== (f.tier ?? '')) continue; for (const id of run.alive) { const e = l.zone.enemies.get(id)!; if (Math.hypot(trueX(e.move.x) - now.x, e.move.z - now.z) < 9) near.set(f.id, run.def.id); } } } h.run(1000); }
    expect([...near].map(([a, b]) => `${a} beside ${b}`)).toEqual([]);
  }, 120_000);
  it('stand on something, or a boat has them, and no boat rows through a rock or a jetty', () => {
    for (const f of there) for (let t = 0; t < 200_000; t += 2000) { folkAt(f, t, now); if (f.y !== undefined) { for (const [dx, dz] of [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]] as const) expect(g.inside(now.x + dx, now.z + dz) && g.height(now.x + dx, now.z + dz) > -2.4, `${f.id} ${now.x.toFixed(0)},${now.z.toFixed(0)}`).toBe(false); } else expect((g.tiers.find((q) => q.id === f.tier) ?? g.tiers[0]!).inside(now.x, now.z), f.id).toBe(true); }
  });
});
