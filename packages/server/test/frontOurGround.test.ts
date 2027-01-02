import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { TaleDef } from '@frontier/shared';
import type { OutpostId, WallWorks } from '@frontier/shared/frontline';
import type { CellLife } from '../src/sim/regions.ts';
import type { PlayerEntity } from '../src/sim/entities.ts';
import type { World } from '../src/sim/world.ts';
import type { Zone } from '../src/sim/zone.ts';

/** The owner, 2 January: "No Vhar behind our picket lines", "All Vhar activity has to be on the OTHER side of the front line". The rule stands in shared frontline/haunts/theirs.ts; here everybody is asked who can put somebody into the country. */
vi.hoisted(() => { process.env.WORLD = 'frontline'; process.env.FRONT = '1'; });
const load = async () => ({ s: await import('@frontier/shared'), f: await import('@frontier/shared/frontline'), land: await import('../src/world/land.ts'), world: await import('../src/sim/world.ts'), tele: await import('../src/sim/teleport.ts'), state: await import('../src/world/frontline/war/state.ts'), run: await import('../src/world/frontline/war/run.ts'), o: await import('../src/world/frontline/outposts/state.ts'), tales: await import('../src/world/vale/tales.ts') });
let m: Awaited<ReturnType<typeof load>>;
beforeAll(async () => { m = await load(); m.land.installRealLand(); }, 120_000);
interface P { x: number; z: number }
const off = (a: P, b: P): number => Math.hypot(a.x - b.x, a.z - b.z);

