import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { PlayerEntity } from '../src/sim/entities.ts';

/** How many quests somebody is offered (shared/src/frontline/tales/pace.ts). The owner, 2 January: "My quest log is WAY too full for barely starting." */
vi.hoisted(() => { process.env.WORLD = 'frontline'; process.env.FRONT = '1'; process.env.DEEP = '1'; });
const load = async () => ({ s: await import('@frontier/shared'), f: await import('@frontier/shared/frontline'), land: await import('../src/world/land.ts'), world: await import('../src/sim/world.ts'), tales: await import('../src/world/vale/tales.ts') });
let m: Awaited<ReturnType<typeof load>>;
beforeAll(async () => { m = await load(); m.land.installRealLand(); }, 120_000);

describe('quests, one after the other', () => {
  it('a newcomer has three things before him, not thirty; and a forward scout one step after the other', () => {
    const w = m.world.createWorld([m.s.CONTINENT], 3, 0, { start: 'continent' }), p: PlayerEntity = m.world.spawnPlayer(w.startZone, 'Orla', 'warrior'); p.god = true;
    let now = 0; for (let t = 0; t < 3000; t += 50) { p.lastInputAt = now; m.world.tickWorld(w, now += 50); }
    const all = Object.values(m.s.TALES).filter((t) => t.front), givers = [...new Set(all.map((t) => t.giver))], isBoard = (id: string) => /board/.test(id);
    const offered = () => givers.flatMap((g) => m.tales.talesAt(p, g).filter((o) => o.status === 'available').map((o) => m.s.TALES[o.id]!));
    expect(offered().map((t) => t.page)).toEqual([1]);
    const pages = all.filter((t) => t.page !== undefined && t.id.startsWith('tale:shore:')).sort((a, b) => a.page! - b.page!);
    for (const q of pages.slice(0, -1)) {
      p.tales = { ...p.tales, done: [...p.tales.done, q.id] }; const now_ = offered();
      expect(now_.length, `after ${q.id}`).toBeLessThanOrEqual(3); expect(now_.filter((t) => t.page === q.page! + 1), `after ${q.id}`).toHaveLength(1);
      expect(now_.some((t) => /:(picket|goods|camps|captain)_/.test(t.id)), `after ${q.id}`).toBe(false);
    }
    // He takes whatever he is offered: two beside the page, and no more.
    for (let k = 0; k < 4; k++) for (const t of offered()) m.tales.acceptTale(p, t.giver, t.id);
    expect(p.tales.active.length).toBeLessThanOrEqual(3);
    p.tales = { ...p.tales, active: [], done: [...p.tales.done, pages.at(-1)!.id] };
    const later = offered(), people = later.filter((t) => !isBoard(t.giver) && !/:go_/.test(t.id));
    // One person, one thing, is the usual; the scouts out there, who are new to him, may have more.
    for (const g of givers) { const his = people.filter((t) => t.giver === g); expect(his.length, g).toBeLessThanOrEqual(3); expect(his.filter((t) => /:(picket|line|goods|camps|captain)_/.test(t.id)).length, g).toBeLessThanOrEqual(1); }
    for (let k = 0; k < 4; k++) for (const t of offered()) m.tales.acceptTale(p, t.giver, t.id);
    expect(p.tales.active.length).toBeLessThanOrEqual(11); expect(people.filter((t) => m.f.homeOfPerson(t.giver) === 'shore.0').length).toBeLessThanOrEqual(4); expect(p.tales.active.filter((t) => /:go_/.test(t.id))).toHaveLength(1);
    // Done with the outpost: what the same scout wants next.
    const first = p.tales.active.find((t) => /:picket_/.test(t.id))!, scout = m.s.TALES[first.id]!.giver;
    p.tales = { ...p.tales, active: p.tales.active.filter((t) => t.id !== first.id), done: [...p.tales.done, first.id] };
    expect(m.tales.talesAt(p, scout).filter((o) => o.status === 'available' && /:(line|goods|camps)_/.test(o.id))).toHaveLength(1);
  }, 60_000);
});
