import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { NodeId } from '@frontier/shared/frontline';
import type { EnemyEntity, NpcEntity, PlayerEntity } from '../src/sim/entities.ts';
import type { FrontWar } from '../src/world/frontline/war/state.ts';

/** What people do in the war besides fighting: the horn, hands lent, gear and goods brought, wrecks, the ward in a gate. On the real Far Shore. */
vi.hoisted(() => { process.env.WORLD = 'frontline'; });
/* The great ones walk their ways by the wall clock (world/frontline/wild/great.ts): in some minutes of the day one of them comes along the road of these, and nobody here is there to fight it. */
vi.mock('../src/world/frontline/wild/great.ts', async (real) => ({ ...await real<typeof import('../src/world/frontline/wild/great.ts')>(), runGreat: () => {} }));
const load = async () => ({
  s: await import('@frontier/shared'), f: await import('@frontier/shared/frontline'), land: await import('../src/world/land.ts'), world: await import('../src/sim/world.ts'), tele: await import('../src/sim/teleport.ts'), death: await import('../src/sim/combat/death.ts'), ent: await import('../src/sim/entities.ts'), z: await import('../src/sim/zone.ts'), threat: await import('../src/sim/combat/threat.ts'),
  inter: await import('../src/world/interact.ts'), st: await import('../src/world/frontline/war/state.ts'), run: await import('../src/world/frontline/war/run.ts'), hands: await import('../src/world/frontline/war/hands.ts'), purse: await import('../src/world/purse.ts'), gen: await import('@frontier/shared'), chorus: await import('../src/world/frontline/gear/chorus.ts'),
});
let m: Awaited<ReturnType<typeof load>>;
beforeAll(async () => { m = await load(); m.land.installRealLand(); }, 120_000);

function game() {
  const world = m.world.createWorld([m.s.CONTINENT], 3, 0, { start: 'continent' }), zone = world.startZone, f: FrontWar = m.st.warIn(zone)!, people: PlayerEntity[] = [];
  let now = 0;
  const join = (name: string): PlayerEntity => { const p = m.world.spawnPlayer(zone, name, 'warrior'); p.god = true; people.push(p); return p; }, p = join('Orla');
  const g = {
    world, zone, f, p, join, node: (id: string) => f.war.nodes[id as NodeId], d: (id: string) => m.f.nodeOf(f.plan, id as NodeId),
    step(ms: number) { for (let t = 0; t < ms; t += 50) { for (const q of people) q.lastInputAt = now; m.world.tickWorld(world, now += 50); for (const q of zone.faults.splice(0)) throw new Error(q.what, { cause: q.err }); } },
    until(ok: () => boolean, ms: number) { for (let t = 0; t < ms; t += 250) { if (ok()) return true; g.step(250); } return ok(); },
    to(x: number, z: number, q = p) { m.tele.teleportPlayer(zone, q, x, z); },
    /** A place of ours with everything in it. */
    ours(id: string, more: object = {}) { m.run.act(f, { t: 'phase', node: id as NodeId, to: 'front' }); Object.assign(f.war.nodes[id as NodeId], { growth: 2, garrison: 10, plots: { board: 1, shrine: 1, palisade: 1, barracks: 1, workshop: 1 } }, more); },
    thing: (job: string, id: string): NpcEntity | undefined => [...zone.npcs.values()].find((e) => { const r = m.st.roleOf(e); return r?.job === job && r.node === id; }),
    mine: () => [...f.soldiers].filter(([, s]) => s.squad === p.id).map(([id]) => zone.npcs.get(id)!),
    told: () => p.outbox.splice(0).flatMap((o) => (o.t === 'notice' ? [o.text] : [])), horn: () => m.hands.askedOf(zone, p, { t: 'front', do: 'horn' }),
    foe(id: string, x: number, z: number): EnemyEntity { const e = m.ent.createEnemy(zone.nextId(), m.s.ENEMIES[id as never], 12, x, z, 0, 0, null, zone.collision); m.z.addEntity(zone, e); return e; },
  };
  return g;
}

