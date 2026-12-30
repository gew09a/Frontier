import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { EnemyEntity, PlayerEntity } from '../src/sim/entities.ts';
import type { World } from '../src/sim/world.ts';
import type { Zone } from '../src/sim/zone.ts';
import type { TroubleHere } from '../src/world/frontline/incidents/state.ts';

/** Trouble with flesh on it, on the real Far Shore. The world has to be named before the first module of the game is loaded. */
vi.hoisted(() => { process.env.WORLD = 'frontline'; });
const load = async () => ({
  s: await import('@frontier/shared'), f: await import('@frontier/shared/frontline'), land: await import('../src/world/land.ts'), world: await import('../src/sim/world.ts'), tele: await import('../src/sim/teleport.ts'), death: await import('../src/sim/combat/death.ts'), dmg: await import('../src/sim/combat/damage.ts'),
  st: await import('../src/world/frontline/incidents/state.ts'), run: await import('../src/world/frontline/incidents/run.ts'), life: await import('../src/world/frontline/incidents/life.ts'), war: await import('../src/world/frontline/war/run.ts'), dev: await import('../src/dev/troubleCommands.ts'),
});
let m: Awaited<ReturnType<typeof load>>;
beforeAll(async () => { m = await load(); m.land.installRealLand(); }, 120_000);

function game() {
  const world: World = m.world.createWorld([m.s.CONTINENT], 3, 0, { start: 'continent' }), zone: Zone = world.startZone, h: TroubleHere = m.st.troubleIn(zone)!, p: PlayerEntity = m.world.spawnPlayer(zone, 'Orla', 'warrior');
  p.god = true;
  let now = 0;
  const g = {
    world, zone, h, p,
    step(ms: number) { for (let t = 0; t < ms; t += 50) { p.lastInputAt = now; m.world.tickWorld(world, now += 50); for (const q of zone.faults.splice(0)) throw new Error(q.what, { cause: q.err }); } },
    until(ok: () => boolean, ms: number) { for (let t = 0; t < ms; t += 250) { if (ok()) return true; g.step(250); } return ok(); },
    to(x: number, z: number) { m.tele.teleportPlayer(zone, p, x, z); },
    alive: () => [...zone.enemies.values()].filter((e) => e.state !== 'dead'),
    slay(e: EnemyEntity) { e.credit.add(p.id); m.death.die(zone, e, p.id); },
    of: (id: number) => g.alive().filter((e) => m.life.troubleSpawn(e.slot?.spawn)?.trouble === id), posts: (id: number) => g.of(id).filter((e) => m.life.troubleSpawn(e.slot?.spawn)!.part !== null),
    said: () => p.outbox.filter((o) => o.t === 'notice').map((o) => (o as { text: string }).text),
  };
  return g;
}

