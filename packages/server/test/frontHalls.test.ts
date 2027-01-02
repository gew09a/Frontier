import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { PlayerEntity } from '../src/sim/entities.ts';
import type { World } from '../src/sim/world.ts';
import type { Zone } from '../src/sim/zone.ts';
import type { HallsHere } from '../src/world/frontline/halls/state.ts';

/** The halls: their rules by themselves, what they are inside, and with flesh on them on the real Far Shore. The world has to be named before the first module of the game is loaded. */
vi.hoisted(() => { process.env.WORLD = 'frontline'; });
const load = async () => ({
  s: await import('@frontier/shared'), list: await import('../../shared/src/dungeons/list.ts'), f: await import('@frontier/shared/frontline'), check: await import('../../shared/src/dungeons/check.ts'), land: await import('../src/world/land.ts'), world: await import('../src/sim/world.ts'), tele: await import('../src/sim/teleport.ts'), death: await import('../src/sim/combat/death.ts'),
  st: await import('../src/world/frontline/halls/state.ts'), loot: await import('../src/world/frontline/halls/loot.ts'), arms: await import('../src/world/frontline/gear/arms.ts'), aura: await import('../src/sim/combat/auras.ts'), combat: await import('../src/sim/combat/rules.ts'), play: await import('../src/world/frontline/playing.ts'), horn: await import('../src/world/frontline/war/horn.ts'), war: await import('../src/world/frontline/war/state.ts'), people: await import('../src/world/frontline/war/people.ts'), run: await import('../src/world/frontline/war/run.ts'), dev: await import('../src/dev/hallCommands.ts'), act: await import('../src/world/interact.ts'), party: await import('../src/world/party/parties.ts'), corpse: await import('../src/sim/combat/loot.ts'),
});
let m: Awaited<ReturnType<typeof load>>;
beforeAll(async () => { m = await load(); m.land.installRealLand(); }, 120_000);
const HOUR = 3_600_000;