describe('the war horn', () => {
  it('calls some of the garrison, who march along, and who are home again when they are sent there', () => {
    const g = game(), d = g.d('shore.1'); g.ours('shore.1'); g.to(d.banner.x + 3, d.banner.z + 3); g.step(3000);
    const had = g.node('shore.1').garrison; g.horn();
    expect(g.mine()).toHaveLength(m.f.HORN.most + m.f.HORN.barracks); expect(g.node('shore.1').garrison).toBeCloseTo(had - 4, 1);
    // Down the road, as far as he goes.
    const way = g.f.plan.ways.find((w) => w.a === 'shore.0' && w.b === 'shore.1')!, at = way.points[Math.floor(way.points.length * 0.6)]!; g.to(at[0], at[1]);
    expect(g.until(() => g.mine().length === 4 && g.mine().every((e) => Math.hypot(e.move.x - g.p.move.x, e.move.z - g.p.move.z) < 9), 120_000), g.mine().map((e) => Math.round(Math.hypot(e.move.x - g.p.move.x, e.move.z - g.p.move.z))).join(' ')).toBe(true);
    g.told(); g.horn(); expect(g.told()).toEqual(['Your soldiers are returning home.']);
    expect(g.until(() => g.mine().length === 0, 240_000), `still out: ${g.mine().map((e) => `${Math.round(e.move.x)},${Math.round(e.move.z)} ${e.state}`).join('; ')}`).toBe(true); g.step(1000);
    expect(g.node('shore.1').garrison).toBeGreaterThan(9); expect(g.f.squads.size).toBe(0);
    g.told(); g.horn(); expect(g.told()[0]).toMatch(/^The war horn is on cooldown/);
  }, 120_000);
  it('leave a fight when they are sent home, however long he stays in it', () => {
    const g = game(), d = g.d('shore.1'); g.ours('shore.1'); g.to(d.yard.x, d.yard.z); g.step(3000); g.horn(); g.step(4000);
    const e = g.foe('front:great_slow_thunder', g.p.move.x + 4, g.p.move.z); m.threat.addThreatTo(g.zone, e, g.p.id, 5);
    expect(g.until(() => g.mine().some((s) => s.state === 'combat'), 8000)).toBe(true);
    g.horn(); expect(g.until(() => g.mine().length === 0, 60_000)).toBe(true); expect(e.state).toBe('combat');
  }, 60_000);
  it('is answered by nobody where nobody can be spared, or nobody is near enough', () => {
    const g = game(), d = g.d('shore.1'); g.ours('shore.1', { garrison: 2, plots: {} }); g.f.war.nodes['shore.0' as NodeId].garrison = 5; g.to(d.x, d.z); g.told(); g.horn();
    expect(g.mine()).toEqual([]); expect(g.told()).toContain('There are no soldiers available nearby.');
  }, 60_000);
  it('brings men who hold an enemy, fall, are helped up, and are lost if nobody does', () => {
    const g = game(), d = g.d('shore.1'); g.ours('shore.1'); g.to(d.yard.x, d.yard.z); g.step(3000); g.horn(); g.step(4000);
    // Beside one of them, or one of the guards of the place is quicker.
    const by = g.mine()[0]!, e = g.foe('front:axe', by.move.x + 2.5, by.move.z); m.threat.addThreatTo(g.zone, e, g.p.id, 5);
    expect(g.until(() => e.ai.state === 'scuffle', 8000)).toBe(true); expect(g.mine().some((s) => s.id === e.duel!.by)).toBe(true);
    m.death.die(g.zone, e, g.p.id);
    const [a, b] = g.mine() as [NpcEntity, NpcEntity]; for (const s of [a, b]) { s.state = 'dead'; g.f.soldiers.get(s.id)!.downUntil = g.zone.now + 60_000; }
    g.to(a.move.x + 1, a.move.z); g.step(200); m.inter.interact(g.zone, g.p, a.id, g.zone.now); expect(g.p.casting?.def.id).toBe('use_front_help');
    expect(g.until(() => a.state !== 'dead', 4000)).toBe(true);
    const home = g.node('shore.1').garrison; expect(g.until(() => !g.zone.npcs.has(b.id), 70_000)).toBe(true); expect(g.mine()).toHaveLength(3); expect(g.node('shore.1').garrison).toBeLessThan(home + 2);
  }, 120_000);
});

