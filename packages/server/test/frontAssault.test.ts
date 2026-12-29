import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { EnemyEntity, NpcEntity, PlayerEntity } from '../src/sim/entities.ts';
import type { World } from '../src/sim/world.ts';
import type { Zone } from '../src/sim/zone.ts';
import type { FrontWar } from '../src/world/frontline/war/state.ts';

/** An assault with flesh on it, on the real Far Shore: a post for five, squad by squad. The world has to be named before the first module of the game is loaded. */
vi.hoisted(() => { process.env.WORLD = 'frontline'; });
const load = async () => ({
  s: await import('@frontier/shared'), f: await import('@frontier/shared/frontline'), land: await import('../src/world/land.ts'), world: await import('../src/sim/world.ts'), tele: await import('../src/sim/teleport.ts'), death: await import('../src/sim/combat/death.ts'),
  inter: await import('../src/world/interact.ts'), st: await import('../src/world/frontline/war/state.ts'), run: await import('../src/world/frontline/war/run.ts'), people: await import('../src/world/frontline/war/people.ts'), dev: await import('../src/dev/frontCommands.ts'),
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

describe('a post', () => {
  it('stands full of squads, falls quarter by quarter with its officer, and is ours after three waves', () => {
    const g = game(), { f } = g, id = 'shore.1' as const, d = m.f.nodeOf(f.plan, id), n = () => f.war.nodes[id], spawn = (e: EnemyEntity) => m.people.frontSpawn(e.slot?.spawn);
    const here = () => g.alive().filter((e) => spawn(e)?.front === id && spawn(e)?.picket === undefined && !e.mild);
    g.to(d.x, d.z); expect(g.until(() => here().length >= 60, 30_000)).toBe(true); g.step(3000);
    // Seventy of them, in packs of four to six, and one pack minds its own business when the next is fought.
    const all = here(), packs = new Map<number, EnemyEntity[]>(); for (const e of all) { const k = (e.slot!.spawn as { camp?: number }).camp!; packs.set(k, [...(packs.get(k) ?? []), e]); }
    console.log(all.length, [...packs.values()].map((l) => l.length).join(' '), 'officers', all.filter((e) => spawn(e)?.officer).map((e) => e.def.name).join(), 'gap', Math.min(...[...packs.values()].map((l) => Math.min(...[...packs.values()].filter((o) => o !== l).map((o) => Math.hypot(o[0]!.home.x - l[0]!.home.x, o[0]!.home.z - l[0]!.home.z))))).toFixed(1));
    expect(all.length).toBeGreaterThanOrEqual(62); expect(all.length).toBeLessThanOrEqual(72); for (const l of packs.values()) { expect(l.length).toBeGreaterThanOrEqual(3); expect(l.length).toBeLessThanOrEqual(7); }
    expect(all.filter((e) => spawn(e)?.officer)).toHaveLength(1);
    // Whoever falls stays down while somebody is there.
    for (const e of here().filter((o) => spawn(o)?.quarter === 0)) if (e.state !== 'dead') g.slay(e); g.step(60_000); expect(n().quarters[0]!.men).toBe(0); expect(here().filter((o) => spawn(o)?.quarter === 0)).toEqual([]);
    for (let i = 0; i < 20 && n().captain === 'hidden'; i++) { for (const e of here()) if (!spawn(e)?.captain) g.slay(e); g.step(1500); }
    expect(n().quarters.every((c) => c.men === 0)).toBe(true); expect(n().captain).toBe('out'); g.step(3000);
    const boss = here().find((e) => spawn(e)?.captain)!; expect(boss).toBeDefined(); expect(boss.stats.maxHp).toBeGreaterThan(m.s.enemyStats(boss.def, boss.level).maxHp); g.slay(boss); expect(n().phase).toBe('contested');
    m.run.act(f, { t: 'plant', node: id }); let most = 0;
    for (let i = 0; i < 400 && n().phase === 'contested'; i++) { g.step(1500); const foes = [...f.foes.entries()].filter(([, r]) => r.t === 'banner'); most = Math.max(most, foes.length); for (const [k] of foes) { const e = g.zone.enemies.get(k); if (e && e.state !== 'dead' && Math.hypot(e.move.x - d.banner.x, e.move.z - d.banner.z) < 25) g.slay(e); } }
    expect(n().phase).toBe('staging'); expect(most).toBeGreaterThanOrEqual(8);
  }, 120_000);
});
