import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { CouncilAnswer } from '../src/world/frontline/master/desk.ts';
import type { Order, OrderType, War } from '@frontier/shared/frontline';

/** The game master of the war: what he sees, what he may order, and that nothing happens before somebody has said yes. */
vi.hoisted(() => { process.env.WORLD = 'frontline'; });
const load = async () => ({
  s: await import('@frontier/shared'), f: await import('@frontier/shared/frontline'), o: await import('@frontier/shared/frontline/orders'), land: await import('../src/world/land.ts'), world: await import('../src/sim/world.ts'), tele: await import('../src/sim/teleport.ts'),
  war: await import('../src/world/frontline/war/run.ts'), st: await import('../src/world/frontline/war/state.ts'), tr: await import('../src/world/frontline/incidents/state.ts'), desk: await import('../src/world/frontline/master/desk.ts'), cab: await import('../src/world/frontline/master/state.ts'), dev: await import('../src/dev/troubleCommands.ts'),
});
let m: Awaited<ReturnType<typeof load>>;
beforeAll(async () => { m = await load(); m.land.installRealLand(); }, 120_000);
const HOUR = 3_600_000;

function game(people = 1) {
  const world = m.world.createWorld([m.s.CONTINENT], 3, 0, { start: 'continent' }), zone = world.startZone, f = m.st.warIn(zone)!, k = m.cab.cabinetIn(zone)!, players = Array.from({ length: people }, (_, i) => m.world.spawnPlayer(zone, `Nobody${String.fromCharCode(97 + i)}`, 'warrior'));
  let now = 0;
  const step = (ms: number): void => { for (let t = 0; t < ms; t += 50) { for (const p of players) p.lastInputAt = now; m.world.tickWorld(world, now += 50); for (const q of zone.faults.splice(0)) throw new Error(q.what, { cause: q.err }); } };
  for (const p of players) p.god = true; step(2000);
  // Two next to the portal that have places of theirs behind them, or there is nobody who could come.
  const [one, two] = f.plan.nodes.filter((n) => n.ring === 1 && m.f.linksOf(f.plan, n.id).some((l) => m.f.nodeOf(f.plan, l.to).ring > 1)); for (const n of [one!, two!]) m.war.act(f, { t: 'phase', node: n.id, to: 'front' });
  for (const n of [one!, two!]) f.war.nodes[n.id].ownSince -= 10 * HOUR;
  const ask = (q: Parameters<typeof m.desk.askCouncil>[1]): CouncilAnswer => m.desk.askCouncil(k, q), record = (id: string) => k.c.orders.find((r) => r.id === id)!;
  /** From the enemy next to the first place, with most men. */
  const from = m.f.linksOf(f.plan, one!.id).map((l) => l.to).filter((id) => f.war.nodes[id].phase === 'enemy').sort((a, b) => m.f.meansAt(f.war, b) - m.f.meansAt(f.war, a))[0]!;
  const propose = (order: Order): string => { const r = ask({ do: 'propose', order }); if (!r.ok) throw new Error(r.reason); return r.id!; };
  const played = (minutes: number, deaths = 0): void => { const h = m.f.hourOf(k.c, f.war.now); h.minutes += minutes; h.deaths += deaths; h.most = Math.max(h.most, people); };
  return { world, zone, f, k, step, one: one!, two: two!, from, ask, record, propose, played, said: () => players[0]!.outbox.filter((o) => o.t === 'notice').map((o) => (o as { text: string }).text), yes: (id: string) => ask({ do: 'yes', id, order: record(id).order }), against: (o: Order) => m.f.objections({ plan: f.plan, war: f.war, trouble: m.tr.troubleIn(zone)!.q, council: k.c }, o) };
}
/** What of the war an order could change. */
const gist = (w: War): string => JSON.stringify([Object.entries(w.nodes).map(([id, n]) => [id, n.phase, n.contest !== null]), w.convoys.filter((c) => c.hostile).length, w.will ?? null, /* Where the front moves somebody is always on his way from a place to a camp. */ (w.front ? [] : Object.entries(w.budget)).map(([id, n]) => [id, Math.round(n!)])]);