describe('the rules', () => {
  const people = (n: number, from = 0): string[] => Array.from({ length: n }, (_, i) => `p${from + i}`);
  it('a clear takes something away for some hours, and counts once for the same people', () => {
    const { clearHall, newHalls, giftsNow, tendHalls, HALLS, HALL } = m.f, d = HALLS[0]!; let q = newHalls(HALLS);
    expect(giftsNow(q, 0)[d.gift]).toEqual(expect.arrayContaining([...d.serves]));
    const once = clearHall(q, d.id, { who: people(5), active: 12, now: 1000, life: 0 }); q = once.halls;
    expect(once.news).toEqual([{ t: 'cleared', hall: d.id, counted: true, done: 1, of: 6 }]); expect(giftsNow(q, 1000)[d.gift] ?? []).not.toContain(d.serves[0]);
    // The same five a little later: it stays cold for longer, and that is all.
    const again = clearHall(q, d.id, { who: people(5), active: 12, now: HOUR, life: 0 }); q = again.halls;
    expect(again.news[0]).toMatchObject({ counted: false, done: 1 }); expect(q[d.id]!.coldUntil).toBe(HOUR + HALL.cold);
    // Three others and two of them: others enough.
    q = clearHall(q, d.id, { who: [...people(2), ...people(3, 10)], active: 12, now: HOUR, life: 0 }).halls; expect(q[d.id]!.done).toBe(2);
    expect(tendHalls(q, HOUR + 10).halls).toBe(q);
    const warm = tendHalls(q, HOUR + HALL.cold); expect(warm.news).toEqual([{ t: 'warm', hall: d.id }]); expect(giftsNow(warm.halls, HOUR + HALL.cold)[d.gift]).toContain(d.serves[0]);
  });
  it('one person alone can break one, in some evenings; a hundred have to come forty times', () => {
    const { clearHall, newHalls, clearsFor, HALLS, HALL } = m.f, d = HALLS[0]!; let q = newHalls(HALLS), now = 0, n = 0;
    while (q[d.id]!.brokenAt === null && n < 20) { q = clearHall(q, d.id, { who: ['one'], active: 1, now, life: 0 }).halls; now += HALL.cold; n++; }
    expect(n).toBe(2); expect(clearsFor(1)).toBe(2); expect(clearsFor(6)).toBe(3); expect(clearsFor(200)).toBe(40);
  });
  it('what was said with the first clear holds, unless nobody is left to do it; and it never says less than one more', () => {
    const { clearHall, newHalls, neededFor, HALLS } = m.f, d = HALLS[0]!, q = clearHall(newHalls(HALLS), d.id, { who: ['a'], active: 20, now: 0, life: 0 }).halls[d.id]!;
    expect(q.of).toBe(10); expect(neededFor(q, 60)).toBe(10); expect(neededFor(q, 6)).toBe(3); expect(neededFor({ of: 10, done: 5 }, 1)).toBe(6);
  });
  it('broken is broken: no gift ever again, and what is cleared there afterwards is nothing to the war', () => {
    const { clearHall, newHalls, giftsNow, lifeOf, HALLS } = m.f, d = HALLS[0]!; let q = newHalls(HALLS);
    for (let i = 0; i < 2; i++) q = clearHall(q, d.id, { who: [`p${i}`], active: 2, now: 0, life: 0 }).halls;
    expect(lifeOf(q[d.id]!)).toBe(1); expect(giftsNow(q, 1e12)[d.gift] ?? []).not.toContain(d.serves[0]);
    expect(clearHall(q, d.id, { who: ['p9'], active: 2, now: 5, life: 1 }).news).toEqual([{ t: 'quiet', hall: d.id }]);
  });
  it('reads what was saved, and anything else as on the first day', () => {
    const { clearHall, newHalls, hallsFrom, HALLS } = m.f, q = clearHall(newHalls(HALLS), HALLS[0]!.id, { who: ['a'], active: 20, now: 5, life: 0 }).halls;
    expect(hallsFrom(HALLS, JSON.parse(JSON.stringify(q)))).toEqual(q); for (const bad of [null, 7, { [HALLS[0]!.id]: 'x' }, { [HALLS[0]!.id]: { done: 'two' } }]) expect(hallsFrom(HALLS, bad)[HALLS[0]!.id]!.done).toBe(0);
  });
  it('fed men are more men, and armed ones better', () => {
    const { FRONT_PLAN, advance, newWar, tierAt, HALL } = m.f, id = m.f.HALLS[0]!.serves[0]!, w = newWar(FRONT_PLAN, 0), fed = { ...w, gifts: { feeds: [id] } }, go = (o: typeof w): number => advance(FRONT_PLAN, o, { now: 60_000, online: 1 }).war.nodes[id].camps[0]!.full;
    expect(go(fed)).toBe(Math.round(go(w) * HALL.feeds)); expect(tierAt(FRONT_PLAN, { ...w, gifts: { arms: [id] } }, id)).toBe(tierAt(FRONT_PLAN, w, id) + 1);
  });
});

