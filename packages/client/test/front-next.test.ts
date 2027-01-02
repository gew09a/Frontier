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
  it('and a page of the evening keeps the arrow, whatever else lies nearer', async () => {
    const { nextAfter } = await import('../src/ui/logic/tales.ts'), rise = { id: 'rise', ready: false, first: true, goals: [{ x: 0, z: 460, r: 14 }] }, lesson = { id: 'lesson', ready: false, first: false, goals: [{ x: 0, z: 60, r: 3 }] };
    expect(nextAfter([lesson, rise], 0, 0)?.id).toBe('rise'); expect(nextAfter([lesson, { ...rise, first: false }], 0, 0)?.id).toBe('lesson');
  });
  it('and under the name of a quest stands all of it from the first moment, what comes later too', async () => {
    const { taleLines } = await import('../src/ui/logic/trackerLines.ts'), d = m.s.TALES['tale:shore:first']!, at = (parts: number[], status: 'active' | 'ready' = 'active') => taleLines({ id: d.id, status, parts, goals: [] }, d, 'mage').map((l) => [l.text, l.count, l.state]);
    expect(at([2, 0, 0, 0])).toEqual([['Beech', '2/4', 'open'], ['Iron ore', '0/2', 'open'], ['Craft a weapon at the bench', '', 'later'], ['Equip your new weapon', '', 'later']]);
    expect(at([4, 2, 0, 0]).map((l) => l[2])).toEqual(['done', 'done', 'open', 'later']); expect(at([4, 2, 1, 1], 'ready')).toEqual([['Return to Berrit Holt', '', 'back']]);
    const muster = m.s.TALES['tale:shore:muster']!; expect(taleLines({ id: muster.id, status: 'ready', parts: [1, 0], goals: [] }, muster, 'mage').map((l) => [l.text, l.state])).toEqual([['Talk to Ansel Pike, the quartermaster', 'done'], ['Talk to Berrit Holt, the blacksmith', 'open']]);
  });
  it('and the bench opens on the thing one has been told to make', async () => {
    const { wantsMade } = await import('../src/ui/logic/tales.ts'), inv = (made: string[] = []) => ({ gear: {}, bag: made.map((slot) => ({ slot, made: { by: '' } })), goods: {} }) as never, log = (id: string) => [{ id, status: 'active' as const, parts: m.s.TALES[id]!.goals.map((g) => (g.t === 'gather' ? m.s.goalCountOf(g) : 0)), goals: [] }];
    expect(wantsMade(log('tale:shore:first'), 'mage', inv())?.id).toBe('woodwright:staff'); expect(wantsMade(log('tale:shore:three'), 'warrior', inv())?.id).toBe('smith:plate'); expect(wantsMade(log('tale:shore:three'), 'warrior', inv(['chest']))?.id).toBe('smith:mail_legs');
    expect(wantsMade(log('tale:shore:pot'), 'warrior', inv())).toBeNull(); expect(wantsMade([{ ...log('tale:shore:first')[0]!, status: 'ready' }], 'mage', inv())).toBeNull();
  });
  it('is nobody while there is something in hand', () => {
    const done = new Set(m.f.FRONT_TALES.filter((t) => t.page !== undefined).map((t) => t.id));
    const log = [{ id: 'tale:shore:camps_2', status: 'active' as const, parts: [0], goals: [] }];
    // What is made for ten can wait until there are some of us: whoever is alone is led to something else meanwhile.
    expect(m.next({ log, done }, 'warrior', 0, 0, 5)).toBeNull(); const alone = m.next({ log, done }, 'warrior', 0, 0)!; expect(m.f.isForUs(alone.group, 1)).toBe(true);
    expect(m.next({ log: [{ ...log[0]!, id: 'tale:shore:picket_2' }], done }, 'warrior', 0, 0)).toBeNull();
  });
  it('says that whoever is to hear of it is still getting down from the wagon, and whoever has nothing more to do with it names him', () => {
    const d = m.s.TALES['tale:shore:wagon_1' as keyof typeof m.s.TALES]!, w = { id: d.id, status: 'ready' as const, parts: [5, 1], goals: [] }, plan = m.f.FRONT_PLAN, id = 'shore.1' as const, wire = m.f.frontNow().nodes[id];
    const all = (n: object) => plan.nodes.map((o) => (o.id === id ? { ...wire, ...n } : m.f.frontNow().nodes[o.id])) as Parameters<typeof m.f.tellFront>[0];
    m.f.tellFront(all({ phase: 'staging' }), []); expect(m.t.taleTask(w, d, 'mage')).toBe('Marn Askew will arrive soon');
    m.f.tellFront(all({ phase: 'front' }), []); expect(m.t.taleTask(w, d, 'mage')).toBe('Talk to Marn Askew');
    expect(m.t.waitWords(d, w, 'mage')).toContain('Marn Askew'); expect(m.t.waitWords(d, { ...w, status: 'active' }, 'mage')).toBe(d.wait);
  });
  it('says of a choice that it is one, and names all there is to choose from', () => {
    const d = m.s.TALES['tale:shore:three_smokes' as keyof typeof m.s.TALES]!, w = { id: d.id, status: 'active' as const, parts: [0, 0, 0], goals: [] }, said = m.t.taleTask(w, d, 'ranger', 2);
    expect(said).toBe('Choose one: take Longbridge, or take Northwood Mill, or take Stonehill Quarry');
  });
  it('puts off what is made for more than there are of us, and what is told by the way; a full party is led to anything', () => {
    const of = (id: string) => ({ d: m.s.TALES[id as keyof typeof m.s.TALES]!, ready: false });
    for (const [id, n] of [['tale:shore:camps_1', 5], ['tale:shore:captain_5', 10], ['tale:shore:two_gates', 5], ['tale:shore:one_chair', 20]] as const) { expect(of(id).d.group, id).toBe(n); expect(m.t.waitsForFriends(of(id), 13, true), id).toBe(true); expect(m.t.waitsForFriends(of(id), 13, false, 5), id).toBe(false); expect(m.t.waitsForFriends({ ...of(id), ready: true }, 13, true), id).toBe(false); }
    expect(m.t.waitsForFriends(of('tale:shore:picket_1'), 13, true)).toBe(false); expect(m.f.forHowMany(of('tale:shore:picket_1').d.group)).toBe('For 1 to 3 players'); expect(m.f.forHowMany(of('tale:shore:one_chair').d.group)).toMatch(/raid.*20/i);
    expect(m.t.waitsForFriends(of('tale:shore:scales'), 13, true)).toBe(true); expect(m.t.waitsForFriends(of('tale:shore:scales'), 13, false)).toBe(false);
  });
  it('leads whoever has nothing left to do to a board, and not for work that is made for more than there are of us', () => {
    const start = m.f.FRONT_PLAN.start, t = m.next({ log: [], done: new Set(m.f.FRONT_TALES.filter((q) => !q.front!.board).map((q) => q.id)) }, 'mage', start.x, start.z)!;
    expect(t.front!.board).toBeDefined(); expect(m.f.isForUs(t.group, 1)).toBe(true);
  });
});
