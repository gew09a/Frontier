import { resolveCollisions, waterAt } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import { extrasOf } from '../src/world/vale/pieces.ts';
import { installRealLand } from '../src/world/land.ts';
import { DAWNPLAY } from '../src/world/realm/pieces/dawnplay.ts';
import { called, lastScene as last, playsAlong as plays } from './playAlong.ts';

installRealLand();
describe('what one can lend a hand with in Dawnreach', () => {
  it.each(DAWNPLAY.map((p) => [p.id.slice(6), p.title] as const))('%s comes to a good end for one alone who does what the board says, and leaves nobody behind', (name, title) => {
    const { a, s, run } = called(name, 21), coins = s.p.inv.coins, cast = new Set(run.cast);
    for (const e of extrasOf(a.zone, run)) { const o = resolveCollisions(a.zone.collision, e.move.x, e.move.z, 0.3); expect(Math.hypot(o.x - e.move.x, o.z - e.move.z), `${name}: ${e.name} at ${e.move.x.toFixed(0)}, ${e.move.z.toFixed(0)}`).toBeLessThan(0.6); expect(waterAt(e.move.x, e.move.z)?.depth ?? 0, `${name}: ${e.name} in the water`).toBeLessThan(0.9); }
    plays(a, s, run, 190_000, () => { for (const id of run.cast) cast.add(id); return true; });
    expect(last(s), `${run.text}, step ${run.step}, ${run.done} of ${run.of}, at ${s.p.move.x.toFixed(0)}, ${s.p.move.z.toFixed(0)}, aim ${JSON.stringify(run.aim)}`).toMatchObject({ title, end: 'good' });
    expect(s.p.inv.coins).toBeGreaterThan(coins); a.run(500); expect([...cast].filter((id) => a.zone.npcs.has(id))).toEqual([]);
  }, 240_000);
  it.each(DAWNPLAY.map((p) => [p.id.slice(6)] as const))('%s ends by itself, and badly, when nobody lifts a finger', (name) => {
    const { a, s, run } = called(name, 21);
    plays(a, s, run, 200_000, () => false);
    expect(run.step).toBeLessThan(0); expect(last(s)).toMatchObject({ end: 'bad' });
  }, 240_000);
  it('level: whoever runs all the way with the pot brings little of it', () => {
    const { a, s, run } = called('level', 21); let least = 10;
    a.run(120_000, () => { if (run.step < 0) return true; least = Math.min(least, run.step >= 2 ? run.done : 10); const to = run.aim; if (!to) { s.halt(); return false; } s.input.yaw = Math.atan2(to.x - s.p.move.x, to.z - s.p.move.z); s.walkTo(to.x, to.z); return false; });
    expect(least).toBeLessThan(8);
  }, 240_000);
});