describe('what they are inside', () => {
  it('each can be played from the door to the last of them, in both lives, and nobody of the old world is in it', () => {
    for (const h of m.f.HALLS) for (const id of h.lives) {
      const def = m.s.DUNGEONS[id]; expect(m.check.checkDungeon(def), id).toEqual([]);
      const who = [...def.packs.flatMap((p) => p.members.map((q) => q.enemy)), ...def.bosses.map((b) => b.enemy)]; for (const e of who) { expect(e).toMatch(/^front:/); expect(m.s.ENEMIES[e], e).toBeDefined(); }
      expect(def.bosses.filter((b) => b.last)).toHaveLength(1);
    }
  });
  it('an ability has one name, whichever life uses it', () => {
    const names = new Map<string, string>(); for (const h of m.f.HALLS) for (const id of h.lives) for (const e of Object.values(m.list.BUILT[id].enemies)) for (const a of e.abilities) { const n = m.list.BUILT[id].abilities.find((o) => o.id === a)!.name; expect(names.get(a) ?? n, a).toBe(n); names.set(a, n); expect(m.s.ENEMY_ABILITIES[a]!.name).toBe(n); }
  });
  it('more people never find less', () => {
    for (const r of Object.values(m.loot.HALL_LOOT)) for (const row of [r.best, r.other, r.gear, r.plus]) for (let i = 1; i < 5; i++) expect(row[i]!).toBeGreaterThanOrEqual(row[i - 1]!);
  });
  it('every hall has a rare thing to make a mark of, at the last of them, and for five twice as often as for one', () => {
    const { p } = game();
    for (const h of m.f.HALLS) {
      const mine = m.f.hallRares(h.id); expect(mine.length, h.id).toBeGreaterThan(0); const { id, chance } = mine[0]!, all = m.f.RARES.map((o) => o.id);
      const found = (kind: 'boss' | 'last', size: number) => { const rng = m.s.mulberry32(7); let n = 0; for (let i = 0; i < 4000; i++) { const { goods } = m.loot.hallDrops(h, { kind }, size, p, 14, rng); if (goods[id]) n++; for (const o of all) if (goods[o]) expect(mine.some((r) => r.id === o), o).toBe(true); } return n / 4000; };
      expect(found('boss', 5)).toBe(0); expect(found('last', 5)).toBeCloseTo(chance, 1); expect(found('last', 1)).toBeCloseTo(chance / 2, 1);
    }
  });
  it('one gets from the road to every door, whatever stands before it', () => {
    for (const h of m.f.HALLS) for (const look of ['works', 'cold', 'broken'] as const) for (const q of m.f.hallYard(h, look)) {
      const { x, z, yaw } = h.at, dx = q.x - x, dz = q.z - z, side = Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw)), ahead = dx * Math.sin(yaw) + dz * Math.cos(yaw), foot = m.s.FOOTPRINTS[q.kind], r = foot.k === 'circle' ? foot.r : foot.k === 'box' ? Math.hypot(foot.hx, foot.hz) : 0;
      expect(side - r, `${h.id} ${look} ${q.kind}`).toBeGreaterThan(2.2); expect(ahead).toBeGreaterThan(5);
    }
  });
  it('the door stands on dry, fairly level ground, clear of roads, places and camps', () => {
    for (const { at, id } of m.f.HALLS) {
      const hs: number[] = []; for (let a = -8; a <= 18; a += 2) for (let b = -18; b <= 12; b += 2) { const x = at.x + a * Math.cos(at.yaw) + b * Math.sin(at.yaw), z = at.z - a * Math.sin(at.yaw) + b * Math.cos(at.yaw); expect(m.s.waterAt(x, z), id).toBeNull(); hs.push(m.s.contHeight(x, z)); }
      expect(Math.max(...hs) - Math.min(...hs), id).toBeLessThan(3);
      for (const n of m.f.FRONT_PLAN.nodes) { expect(Math.hypot(n.x - at.x, n.z - at.z), `${id} ${n.id}`).toBeGreaterThan(n.r + 20); for (const c of n.camps) expect(Math.hypot(c.x - at.x, c.z - at.z)).toBeGreaterThan(c.r + 40); }
      for (let cx = -2; cx <= 2; cx++) for (let cz = -2; cz <= 2; cz++) for (const c of m.f.frontCell(Math.floor(at.x / 64) + cx, Math.floor(at.z / 64) + cz).clears) expect(Math.hypot(c.x - at.x, c.z - at.z), `${id} and what stands there`).toBeGreaterThan(c.r + 30);
    }
  });
});

