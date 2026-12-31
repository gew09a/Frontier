import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';

// Which world is played is said before the first module is loaded (shared/src/which.ts).
const before = vi.hoisted(() => { const g = globalThis as { frontierWorld?: string }, was = g.frontierWorld; g.frontierWorld = 'frontline'; return was; });
afterAll(() => { (globalThis as { frontierWorld?: string }).frontierWorld = before; });

import { CONTINENT } from '@frontier/shared';
import { FRONT_PLAN, footWay, menAt, setDeep, wayLengthOf, type NodeId } from '@frontier/shared/frontline';
import { createArena } from '../../../tests/bots/arena.ts';
import { answered } from '../../../tests/bots/frontAnswer.ts';
import { meeting, spotsBehind } from '../../../tests/bots/frontRunner.ts';
import { teleportPlayer } from '../src/sim/teleport.ts';
import { behind, postsNear } from '../src/world/frontline/deep/front.ts';
import { raise } from '../src/world/frontline/deep/alarm.ts';
import { switchDeep } from '../src/world/frontline/deep/part.ts';
import { deepIn } from '../src/world/frontline/deep/state.ts';
import { warIn } from '../src/world/frontline/war/state.ts';
import { installRealLand } from '../src/world/land.ts';
installRealLand();
afterEach(() => { setDeep(false); });

/** "Behind the lines" on the real land: somebody runs for help, is caught or is not, and what follows. tests/bots/frontRunner.ts and frontAnswer.ts print more of it. */
describe('ways across country', () => {
  it('lead from every place to the next one, round what one does not walk up', () => {
    const far = (p: { x: number; z: number }, q: { x: number; z: number }): number => Math.hypot(p.x - q.x, p.z - q.z);
    for (const p of FRONT_PLAN.nodes) { const n = [...FRONT_PLAN.nodes].filter((q) => q !== p).sort((a, b) => far(a, p) - far(b, p))[0]!, w = footWay(p, n); expect([p.id, w !== null]).toEqual([p.id, true]); expect(wayLengthOf(w!)).toBeGreaterThanOrEqual(far(n, p) - 1); expect(wayLengthOf(w!)).toBeLessThan(200 + 3 * far(n, p)); }
  });
});

describe('somebody runs for help', () => {
  it('whoever goes after him at once has him, and no alarm is raised', () => { for (const n of [1, 3]) { const m = meeting(n, { way: 'chase', us: 1, them: 3, more: 0, who: 'practised' }); expect([m.ran, m.got === 'caught' || m.got === 'dead']).toEqual([true, true]); } }, 90_000);
  it('whoever lets him go has the alarm on his neck, and men who are missing at home', () => { // One alone against three: now and then he is dead before anybody has thought of running.
    const all = [2, 4, 5].map((n) => meeting(n, { way: 'stand', us: 1, them: 3, more: 0, who: 'practised' })), told = all.filter((m) => m.ran && m.got === 'through'); expect(told.length, JSON.stringify(all.map((m) => m.got))).toBeGreaterThan(1); for (const m of told) expect(m.seconds).toBeGreaterThan(10); }, 90_000);
});

describe('the answer', () => {
  it('sets out from real places, is there after a minute or two, and goes home when it finds nobody', () => {
    const few = answered(1, 1, false), many = answered(1, 20, false);
    expect([few.kind, many.kind]).toEqual(['patrol', 'army']); expect(many.from.length).toBeGreaterThan(1); expect(few.men).toBeLessThan(8); expect(many.men).toBeGreaterThan(40); expect(many.weaker).toBeGreaterThan(8);
    for (const r of [few, many]) { expect(r.thereS).toBeGreaterThanOrEqual(55); expect(r.thereS).toBeLessThan(240); expect(r.left).toBe(0); }
  }, 120_000);
  it('off with the switch, and everybody is where he was', () => {
    const a = createArena(CONTINENT, 4, { start: 'continent' }), { zone } = a; switchDeep(zone, true); const f = warIn(zone)!, /* Those who are on the road for the war are alive as well. */ living = (): number => Object.values(f.war.budget).reduce<number>((x, y) => x + (y ?? 0), 0) + f.war.convoys.reduce((n, c) => n + (c.ours ? 0 : c.count), 0), d = deepIn(zone), at = spotsBehind(f, 1, 4)[0]!, s = a.join('ranger'), had = living(); teleportPlayer(zone, s.p, at.x, at.z, 0); s.p.god = true; a.run(1000);
    expect(behind(f, at.x, at.z)).toBe(true); const to = postsNear(f, at.x, at.z, 5000)[0]!;
    raise(f, d, { n: ++d.count, to, way: [], order: null, id: null, at: 0, movedAt: a.now, who: { enemy: 'front:spear', of: to.place, tier: 0, hp: 1 }, saw: new Set([s.p.id]), where: at, since: a.now, tries: 0, search: null }, 20); a.run(3000);
    expect(living()).toBeLessThan(had - 40); expect(f.war.nodes[to.place].ready).toBeGreaterThan(0);
    switchDeep(zone, false); expect(d.hunts.length + d.runs.length + d.alarms.length).toBe(0); expect(menAt(f.war, to.place as NodeId)).toBeGreaterThan(0); expect(living()).toBeGreaterThan(had - 2);
  }, 60_000);
});