describe('the desk', () => {
  it('a proposal changes nothing, whatever it is; neither does a no', () => {
    const g = game(6), before = gist(g.f.war), all: Order[] = [
      { type: 'aim', from: g.from, at: g.one.id, hours: 4 }, { type: 'lieutenant', who: 'korl', from: g.from, to: g.one.id, men: 6 }, { type: 'raid', node: g.one.id, hours: 2 },
      { type: 'rift', place: g.f.plan.wilds.find((w) => w.kind === 'rift')!.id }, { type: 'rumour', node: g.one.id, text: 'They say it will rain.', bounty: null }, { type: 'siege', from: g.from, to: g.one.id, men: 12 },
    ];
    const ids = all.map(g.propose); g.step(3000);
    expect(gist(g.f.war)).toBe(before); expect(m.tr.troubleIn(g.zone)!.q.list).toEqual([]); expect(g.said().filter((t) => /rain|Korl/.test(t))).toEqual([]);
    expect(g.ask({ do: 'propose', order: all[0]! }).ok).toBe(false);
    for (const id of ids) expect(g.ask({ do: 'no', id, note: 'Not today.' }).ok).toBe(true);
    g.step(2000); expect(gist(g.f.war)).toBe(before); expect(g.record(ids[0]!)).toMatchObject({ status: 'rejected', note: 'Not today.' }); expect(g.yes(ids[0]!).ok).toBe(false);
  }, 60_000);
  it('a yes is for the order the person has seen, and only if it can still be done', () => {
    const g = game(3), seen: Order = { type: 'lieutenant', who: 'dorrum', from: g.from, to: g.one.id, men: 6 }, id = g.propose(seen);
    expect(g.ask({ do: 'edit', id, order: { ...seen, men: 9 } }).ok).toBe(true);
    expect(g.ask({ do: 'yes', id, order: seen })).toMatchObject({ ok: false, reason: expect.stringMatching(/changed/) });
    g.f.war.budget[g.from] = 5; expect(g.yes(id)).toMatchObject({ ok: false, reason: expect.stringMatching(/can send/) }); expect(g.record(id).status).toBe('waiting');
    // What comes over the line is checked as well.
    expect(m.o.councilAskSchema.safeParse({ do: 'yes', id: 'x', order: seen }).success).toBe(false); expect(m.o.orderSchema.safeParse({ type: 'win', node: 'shore.1' }).success).toBe(false); expect(m.o.orderSchema.safeParse({ ...seen, gold: 5 }).success).toBe(false);
  });
  it('shows sums and places, and nobody\'s name', () => {
    const g = game(3); g.step(5000); const r = g.ask({ do: 'look' }); if (!r.ok) throw new Error();
    const text = JSON.stringify(r.view); expect(text).not.toMatch(/Nobody[a-c]/); expect(r.view.snapshot.people.online).toBe(3); expect(r.view.snapshot.nodes).toHaveLength(g.f.plan.nodes.length);
    expect(r.view.snapshot.nodes.find((n) => n.id === g.from)!.troops).toBeGreaterThan(0); expect(r.view.means.some((n) => n.id === g.from)).toBe(true); expect(g.k.c.hours.at(-1)!.minutes).toBeGreaterThan(0.1);
  });
  it('where there is a desk nobody says yes in the chat', () => {
    const g = game(1), p = [...g.zone.players.values()][0]!, id = g.propose({ type: 'rumour', node: g.one.id, text: 'So they say.', bounty: null }), say = (what: 'yes' | 'list') => m.dev.runMasterCommand(g.world, p, { k: 'master', do: what });
    g.k.alone = true; expect(say('yes')).toMatchObject({ ok: false, text: expect.stringMatching(/desk/) }); expect(g.record(id).status).toBe('waiting'); expect(say('list').ok).toBe(true);
    g.k.alone = false; expect(say('yes').ok).toBe(true); expect(g.record(id).status).toBe('done');
  });
});
describe('what an order may do', () => {
  it('men come from where they are and are missing there; nobody sends more than he has', () => {
    const g = game(3), had = g.f.war.budget[g.from]!, can = m.f.meansAt(g.f.war, g.from);
    expect(g.against({ type: 'lieutenant', who: 'korl', from: g.from, to: g.one.id, men: can + 1 }).join()).toMatch(/can send/);
    const id = g.propose({ type: 'lieutenant', who: 'korl', from: g.from, to: g.one.id, men: 8 }); expect(g.yes(id).ok).toBe(true);
    const c = g.f.war.convoys.find((o) => o.id === g.record(id).convoy)!; expect(c).toMatchObject({ hostile: true, count: 8, lead: 'front:lt_korl' }); expect(g.f.war.budget[g.from]!).toBeLessThan(had - 5);
    expect(g.record(id).status).toBe('running'); expect(g.said().some((t) => /Korl has left/.test(t))).toBe(true);
    // He is somebody one meets on the road.
    const at = m.f.whereIs(g.f.plan, c); m.tele.teleportPlayer(g.zone, [...g.zone.players.values()][0]!, at.x + 40, at.z); g.step(6000);
    expect([...g.zone.enemies.values()].filter((e) => e.def.id === ('front:lt_korl' as string))).toHaveLength(1);
    for (let i = 0; i < 8; i++) m.war.act(g.f, { t: 'marcher', convoy: c.id }); g.step(1500);
    expect(g.record(id)).toMatchObject({ status: 'done', outcome: 'Beaten on the road.' });
  }, 60_000);
  it('never at the portal, never more than people can bear, nothing harder while they die like flies', () => {
    const g = game(2), home = g.f.plan.nodes[0]!.id;
    for (const o of [{ type: 'siege', from: g.from, to: home, men: 12 }, { type: 'night', from: g.from, to: home, men: 6, inHours: 8 }, { type: 'aim', from: g.from, at: home, hours: 3 }] as Order[]) expect(g.against(o).length, o.type).toBeGreaterThan(0);
    expect(g.against({ type: 'siege', from: g.from, to: g.one.id, men: 14 }).join()).toMatch(/3 players/); expect(g.against({ type: 'lieutenant', who: 'korl', from: g.from, to: g.one.id, men: 20 }).join()).toMatch(/too many/);
    const ok: Order = { type: 'raid', node: g.one.id, hours: 2 }; expect(g.against(ok)).toEqual([]); g.played(60, 12); expect(g.against(ok).join()).toMatch(/dying/); expect(g.against({ type: 'rumour', node: g.one.id, text: 'A good day.', bounty: null })).toEqual([]);
  });
  it('one of the war\'s orders at a time for a few people, and what he wants weighs only as long as he wants it', () => {
    const g = game(2), id = g.propose({ type: 'aim', from: g.from, at: g.one.id, hours: 1 }); expect(g.yes(id).ok).toBe(true); expect(g.f.war.will!.aims).toHaveLength(1);
    expect(g.against({ type: 'raid', node: g.one.id, hours: 1 }).join()).toMatch(/at the same time/);
    g.f.war = { ...g.f.war, now: g.f.war.now + HOUR }; g.step(1500); expect(g.record(id).status).toBe('done'); expect(g.f.war.will).toBeUndefined();
  });
  it('a tear by order is a tear like any other, and its end is written down', () => {
    const g = game(2), place = g.f.plan.wilds.find((w) => w.kind === 'rift' && w.near === g.two.id)!.id, id = g.propose({ type: 'rift', place }); expect(g.yes(id).ok).toBe(true);
    const q = m.tr.troubleIn(g.zone)!.q; expect(q.list[0]).toMatchObject({ kind: 'rift', place, by: 'master', stage: 0 }); expect(g.record(id).trouble).toBe(q.list[0]!.id);
  });
});
describe('a night attack', () => {
  const night = (g: ReturnType<typeof game>, men: number, inHours = 8): Order => ({ type: 'night', from: g.from, to: g.one.id, men, inHours });
  it('is announced at least four hours before, one in a night, and only where people have played', () => {
    const g = game(1); expect(g.against(night(g, 6)).join()).toMatch(/Too few players/); g.played(90); expect(g.against(night(g, 6))).toEqual([]); expect(g.against(night(g, 6, 3)).join()).toMatch(/4 hours/); expect(g.against(night(g, 30)).join()).toMatch(/too many|can send/);
    const id = g.propose(night(g, 6)); expect(g.yes(id).ok).toBe(true); expect(g.said().some((t) => /will attack .* in about 8 hours/.test(t))).toBe(true); expect(g.record(id).status).toBe('approved');
    g.step(1500); expect([...g.zone.players.values()][0]!.outbox.some((o) => o.t === 'council' && o.list[0]?.kind === 'night')).toBe(true); expect(g.f.war.convoys.some((c) => c.hostile)).toBe(false);
    expect(g.against({ ...night(g, 6, 12), to: g.two.id } as Order).join()).toMatch(/night/);
  });
  it('can take a place while nobody is on; goods and gear in store are safe, walls are damaged and not gone', () => {
    const g = game(1); g.played(90); g.f.war.budget[g.from] = 40; const n = () => g.f.war.nodes[g.one.id];
    Object.assign(n(), { garrison: 1, growth: 1, plots: { board: 1, shrine: 1 }, goods: { stone: 30 } });
    const armoury = { ...m.f.NO_ARMOURY, metal: 3 } as never; n().armoury = armoury; const id = g.propose(night(g, 12, 5)); expect(g.yes(id).ok).toBe(true);
    // Straight into the hour before it, with nobody on.
    for (const p of [...g.zone.players.values()]) { g.zone.players.delete(p.id); g.zone.entities.delete(p.id); }
    g.f.war = { ...g.f.war, now: g.record(id).dueAt! - 60_000, online: 0 }; g.step(1200); expect(g.record(id).status).toBe('running');
    // In those hours they have built with what lay there: as it was, just before they come.
    Object.assign(n(), { garrison: 1, plots: { board: 1, shrine: 1 }, goods: { stone: 30 } });
    let lay = 0;
    for (let i = 0; i < 400 && n().phase !== 'enemy' && g.record(id).status === 'running'; i++) { lay = n().goods.stone!; const r = m.f.advance(g.f.plan, { ...g.f.war, nodes: { ...g.f.war.nodes, [g.one.id]: { ...n(), garrison: Math.min(1, n().garrison) } } }, { now: g.f.war.now + 5000, online: 0 }); g.f.war = r.war; for (const hear of m.st.ON_NEWS) hear(g.f, r.news); }
    expect(n().phase).toBe('enemy'); expect(lay).toBeGreaterThan(20); expect(n().goods.stone).toBeCloseTo(lay, 0); expect(n().armoury).toEqual(armoury); expect(n().plots.shrine).toBe(0.5); expect(g.record(id)).toMatchObject({ status: 'done', outcome: expect.stringMatching(/was lost/) });
  }, 60_000);
  it('without an order nobody loses anything while he sleeps', () => {
    const g = game(1); let w = m.f.deed(g.f.plan, g.f.war, { t: 'attack', to: g.one.id, men: 12 }).war; for (let t = 0; t < 10 * 60; t += 2) w = m.f.advance(g.f.plan, { ...w, online: 0 }, { now: w.now + 2 * 60_000, online: 0 }).war;
    expect(['front', 'pacified']).toContain(w.nodes[g.one.id].phase);
  });
});
describe('the plain master', () => {
  it('always proposes something that can be done, by how people are doing', () => {
    const g = game(4), t = () => ({ plan: g.f.plan, war: g.f.war, trouble: m.tr.troubleIn(g.zone)!.q, council: g.k.c }), seen = new Set<OrderType>(), luck = { dice: 7 };
    for (let i = 0; i < 30; i++) { const a = m.f.advise(t(), luck); if (!a) continue; seen.add(a.order.type); expect(m.f.objections(t(), a.order)).toEqual([]); expect(a.why.length).toBeGreaterThan(10); expect(m.f.saidOf(g.f.plan, a.order)).toMatch(/[.]"?/); g.k.c.orders.push({ id: `${i}`, at: Date.now(), by: 'rules', why: a.why, order: a.order, status: 'rejected', note: null, decidedAt: null, dueAt: null, until: null, convoy: null, trouble: null, outcome: null }); }
    expect(seen.size).toBeGreaterThan(1);
    g.played(60, 30); expect(m.f.advise(t(), luck)).toMatchObject({ order: { type: 'rumour', bounty: { for: 'escort' } } });
  });
  it('pays a bounty once to everybody, also after a restart, and tells the desk nothing of whom', () => {
    const g = game(1), p = [...g.zone.players.values()][0]!, id = g.propose({ type: 'rumour', node: g.one.id, text: 'They pay for camps.', bounty: { for: 'camp', pieces: 8, hours: 3 } }), pay = (): void => { for (const tell of m.war.ON_DEED) tell(g.zone, p, 'camp', g.one.id); };
    expect(g.yes(id).ok).toBe(true); const has = (): number => Object.values(p.inv.goods).reduce<number>((n, k) => n + (k ?? 0), 0), was = has(); pay(); const once = has(); expect(once).toBeGreaterThan(was); pay(); expect(has()).toBe(once);
    const back = m.o.orderRecordSchema.parse(JSON.parse(JSON.stringify(g.record(id)))); expect(back.paid).toHaveLength(1);
    g.k.c.orders.splice(0, g.k.c.orders.length, back); pay(); expect(has()).toBe(once);
    const seen = g.ask({ do: 'look' }); expect(seen.ok && JSON.stringify(seen.view).includes('paid')).toBe(false);
  });
  it('writes down what comes back from the database, and leaves out what he cannot read', () => {
    const g = game(1), id = g.propose({ type: 'rumour', node: g.one.id, text: 'So they say.', bounty: null }), saved = JSON.parse(JSON.stringify(g.record(id))) as unknown;
    expect(m.o.orderRecordSchema.safeParse(saved).success).toBe(true); expect(m.f.councilFrom(5, { hours: 'no' }, []).hours).toEqual([]);
  });
});
