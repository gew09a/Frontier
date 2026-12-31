import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { EnemyEntity, PlayerEntity } from '../src/sim/entities.ts';
import type { World } from '../src/sim/world.ts';
import type { Zone } from '../src/sim/zone.ts';
import type { NodeId, SquadId, Stretch } from '@frontier/shared/frontline';

/** The old line and the ground behind it as somebody sees them who stands there: with FRONT off, whatever the server is started with; where the front moves there is no such line. The world has to be named before the first module of the game is loaded. */
vi.hoisted(() => { process.env.WORLD = 'frontline'; process.env.FRONT = '0'; });
const load = async () => ({ s: await import('@frontier/shared'), f: await import('@frontier/shared/frontline'), land: await import('../src/world/land.ts'), world: await import('../src/sim/world.ts'), tele: await import('../src/sim/teleport.ts'), part: await import('../src/world/frontline/line/part.ts'), traffic: await import('../src/world/frontline/line/traffic.ts'), ours: await import('../src/world/frontline/line/ours.ts'), state: await import('../src/world/frontline/war/state.ts'), run: await import('../src/world/frontline/war/run.ts'), coming: await import('../src/world/frontline/line/coming.ts'), death: await import('../src/sim/combat/death.ts') });
let m: Awaited<ReturnType<typeof load>>;
beforeAll(async () => { m = await load(); m.land.installRealLand(); }, 120_000);

function game() {
  const world: World = m.world.createWorld([m.s.CONTINENT], 3, 0, { start: 'continent' }), zone: Zone = world.startZone, p: PlayerEntity = m.world.spawnPlayer(zone, 'Orla', 'warrior'); p.god = true; let now = 0;
  const f = m.state.warIn(zone)!, g = {
    zone, p, f,
    step(ms: number, each: () => void = () => {}) { for (let t = 0; t < ms; t += 50) { p.lastInputAt = now; each(); m.world.tickWorld(world, now += 50); for (const q of zone.faults.splice(0)) throw new Error(q.what, { cause: q.err }); } },
    to(x: number, z: number) { m.tele.teleportPlayer(zone, p, x, z); },
    kill(e: EnemyEntity) { e.credit.add(p.id); m.death.die(zone, e, p.id); },
    men: (st: Stretch, squad?: SquadId): EnemyEntity[] => [...zone.enemies.values()].filter((e) => { const q = e.state === 'dead' ? null : m.part.lineSpawn(e.slot?.spawn); return q !== null && q.line === st.id && (!squad || q.squad === squad); }),
    look: (st: Stretch) => m.f.viewAt(f.war.line!, st, f.war.now)?.look,
  };
  return g;
}
const first = (g: ReturnType<typeof game>): Stretch => m.f.bordersOf(g.f.plan).find((b) => g.f.war.line!.fronts[b.id] && b.stretches.some((s) => s.road))!.stretches.find((s) => s.road)!;

