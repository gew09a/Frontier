import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { EnemyEntity, PlayerEntity } from '../src/sim/entities.ts';
import type { World } from '../src/sim/world.ts';
import type { Zone } from '../src/sim/zone.ts';
import type { OutpostDef, OutpostId } from '@frontier/shared/frontline';

/** A camp of theirs under attack (outposts/defend.ts). World and front have to be named before the first module of the game is loaded. */
vi.hoisted(() => { process.env.WORLD = 'frontline'; process.env.FRONT = '1'; });
const load = async () => ({ s: await import('@frontier/shared'), f: await import('@frontier/shared/frontline'), land: await import('../src/world/land.ts'), world: await import('../src/sim/world.ts'), tele: await import('../src/sim/teleport.ts'), state: await import('../src/world/frontline/war/state.ts'), death: await import('../src/sim/combat/death.ts'), threat: await import('../src/sim/combat/threat.ts'), rules: await import('../src/sim/combat/rules.ts'), o: await import('../src/world/frontline/outposts/state.ts'), d: await import('../src/world/frontline/outposts/defend.ts') });
let m: Awaited<ReturnType<typeof load>>;
beforeAll(async () => { m = await load(); m.land.installRealLand(); }, 120_000);

function game() {
  const world: World = m.world.createWorld([m.s.CONTINENT], 3, 0, { start: 'continent' }), zone: Zone = world.startZone, p: PlayerEntity = m.world.spawnPlayer(zone, 'Orla', 'ranger'); p.god = true; let now = 0; const f = m.state.warIn(zone)!, o = m.o.frontIn(zone)!, said: string[] = [];
  const g = {
    zone, p, f, o, said, step(ms: number) { for (let t = 0; t < ms; t += 50) { p.lastInputAt = now; m.world.tickWorld(world, now += 50); p.outbox.length = 0; for (const q of zone.events.splice(0)) if (q.ev.e === 'say') said.push(q.ev.text); for (const q of zone.faults.splice(0)) throw new Error(q.what, { cause: q.err }); } },
    /** So far from its fire, on the side of the portal. */ before(d: OutpostDef, r: number) { const h = f.plan.portal, a = Math.atan2(h.x - d.x, h.z - d.z); m.tele.teleportPlayer(zone, p, d.x + Math.sin(a) * r, d.z + Math.cos(a) * r); },
    war: (id: OutpostId) => f.war.front!.posts[id]!, men: (id: OutpostId): EnemyEntity[] => [...zone.enemies.values()].filter((e) => e.state !== 'dead' && m.o.outpostSpawn(e.slot?.spawn)?.outpost === id), kill(e: EnemyEntity) { e.credit.add(p.id); m.death.die(zone, e, p.id); },
    /** One of their camps in the ring, grown so far, with so many. */ camp(stage: number, men: number): OutpostDef { const d = m.o.postNear(f, f.plan.portal.x, f.plan.portal.z, (id) => { const w = f.war.front!.posts[id]!; return w.by === 'theirs' && w.camp !== undefined && w.men >= 3; })!; Object.assign(g.war(d.id), { built: stage, men }); g.before(d, 75); g.step(6000); expect(g.men(d.id).length).toBe(men); return d; },
  }; return g;
}
const busy = (e: EnemyEntity): boolean => e.threat.entries.size > 0, chief = (e: EnemyEntity): boolean => m.o.outpostSpawn(e.slot?.spawn)?.chief === true;

