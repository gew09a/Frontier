import { BOOKS, PEOPLE, TALES, byStone, planOf, settleRealm, siteName, wayById, waystoneAt, waystoneSites, type PersonId, type Site } from '@frontier/shared';
import { beforeAll, describe, expect, it } from 'vitest';
import { createTracking } from '../src/ui/tracking.ts';

/** On the real ground. The files are read by server code, which the client must not be compiled against. */
const { installRealLand } = await import(/* @vite-ignore */ new URL('../../server/src/world/land.ts', import.meta.url).href) as { installRealLand(): void };
beforeAll(() => { installRealLand(); settleRealm(); });

const HUBS = ['briarvale_gate', 'hollowdown_town', 'netherby_down', 'oxcombe', 'hollowdown:staithe'], knows = (...ids: string[]) => (id: string): boolean => ids.includes(id);
const person = (id: string): { x: number; z: number } => PEOPLE[`hollowdown:${id}` as PersonId], at = (id: string): { x: number; z: number } => waystoneAt(wayById(id)!);

describe('the way by stone', () => {
  it('is there for every town that has a stone, also where people have built on ground without a name', () => {
    const raised = BOOKS.flatMap((b) => planOf(b.id)!.sites); expect(raised.length).toBeGreaterThan(0);
    for (const s of raised) { expect(wayById(s.id), s.id).toBeDefined(); expect(waystoneSites().some((q) => q.id === s.id), s.id).toBe(true); }
    expect(siteName(wayById('hollowdown:staithe')!)).toBe('Nether Staithe');
  });
  it('is taken where it spares one a long walk, and only between stones he has touched', () => {
    const joan = person('joan'), noakes = person('noakes');
    expect(byStone(noakes, joan, knows(...HUBS))).toMatchObject({ from: { id: 'netherby_down' }, to: { id: 'hollowdown:staithe' } });
    // One stone alone leads nowhere, and with one in another country it leads the wrong way.
    const abroad = waystoneSites().find((q) => Math.hypot(at(q.id).x - joan.x, at(q.id).z - joan.z) > 6000)!; expect(abroad).toBeDefined();
    expect(byStone(noakes, joan, knows())).toBeNull(); expect(byStone(noakes, joan, knows('netherby_down'))).toBeNull(); expect(byStone(noakes, joan, knows('netherby_down', abroad.id)), abroad.id).toBeNull();
    // Without the best one it is another that he has touched, or none.
    const some = HUBS.filter((h) => h !== 'hollowdown:staithe'), w = byStone(noakes, joan, knows(...some)); if (w) expect(some).toEqual(expect.arrayContaining([w.from.id, w.to.id]));
    expect(byStone(joan, { x: joan.x + 250, z: joan.z }, knows(...HUBS)), 'round the corner one walks').toBeNull();
  });
  it('does not send anybody to and fro: whoever has set out for the stone gets there, and goes on from the other one on foot', () => {
    const all = knows(...HUBS), goals = Object.values(PEOPLE).filter((p) => p.id.startsWith('hollowdown:')); let rides = 0;
    for (const a of goals) for (const b of goals) {
      const w = byStone(a, b, all); if (!w) continue; rides++;
      const s = at(w.from.id); for (let k = 0; k <= 10; k++) { const q = { x: a.x + ((s.x - a.x) * k) / 10, z: a.z + ((s.z - a.z) * k) / 10 }; expect(byStone(q, b, all)?.to.id, `${a.id} to ${b.id}, ${k}`).toBe(w.to.id); }
      expect(byStone(at(w.to.id), b, all), `on from ${w.to.id}`).toBeNull();
    }
    expect(rides).toBeGreaterThan(50);
  });
  it('is where the arrow goes, with the name of the other end', () => {
    const joan = person('joan'), noakes = person('noakes'), tale = TALES['tale:hollowdown:downriver']!;
    const state = { quests: { log: [] }, tales: { log: [{ id: tale.id, status: 'ready', parts: [0], goals: [{ x: joan.x, z: joan.z, r: 3 }] }], done: new Set() }, zone: 'continent', classId: 'warrior', me: { name: 'Una', level: 11, x: noakes.x, z: noakes.z }, entities: new Map(), ways: new Set(HUBS) } as Record<string, unknown>;
    const t = createTracking({ g: { state }, on: () => {} } as unknown as Parameters<typeof createTracking>[0]), f = t.tasks.find((x) => x.id === tale.id)!, by = (): Site | null => t.by(f), aim = (): { x: number; z: number } => { const g = t.aim(f); return { x: g.x, z: g.z }; };
    const stone = at('netherby_down');
    expect(by()?.id).toBe('hollowdown:staithe'); expect(aim()).toEqual({ x: stone.x, z: stone.z });
    const there = at('hollowdown:staithe'); state.me = { name: 'Una', level: 11, x: there.x, z: there.z }; expect(by()).toBeNull(); expect(aim()).toEqual({ x: joan.x, z: joan.z });
    // Whoever has never been there walks.
    state.me = { name: 'Una', level: 11, x: noakes.x, z: noakes.z }; state.ways = new Set(['netherby_down']); expect(by()).toBeNull(); expect(aim()).toEqual({ x: joan.x, z: joan.z });
  });
  it('shows whoever is only sent on what there is to do in the town he stands in, and then sends him on', () => {
    const maud = person('maud'), joan = person('joan'), noakes = person('noakes'), send = (id: string, to: { x: number; z: number }) => ({ id: `tale:hollowdown:${id}`, status: 'ready', parts: [0], goals: [{ x: to.x, z: to.z, r: 3 }] }), before = ['to_the_fold', 'man_with_tape', 'notes_stop', 'arrivals'].map((x) => `tale:hollowdown:${x}`);
    const state = { quests: { log: [] }, tales: { log: [send('little', joan), send('singing', noakes)], done: new Set(before) }, zone: 'continent', classId: 'warrior', me: { name: 'Una', level: 12, x: maud.x + 2, z: maud.z }, entities: new Map(), ways: new Set() } as Record<string, unknown>;
    const t = createTracking({ g: { state }, on: () => {} } as unknown as Parameters<typeof createTracking>[0]), f = t.followed!;
    expect(f).toMatchObject({ kind: 'tale', asks: true }); const giver = PEOPLE[(f as { d: { giver: PersonId } }).d.giver]; expect(Math.hypot(giver.x - maud.x, giver.z - maud.z)).toBeLessThan(135);
    // In the fields between the towns there is nobody, and the way goes on.
    state.me = { name: 'Una', level: 12, x: maud.x, z: maud.z + 300 }; state.tales = { ...(state.tales as object) }; expect(t.followed).toMatchObject({ id: 'tale:hollowdown:little' });
  });
});
