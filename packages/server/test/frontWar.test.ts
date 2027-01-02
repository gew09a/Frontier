import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { EnemyEntity, NpcEntity, PlayerEntity } from '../src/sim/entities.ts';
import type { World } from '../src/sim/world.ts';
import type { Zone } from '../src/sim/zone.ts';
import type { FrontWar } from '../src/world/frontline/war/state.ts';

/** The war with flesh on it, on the real Far Shore. The world has to be named before the first module of the game is loaded. */
vi.hoisted(() => { process.env.WORLD = 'frontline'; });
const load = async () => ({
  s: await import('@frontier/shared'), f: await import('@frontier/shared/frontline'), land: await import('../src/world/land.ts'), world: await import('../src/sim/world.ts'), tele: await import('../src/sim/teleport.ts'), death: await import('../src/sim/combat/death.ts'),
  inter: await import('../src/world/interact.ts'), st: await import('../src/world/frontline/war/state.ts'), run: await import('../src/world/frontline/war/run.ts'), hands: await import('../src/world/frontline/war/hands.ts'), people: await import('../src/world/frontline/war/people.ts'), dev: await import('../src/dev/frontCommands.ts'),
});
let m: Awaited<ReturnType<typeof load>>;
beforeAll(async () => { m = await load(); m.land.installRealLand(); }, 120_000);

interface Game {
  world: World; zone: Zone; f: FrontWar; p: PlayerEntity;
  step(ms: number): void; until(ok: () => boolean, ms: number): boolean; to(x: number, z: number): void; alive(): EnemyEntity[]; slay(e: EnemyEntity): void; thing(job: string, node: string): NpcEntity | undefined;
}
function game(): Game {
  const world = m.world.createWorld([m.s.CONTINENT], 3, 0, { start: 'continent' }), zone = world.startZone, f = m.st.warIn(zone)!, p = m.world.spawnPlayer(zone, 'Orla', 'warrior');
  p.god = true;
  let now = 0;
  const g: Game = {
    world, zone, f, p,
    step(ms: number) { for (let t = 0; t < ms; t += 50) { p.lastInputAt = now; m.world.tickWorld(world, now += 50); for (const q of zone.faults.splice(0)) throw new Error(q.what, { cause: q.err }); } },
    until(ok: () => boolean, ms: number) { for (let t = 0; t < ms; t += 250) { if (ok()) return true; g.step(250); } return ok(); },
    to(x: number, z: number) { m.tele.teleportPlayer(zone, p, x, z); },
    alive: () => [...zone.enemies.values()].filter((e) => e.state !== 'dead'),
    slay(e) { e.credit.add(p.id); m.death.die(zone, e, p.id); },
    thing: (job: string, node: string) => [...zone.npcs.values()].find((e) => { const r = m.st.roleOf(e); return r?.job === job && r.node === node; }),
  };
  return g;
}