describe('a camp of theirs that is attacked', () => {
  it('with tents only: one is hit, he shouts, and within a few seconds all of them come', () => {
    const g = game(); g.step(1000); const d = g.camp(2, 9), all = g.men(d.id); expect(all.some(busy)).toBe(false); g.before(d, 27); m.threat.addThreatTo(g.zone, all[0]!, g.p.id, 5); g.step(5500);
    expect(g.men(d.id).filter((e) => !busy(e)).length).toBe(0); expect(g.men(d.id).filter((e) => e.stand).map(chief)).toEqual([true]); expect(g.said.join(' ')).toMatch(/arms|weapons|attack/); expect(Math.min(...g.men(d.id).map((e) => Math.hypot(e.move.x - g.p.move.x, e.move.z - g.p.move.z)))).toBeLessThan(4);
    // He is gone: they do not run after him for ever, and sit down again.
    g.before(d, 190); g.step(25_000); for (const e of g.men(d.id)) { expect(busy(e)).toBe(false); expect(Math.hypot(e.move.x - d.x, e.move.z - d.z)).toBeLessThan(40); }
  }, 120_000);
  it('a small node is still taken man by man: whoever sits at the fire does not hear it', () => {
    const g = game(); g.step(1000); const d = m.o.postNear(g.f, g.f.plan.portal.x, g.f.plan.portal.z, (id) => { const w = g.war(id); return w.by === 'theirs' && w.camp === undefined && w.men >= 3 && w.built < 2; })!; g.before(d, 75); g.step(6000); const all = g.men(d.id), one = all.find((e) => m.o.outpostSpawn(e.slot?.spawn)!.man === 2)!; m.threat.addThreatTo(g.zone, one, g.p.id, 5); g.step(4000); expect(g.men(d.id).filter(busy).length).toBe(1);
  }, 120_000);
  it('behind earthworks: about half of them come out, the others man the works and the lookouts, and nobody sits on; with half of those outside down the rest falls back', () => {
    const g = game(); g.step(1000); const d = g.camp(3, 14); g.before(d, 29); m.threat.addThreatTo(g.zone, g.men(d.id)[0]!, g.p.id, 5); g.step(6000);
    const all = g.men(d.id), out = all.filter((e) => !e.stand), held = all.filter((e) => e.stand); expect(all.filter((e) => !busy(e)).length).toBe(0); expect(out.length).toBeGreaterThanOrEqual(4); expect(out.length).toBeLessThanOrEqual(8); expect(held.length).toBeGreaterThanOrEqual(5);
    g.step(4000); for (const e of g.men(d.id).filter((q) => q.stand)) expect(Math.hypot(e.move.x - e.stand!.x, e.move.z - e.stand!.z), `${e.def.id} keeps to his place`).toBeLessThan(e.stand!.r + 3); expect(g.men(d.id).some((e) => e.perch !== undefined && e.def.preferredRange > 6)).toBe(true);
    for (const e of g.men(d.id).filter((q) => !q.stand).slice(0, Math.ceil(out.length / 2))) g.kill(e); g.step(1000); expect(g.men(d.id).every((e) => e.stand)).toBe(true); expect(g.men(d.id).length).toBeGreaterThan(5);
  }, 120_000);
  it('a fort: whoever is up there sees one from afar, the gate is shut, a squad comes out at whoever stands off, and the gate stays open behind it until it is over', () => {
    const g = game(); g.step(1000); const d = g.camp(4, 18), wire = () => g.o.wires.get(d.id)!, gate = m.f.yardOf(g.f.plan, d, 'theirs').items.find((q) => q.it.kind === 'field_gate')!.it, free = (): boolean => { const q = m.s.resolveCollisions(g.zone.collision, gate.x, gate.z, 0.4); return Math.hypot(q.x - gate.x, q.z - gate.z) < 0.1; };
    expect(wire().shut).toBe(true); expect(free()).toBe(false); expect(g.men(d.id).some(busy)).toBe(false); g.before(d, 37); g.step(4500); expect(g.men(d.id).filter(busy).length).toBeGreaterThan(14); expect(g.men(d.id).every((e) => e.stand)).toBe(true);
    g.step(9000); expect(m.d.fightAt(g.o.camps.get(d.id)!)).toMatchObject({ open: true }); expect(wire().shut).toBeUndefined(); expect(free()).toBe(true); expect(g.men(d.id).filter((e) => !e.stand).length).toBeGreaterThanOrEqual(3); expect(g.men(d.id).filter((e) => e.stand).length).toBeGreaterThanOrEqual(6);
    let near = Infinity; for (let i = 0; i < 40; i++) { g.step(1000); for (const e of g.men(d.id)) if (!e.stand) near = Math.min(near, Math.hypot(e.move.x - g.p.move.x, e.move.z - g.p.move.z)); } expect(near).toBeLessThan(5);
    g.before(d, 200); g.step(25_000); expect(m.d.fightAt(g.o.camps.get(d.id)!)).toBeUndefined(); expect(wire().shut).toBe(true); for (const e of g.men(d.id)) { expect(e.stand).toBeUndefined(); expect(e.perch).toBeUndefined(); expect(busy(e)).toBe(false); }
  }, 180_000);
  it('a fort can be entered by its gate once that is open, wherever it lies', () => {
    const g = game(), net = m.f.outpostNet(g.f.plan), world = (c: readonly unknown[]) => ({ query: () => c, height: () => 0, bounds: { minX: -1e5, maxX: 1e5, minZ: -1e5, maxZ: 1e5 } }) as unknown as Parameters<typeof m.s.resolveCollisions>[0]; let n = 0;
    for (const i of net.keys) { const d = net.sites[i]!.post!, y = m.f.yardOf(g.f.plan, d, 'theirs'), v = { side: 'theirs' as const, level: 16, gone: false }, stands = m.f.standsAt(y, v), gate = stands.find((t) => t.kind === 'field_gate'); if (!gate) continue; n++; const w = world(m.f.builtOf(stands).colliders); for (let a = -2; a <= 5; a += 0.5) { const x = gate.x - Math.sin(gate.yaw) * a, z = gate.z - Math.cos(gate.yaw) * a, q = m.s.resolveCollisions(w, x, z, 0.5); expect(Math.hypot(q.x - x, q.z - z), `${d.id}, ${a} m inside`).toBeLessThan(0.4); } expect(m.f.standsAt(y, { ...v, shut: true }).length).toBeGreaterThan(stands.length); }
    expect(n).toBeGreaterThan(60);
  }, 120_000);
  it('has one who commands it, as tough as the group it is made for, who stays inside until hardly anybody is left; once he has fallen it has none until men come from a town', () => {
    const g = game(); g.step(1000); const d = g.camp(2, 9), lead = (): EnemyEntity[] => g.men(d.id).filter(chief), he = lead()[0]!, man = g.men(d.id).find((e) => !chief(e) && e.def.rank === 'normal')!; expect(lead().length).toBe(1); expect(he.stats.maxHp).toBeGreaterThan(man.stats.maxHp * 3);
    g.before(d, 27); m.threat.addThreatTo(g.zone, man, g.p.id, 5); g.step(5000); expect(he.stand).toBeDefined(); for (const e of g.men(d.id).filter((q) => !chief(q)).slice(0, 6)) g.kill(e); g.step(1500); expect(he.stand).toBeUndefined(); expect(he.ai.state).not.toBe('stand');
    g.kill(he); g.step(3000); expect(g.war(d.id).fallen).toBe(true); expect(lead().length).toBe(0); g.before(d, 200); g.step(9000); const town = g.f.plan.nodes.find((n) => n.ring === 1)!.id, band = (home: string) => ({ id: 900, side: 'theirs' as const, job: 'man' as const, load: 0, men: 3, came: 3, home, from: m.f.outpostNet(g.f.plan).sites[m.f.outpostNet(g.f.plan).near[m.f.siteNo(m.f.outpostNet(g.f.plan), d.id)]![0]!]!.id, via: [d.id], at: 1e5 });
    g.f.war.front!.bands.push(band(town) as never); g.step(5000); expect(g.war(d.id).fallen).toBeUndefined(); expect(lead().length).toBe(1);
  }, 120_000);
  it('a small node has nobody who commands', () => { const g = game(); g.step(1000); const d = m.o.postNear(g.f, g.f.plan.portal.x, g.f.plan.portal.z, (id) => { const w = g.war(id); return w.by === 'theirs' && w.camp === undefined && w.men >= 3; })!; g.before(d, 60); g.step(6000); expect(g.men(d.id).length).toBeGreaterThan(2); expect(g.men(d.id).some(chief)).toBe(false); }, 120_000);
  it('over a fence one sees whoever stands on a tower, and not who stands behind it', () => {
    const world = { query: () => [{ k: 'box', x: 0, z: 5, hx: 3, hz: 0.4, yaw: 0, h: 2.6 }], height: () => 0 } as unknown as Parameters<typeof m.s.hiddenFromAbove>[0];
    expect(m.s.hiddenFromAbove(world, 0, 0, 0, 0, 0, 9)).toBe(true); expect(m.s.hiddenFromAbove(world, 0, 0, 0, 0, 6.5, 9)).toBe(false);
  });
});