function game(names: readonly string[] = ['Orla']) {
  const world: World = m.world.createWorld([m.s.CONTINENT], 3, 0, { start: 'continent' }), land: Zone = world.startZone, h: HallsHere = m.st.hallsIn(land)!, team: PlayerEntity[] = names.map((n) => m.world.spawnPlayer(land, n, 'warrior')), p = team[0]!;
  for (const q of team) q.god = true;
  let now = 0;
  const g = {
    world, land, h, p, team, d: m.f.HALLS[0]!, zone: (q = p): Zone => m.world.zoneOf(world, q),
    step(ms: number) { for (let t = 0; t < ms; t += 50) { for (const q of team) q.lastInputAt = now; m.world.tickWorld(world, now += 50); for (const z of world.zones.values()) for (const q of z.faults.splice(0)) throw new Error(q.what, { cause: q.err }); } },
    until(ok: () => boolean, ms: number) { for (let t = 0; t < ms; t += 250) { if (ok()) return true; g.step(250); } return ok(); },
    door: () => m.st.doorOfHall(h, g.d.id)!,
    toDoor(q = p) { const { at } = g.d; m.tele.teleportPlayer(land, q, at.x + Math.sin(at.yaw) * 2, at.z + Math.cos(at.yaw) * 2); },
    enter(q = p) { g.toDoor(q); g.step(200); m.act.interact(land, q, g.door().id, now); return g.until(() => g.zone(q).dungeon !== null, 8000); },
    /** Whoever is in it falls, by the hand of all who are inside. */
    slay(boss: string) { const z = g.zone(), life = z.dungeon!, run = life.bosses.get(boss)!, e = z.enemies.get(run.entity!)!, { x, z: at } = run.def; for (const q of team) if (g.zone(q) === z) m.tele.teleportPlayer(z, q, x + 2, at + 2); g.step(400); for (const q of team) { e.credit.add(q.id); e.threat.entries.set(q.id, 10); life.pulled(e, q.id); life.worked(e, q.id, 100); } m.death.die(z, e, p.id); g.step(300); return e; },
    said: (q = p) => q.outbox.filter((o) => o.t === 'notice').map((o) => (o as { text: string }).text),
    halls: (q = p) => q.outbox.filter((o) => o.t === 'halls').at(-1) as { list: import('@frontier/shared/frontline').WireHall[] } | undefined,
  };
  return g;
}

describe('a shrine', () => {
  it('while it stands some of those who fall before the places it serves get up again, once, and count only when they stay down', () => {
    const g = game(), { land, p } = g, f = m.war.warIn(land)!, h = m.f.HALLS.find((o) => o.gift === 'mends')!, id = h.serves[0]!, d = m.f.nodeOf(f.plan, id), c = d.camps[0]!;
    m.tele.teleportPlayer(land, p, c.x, c.z + 6); const men = () => [...land.enemies.values()].filter((e) => e.state !== 'dead' && m.people.frontSpawn(e.slot?.spawn)?.camp_ === 0 && m.people.frontSpawn(e.slot?.spawn)?.front === id), count = () => Math.ceil(f.war.nodes[id].camps[0]!.men);
    expect(g.until(() => men().length >= 6, 20_000), `${men().length}`).toBe(true); const all = count(); expect(all).toBe(men().length); expect(f.war.gifts?.mends).toContain(id);
    const roll = vi.spyOn(land, 'rng').mockReturnValue(0.1), one = men()[0]!, slay = (e: typeof one) => { e.credit.add(p.id); m.death.die(land, e, p.id); }; slay(one); g.step(300);
    expect(count()).toBe(all); expect(one.loot).toBeNull(); expect(men()).toHaveLength(all - 1);
    g.step(m.f.HALL.mends.after + 500); const again = men().find((e) => e.activeAuras.some((a) => a.def.id === 'mended'))!; expect(again).toBeDefined(); expect(Math.hypot(again.move.x - one.move.x, again.move.z - one.move.z)).toBeLessThan(3); expect(again.hp).toBeLessThan(again.stats.maxHp * 0.7); expect(land.enemies.has(one.id)).toBe(false);
    slay(again); g.step(300); expect(count()).toBe(all - 1);
    // Once somebody has cleared it, whoever falls stays down.
    m.dev.runHallCommand(g.world, p, { k: 'hall', do: 'clear', id: h.id }); g.step(1200); slay(men()[0]!); g.step(300); expect(count()).toBe(all - 2); roll.mockRestore();
  }, 60_000);
});