describe('a hand lent', () => {
  it('takes goods and spare gear, and the soldiers are the better for it', () => {
    const g = game(), d = g.d('shore.1'); g.ours('shore.1'); g.to(d.yard.x, d.yard.z); expect(g.until(() => !!g.thing('yard', 'shore.1'), 8000)).toBe(true);
    const yard = g.thing('yard', 'shore.1')!; g.to(yard.move.x + 1.2, yard.move.z); g.step(200);
    const iron = m.f.FRONT_MATERIALS.find((q) => q.family === 'metal' && q.needs === 1)!.id, was = g.node('shore.1').goods.iron ?? 0; g.p.inv = m.purse.changePurse(g.p.inv, 0, { [iron]: 11 });
    m.hands.askedOf(g.zone, g.p, { t: 'front', do: 'give', npc: yard.id, id: iron, n: 11 }); expect(g.node('shore.1').goods.iron).toBeCloseTo(was + 2, 1); expect(g.p.inv.goods[iron]).toBe(3); expect(g.p.front!.did.gave).toBe(1);
    m.hands.askedOf(g.zone, g.p, { t: 'front', do: 'give', npc: yard.id, id: iron, n: 3 }); expect(g.p.inv.goods[iron]).toBe(3);
    const piece = m.s.rollItem('sword', 17, 'epic', m.s.mulberry32(4), 'spare1'); g.p.inv = { ...g.p.inv, bag: [...g.p.inv.bag, piece] };
    m.hands.askedOf(g.zone, g.p, { t: 'front', do: 'spare', npc: yard.id, uid: 'spare1' }); expect(g.p.inv.bag.some((i) => i.uid === 'spare1')).toBe(false); expect(Object.values(g.node('shore.1').armoury ?? {}).reduce((a, b) => a + b!, 0)).toBeGreaterThan(0.5);
    const kits = (): string[] => [...g.f.soldiers].filter(([, s]) => s.node === 'shore.1').map(([id]) => g.zone.npcs.get(id)!.wire.gear?.kit ?? '-'); expect(new Set(kits())).toEqual(new Set(['ours/0']));
    g.step(2000); expect(Math.max(...[...g.f.soldiers.values()].filter((s) => s.node === 'shore.1').map((s) => s.strong))).toBeGreaterThan(1.1);
    // And one sees it on them.
    expect(kits()).toContain('ours/2');
    // With the place it is gone.
    m.run.act(g.f, { t: 'phase', node: 'shore.1', to: 'enemy' }); expect(g.node('shore.1').armoury).toBeUndefined();
  }, 60_000);
  it('builds for as long as he stands there', () => {
    const g = game(), d = g.d('shore.1'); g.ours('shore.1', { growth: 1, plots: { board: 1, shrine: 1 }, goods: { timber: 30 } }); g.to(d.yard.x, d.yard.z); expect(g.until(() => !!g.thing('plot', 'shore.1'), 8000)).toBe(true);
    const plot = g.thing('plot', 'shore.1')!; g.to(plot.move.x, plot.move.z + 0.8); g.step(200); m.inter.interact(g.zone, g.p, plot.id, g.zone.now); expect(g.p.casting?.def.id).toBe('use_front_build');
    g.step(20_000); const by = g.node('shore.1').plots.palisade ?? 0; expect(by).toBeGreaterThan(0.07); expect(g.p.casting?.def.id).toBe('use_front_build');
    g.to(d.banner.x, d.banner.z); g.step(6000); expect((g.node('shore.1').plots.palisade ?? 0) - by).toBeLessThan(0.05);
  }, 60_000);
});

