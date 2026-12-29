import { beforeAll, describe, expect, it, vi } from 'vitest';

/** Whom the arrow leads to when nobody has asked for anything yet. The world has to be named before the first module of the game is loaded. */
vi.hoisted(() => { (globalThis as { frontierWorld?: string }).frontierWorld = 'frontline'; });
const load = async () => ({ next: (await import('../src/ui/frontline/next.ts')).nextOnTheShore, f: await import('@frontier/shared/frontline'), s: await import('@frontier/shared'), t: await import('../src/ui/logic/tales.ts') });
let m: Awaited<ReturnType<typeof load>>;
beforeAll(async () => { m = await load(); }, 60_000);
const none = { log: [], done: new Set<string>() }, at = (id: string) => m.s.PEOPLE[id as keyof typeof m.s.PEOPLE]!;

describe('whom the arrow leads to on the Far Shore', () => {
  it('is the captain first, and page after page from there', () => {
    const pages = m.f.FRONT_TALES.filter((t) => t.page !== undefined).sort((a, b) => a.page! - b.page!), start = m.f.FRONT_PLAN.start;
    expect(m.next(none, 'mage', start.x, start.z)?.id).toBe(pages[0]!.id);
    expect(m.next({ log: [], done: new Set(pages.slice(0, 3).map((t) => t.id)) }, 'mage', start.x, start.z)?.id).toBe(pages[3]!.id);
  });
  it('then whoever sends one to the next place, not the lookout who lies before it, and never a board', () => {
    const done = new Set(m.f.FRONT_TALES.filter((t) => t.page !== undefined).map((t) => t.id)), wil = at('shore:wil'), start = m.f.FRONT_PLAN.start, t = m.next({ log: [], done }, 'warrior', start.x, start.z)!;
    expect(t.giver).toBe('front:captain'); expect(t.front!.board).toBeUndefined(); expect(t.goals.every((g) => g.t === 'talk')).toBe(true);
    // Once one has been sent he is the next; and whoever has found him by himself is not led back to be sent to him.
    expect(m.next({ log: [], done: new Set([...done, t.id]) }, 'warrior', wil.x, wil.z)?.giver).toBe('shore:wil');
    expect(m.next({ log: [], done }, 'warrior', wil.x, wil.z)?.giver).toBe('shore:wil');
  });
  it('is nobody while there is something in hand', () => {
    const done = new Set(m.f.FRONT_TALES.filter((t) => t.page !== undefined).map((t) => t.id));
    expect(m.next({ log: [{ id: 'tale:shore:camps_2', status: 'active', parts: [0], goals: [] }], done }, 'warrior', 0, 0)).toBeNull();
  });
  it('says that whoever is to hear of it is still getting down from the wagon, and whoever has nothing more to do with it names him', () => {
    const d = m.s.TALES['tale:shore:wagon_1' as keyof typeof m.s.TALES]!, w = { id: d.id, status: 'ready' as const, parts: [5, 1], goals: [] }, plan = m.f.FRONT_PLAN, id = 'shore.1' as const, wire = m.f.frontNow().nodes[id];
    const all = (n: object) => plan.nodes.map((o) => (o.id === id ? { ...wire, ...n } : m.f.frontNow().nodes[o.id])) as Parameters<typeof m.f.tellFront>[0];
    m.f.tellFront(all({ phase: 'staging' }), []); expect(m.t.taleTask(w, d, 'mage')).toBe('Marn Askew is getting down from the wagon');
    m.f.tellFront(all({ phase: 'front' }), []); expect(m.t.taleTask(w, d, 'mage')).toBe('Go and see Marn Askew');
    expect(m.t.waitWords(d, w, 'mage')).toContain('Marn Askew'); expect(m.t.waitWords(d, { ...w, status: 'active' }, 'mage')).toBe(d.wait);
  });
  it('says of a choice that it is one, and names all there is to choose from', () => {
    const d = m.s.TALES['tale:shore:three_smokes' as keyof typeof m.s.TALES]!, w = { id: d.id, status: 'active' as const, parts: [0, 0, 0], goals: [] }, said = m.t.taleTask(w, d, 'ranger', 2);
    expect(said).toBe('Whichever you like: take Longbridge, for bread, or take the Bellows, for iron, or take Underbough, for timber');
  });
  it('puts off for friends only what is told by the way: whoever has broken the camps alone is led to their captain', () => {
    const of = (id: string) => ({ d: m.s.TALES[id as keyof typeof m.s.TALES]!, ready: false });
    for (const id of ['tale:shore:captain_5', 'tale:shore:two_gates', 'tale:shore:one_chair']) { expect(of(id).d.hard, id).toBe(true); expect(m.t.waitsForFriends(of(id), 13, true), id).toBe(false); }
    expect(m.t.waitsForFriends(of('tale:shore:scales'), 13, true)).toBe(true); expect(m.t.waitsForFriends(of('tale:shore:scales'), 13, false)).toBe(false);
  });
});