describe('one of them in the land', () => {
  it('a door one goes through, a fight, and out again before it', () => {
    const g = game(), { p, d } = g; g.step(200); expect(g.halls()?.list.map((w) => w.id)).toEqual(m.f.HALLS.map((o) => o.id));
    expect(g.enter()).toBe(true); expect(p.zoneId).toBe(d.lives[0]); const life = g.zone().dungeon!; expect(life.packs.size).toBeGreaterThan(3); expect(p.outbox.some((o) => o.t === 'dungeon')).toBe(true);
    // Down with him: he wakes up inside, at the place where he came in.
    p.god = false; p.hp = 1; m.death.die(g.zone(), p, null); g.step(100); expect(p.state).toBe('dead'); m.death.respawn(g.zone(), p); expect(p.zoneId).toBe(d.lives[0]); expect(p.state).toBe('idle'); p.god = true;
    m.world.leaveCopy(g.world, p); expect(p.zoneId).toBe('continent'); expect(Math.hypot(p.move.x - d.at.x, p.move.z - d.at.z)).toBeLessThan(m.s.DOORSTEP_M + 1); g.step(300); expect(g.halls()).toBeDefined();
    // It is the same one behind the door as before.
    expect(g.enter()).toBe(true); expect(g.zone().dungeon).toBe(life);
  }, 60_000);

  it('whoever is inside has not gone: the war counts him, and those he has called wait before the door for their time', () => {
    const g = game(), { land, p, d } = g, f = m.war.warIn(land)!, at = m.f.nodeOf(f.plan, d.near); m.run.act(f, { t: 'phase', node: d.near, to: 'front' }); Object.assign(f.war.nodes[d.near], { garrison: 10 });
    m.tele.teleportPlayer(land, p, at.yard.x, at.yard.z); g.step(3000); expect(f.war.online).toBe(1); m.horn.blowHorn(f, p); const squad = f.squads.get(p.id)!, men = squad.men.size; expect(men).toBeGreaterThan(0);
    expect(g.enter()).toBe(true); g.step(40_000); expect(land.players.size).toBe(0); expect(f.war.online).toBe(1); expect([...m.play.playing(land)]).toEqual([{ zone: g.zone(), p }]);
    expect(f.squads.get(p.id)).toBe(squad); expect(squad).toMatchObject({ home: false }); expect(squad.men.size).toBe(men);
    // A window left open in there is nobody, as it is out here.
    p.lastInputAt = -1e9; expect([...m.play.playing(land)]).toEqual([]);
    p.outbox.length = 0; m.world.leaveCopy(g.world, p); g.step(500); expect(p.outbox.some((o) => o.t === 'squad' && o.squad?.up === men)).toBe(true); expect(squad.home).toBe(false);
    // Their time runs on in there as well.
    expect(g.enter()).toBe(true); squad.until = land.now + 1000; g.step(2500); expect(squad.home).toBe(true); expect(g.said().some((s) => /have to return home/.test(s))).toBe(true);
  }, 60_000);

  it('gear is gear in there too: a weapon off the field has its blows and no more, and a rare thing says what it is good for', () => {
    const g = game(), { p } = g; g.step(200); expect(g.enter()).toBe(true); const zone = g.zone(), maul = Object.values(m.f.ARMS)[0]!, held = () => p.activeAuras.find((a) => a.def.id === maul.aura);
    m.aura.applyAura(zone, p, maul.aura, m.combat.snapshotAttacker(p), zone.now); const had = held()!.stacks; expect(had).toBeGreaterThan(1); g.step(100);
    m.arms.strikeWithArms(zone, p, { id: 'maul_crush', impactDelayMs: 0 }); g.step(200); expect(held()!.stacks).toBe(had - 1);
    const { id, name } = m.f.hallRares(g.d.id)[0]!; p.inv = { ...p.inv, goods: { ...p.inv.goods, [id]: 1 } }; g.step(1300); expect(g.said().some((s) => s.startsWith(`${name}: can be used for the`))).toBe(true);
  }, 60_000);

  it('to its end: those out there have less to eat, everybody reads it, there is something for it, and it says how much is left', () => {
    const g = game(['Orla', 'Wim', 'Tess']), { p, d, h, team, land } = g, f = m.war.warIn(land)!; g.step(1500); expect(f.war.gifts?.[d.gift]).toEqual(expect.arrayContaining([...d.serves]));
    for (const q of team.slice(1)) { m.party.partyCommand(g.world, p, { k: 'invite', id: q.id }); m.party.partyCommand(g.world, q, { k: 'accept' }); }
    const men = () => d.serves.map((id) => f.war.nodes[id].camps.reduce((n, c) => n + c.men, 0)), fed = men();
    expect(g.enter()).toBe(true); expect(g.enter(team[1]!)).toBe(true); expect(g.zone(team[1]!)).toBe(g.zone());
    g.slay('weigher'); const body = g.slay('hoistman'); expect(g.zone().dungeon!.endedAt).not.toBeNull(); g.step(1500);
    expect(h.q[d.id]).toMatchObject({ done: 1, ever: 1 }); expect(f.war.gifts?.[d.gift] ?? []).not.toContain(d.serves[0]); expect(g.said().some((s) => /has been cleared/.test(s))).toBe(true); expect(g.said(team[2]!).some((s) => /has been cleared/.test(s))).toBe(true);
    expect(p.front!.did).toMatchObject({ hall: 1, [`hall:${d.id}`]: 1 }); const w = g.halls()!.list.find((o) => o.id === d.id)!; expect(w).toMatchObject({ done: 1 }); expect(w.cold).toBeGreaterThan(2 * HOUR);
    const mine = body.loot?.get(p.id); expect(mine).toBeDefined(); expect(mine!.coins).toBeGreaterThan(0); expect(Object.keys(mine!.goods).length).toBeGreaterThan(0); for (const id of Object.keys(mine!.goods)) expect(m.s.GOODS[id], id).toBeDefined();
    // Twice is twice only for others.
    g.step(500); expect(h.q[d.id]!.done).toBe(1);
    // Fewer men stand there, as soon as nobody is looking.
    g.step(3000); for (const [i, n] of men().entries()) expect(n, d.serves[i]).toBeLessThan(fed[i]!);
  }, 60_000);

  it('and whoever stands in the camp then sees them get up and go, one after the other', () => {
    const g = game(), { p, d, h } = g, f = m.war.warIn(g.land)!, id = d.serves[0]!, camp = f.plan.nodes.find((n) => n.id === id)!.camps[0]!, near = () => [...g.world.startZone.enemies.values()].filter((e) => e.state !== 'dead' && Math.hypot(e.move.x - camp.x, e.move.z - camp.z) < 30);
    g.step(3000); m.tele.teleportPlayer(g.land, p, camp.x + 34, camp.z); g.step(6000); const was = f.war.nodes[id].camps[0]!.men, stood = near().length; expect(stood).toBeGreaterThan(3);
    m.dev.runHallCommand(g.world, p, { k: 'hall', do: 'clear', id: d.id, n: 1 });
    let gone = 0; for (let i = 0; i < 200 && f.war.nodes[id].camps[0]!.men === was; i++) g.step(500); expect(f.war.nodes[id].camps[0]!).toMatchObject({ men: was - 1 });
    // He is still there, on his feet, and on his way.
    g.step(2000); const going = [...g.world.startZone.enemies.values()].filter((e) => e.march?.siege === 'bell'); expect(going.length).toBe(1); const from = { ...going[0]!.move }; g.step(5000); expect(Math.hypot(going[0]!.move.x - from.x, going[0]!.move.z - from.z)).toBeGreaterThan(8);
    for (let i = 0; i < 120 && g.world.startZone.enemies.has(going[0]!.id); i++) { g.step(500); gone++; } expect(gone).toBeLessThan(80);
  }, 120_000);

  it('broken, somebody else lives there, and whoever is still at it finishes what he has begun', () => {
    const g = game(), { p, d, h } = g; g.step(200); expect(g.enter()).toBe(true); const old = g.zone(); m.world.leaveCopy(g.world, p); g.step(200);
    m.dev.runHallCommand(g.world, p, { k: 'hall', do: 'clear', n: 2 }); expect(h.q[d.id]!.brokenAt).not.toBeNull(); expect(g.said().some((s) => /shut down for good/.test(s))).toBe(true);
    expect(g.enter()).toBe(true); expect(g.zone()).toBe(old); g.slay('weigher'); g.slay('hoistman'); g.step(200); m.world.leaveCopy(g.world, p); g.step(200);
    expect(g.enter()).toBe(true); expect(p.zoneId).toBe(d.lives[1]); g.slay('weigher'); g.slay('hoistman'); g.step(1200); expect(h.q[d.id]!.ever).toBe(4); m.world.leaveCopy(g.world, p); expect(p.zoneId).toBe('continent'); expect(Math.hypot(p.move.x - d.at.x, p.move.z - d.at.z)).toBeLessThan(m.s.DOORSTEP_M + 1);
  }, 60_000);
});