describe('a wagon that is lost', () => {
  it('lies there with something in it, and those who have the rest run for home', () => {
    const g = game(); g.ours('shore.1', { goods: {}, supplyAt: 1e15 }); g.ours('shore.0', { goods: { stone: 400 }, supplyAt: 0 }); const w = g.f.plan.ways.find((q) => q.a === 'shore.0' && q.b === 'shore.1')!, mid = w.points[Math.floor(w.points.length * 0.3)]!; g.to(mid[0], mid[1]);
    expect(g.until(() => g.f.war.convoys.some((c) => c.kind === 'supply'), 20_000)).toBe(true); const c = () => g.f.war.convoys.find((o) => o.kind === 'supply')!, id = c().id, good = Object.keys(c().load)[0] as 'stone';
    expect(g.until(() => g.f.carts.has(id), 180_000)).toBe(true); m.run.act(g.f, { t: 'raid', convoy: id }); /* Not on ground of ours: they wait further on. */ expect(g.until(() => { const at = m.f.whereIs(g.f.plan, c()); g.to(at.x + 5, at.z); return c().ambush?.out === true; }, 400_000)).toBe(true); { const at = m.f.whereIs(g.f.plan, c()); g.to(at.x + 5, at.z); } g.step(1500);
    // Without its guard: a last blow of theirs, still in the air, would fell one of those who are to be counted.
    c().guard = 0; for (const [k, s] of [...g.f.soldiers]) if (s.convoy === id) { g.f.soldiers.delete(k); m.z.removeEntity(g.zone, k); } g.step(1500);
    // Somebody is fighting them, and they run all the same.
    for (const [k, r] of g.f.foes) if (r.t === 'raid') m.threat.addThreatTo(g.zone, g.zone.enemies.get(k)!, g.p.id, 5);
    c().hurt = 0.999; expect(g.until(() => !g.f.war.convoys.some((o) => o.id === id), 60_000)).toBe(true);
    const thieves = () => [...g.f.foes].filter(([, r]) => r.t === 'loot'), lying = [...g.f.wrecks][0]!; expect(lying[1].n).toBeGreaterThan(0); expect(thieves().length).toBeGreaterThan(0);
    const carried = thieves().reduce((n, [, r]) => n + (r.t === 'loot' ? r.n : 0), 0); expect(carried + lying[1].n).toBe(m.f.WAR.supply.load);
    const [tid, loot] = thieves().find(([, r]) => r.t === 'loot' && r.n > 0)!, thief = g.zone.enemies.get(tid)!, from = { ...thief.move }; if (loot.t !== 'loot') throw new Error();
    /* Whoever is in the middle of a blow finishes it first. */ g.step(12_000); expect(Math.hypot(thief.move.x - from.x, thief.move.z - from.z)).toBeGreaterThan(12);
    const before = g.f.war.nodes[loot.for].goods[good] ?? 0; thief.credit.add(g.p.id); m.death.die(g.zone, thief, g.p.id); expect(g.f.war.nodes[loot.for].goods[good]!).toBeCloseTo(before + loot.n, 1);
    const e = g.zone.npcs.get(lying[0])!; g.to(e.move.x + 2, e.move.z); g.step(200); m.inter.interact(g.zone, g.p, e.id, g.zone.now); const left = lying[1].n; expect(g.until(() => (g.f.wrecks.get(e.id)?.n ?? 0) < left, 5000)).toBe(true);
    // The others get away as soon as nobody sees them any more, and are his again.
    g.to(g.d('shore.1').x, g.d('shore.1').z); expect(g.until(() => thieves().length === 0, 30_000)).toBe(true);
  }, 120_000);
  it('does not stand there for ever because one of them has been drawn away and lain down', () => {
    const g = game(); g.ours('shore.1', { goods: {}, supplyAt: 1e15 }); g.ours('shore.0', { goods: { stone: 400 }, supplyAt: 0 }); const w = g.f.plan.ways.find((q) => q.a === 'shore.0' && q.b === 'shore.1')!, mid = w.points[Math.floor(w.points.length * 0.3)]!; g.to(mid[0], mid[1]);
    expect(g.until(() => g.f.war.convoys.some((c) => c.kind === 'supply'), 20_000)).toBe(true); const c = () => g.f.war.convoys.find((o) => o.kind === 'supply')!, id = c().id; expect(g.until(() => g.f.carts.has(id), 180_000)).toBe(true);
    c().ambush = { at: c().at, men: 1, from: 'shore.3', out: true }; c().guard = 0; for (const [k, s] of [...g.f.soldiers]) if (s.convoy === id) { g.f.soldiers.delete(k); m.z.removeEntity(g.zone, k); }
    expect(g.until(() => [...g.f.foes.values()].some((r) => r.t === 'raid'), 5000)).toBe(true); const e = g.zone.enemies.get([...g.f.foes].find(([, r]) => r.t === 'raid')![0])!, at = m.f.whereIs(g.f.plan, c());
    g.to(at.x + 72, at.z); g.step(2000); e.threat.entries.clear(); e.move.x = at.x + 24; e.move.z = at.z; e.home = { x: e.move.x, z: e.move.z }; e.ai.state = 'idle'; e.state = 'idle'; e.awakeUntil = 0;
    g.step(15_000); expect(Math.hypot(e.move.x - at.x, e.move.z - at.z)).toBeLessThan(11);
  }, 60_000);
});

