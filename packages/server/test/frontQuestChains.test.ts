import { writeFileSync } from 'node:fs';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { PlayerEntity } from '../src/sim/entities.ts';

/**
 * Who has what, and when (docs/FRONTLINE.md, "Who has what"). The owner, 2 January: "My quest log is WAY too full for barely starting", and then "Quest givers should have their amount of quests....not dependent on
 * the player's quest log. Just either spread the quests out, or add a lot more chain quests."  TRACE=<file> writes down what is offered where after every page.
 */
vi.hoisted(() => { process.env.WORLD = 'frontline'; process.env.FRONT = '1'; process.env.DEEP = '1'; });
const load = async () => ({ s: await import('@frontier/shared'), f: await import('@frontier/shared/frontline'), land: await import('../src/world/land.ts'), world: await import('../src/sim/world.ts'), tales: await import('../src/world/vale/tales.ts') });
let m: Awaited<ReturnType<typeof load>>;
beforeAll(async () => { m = await load(); m.land.installRealLand(); }, 120_000);
const isBoard = (id: string): boolean => /board/.test(id), isLesson = (id: string): boolean => /learn_/.test(id);

function newcomer(cls: 'warrior' | 'mage' | 'ranger' = 'warrior') {
  const w = m.world.createWorld([m.s.CONTINENT], 3, 0, { start: 'continent' }), p: PlayerEntity = m.world.spawnPlayer(w.startZone, 'Orla', cls); p.god = true;
  let now = 0; for (let t = 0; t < 3000; t += 50) { p.lastInputAt = now; m.world.tickWorld(w, now += 50); }
  const all = Object.values(m.s.TALES).filter((t) => t.front), givers = [...new Set(all.map((t) => t.giver))], pages = all.filter((t) => t.page !== undefined && t.id.startsWith('tale:shore:')).sort((a, b) => a.page! - b.page!);
  const offered = () => givers.flatMap((g) => m.tales.talesAt(p, g).filter((o) => o.status === 'available').map((o) => m.s.TALES[o.id]!)), finish = (...ids: string[]) => { p.tales = { ...p.tales, active: p.tales.active.filter((t) => !ids.includes(t.id)), done: [...p.tales.done, ...ids] }; };
  const home = (t: { giver: string }) => m.f.homeOfPerson(t.giver as never) === 'shore.0';
  return { p, all, givers, pages, offered, finish, home };
}

const WAY = /:(picket|line|goods|camps|captain)_\d+$/;
describe('who has what', () => {
  it.each(['warrior', 'mage', 'ranger'] as const)('a %s who follows the arrow: one thing on arrival, and after the nine pages a handful, each of somebody else', (cls) => {
    const g = newcomer(cls), trace: string[] = [], note = (title: string): void => { const l = g.offered(); trace.push(`${title}: ${l.length}`, ...[...new Set(l.map((t) => t.giver))].map((who) => `   ${m.s.PEOPLE[who]?.name ?? who}: ${l.filter((t) => t.giver === who).map((t) => t.name).join(', ')}`)); };
    note('on arrival'); expect(g.offered().map((t) => t.id)).toEqual([g.pages[0]!.id]);
    for (const q of g.pages) {
      g.finish(q.id); note(`after page ${q.page} ${q.name}`); const now = g.offered(), side = now.filter((t) => g.home(t) && t.page === undefined && !isBoard(t.giver));
      if (q !== g.pages.at(-1)) { expect(now.filter((t) => t.page === q.page! + 1), q.id).toHaveLength(1); expect(now.every((t) => g.home(t)), q.id).toBe(true); }
      expect(side.length, `beside the pages after ${q.id}: ${side.map((t) => t.id).join()}`).toBeLessThanOrEqual(q === g.pages.at(-1) ? 10 : 8);
      // One person, one thing: two only of whoever teaches something as well.
      for (const who of g.givers) { const his = now.filter((t) => t.giver === who && !isBoard(who)); expect(his.filter((t) => !isLesson(t.id)).length, `${who} after ${q.id}: ${his.map((t) => t.id).join()}`).toBeLessThanOrEqual(t2(his)); }
      for (const who of g.givers.filter(isBoard)) expect(now.filter((t) => t.giver === who).length, who).toBeLessThanOrEqual(3);
    }
    if (process.env.TRACE) writeFileSync(`${process.env.TRACE}.${cls}`, trace.join('\n'));
  }, 60_000);
  it('what somebody has for one does not depend on what one carries already', () => {
    const g = newcomer(); g.finish(...g.pages.map((t) => t.id)); const before = g.offered().map((t) => t.id), take = g.offered().filter((t) => (t.giver as string) !== 'front:scout').slice(0, 8);
    for (const t of take) m.tales.acceptTale(g.p, t.giver, t.id); expect(g.p.tales.active.length).toBe(take.length);
    expect(g.offered().map((t) => t.id).sort()).toEqual(before.filter((id) => !take.some((t) => t.id === id)).sort());
  }, 60_000);
  it('a scout before a place of theirs has one step of the way after the other', () => {
    const g = newcomer(); g.finish(...g.pages.map((t) => t.id)); const out = g.offered().filter((t) => !g.home(t)), scouts = [...new Set(out.map((t) => t.giver))]; expect(scouts.length).toBeGreaterThan(0);
    for (const who of scouts) {
      const names: string[] = []; for (let k = 0; k < 6; k++) { const now = g.offered().filter((t) => t.giver === who); if (!now.length) break; const way = now.filter((t) => WAY.test(t.id)); expect(way.length, who).toBeLessThanOrEqual(1); /* And for whoever is alone something beside it. */ expect(now.length, who).toBeLessThanOrEqual(2); if (!way.length) break; names.push(WAY.exec(way[0]!.id)![1]!); g.finish(way[0]!.id); }
      expect(names[0], who).toBe('picket'); expect(['line', 'goods', 'camps', 'captain'].filter((n) => names.includes(n)), who).toEqual(names.slice(1));
    }
  }, 60_000);
  it('whoever does everything there is at the portal never has more than one and a half dozen before him, and gets to the end of every chain', () => {
    const g = newcomer(), seen = new Set<string>(); let most = 0;
    for (let k = 0; k < 200; k++) { const now = g.offered().filter((t) => g.home(t) && !isBoard(t.giver) && !t.repeat); if (!now.length) break; most = Math.max(most, now.length); const next = now.find((t) => t.page !== undefined) ?? now[0]!; seen.add(next.id); g.finish(next.id); }
    const camp = g.all.filter((t) => g.home(t) && !isBoard(t.giver) && (!t.classId || t.classId === 'warrior') && m.f.standOf !== undefined && t.front!.node === 'shore.0');
    expect(most).toBeLessThanOrEqual(12); if (process.env.TRACE) writeFileSync(`${process.env.TRACE}.order`, [...seen].join('\n')); expect(camp.filter((t) => !seen.has(t.id) && !/:(two_gates|goat|smaller_one)$/.test(t.id)).map((t) => t.id)).toEqual([]);
  }, 60_000);
});
/** The quartermaster's crates and fossils, and the like: never more than two at once, and two is the exception. */
const t2 = (his: readonly { id: string }[]): number => (his.length > 1 ? 2 : 1);