describe('trouble in the world', () => {
  it('a war gate: its drums stand round it, whoever breaks one has a squad out of it on his hands, and when the last is down it is down and paid', () => {
    const g = game(), { h, zone, p } = g; m.war.act(h.f, { t: 'phase', node: h.f.plan.nodes[2]!.id, to: 'front' });
    const r = m.dev.runTroubleCommand(g.world, p, { k: 'trouble', do: 'open', id: 'rift' }); expect(r.ok, r.text).toBe(true);
    const t = h.q.list[0]!, at = m.f.wildOf(h.f.plan, t.place)!; expect(g.said().some((s) => /opened a war gate near .*behind our front/.test(s))).toBe(true); expect(p.outbox.some((o) => o.t === 'trouble' && o.list.length === 1)).toBe(true);
    g.to(at.x + 4, at.z + 2); expect(g.until(() => g.posts(t.id).length === 3, 20_000), `${g.of(t.id).length}`).toBe(true);
    // Everybody who is about stands on the ground and not in a stone, and the posts are not on top of anybody.
    for (const e of g.of(t.id)) { expect(Math.abs(e.move.y - zone.collision.height(e.move.x, e.move.z))).toBeLessThan(1.5); expect(m.s.waterAt(e.move.x, e.move.z)).toBeFalsy(); }
    expect(g.until(() => g.of(t.id).length === 11, 10_000), `${g.of(t.id).length}`).toBe(true);
    // Nobody comes as long as nobody touches anything.
    g.step(15_000); expect(h.live.get(t.id)!.pressed.size).toBe(0);
    const post = g.posts(t.id)[0]!; post.hp -= post.stats.maxHp * 0.3; post.lastCombatAt = zone.now; const hurt = post.hp;
    expect(g.until(() => h.live.get(t.id)!.pressed.size >= 3, 20_000)).toBe(true); expect(post.hp).toBe(hurt);
    // They come together, out of the way through, and are the people of this land.
    { const squad = [...h.live.get(t.id)!.pressed].map((id) => zone.enemies.get(id)!); expect(squad.length).toBeGreaterThanOrEqual(3); for (const e of squad) { expect(Math.hypot(e.move.x - at.x, e.move.z - at.z)).toBeLessThan(6); expect(m.f.FRONT_ENEMIES[e.def.id as 'front:spear']).toBeDefined(); } }
    const out = [...h.live.get(t.id)!.pressed].map((id) => zone.enemies.get(id)!); expect(g.until(() => out.some((e) => Math.hypot(e.move.x - p.move.x, e.move.z - p.move.z) < 5), 15_000)).toBe(true);
    g.step(60_000); expect(h.live.get(t.id)!.pressed.size).toBeLessThanOrEqual(6);
    const goods = Object.values(p.inv.goods).reduce((a, b) => a + b, 0);
    for (const e of g.posts(t.id)) { g.slay(e); g.step(1500); }
    expect(h.q.list).toEqual([]); expect(Object.values(p.inv.goods).reduce((a, b) => a + b, 0)).toBeGreaterThanOrEqual(goods + 8); expect(g.said().some((s) => /has been closed/.test(s))).toBe(true);
    expect(h.live.size).toBe(0); expect(g.until(() => g.of(t.id).every((e) => e.threat.entries.size > 0), 40_000)).toBe(true);
  }, 120_000);

  it('whoever lets go of a post has his breath back before it mends', () => {
    const g = game(), { h, zone, p } = g; m.war.act(h.f, { t: 'phase', node: h.f.plan.nodes[2]!.id, to: 'front' }); m.dev.runTroubleCommand(g.world, p, { k: 'trouble', do: 'open', id: 'rift' });
    const t = h.q.list[0]!, at = m.f.wildOf(h.f.plan, t.place)!; g.to(at.x + 4, at.z + 2); g.until(() => g.of(t.id).length === 11, 20_000); for (const e of g.of(t.id)) if (m.life.troubleSpawn(e.slot?.spawn)!.part === null) g.slay(e);
    g.step(2000); const post = g.posts(t.id)[0]!, pressed = () => h.live.get(t.id)!.pressed; post.hp -= post.stats.maxHp * 0.3; post.lastCombatAt = zone.now; post.threat.entries.set(p.id, 10); const hurt = post.hp;
    expect(g.until(() => pressed().size >= 2, 7500)).toBe(true); for (const id of [...pressed()]) g.slay(zone.enemies.get(id)!);
    // The next ones would have come after 36 seconds.
    let came = 0; for (let i = 0; i < 26; i++) { g.step(1000); came = Math.max(came, pressed().size); } expect(came).toBe(0); expect(post.hp).toBe(hurt); expect(post.threat.entries.size).toBe(0); expect(p.self.combat).toBe(false);
    g.step(25_000); expect(post.hp).toBe(post.stats.maxHp);
  }, 60_000);

  it('a road through the gate: they come at the banner of the place beside it out of its side', () => {
    const g = game(), { h, p } = g, d = h.f.plan.nodes[2]!; m.war.act(h.f, { t: 'phase', node: d.id, to: 'front' });
    const place = h.f.plan.wilds.find((w) => w.kind === 'rift' && w.near === d.id)!; m.run.doTrouble(h, { t: 'open', kind: 'rift', place: place.id, stage: 2, by: 'master' });
    g.to(d.banner.x + 6, d.banner.z + 4); g.step(3000); expect(h.f.war.behind).toEqual([d.id]);
    m.dev.runTroubleCommand(g.world, p, { k: 'trouble', do: 'breach' }); g.step(2500);
    expect(h.f.war.nodes[d.id].contest).toMatchObject({ why: 'keeping', by: place.id }); expect(h.f.foes.size).toBeGreaterThanOrEqual(4);
    const men = [...h.f.foes.keys()].map((id) => g.zone.enemies.get(id)!); for (const e of men) expect(m.f.TROUBLES.rift.stages[2]!.press!.who).toContain(e.def.id);
    const side = Math.atan2(place.x - d.banner.x, place.z - d.banner.z); for (const e of men) { const a = Math.atan2(e.move.x - d.banner.x, e.move.z - d.banner.z); expect(Math.abs(Math.atan2(Math.sin(a - side), Math.cos(a - side)))).toBeLessThan(0.8); }
    expect(g.until(() => { for (const e of g.alive()) if (h.f.foes.has(e.id)) g.slay(e); return h.f.war.nodes[d.id].contest === null; }, 60_000)).toBe(true); expect(['front', 'pacified']).toContain(h.f.war.nodes[d.id].phase);
  }, 120_000);

  it('what stands at a gate is a wall on both sides of it and a way through the middle, grows with it, and is gone with it', () => {
    const g = game(), { h, zone } = g, place = h.f.plan.wilds.find((w) => w.kind === 'rift')!, wall = (stage: number): number => m.f.gateCamp(place, stage).length, solid = (x: number, z: number): boolean => { const q = m.f.spotAt(place, x, z), free = m.s.resolveCollisions(zone.collision, q.x, q.z, 0.45); return Math.hypot(free.x - q.x, free.z - q.z) > 0.05; };
    m.war.act(h.f, { t: 'phase', node: place.near, to: 'front' }); m.run.doTrouble(h, { t: 'open', kind: 'rift', place: place.id, by: 'master' });
    expect(h.gates.get(place.id)).toBe(0); expect(solid(0, 0)).toBe(false); expect(solid(3.2, 0)).toBe(true); expect(solid(-3.2, 0)).toBe(true);
    m.run.doTrouble(h, { t: 'grow', id: h.q.list[0]!.id }); m.run.doTrouble(h, { t: 'grow', id: h.q.list[0]!.id }); expect(h.gates.get(place.id)).toBe(2); expect(wall(2)).toBeGreaterThan(wall(0) + 8); expect(solid(0, 0)).toBe(false); expect(solid(5.6, 0)).toBe(true);
    // Everybody who belongs there stands free, at every stage.
    for (const f of m.f.foesAt(place, h.q.list[0]!)) { const free = m.s.resolveCollisions(zone.collision, f.x, f.z, 0.5); expect([f.key, Math.hypot(free.x - f.x, free.z - f.z) < 0.8]).toEqual([f.key, true]); }
    m.run.doTrouble(h, { t: 'end', id: h.q.list[0]!.id }); expect(h.gates.size).toBe(0); expect(solid(5.6, 0)).toBe(false);
  }, 60_000);

  it('a den and a ruin have somebody in them, and end when he is down', () => {
    const g = game(), { h } = g;
    for (const [kind, n] of [['den', 1], ['ruin', 2]] as const) {
      const place = h.f.plan.wilds.find((w) => w.kind === kind)!; m.war.act(h.f, { t: 'phase', node: place.near, to: 'pacified' }); m.run.doTrouble(h, { t: 'open', kind, place: place.id, by: 'land' });
      const id = h.q.list.at(-1)!.id; g.to(place.x + 1, place.z + 6); expect(g.until(() => g.posts(id).length === n, 20_000), kind).toBe(true); expect(g.of(id).length, kind).toBe(kind === 'den' ? 5 : 6);
      for (const e of g.posts(id)) g.slay(e); g.step(1000); expect(h.q.list.some((t) => t.id === id), kind).toBe(false);
    }
  }, 120_000);
});
