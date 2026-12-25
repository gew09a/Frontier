import { beforeAll, describe, expect, it } from 'vitest';
import { BOOKS, CELL_M, TOWN_QUIET_M, planOf, realmCell, townOf, type RealmSpawn } from '@frontier/shared';
import { toRim, withinRim as within } from '@frontier/shared/town';
import { installRealLand } from '../src/world/land.ts';
import { surveyRealm } from '../src/world/realm/settle.ts';

/** Before the last garden of a village nobody lies in wait: shared/src/realm/quiet.ts. Asked for on 2026-12-24. */
beforeAll(() => { installRealLand(); surveyRealm(); }, 300_000);

describe('the villages and towns of the continent', () => {
  it('have nobody within forty metres of their last fence who attacks, and nobody in their corn', () => {
    const bad: string[] = []; let places = 0, seen = 0;
    for (const b of BOOKS) for (const [id, { hub }] of planOf(b.id)!.places) {
      const t = hub && townOf(hub); if (!t) continue; places++;
      const r = (hub.far ?? hub.r) + 120, near = new Map<string, RealmSpawn>();
      for (let i = Math.floor((hub.square.x - r) / CELL_M); i <= Math.floor((hub.square.x + r) / CELL_M); i++) for (let k = Math.floor((hub.square.z - r) / CELL_M); k <= Math.floor((hub.square.z + r) / CELL_M); k++) for (const s of realmCell(i, k).spawns) near.set(`${s.enemy} ${s.x} ${s.z}`, s);
      for (const s of near.values()) {
        if (s.mild) continue; seen++;
        for (const p of [s, ...(s.route ?? [])]) {
          const off = Math.min(...t.plots.map((q) => toRim(q.quad, p))), corn = Math.min(Infinity, ...t.strips.flatMap((q) => q.points.map((c) => Math.hypot(c.x - p.x, c.z - p.z) - q.half)));
          if (off < TOWN_QUIET_M || corn < 1) { bad.push(`${id}: ${s.enemy} ${s.level} at ${p.x.toFixed(0)}/${p.z.toFixed(0)}, ${off.toFixed(0)} m from the last fence, ${corn.toFixed(0)} from the corn`); break; }
        }
      }
    }
    expect(places).toBe(54); expect(bad).toEqual([]);
    // They have gone back, and not away.
    expect(seen).toBeGreaterThan(200);
  }, 400_000);
  it('have nobody else\'s camp, haystack or wall in their gardens, their streets and their corn', () => {
    const bad: string[] = [];
    for (const b of BOOKS) {
      const plan = planOf(b.id)!;
      for (const [id, { hub }] of plan.places) {
        const t = hub && townOf(hub); if (!t) continue;
        const far = (hub.far ?? hub.r) + 12, own = [...t.structures, ...hub.structures], near = plan.structures.filter((s) => Math.hypot(s.x - hub.square.x, s.z - hub.square.z) < far && !own.some((o) => o.kind === s.kind && Math.hypot(o.x - s.x, o.z - s.z) < 0.2));
        for (const s of near) if (t.plots.some((q) => within(q.quad, s.x, s.z)) || t.strips.some((q) => q.points.some((c) => Math.hypot(c.x - s.x, c.z - s.z) < q.half)) || t.streets.some((q) => q.line.near(s).d < q.half)) bad.push(`${id}: ${s.kind} at ${s.x.toFixed(0)}/${s.z.toFixed(0)}`);
      }
    }
    expect(bad).toEqual([]);
  }, 200_000);
});