function game() {
  m.f.tellGone([]); const world: World = m.world.createWorld([m.s.CONTINENT], 3, 0, { start: 'continent' }), zone: Zone = world.startZone, p: PlayerEntity = m.world.spawnPlayer(zone, 'Orla', 'warrior'); p.god = true; p.own = { ...p.own, unnoticed: true } as PlayerEntity['own']; let now = 0; const f = m.state.warIn(zone)!, notices: string[] = [];
  const g = {
    zone, p, f, notices, net: m.f.outpostNet(f.plan), front: () => m.f.frontOf(f.plan, f.war)!,
    step(ms: number) { for (let t = 0; t < ms; t += 50) { p.lastInputAt = now; m.world.tickWorld(world, now += 50); for (const q of p.outbox.splice(0)) if (q.t === 'notice') notices.push(q.text); for (const q of zone.faults.splice(0)) throw new Error(q.what, { cause: q.err }); } },
    to(x: number, z: number) { m.tele.teleportPlayer(zone, p, x, z); },
    give(id: OutpostId) { m.run.act(f, { t: 'front', d: { t: 'give', id, by: 'ours', men: 8, built: 3 } }); },
    walls: (): WallWorks[] => Object.keys(f.war.front!.line ?? {}).flatMap((id) => m.f.wallWorks(m.f.outpostNet(f.plan), (q) => m.f.siteNo(m.f.outpostNet(f.plan), q), id) ?? []),
    /** Everybody whom any source of life would put there, cell by cell, and every cage and tent of theirs. */
    lives(x0: number, x1: number, z0: number, z1: number): { key: string; who: string; x: number; z: number }[] {
      const out: { key: string; who: string; x: number; z: number }[] = [], C = m.s.CELL_M;
      for (const q of zone.life!.sources) if (!q.below) for (let cx = Math.floor(x0 / C); cx <= Math.floor(x1 / C); cx++) for (let cz = Math.floor(z0 / C); cz <= Math.floor(z1 / C); cz++) { const l: CellLife | null = q.cell(cx, cz, zone); for (const e of l?.spawns ?? []) if (m.f.isVhar(e.enemy)) out.push({ key: `${q.id}/${e.key}`, who: e.enemy, x: e.x, z: e.z }); }
      return out;
    },
  };
  return g;
}
type Game = ReturnType<typeof game>;
/** Nobody of theirs on ground of ours, and those who live and work in a place of theirs nowhere near us. */
function wrong(g: Game, box: readonly [number, number, number, number]): string[] {
  const f = g.front(), paces = g.walls().flatMap((w) => w.paces), ours = g.net.sites.filter((q) => q.post && f.o.posts[q.post.id]!.by === 'ours'), bad: string[] = [], seen = g.lives(...box);
  for (const e of seen) {
    if (m.f.groundAt(f, e.x, e.z) === 'ours') bad.push(`${e.key} on our ground at ${Math.round(e.x)},${Math.round(e.z)}`);
    // Their fires stand where the net has them, opposite ours; everybody else keeps away.
    if (!/^(haunts|counters|jobs)\//.test(e.key)) continue; const d = Math.min(...paces.map((p) => off(p, e)), ...ours.map((p) => off(p, e))); if (d < m.f.CLEAR_M) bad.push(`${e.key} ${Math.round(d)} m from us`);
  }
  expect(seen.length).toBeGreaterThan(20); return bad;
}
const ROUND = [-1000, 800, -1700, -50] as const;

describe('whose ground a place of theirs lies on', () => {
  it('on the first morning nobody of theirs lives, works or watches on our ground, or within 90 m of our line and our men', () => {
    const g = game(); g.step(1500); expect(g.f.war.front!.gone ?? []).toEqual([]); expect(wrong(g, ROUND)).toEqual([]);
    const f = g.front(), paces = g.walls().flatMap((w) => w.paces), ours = g.net.sites.filter((q) => q.post && f.o.posts[q.post.id]!.by === 'ours'); expect(paces.length).toBeGreaterThan(500);
    for (const q of m.f.theirPlaces()) expect(Math.min(...paces.map((p) => off(p, q)), ...ours.map((p) => off(p, q))) - q.r, q.id).toBeGreaterThanOrEqual(m.f.CLEAR_M);
    // Neither their tents and banners, nor cages, nor what the land itself has standing there.
    for (let cx = -14; cx < 12; cx++) for (let cz = -26; cz < 0; cz++) for (const q of m.f.frontCell(cx, cz).structures) if (/^(vhar_|war_tent|spike_wall)/.test(q.kind) && off(q, m.f.homeOf(g.f.plan)) < 430) expect(m.f.groundAt(f, q.x, q.z), `${q.kind} at ${Math.round(q.x)},${Math.round(q.z)}`).not.toBe('ours');
    for (const j of m.f.JOBS) if (j.kind === 'free' || j.kind === 'burn') for (const h of m.f.handsAt(j)) expect(m.f.groundAt(f, h.x, h.z), j.id).not.toBe('ours');
  }, 120_000);
  it('the outpost at the crossroads southeast of the portal, where a Skinner stood at our fire: nobody of theirs in sight of it', () => {
    const g = game(), d = m.o.postNear(g.f, 130, -692)!; expect(m.f.siteName(g.f.plan, d.id)).toMatch(/southeast of Portal Camp/); g.to(d.x + 4, d.z + 4); g.step(9000);
    expect([...g.f.soldiers.values()].filter((s) => s.outpost === d.id).length).toBeGreaterThan(5);
    const near = [...g.zone.enemies.values()].filter((e) => m.f.isVhar(e.def.id) && off(e.move, d) < 110).map((e) => `${e.def.name} at ${Math.round(off(e.move, d))} m`); expect(near).toEqual([]);
    expect([...g.zone.npcs.values()].filter((e) => /Cage|Ladders|Villager/.test(e.name) && off(e.move, d) < 110)).toEqual([]);
  }, 120_000);
  it('a soldier of ours does not stand beside one of them: whoever of theirs turns up at our fire is fought, whatever he is at', async () => {
    const { createEnemy } = await import('../src/sim/entities.ts'), { addEntity } = await import('../src/sim/zone.ts'), g = game(), d = m.o.postNear(g.f, 130, -692)!; g.to(d.x + 30, d.z + 20); g.step(9000);
    const fire = m.f.yardOf(g.f.plan, d, 'ours', m.f.outpostLook(m.o.frontIn(g.zone)!.camps.get(d.id)!.wire)).fire, e = createEnemy(g.zone.nextId(), m.s.ENEMIES['front:barker' as never], 12, fire.x + 2.4, fire.z + 1, 0, 1, null, g.zone.collision); addEntity(g.zone, e); g.step(25_000);
    expect(e.state === 'dead' || e.hp < e.stats.maxHp * 0.6).toBe(true);
  }, 120_000);
  it('once our line has come to them they are gone for good: whoever is there leaves, the tents go, and nobody comes back', () => {
    const g = game(), mill = m.f.HAUNTS.find((h) => h.id === 'felling')!; g.to(mill.x + 6, mill.z + 30); g.step(9000); const there = (): number => [...g.zone.enemies.values()].filter((e) => e.state !== 'dead' && m.f.isVhar(e.def.id) && off(e.move, mill) < mill.r).length;
    expect(there()).toBeGreaterThan(15);
    // Ours take everything as far as 700 m from the portal.
    const home = m.f.homeOf(g.f.plan); for (const q of g.net.sites) if (q.post && off(q, home) < 760) g.give(q.post.id); g.to(mill.x + 6, mill.z + 30); g.step(6000);
    const gone = g.f.war.front!.gone!; for (const id of ['felling', 'scratchings', 'kennels', 'counter.0', 'counter.1', 'counter.2']) expect(gone).toContain(id); expect(g.notices.join(' ')).toContain('The Vhar are leaving');
    g.step(40_000); expect(there()).toBe(0); g.to(home.x, home.z); g.step(3000); g.to(mill.x, mill.z); g.step(8000); expect(there()).toBe(0); expect(wrong(g, [-1600, 1500, -2300, 700])).toEqual([]);
    // Our line falls back again: they do not come back all the same, and a saved war knows it.
    for (const q of g.net.sites) if (q.post && off(q, mill) < 400) m.run.act(g.f, { t: 'front', d: { t: 'give', id: q.post.id, by: 'theirs', men: 4, built: 1 } }); g.step(5000); expect(g.f.war.front!.gone).toContain('felling'); expect(m.f.openFront(g.f.plan, g.f.war, JSON.parse(JSON.stringify(g.f.war.front))).gone).toContain('felling');
    expect(g.lives(mill.x - 60, mill.x + 60, mill.z - 60, mill.z + 60).filter((e) => e.key.startsWith('haunts/haunt.felling'))).toEqual([]);
  }, 240_000);
  it('whoever has a quest for somebody there gets it paid and it leaves his log; whoever has not is not asked; and whoever begins on the third day comes through the nine pages', () => {
    const g = game(), tale = (part: string): TaleDef => m.f.FRONT_TALES.find((t) => t.id.endsWith(part))!, home = m.f.homeOf(g.f.plan); g.step(1200); const late = m.world.spawnPlayer(g.zone, 'Lina', 'mage'); late.god = true; m.tales.setTale(g.p, tale(':mill_hands').id, 'active', [1]); m.tales.setTale(g.p, tale(':felling').id, 'active', [3]); m.tales.setTale(late, tale(':counted').id, 'active', [1]); g.step(1200); expect(g.p.tales.active.length).toBe(2); expect(late.tales.active.length).toBe(1);
    for (const q of g.net.sites) if (q.post && off(q, home) < 760) g.give(q.post.id); g.step(6000); expect(g.p.tales.active).toEqual([]); expect(late.tales.active).toEqual([]); for (const part of [':felling', ':mill_hands']) expect(g.p.tales.done).toContain(tale(part).id); expect(late.tales.done).toContain(tale(':counted').id); expect(g.notices.join(' ')).toContain('You have received the reward for "Clear the Sawmill"');
    const v = m.f.frontNow(), find = (id: string): TaleDef | undefined => m.s.TALES[id], done = new Set<string>(), told = (): TaleDef[] => m.f.FRONT_TALES.filter((t) => t.page !== undefined && !done.has(t.id) && m.f.isTold(t, v, find, (id) => done.has(id), () => false)), pages: number[] = [];
    for (let i = 0; i < 12; i++) { const next = told()[0]; if (!next) break; pages.push(next.page!); done.add(next.id); } expect(pages).toEqual([1, 2, 3, 5, 6, 7, 8]);
    // And what comes after them is not shut for him.
    const more = m.f.FRONT_TALES.filter((t) => t.page === undefined && !t.front!.board && m.f.isTold(t, v, find, (id) => done.has(id), () => false)).map((t) => t.id.replace(/^.*[.:]/, '')); expect(more.length).toBeGreaterThan(3); for (const id of ['felling', 'saws', 'mill_hands', 'scratchings', 'kennels']) expect(more).not.toContain(id);
  }, 240_000);
  it('on the way home nobody is set upon any more who has come to our gate, and no war gate of theirs opens on our ground', () => {
    const g = game(); g.step(1200); const f = g.front(), home = m.f.homeOf(g.f.plan);
    for (const id of ['refugees', 'cattle']) { const j = m.f.jobOf(id)!; if (j.kind !== 'walk') throw new Error(id); const out = m.f.metresOutside(f, j); expect(out, id).toBeGreaterThan(24); expect(out, id).toBeLessThan(m.f.walkLength(j) * 0.5); }
    for (const q of g.net.sites) if (q.post && off(q, home) < 760) g.give(q.post.id); g.step(4000); const then = g.front(), rift = g.f.plan.wilds.find((w) => w.kind === 'rift' && m.f.groundAt(then, w.x, w.z) === 'ours')!; expect(rift).toBeDefined();
    const war = { ...g.f.war, nodes: Object.fromEntries(Object.entries(g.f.war.nodes).map(([id, n]) => [id, { ...n, phase: 'front' as const }])) } as typeof g.f.war; expect(m.f.openings(g.f.plan, war, m.f.noTrouble(0)).some((o) => o.place.id === rift.id)).toBe(false);
    expect(m.f.frontNow().gone).toContain('job.refugees');
  }, 240_000);
  it('the wall of the camp goes round the portal, where people come out, and round whoever lives there; with a gate for every road and one to the shore', () => {
    const home = m.f.homeOf(m.f.FRONT_PLAN), ring = m.f.ringAt(home), plan = m.f.FRONT_PLAN, inside = (p: P): boolean => m.f.behindWall(home, p);
    const toWall = (p: P): number => Math.min(...ring.pieces.map((q) => off(q, p))); expect(inside(plan.portal)).toBe(true); expect(toWall(plan.portal)).toBeGreaterThan(18); expect(inside(plan.start)).toBe(true); expect(inside(home.banner)).toBe(true);
    for (let k = 0; k < 24; k++) expect(inside({ x: plan.portal.x + Math.sin(k * 0.2618) * 16, z: plan.portal.z + Math.cos(k * 0.2618) * 16 })).toBe(true);
    // No circle: the longest side is far longer than the shortest, and it lies further out on one side than on the other.
    const sides = ring.line.map((a, i) => off(a, ring.line[(i + 1) % ring.line.length]!)); expect(Math.max(...sides)).toBeGreaterThan(Math.min(...sides) * 2);
    expect(ring.gates.filter((g) => m.s.contRoadDistance(g.x, g.z) < 1.5).length).toBeGreaterThanOrEqual(2); expect(ring.gates.length).toBeGreaterThanOrEqual(3);
    // Nothing stands in it or across it: with the whole palisade up, every gate is open and nobody's tent or house lies in the wall.
    const w = m.f.newWar(plan, 0, 1), n = w.nodes[home.id], l = m.f.layout(home, { ...n, growth: 2, plots: { ...n.plots, palisade: 1 } }, {}), wall = l.structures.filter((q) => q.kind === 'palisade'); expect(wall.length).toBeGreaterThan(60);
    for (const q of l.structures) if (/^(refuge_(tent|house|kitchen|half)|tent|cottage)/.test(q.kind)) expect(Math.min(...wall.map((p) => off(p, q))), `${q.kind} at ${Math.round(q.x)},${Math.round(q.z)}`).toBeGreaterThan(2.4);
    for (const q of l.structures) if (/^refuge_(house|kitchen|half)/.test(q.kind)) expect(inside(q), q.kind).toBe(true); for (const q of m.f.reserveMen()) expect(toWall(q)).toBeGreaterThan(4);
  }, 60_000);
});