describe('the line, where somebody stands before it', () => {
  it('is manned, comes out when its guard is down, is open when those are down too, and can be burnt', () => {
    const g = game(), st = first(g), w = m.f.worksOf(st, g.f.war.line!.fronts[st.border]!.held), out = { x: Math.sin(w.gate.yaw), z: Math.cos(w.gate.yaw) };
    expect(g.zone.enemies.size).toBeLessThan(400); g.to(w.gate.x + out.x * 80, w.gate.z + out.z * 80); g.step(4000);
    expect(g.men(st).length).toBe(w.posts.filter((q) => q.squad !== 'dig').length); expect(g.men(st, 'wall').every((e) => e.perch !== undefined)).toBe(true);
    for (const e of g.men(st, 'gate')) g.kill(e); g.step(1500); expect(g.look(st)).toBe('sally');
    g.step(17_000); const back = g.men(st, 'back'); expect(back.length).toBe(m.f.SQUADS.back.length); for (const e of back) expect((e.move.x - w.gate.x) * out.x + (e.move.z - w.gate.z) * out.z, 'before the gate').toBeGreaterThan(0);
    for (const e of back) g.kill(e); g.step(1500); expect(g.look(st)).toBe('open'); expect(g.men(st, 'wall')).toEqual([]);
    // What is left of it burns, for whoever takes the time.
    const thing = [...g.zone.npcs.values()].find((e) => e.name === 'Vhar Barricade')!; expect(thing).toBeDefined(); expect(m.part.lineOfTheShore.finish!(g.zone, g.p, thing)).toBe(true); g.step(1200); expect(g.look(st)).toBe('burnt');
    // Gone from there for as long as it takes, and it stands as before.
    g.to(g.f.plan.portal.x, g.f.plan.portal.z); g.step(1000); g.f.war = { ...g.f.war, now: g.f.war.now + m.f.LINE.burnt + 1000 }; g.step(2000); expect(g.look(st)).toBe('whole');
    g.to(w.gate.x + out.x * 80, w.gate.z + out.z * 80); g.step(30_000); expect(g.men(st).length).toBe(w.posts.filter((q) => q.squad !== 'dig').length);
  }, 120_000);
  it('opens for a column of their own and shuts behind it', () => {
    const g = game(), st = first(g), gate = st.points[st.gate]!; g.to(gate.x + 60, gate.z); g.step(3000); expect(g.look(st)).toBe('whole');
    let there = true; m.coming.COMING.push(() => (there ? [gate] : [])); g.step(1500);
    const said = (): boolean => { const l = [...g.p.outbox].reverse().find((q) => q.t === 'line'); return l?.t === 'line' && (l.list.find((q) => q.id === st.border)?.open?.some(([n, how]) => n === st.n && how === 'sally') ?? false); }, shut = (): number => g.zone.collision.query(gate.x, gate.z, 1).filter((c) => (c.tag === 'field_stakes' || c.tag === 'field_barricade') && Math.hypot(c.x - gate.x, c.z - gate.z) < 2.6).length;
    expect(said()).toBe(true); expect(shut()).toBe(0); there = false; g.step(12_000); expect(said()).toBe(false); expect(shut()).toBeGreaterThan(0);
  });
});

describe('ground that is theirs, and ground that is ours', () => {
  it('has their people about, as numbers until somebody is near, and nobody sent after whoever fights there', () => {
    const g = game(), id = g.f.plan.nodes.find((n) => n.ring === 2 && !m.f.outside(g.f.plan, m.f.phasesOf(g.f.war))(n.id))!.id, round = m.f.roundsOf(g.f.plan, id).find((r) => r.id.endsWith('/patrol0'))!;
    g.step(500); expect([...g.zone.enemies.values()].some((e) => e.slot && 'party' in e.slot.spawn)).toBe(false);
    g.to(round.path[1]!.x, round.path[1]!.z); expect(m.f.cutOff(g.f.plan, g.f.war, g.p.move.x, g.p.move.z)).toBe(true); g.step(3000); expect(m.traffic.partiesNear(g.f, round.path[1]!.x, round.path[1]!.z, 700).length).toBeGreaterThan(3);
// Nobody is sent after whoever fights there: only those who are there anyway.
    const before = [...g.zone.enemies.keys()].length; g.step(60_000, () => { g.p.lastCombatAt = g.zone.now; }); expect([...g.zone.enemies.values()].some((e) => e.slot && 'party' in e.slot.spawn && String((e.slot.spawn as { party?: string }).party).startsWith('hunt:'))).toBe(false); expect(before).toBeGreaterThan(0);
  }, 120_000);
  it('is left by all of them when the place is ours, and our own people are about instead', () => {
    const g = game(), id: NodeId = g.f.plan.nodes.find((n) => n.ring === 1)!.id, r = m.f.roundsOf(g.f.plan, id).find((q) => q.kind === 'gang')!, at = r.path[0]!; g.to(at.x + 40, at.z); g.step(6000);
    const theirs = (): number => m.traffic.partiesNear(g.f, at.x, at.z, 2000).filter((p) => p.id.startsWith(`${id}/`)).length; expect(theirs()).toBeGreaterThan(0);
    m.run.act(g.f, { t: 'phase', node: id, to: 'front' }); g.step(4000); expect(theirs()).toBe(0); expect(m.f.whose(g.f.plan, g.f.war, at.x, at.z)).toBe('ours'); expect(m.ours.ourPartiesNear(g.f, at.x, at.z, 30).some((p) => p.flesh)).toBe(true);
  }, 120_000);
});