describe('node 1, with flesh on it', () => {
  it('falls camp by camp, its captain comes out, a banner is planted, waves come up the roads, and wagons roll', () => {
    const g = game(), { f } = g, d = m.f.nodeOf(f.plan, 'shore.1'), n = () => f.war.nodes['shore.1'], camp = d.camps[0]!;
    g.to(camp.x + 30, camp.z);
    const men = (i: number) => g.alive().filter((e) => m.people.frontSpawn(e.slot?.spawn)?.front === 'shore.1' && m.people.frontSpawn(e.slot?.spawn)?.camp_ === i);
    expect(g.until(() => men(0).length === n().camps[0]!.men, 20_000)).toBe(true);
    for (const e of men(0)) g.slay(e);
    expect(n().camps[0]!.men).toBe(0); g.step(2000); expect(men(0)).toEqual([]);
    g.to(d.camps[1]!.x, d.camps[1]!.z + 25); expect(g.until(() => men(1).length > 0, 20_000)).toBe(true);
    g.until(() => { for (const e of men(1)) g.slay(e); return n().camps[1]!.men === 0; }, 60_000);
    // Quarter by quarter: whoever holds the last one is a fight of his own, and as long as he stands it does not break.
    for (const [i, q] of m.f.quartersOf(d).entries()) {
      g.to(q.x + 6, q.z); const within = () => g.alive().filter((e) => m.people.frontSpawn(e.slot?.spawn)?.quarter === i && m.people.frontSpawn(e.slot?.spawn)?.front === 'shore.1'); expect(g.until(() => within().length >= Math.floor(n().quarters[i]!.men * 0.9), 20_000), `${q.name}: ${within().length} of ${n().quarters[i]!.men}`).toBe(true);
      const chief = within().filter((e) => m.people.frontSpawn(e.slot?.spawn)!.officer); expect(chief).toHaveLength(q.officer ? 1 : 0); expect(n().captain).toBe('hidden');
      /* One or the other comes later, from the far end of the place. */ g.until(() => { for (const e of within()) if (!chief.includes(e)) g.slay(e); return n().quarters[i]!.men <= chief.length; }, 60_000); if (chief.length) { expect(n().quarters[i]!.men).toBe(1); g.slay(chief[0]!); } expect(n().quarters[i]!.men).toBe(0);
    }
    expect(n().captain).toBe('out');
    g.to(d.captain.x + 12, d.captain.z); const captain = () => g.alive().find((e) => m.people.frontSpawn(e.slot?.spawn)?.captain);
    expect(g.until(() => captain() !== undefined, 20_000)).toBe(true); expect(captain()!.name).toBe('Captain Orsk'); g.slay(captain()!);
    expect(n().phase).toBe('contested');
    g.to(d.banner.x + 1.4, d.banner.z); g.step(1500); expect(g.until(() => g.thing('banner', 'shore.1') !== undefined, 5000)).toBe(true);
    m.inter.interact(g.zone, g.p, g.thing('banner', 'shore.1')!.id, g.zone.now); expect(g.p.casting?.def.id).toBe('use_front_banner');
    expect(g.until(() => n().contest?.planted === true, 8000)).toBe(true);
    expect(g.until(() => f.foes.size >= 2, 30_000), `${f.foes.size} foes, ${JSON.stringify(n())}`).toBe(true);
    expect(g.until(() => [...f.soldiers.values()].filter((s) => s.node === 'shore.1').length === n().garrison, 5000), `${n().garrison} by the rules, ${[...f.soldiers.values()].map((s) => `${s.node} ${Math.round(s.post.x)},${Math.round(s.post.z)}`).join(' ')}, posts ${f.sites.get('shore.1')!.layout!.posts.length}, wire ${JSON.stringify(f.sites.get('shore.1')!.wire)}, now ${JSON.stringify(n().contest)}`).toBe(true);
    // They walk here by themselves; whoever stands at the banner fells them.
    let felled = 0;
    expect(g.until(() => { for (const e of g.alive()) if (f.foes.has(e.id) && Math.hypot(e.move.x - d.banner.x, e.move.z - d.banner.z) < 12) { g.slay(e); felled++; } return n().phase === 'staging'; }, 700_000)).toBe(true);
    expect(felled).toBeGreaterThan(3);
    const home = f.plan.nodes[0]!; g.to(home.yard.x + 6, home.yard.z); expect(n().loading!.ms).toBe(m.f.WAR.loading.ms.post);
    // Nobody has to wait for the last crate here.
    n().loading!.done = 0.95; expect(g.until(() => f.war.convoys.some((c) => c.kind === 'pioneers'), 90_000)).toBe(true);
    const c = () => f.war.convoys.find((o) => o.kind === 'pioneers')!, wagon = () => { const id = f.carts.get(c().id)?.wagons[0]; return id === undefined ? undefined : g.zone.npcs.get(id); };
    expect(g.until(() => wagon() !== undefined, 10_000)).toBe(true);
    const from = { x: wagon()!.move.x, z: wagon()!.move.z }; g.step(15_000);
    const went = Math.hypot(wagon()!.move.x - from.x, wagon()!.move.z - from.z), at = m.f.whereIs(f.plan, c());
    expect(went).toBeGreaterThan(22); expect(went).toBeLessThan(45); expect(Math.hypot(wagon()!.move.x - at.x, wagon()!.move.z - at.z)).toBeLessThan(6); expect(wagon()!.spd).toBeGreaterThan(1);
    // A raid: they come out, and it stands.
    m.run.act(f, { t: 'raid', convoy: c().id }); /* Not on ground of ours: they wait further on. */ expect(g.until(() => { const q = m.f.whereIs(f.plan, c()); g.to(q.x + 5, q.z); return c().ambush?.out === true; }, 400_000)).toBe(true); g.step(1500);
    expect([...f.foes.values()].filter((r) => r.t === 'raid')).toHaveLength(m.f.WAR.ambush.men[0]); expect(wagon()!.spd).toBe(0);
    for (const [id, r] of [...f.foes]) if (r.t === 'raid') g.slay(g.zone.enemies.get(id)!);
    g.step(3000); expect(wagon()!.spd).toBeGreaterThan(1);
    // Whoever walks with them is talked to, and nobody talks to an empty road.
    const said = () => f.carts.get(c().id)!.talk!.n, had = said(); for (let i = 0; i < 36; i++) { g.to(wagon()!.move.x + 4, wagon()!.move.z + 2); g.step(1000); } expect(said() - had).toBeGreaterThan(0); expect(said() - had).toBeLessThan(4);
    g.to(wagon()!.move.x + 60, wagon()!.move.z); const then = said(); g.step(25_000); expect(said()).toBe(then);
  }, 240_000);

  it('is held by people in the colours of their own land, and more of them the graver it is; whoever was sent from the next one wears that one\'s', () => {
    const g = game(), { f } = g, first = f.plan.lands[0]!, /* Out of the land ahead, whether it is on the map yet or not (people.ts). */ next = f.plan.lands[1]?.id ?? 'beyond', at = first.nodes[1]!, d = first.nodes[3]!, kits = (at: string): [string, string][] => g.alive().filter((e) => e.def.id.startsWith('front:') && m.people.frontSpawn(e.slot?.spawn)?.front === at && !m.people.frontSpawn(e.slot?.spawn)!.officer).map((e) => [e.def.id, e.wire.gear?.kit ?? '-']);
    g.to(at.camps[0]!.x + 20, at.camps[0]!.z); g.step(3000); expect(kits(at.id).length).toBeGreaterThan(3); for (const [who, kit] of kits(at.id)) expect(kit, who).toBe(`${first.id}/0`);
    m.dev.runFrontCommand(g.world, g.p, { k: 'war', do: 'alert', n: 100, id: d.id }); m.dev.runFrontCommand(g.world, g.p, { k: 'node', do: 'wake', n: 3, id: d.id }); g.to(d.banner.x + 6, d.banner.z); g.step(6000);
    const after = kits(d.id); expect(after.length).toBeGreaterThan(5); for (const [who, kit] of after) expect(kit, who).toBe(`${who === 'front:shield' ? next : first.id}/2`); expect(after.map(([who]) => who)).toContain('front:shield');
  }, 120_000);

  it('at peace has wolves and thieves where the camps were, and no soldier of theirs', () => {
    const g = game(), { f } = g, d = m.f.nodeOf(f.plan, 'shore.1');
    m.dev.runFrontCommand(g.world, g.p, { k: 'node', do: 'phase', to: 'front', id: 'shore.1' }); m.dev.runFrontCommand(g.world, g.p, { k: 'node', do: 'phase', to: 'front', id: 'shore.2' }); m.dev.runFrontCommand(g.world, g.p, { k: 'node', do: 'phase', to: 'pacified', id: 'shore.0' });
    f.war.nodes['shore.1'].phase = 'pacified'; f.war.nodes['shore.1'].calmSince = -1e9;
    for (const id of ['shore.3', 'shore.4', 'shore.5'] as const) m.run.act(f, { t: 'phase', node: id, to: 'front' });
    g.to(d.camps[0]!.x + 20, d.camps[0]!.z); g.step(8000);
    const about = g.alive().filter((e) => Math.hypot(e.move.x - d.x, e.move.z - d.z) < d.r + 30);
    expect(f.war.nodes['shore.1'].phase).toBe('pacified'); expect(about.length).toBeGreaterThan(3); expect(about.filter((e) => e.def.id.startsWith('front:'))).toEqual([]);
    const was = f.war.lands.shore!.alert; g.slay(about[0]!); expect(f.war.lands.shore!.alert).toBe(was);
  }, 120_000);

  it('is fought over again as soon as the first of a warband stands before the banner', () => {
    const g = game(), { f } = g, d = m.f.nodeOf(f.plan, 'shore.1');
    m.run.act(f, { t: 'phase', node: 'shore.1', to: 'front' }); g.to(d.banner.x + 2, d.banner.z); g.step(4000);
    m.run.act(f, { t: 'attack', to: 'shore.1', men: 5 });
    // Almost there.
    const c = f.war.convoys.find((o) => o.hostile)!; c.at = c.length - 60;
    expect(g.until(() => f.war.nodes['shore.1'].contest?.why === 'keeping', 60_000)).toBe(true);
    // Whoever falls for it wakes up down our road and runs back.
    const up = m.hands.wakeAt(g.zone, d.banner.x, d.banner.z)!, far = Math.hypot(up.x - d.x, up.z - d.z); expect(far).toBeGreaterThan(d.r); expect(far).toBeLessThan(d.r + 60);
    expect(f.war.convoys.filter((o) => o.hostile)).toEqual([]); g.step(1500);
    const men = [...f.foes.values()].filter((r) => r.t === 'banner').length; expect(men).toBeGreaterThan(2); expect(men).toBeLessThanOrEqual(5);
    expect(g.until(() => { for (const e of g.alive()) if (f.foes.has(e.id)) g.slay(e); return f.war.nodes['shore.1'].phase === 'front'; }, 60_000)).toBe(true);
    // Nothing of ours has gone meanwhile.
    expect(f.sites.get('shore.1')!.layout!.structures.some((q) => q.kind === 'tent')).toBe(true);
  }, 120_000);

  it('goes on in the next land: by a word of whoever tries it out one stands before it, and what is far away is nobody\'s work', () => {
    const g = game(), { f } = g, [first, second] = f.plan.lands as [(typeof f.plan.lands)[number], (typeof f.plan.lands)[number] | undefined];
    // Only one land is open: there is no next one yet.
    if (!second) { expect(f.plan.lands.every((l) => l.gates.length === 0)).toBe(true); return; } const at = second.nodes[0]!;
    expect(m.dev.runFrontCommand(g.world, g.p, { k: 'war', do: 'before', id: at.id }).ok).toBe(true); g.step(3000);
    for (const n of first.nodes) expect(m.f.isOurs(f.war.nodes[n.id]), n.name).toBe(true);
    expect(f.war.lands[first.id]!.mode).toBe('war'); expect(f.war.lands[second.id]!.mode).toBe('war');
    // Nobody is there yet: nothing has been put up. Then somebody comes, and there it stands, with its people.
    expect(f.sites.get(at.id)!.layout).toBeNull(); g.to(at.camps[0]!.x + 40, at.camps[0]!.z); g.step(3000);
    expect(f.sites.get(at.id)!.layout).not.toBeNull(); expect(g.alive().filter((e) => m.people.frontSpawn(e.slot?.spawn)?.front === at.id).length).toBeGreaterThan(3);
    const list = m.dev.runFrontCommand(g.world, g.p, { k: 'node', do: 'list' }); expect(list.text).toContain(second.name); expect(m.dev.runFrontCommand(g.world, g.p, { k: 'node', do: 'list', id: first.id }).text).toContain(first.nodes[3]!.name);
  }, 120_000);
});