describe('the ward in the gate of a main place', () => {
  it('keeps their lord inside until several voices have spoken it down', () => {
    const g = game(), seat = g.f.plan.nodes.find(m.f.isSeat)!; for (const n of g.f.plan.nodes) if (m.f.landOf(n.id) === m.f.landOf(seat.id) && n !== seat && n.ring > 0) g.ours(n.id);
    g.f.war.nodes[seat.id].before = { from: m.f.linksOf(g.f.plan, seat.id).find((l) => m.f.isOurs(g.f.war.nodes[l.to]))!.to, given: 99, need: 99, built: 1, engines: 9, rolling: 0, making: 0, wagonAt: 1e15 };
    g.f.war.budget[seat.id] = 6; g.to(seat.banner.x, seat.banner.z); expect(g.until(() => g.f.gates.has(seat.id), 30_000)).toBe(true);
    for (const [camp, c] of g.f.war.nodes[seat.id].camps.entries()) m.run.act(g.f, { t: 'camp', node: seat.id, camp, worth: c.men }); g.f.war.budget[seat.id] = 6;
    if (g.f.war.front) g.f.war.front.food = { ...g.f.war.front.food, [seat.id]: 0 }; /* Starved by now. */ expect(m.f.whyInside(g.f.plan, g.f.war, seat.id)).toBe('ward'); expect(g.f.war.nodes[seat.id].captain).toBe('hidden');
    const gate = g.f.gates.get(seat.id)!, q = g.join('Bram'); g.to(gate.x + 0.6, gate.z); g.to(gate.x - 0.6, gate.z, q); g.step(300);
    m.inter.interact(g.zone, g.p, gate.circle, g.zone.now); g.step(12_000); expect(g.f.war.nodes[seat.id].wardDown).toBeUndefined();
    m.inter.interact(g.zone, q, gate.circle, g.zone.now); expect(g.until(() => [...g.f.foes.values()].some((r) => r.t === 'gate'), 20_000)).toBe(true); expect(g.f.war.budget[seat.id]).toBeLessThan(6);
    expect(g.until(() => { for (const [k, r] of [...g.f.foes]) if (r.t === 'gate') { const e = g.zone.enemies.get(k); if (e && e.state !== 'dead') m.death.die(g.zone, e, g.p.id); } return g.f.war.nodes[seat.id].wardDown !== undefined; }, 60_000)).toBe(true);
    // Behind the gate the streets begin (frontStreets.test.ts); their lord sits at the far end of them.
    expect(m.f.whyInside(g.f.plan, g.f.war, seat.id)).toBe('streets'); expect(g.f.war.nodes[seat.id].captain).toBe('hidden'); g.step(1500); expect(g.f.gates.has(seat.id)).toBe(false);
  }, 120_000);
});

describe('a column on its way to a captain who has fallen', () => {
  it('turns round, is home again by the rules, and does not come on top of the waves', () => {
    const g = game(); g.ours('shore.1'); g.ours('shore.2'); g.ours('shore.3'); const id = 'shore.6' as NodeId, from = 'shore.8' as NodeId, d = g.d(id), l = m.f.linkBetween(g.f.plan, from, id)!;
    g.to(d.captain.x + 12, d.captain.z); g.step(1000);
    for (const [camp, c] of g.node(id).camps.entries()) m.run.act(g.f, { t: 'camp', node: id, camp, worth: c.men }); for (const [quarter, c] of g.node(id).quarters.entries()) { if (c.officer) m.run.act(g.f, { t: 'quarter', node: id, quarter, officer: true }); m.run.act(g.f, { t: 'quarter', node: id, quarter, worth: 999 }); } g.f.war.budget[id] = 10; g.step(1500); expect(g.node(id).captain).toBe('out');
    const had = g.f.war.budget[from] = 60; g.f.war.convoys.push({ id: 900, kind: 'warband', ours: false, hostile: false, from, via: [id], to: id, at: l.length - 60, mps: 2.2, count: 8, load: {}, halted: false, way: l.way, length: l.length, guard: 0, ambush: null, hurt: 0 });
    expect(g.until(() => (g.f.carts.get(900)?.men.size ?? 0) === 8, 10_000)).toBe(true);
    m.run.act(g.f, { t: 'captain', node: id }); expect(g.f.war.convoys.some((c) => c.id === 900)).toBe(false); expect(g.f.war.budget[from]! - had - 8).toBeGreaterThan(-0.01); expect(g.f.war.budget[from]! - had - 8).toBeLessThan(3);
    const back = [...g.f.foes].filter(([, r]) => r.t === 'loot').map(([k]) => g.zone.enemies.get(k)!); expect(back).toHaveLength(8);
    // Whoever has somebody on his heels stays and fights him; the others are gone from the banner.
    g.step(40_000); expect(back.filter((e) => g.zone.enemies.has(e.id) && e.threat.entries.size === 0 && Math.hypot(e.move.x - d.banner.x, e.move.z - d.banner.z) < 40)).toEqual([]); expect(g.f.war.budget[from]).toBeLessThanOrEqual(had + 12);
  }, 60_000);
});

describe('our siege camp before a place of theirs', () => {
  it('is marked out, fed and built by hand, gets its rams from the workshop behind it, and is where one wakes up', () => {
    const g = game(), id = 'shore.2' as NodeId, from = 'shore.1' as NodeId, n = () => g.node(id).before!, { f } = g; g.ours(from, { goods: { timber: 60 }, supplyAt: 1e15 });
    // A picket of theirs on the road keeps every wagon back.
    const road = m.f.linkBetween(f.plan, from, id)!, theirs = m.f.picketsOn(f.plan, road.way); for (const q of m.f.linksOf(f.plan, id)) if (q.to !== from) for (const p of m.f.picketsOn(f.plan, q.way)) f.war.pickets[p.id]!.by = 'them';
    const spot = m.f.siegeHands(m.f.siegeSpot(f.plan, id, from)!); f.war.nodes['shore.0' as NodeId].phase = 'front';
    for (const p of theirs) f.war.pickets[p.id] = { ...f.war.pickets[p.id]!, by: 'none', men: 0, since: f.war.now };
    /* Where the front moves outposts sit beside it instead. */ if (m.f.FRONT_ON) for (const p of m.f.postsOnRoads(f.plan)[road.way]!) m.run.act(f, { t: 'front', d: { t: 'give', id: p.id, by: null } });
    g.to(spot.x + 1, spot.z); expect(g.until(() => !!g.thing('siege', id), 8000)).toBe(true); expect(m.f.whyNotCamp(f.plan, f.war, id)).toBeNull();
    const press = (e: NpcEntity, done: () => boolean): void => { g.to(e.move.x + 1, e.move.z); g.step(200); m.inter.interact(g.zone, g.p, e.id, g.zone.now); expect(g.p.casting?.def.id).toMatch(/^use_front_/); expect(g.until(done, 12_000)).toBe(true); };
    press(g.thing('siege', id)!, () => g.node(id).before !== undefined); expect(n().from).toBe(from); g.step(1500);
    const oak = m.f.FRONT_MATERIALS.find((q) => m.f.goodFrom(q)?.good === 'timber' && q.needs === 1)!.id; g.p.inv = m.purse.changePurse(g.p.inv, 0, { [oak]: 400 }); m.hands.askedOf(g.zone, g.p, { t: 'front', do: 'give', npc: g.thing('siege', id)!.id, id: oak, n: 400 }); expect(n().given).toBe(n().need); expect(g.node(id).shares![m.st.selfOf(g.p)]![1]).toBeGreaterThan(20);
    n().built = 0.97; press(g.thing('siege', id)!, () => n().built >= 1); g.step(1500);
    // It stands there, for feet as well: the crates are in the way.
    const yard = m.f.siegeYard(f.plan, { id, phase: 'enemy', siege: { goods: 99, need: 36, built: 1, rams: 0, of: 1, next: 0, from } })!, crates = yard.structures.find((q) => q.kind === 'crates')!, c = m.s.resolveCollisions(g.zone.collision, crates.x, crates.z, 0.4); expect(Math.hypot(c.x - crates.x, c.z - crates.z)).toBeGreaterThan(0.3);
    expect(m.f.whyInside(f.plan, f.war, id)).toBe('rams'); expect(m.hands.wakeAt(g.zone, g.d(id).x, g.d(id).z)).toMatchObject({ x: spot.x, z: spot.z });
    n().making = 0.97; g.to(g.d(from).yard.x, g.d(from).yard.z); expect(g.until(() => !!g.thing('stores', from), 8000)).toBe(true); if (n().rolling === 0) press(g.thing('stores', from)!, () => n().rolling === 1); const ram = f.war.convoys.find((o) => o.engines === 1)!; ram.at = ram.stopAt! - 6;
    if (g.f.war.front) g.f.war.front.food = { ...g.f.war.front.food, [id]: 0 }; /* Starved by now. */ expect(g.until(() => n().engines === 1, 20_000)).toBe(true); expect(m.f.whyInside(f.plan, f.war, id)).toBe('men');
  }, 120_000);
});
