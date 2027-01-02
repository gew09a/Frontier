import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { NodeId } from '@frontier/shared/frontline';
import type { EnemyEntity, NpcEntity, PlayerEntity } from '../src/sim/entities.ts';
import type { World } from '../src/sim/world.ts';
import type { Zone } from '../src/sim/zone.ts';

/** People let out, things burnt, spots held, somebody walked home, tracks followed (shared/src/frontline/jobs), on the real land: alone, by two, gone wrong, saved and loaded, and done by somebody else before. */
vi.hoisted(() => { process.env.WORLD = 'frontline'; });
const load = async () => ({
  s: await import('@frontier/shared'), f: await import('@frontier/shared/frontline'), land: await import('../src/world/land.ts'), world: await import('../src/sim/world.ts'), tele: await import('../src/sim/teleport.ts'), death: await import('../src/sim/combat/death.ts'),
  inter: await import('../src/world/interact.ts'), tales: await import('../src/world/vale/tales.ts'), jobs: await import('../src/world/frontline/jobs/state.ts'), party: await import('../src/world/party/parties.ts'), rows: await import('../src/db/tales.ts'), dmg: await import('../src/sim/combat/damage.ts'), rules: await import('../src/sim/combat/rules.ts'), dev: await import('../src/dev/frontCommands.ts'), toJob: await import('../src/world/frontline/jobs/dev.ts'), st: await import('../src/world/frontline/war/state.ts'), feet: await import('./frontFeet.ts'),
});
let m: Awaited<ReturnType<typeof load>>;
beforeAll(async () => { m = await load(); m.land.installRealLand(); }, 120_000);

interface Game { world: World; zone: Zone; p: PlayerEntity; said: Map<PlayerEntity, string[]>; step(ms: number): void; until(ok: () => boolean, ms: number): boolean; more(name: string): PlayerEntity }
function game(): Game {
  const world = m.world.createWorld([m.s.CONTINENT], 3, 0, { start: 'continent' }), zone = world.startZone, said = new Map<PlayerEntity, string[]>(); let now = 0;
  const come = (name: string): PlayerEntity => { const p = m.world.spawnPlayer(zone, name, 'warrior'); p.god = true; said.set(p, []); return p; }, p = come('Orla');
  const g: Game = {
    world, zone, p, said, more: come,
    step(ms) { for (let t = 0; t < ms; t += 50) { now += 50; for (const q of zone.players.values()) q.lastInputAt = now; m.world.tickWorld(world, now); for (const q of zone.faults.splice(0)) throw new Error(q.what, { cause: q.err }); for (const q of zone.players.values()) for (const o of q.outbox.splice(0)) if (o.t === 'notice') said.get(q)!.push(o.text); else if (o.t === 'scene') { said.get(q)!.push(`[${o.text ?? ''}]`); /* The sign at the top of the screen says which quest it is. */ if (o.text) expect(o.title).toBe(m.s.TALES[o.tale]!.name); } } },
    until(ok, ms) { for (let t = 0; t < ms; t += 250) { if (ok()) return true; g.step(250); } return ok(); },
  };
  g.step(1500); return g;
}
const take = (p: PlayerEntity, id: string, parts?: number[]): void => { m.tales.setTale(p, `tale:shore:${id}`, 'active', parts); };
const have = (p: PlayerEntity, id: string, i = 0): number => m.tales.findTale(p, `tale:shore:${id}`)?.parts[i] ?? -1;
const things = (g: Game, job: string, what = 'thing'): NpcEntity[] => [...g.zone.npcs.values()].filter((e) => { const q = m.jobs.partOf(e); return q?.job.id === job && q.what === what; });
const stand = (g: Game, p: PlayerEntity, e: { x: number; z: number }, off = 2.6): void => { m.tele.teleportPlayer(g.zone, p, e.x + off, e.z); };
/** F, and as long as the bar takes. */
function press(g: Game, p: PlayerEntity, e: NpcEntity, ms = 3400): void { m.inter.interact(g.zone, p, e.id, g.zone.now); g.step(ms); }
const foes = (g: Game, job: string): EnemyEntity[] => [...m.jobs.jobsIn(g.zone)!.runs.get(job)?.foes ?? []].map((id) => g.zone.enemies.get(id)!).filter((e) => e && e.state !== 'dead');
const slay = (g: Game, p: PlayerEntity, job: string): void => { for (const e of foes(g, job)) m.death.die(g.zone, e, p.id); };
/** Nobody of the place is about. */
const quiet = (g: Game, x: number, z: number): void => { for (const e of [...g.zone.enemies.values()]) if (Math.hypot(e.home.x - x, e.home.z - z) < 90 && e.state !== 'dead') m.death.die(g.zone, e, null); };
/** Whoever asks for it lives there by now. */
const ours = (g: Game, n: number): void => { m.dev.runFrontCommand(g.world, g.p, { k: 'node', do: 'phase', id: m.f.nodeId('shore', n), to: 'front' } as never); g.step(1200); };
function at(g: Game, p: PlayerEntity, job: string, what = 'thing'): NpcEntity[] { const h = m.f.FRONT_PLACES.find((q) => q.id.endsWith(m.f.jobPart(job)))!; m.tele.teleportPlayer(g.zone, p, h.x, h.z); expect(g.until(() => things(g, job, what).length > 0, 20_000), job).toBe(true); g.step(2000); quiet(g, h.x, h.z); return things(g, job, what); }

describe('where they are', () => {
  it('on dry, level ground one gets to, off the roads, and nobody else has it', () => {
    m.f.settleFrontline(); const feet = m.feet.onFoot({ height: m.s.contHeight, water: m.s.waterAt }), bad: string[] = [], P = m.f.FRONT_PLAN;
    const off = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z), gangs = P.nodes.flatMap((n) => m.f.roundsOf(P, n.id).filter((r) => r.kind === 'gang' || r.kind === 'watch').map((r) => r.path[0]!));
    const look = (what: string, q: { x: number; z: number }, r: number, road = 3, steep = 0.4): void => {
      const say = (why: string): void => { bad.push(`${what} at ${q.x.toFixed(0)}, ${q.z.toFixed(0)}: ${why}`); };
      for (const [dx, dz] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]] as const) { if (m.s.waterAt(q.x + dx, q.z + dz)) { say('wet'); break; } if (m.s.contSlope(q.x + dx, q.z + dz, 3) > steep) { say(`steep ${m.s.contSlope(q.x + dx, q.z + dz, 3).toFixed(2)}`); break; } }
      if (!feet.reached(q.x, q.z)) say('nobody gets there'); if (m.s.contRoadDistance(q.x, q.z) < road) say('in the road');
    };
    for (const j of m.f.JOBS) {
      if (j.kind === 'free' || j.kind === 'burn') { const h = m.f.HAUNTS.find((o) => o.id === j.haunt)!; m.f.handsAt(j).forEach((q, n) => { look(`${j.id} ${n}`, q, 1); for (const [kind, r, a] of h.things) if (off(m.f.inHaunt(h, [r, a]), q) < 2.4) bad.push(`${j.id} ${n} stands in ${kind}`); for (const o of m.f.JOBS) if (o !== j && (o.kind === 'free' || o.kind === 'burn') && o.haunt === j.haunt) for (const w of m.f.handsAt(o)) if (off(w, q) < 3.2) bad.push(`${j.id} ${n} stands in ${o.id}`); }); }
      if (j.kind === 'hold') { look(j.id, j.spot, 6, 2); if (gangs.some((w) => off(w, j.spot) < 45)) bad.push(`${j.id}: some of theirs work there`); if (P.wilds.some((w) => off(w, j.spot) < w.r + 20)) bad.push(`${j.id}: something lives there`); if (m.f.HALLS.some((h) => off(h.at, j.spot) < (j.bare ?? 11) + 34)) bad.push(`${j.id}: before the door of a hall`); }
      if (j.kind === 'walk') for (let l = 0; l <= m.f.walkLength(j); l += 5) { const q = m.f.walkAt(j, l); if (!feet.reached(q.x, q.z)) bad.push(`${j.id}: no way at ${l}`); if (P.pickets.some((w) => off(w, q) < w.r + 60)) bad.push(`${j.id}: a picket at ${l}`); }
      if (j.kind === 'trail') { const l = m.f.trailOf(j); l.forEach((q, n) => { look(`${j.id} ${n}`, q, 1); if (n && off(q, l[n - 1]!) < 14) bad.push(`${j.id} ${n}: too near the last one`); }); const lair = m.f.lairOf(j); if (lair) { look(`${j.id} lair`, lair.at, 6); for (const f of lair.foes) look(`${j.id} ${f.enemy}`, f, 0); if (gangs.some((w) => off(w, lair.at) < 45)) bad.push(`${j.id}: some of theirs work there`); } }
    }
    expect(bad).toEqual([]);
  });
});

/** As the database gives it back. */
const again = (p: PlayerEntity): void => { const rows = m.rows.diffTales(null, p.tales); p.tales = m.rows.taleLogFrom(JSON.parse(JSON.stringify([...rows.put])) as Parameters<typeof m.rows.taleLogFrom>[0]); };
const friends = (g: Game, a: PlayerEntity, b: PlayerEntity): void => { m.party.partyCommand(g.world, a, { k: 'invite', name: b.name }); m.party.partyCommand(g.world, b, { k: 'accept' }); };
const arrow = (g: Game, p: PlayerEntity, id: string): { x: number; z: number } | undefined => { let l: { x: number; z: number }[] | undefined; const keep = p.outbox.push.bind(p.outbox); p.outbox.push = (...o) => { for (const q of o) if (q.t === 'tales') l = q.log.find((t) => t.id === `tale:shore:${id}`)?.goals.map((t) => ({ x: t.x, z: t.z })); return keep(...o); }; m.tales.forgetTales(p); g.step(100); p.outbox.push = keep; return l?.[0]; };

describe('people let out of cages', () => {
  it('one after the other, by hand, until there are enough; they run for it, and a blow stops the hand', () => {
    const g = game(), all = at(g, g.p, 'mill_hands'); expect(things(g, 'mill_hands', 'captive')).toHaveLength(all.length);
    // Nobody has asked him.
    stand(g, g.p, all[0]!.move); press(g, g.p, all[0]!); expect(all[0]!.state).toBe('idle');
    take(g.p, 'mill_hands'); m.inter.interact(g.zone, g.p, all[0]!.id, g.zone.now); g.step(1000); expect(g.p.casting?.def.id).toBe('use_job_open');
    g.p.god = false; const e = [...g.zone.enemies.values()][0] ?? null, by = m.rules.snapshotAttacker(e ?? g.p); m.dmg.damage(g.zone, by, g.p, { base: 5, coeff: 0, school: 'physical', abil: null, kind: 'direct' }); g.step(100); g.p.god = true;
    expect(g.p.casting).toBeNull(); expect(all[0]!.state).toBe('idle'); g.step(3500); expect(have(g.p, 'mill_hands')).toBe(0);
    for (let n = 0; n < 4; n++) {
      const to = arrow(g, g.p, 'mill_hands')!, c = all.find((o) => Math.hypot(o.move.x - to.x, o.move.z - to.z) < 1)!; expect(c.state).toBe('idle'); stand(g, g.p, c.move); quiet(g, c.move.x, c.move.z);
      press(g, g.p, c); expect(c.state).toBe('dead'); expect(have(g.p, 'mill_hands')).toBe(n + 1); if (n === 0) again(g.p); expect(have(g.p, 'mill_hands')).toBe(n + 1);
    }
    expect(m.tales.isReady(m.tales.findTale(g.p, 'tale:shore:mill_hands')!)).toBe(true);
    g.step(17_000); expect(things(g, 'mill_hands', 'captive')).toHaveLength(all.length - 4);
    // Somebody else has emptied it before him: there is another one, and later all of them are shut again.
    const sue = g.more('Sue'); take(sue, 'mill_hands'); stand(g, sue, all.find((c) => c.state === 'dead')!.move); g.step(200); press(g, sue, all.find((c) => c.state === 'dead')!); expect(have(sue, 'mill_hands')).toBe(0);
    const to = arrow(g, sue, 'mill_hands')!; expect(all.find((o) => Math.hypot(o.move.x - to.x, o.move.z - to.z) < 1)!.state).toBe('idle');
    m.tele.teleportPlayer(g.zone, g.p, all[0]!.move.x + 40, all[0]!.move.z + 40); m.tele.teleportPlayer(g.zone, sue, all[0]!.move.x + 40, all[0]!.move.z + 42);
    expect(g.until(() => things(g, 'mill_hands').every((c) => c.state === 'idle') && things(g, 'mill_hands', 'captive').length === all.length, 150_000)).toBe(true);
  });
  it('once for both of a party, and not for somebody who is nobody\'s friend', () => {
    const g = game(), ben = g.more('Ben'), sue = g.more('Sue'); friends(g, g.p, ben); const all = at(g, g.p, 'miners'); for (const p of [g.p, ben, sue]) { take(p, 'miners'); stand(g, p, all[0]!.move, p === ben ? 20 : p === sue ? 3.5 : 2.6); } g.step(200); quiet(g, all[0]!.move.x, all[0]!.move.z);
    press(g, g.p, all[0]!); expect([g.p, ben, sue].map((p) => have(p, 'miners'))).toEqual([1, 1, 0]);
  });
});

describe('things set on fire', () => {
  it('burn, count once, stay black for a while, and are there again', () => {
    const g = game(), all = at(g, g.p, 'grain'); take(g.p, 'grain'); const c = all[2]!; stand(g, g.p, c.move, 3.4); g.step(100); press(g, g.p, c); expect(c.state).toBe('dead'); expect(have(g.p, 'grain')).toBe(1);
    press(g, g.p, c); expect(have(g.p, 'grain')).toBe(1); again(g.p); expect(have(g.p, 'grain')).toBe(1);
    // It stays burnt when the corner has been put away and comes to life again.
    m.tele.teleportPlayer(g.zone, g.p, m.f.FRONT_PLAN.start.x, m.f.FRONT_PLAN.start.z); g.step(32_000); expect(things(g, 'grain')).toHaveLength(0);
    const back = at(g, g.p, 'grain'); expect(back.filter((o) => o.state === 'dead')).toHaveLength(1); expect(g.until(() => things(g, 'grain').every((o) => o.state === 'idle'), 240_000)).toBe(true);
  });
  it('and who owns the place is what it was', () => {
    const g = game(), of = (): string => JSON.stringify(m.st.warIn(g.zone)!.war.nodes[m.f.nodeId('shore', 9) as NodeId].phase), was = of(), all = at(g, g.p, 'boats'); take(g.p, 'boats'); stand(g, g.p, all[0]!.move, 3); g.step(100); press(g, g.p, all[0]!); expect(have(g.p, 'boats')).toBe(1); expect(of()).toBe(was);
  });
});

describe('a spot that is held', () => {
  it('for everybody who stands by it, wave after wave, and nobody has to be asked along', () => {
    const g = game(), [lamp] = at(g, g.p, 'blessing') as [NpcEntity]; take(g.p, 'blessing'); stand(g, g.p, lamp.move); g.step(100); press(g, g.p, lamp); expect(m.jobs.jobsIn(g.zone)!.runs.has('blessing')).toBe(true); expect(lamp.state).toBe('dead');
    expect(g.until(() => foes(g, 'blessing').length > 0, 10_000)).toBe(true); expect(foes(g, 'blessing')).toHaveLength(2);
    const sue = g.more('Sue'); take(sue, 'blessing'); stand(g, sue, lamp.move, 8); slay(g, g.p, 'blessing');
    const seen = new Set<string>(), began = g.zone.now; expect(g.until(() => { g.said.get(sue)!.forEach((t) => seen.add(t)); slay(g, g.p, 'blessing'); return have(g.p, 'blessing') === 1; }, 120_000)).toBe(true);
    expect(have(sue, 'blessing')).toBe(1); expect([...seen]).toContain('[Wave 3 of 5]'); expect(g.said.get(g.p)!.at(-1)).toBe('The dead have gone quiet.'); expect(g.zone.now - began).toBeGreaterThan(15_000);
    // And for the next one it can be lit again.
    g.step(18_000); expect(things(g, 'blessing')[0]!.state).toBe('idle'); const tom = g.more('Tom'); take(tom, 'blessing'); stand(g, tom, lamp.move); g.step(100); press(g, tom, things(g, 'blessing')[0]!); expect(m.jobs.jobsIn(g.zone)!.runs.has('blessing')).toBe(true);
  });
  it('more of them come for more people, and fewer for a group that is not all there', () => {
    const lot = ['a', 'b', 'c', 'd', 'e']; expect([1, 2, 3].map((n) => m.f.lotFor(['a', 'b'], 1, n).length)).toEqual([2, 3, 4]); expect([3, 5, 10].map((n) => m.f.lotFor(lot, 5, n).length)).toEqual([3, 5, 9]); expect(m.f.lotFor(lot, 5, 40).length).toBeLessThanOrEqual(14);
  });
  it('counts for whoever fell at it as well, even if he is still on the way back when it is over', () => {
    const g = game(), [lamp] = at(g, g.p, 'blessing') as [NpcEntity]; const sue = g.more('Sue'); for (const p of [g.p, sue]) { take(p, 'blessing'); stand(g, p, lamp.move, 4); } g.step(100); press(g, g.p, lamp); expect(g.until(() => foes(g, 'blessing').length > 0, 10_000)).toBe(true);
    sue.god = false; m.death.die(g.zone, sue, null); g.step(1000); expect(sue.state).toBe('dead'); m.death.respawn(g.zone, sue); g.step(1000); expect(Math.hypot(sue.move.x - lamp.move.x, sue.move.z - lamp.move.z)).toBeGreaterThan(200);
    expect(g.until(() => { slay(g, g.p, 'blessing'); return have(g.p, 'blessing') === 1; }, 120_000)).toBe(true); expect(have(sue, 'blessing')).toBe(1);
    // Whoever only walks away from it has not.
    const tom = g.more('Tom'), ann = g.more('Ann'); g.step(18_000); for (const p of [tom, ann]) { take(p, 'blessing'); stand(g, p, lamp.move, 4); } g.step(100); press(g, tom, things(g, 'blessing')[0]!); expect(g.until(() => foes(g, 'blessing').length > 0, 10_000)).toBe(true);
    m.tele.teleportPlayer(g.zone, ann, lamp.move.x + 120, lamp.move.z); expect(g.until(() => { slay(g, tom, 'blessing'); return have(tom, 'blessing') === 1; }, 120_000)).toBe(true); expect(have(ann, 'blessing')).toBe(0);
  });
  it('is over even if one of them hangs behind a rock where nobody gets to him', () => {
    const g = game(), [lamp] = at(g, g.p, 'blessing') as [NpcEntity]; take(g.p, 'blessing'); stand(g, g.p, lamp.move); g.step(100); press(g, g.p, lamp); const last = m.f.jobOf('blessing') as { waves: readonly unknown[] }, r = m.jobs.jobsIn(g.zone)!.runs.get('blessing')!;
    expect(g.until(() => { if (r.lots < last.waves.length) slay(g, g.p, 'blessing'); return r.lots === last.waves.length && r.foes.size > 0; }, 200_000)).toBe(true);
    const [one, ...rest] = foes(g, 'blessing'); for (const e of rest) m.death.die(g.zone, e, g.p.id); const x = lamp.move.x + 26, z = lamp.move.z; let brought = 0; one!.move.x = x; one!.move.z = z;
    for (let i = 0; i < 1000 && have(g.p, 'blessing') === 0; i++) { if (g.zone.enemies.has(one!.id)) { if (Math.hypot(one!.move.x - lamp.move.x, one!.move.z - lamp.move.z) < 14) brought++; one!.move.x = x; one!.move.z = z; } g.step(50); }
    expect(brought).toBeGreaterThan(0); expect(have(g.p, 'blessing')).toBe(1);
  }, 200_000);
  it('is lost when nobody stands by it any more, and nothing is lost by that', () => {
    const g = game(); ours(g, 2); const [well] = at(g, g.p, 'well') as [NpcEntity]; take(g.p, 'well'); stand(g, g.p, well.move, 3); g.step(100); press(g, g.p, well); expect(g.until(() => foes(g, 'well').length > 0, 10_000)).toBe(true);
    m.tele.teleportPlayer(g.zone, g.p, well.move.x + 90, well.move.z); expect(g.until(() => !m.jobs.jobsIn(g.zone)!.runs.has('well'), 30_000)).toBe(true); expect(have(g.p, 'well')).toBe(0); expect(well.state).toBe('idle');
    quiet(g, well.move.x, well.move.z); stand(g, g.p, well.move, 3); g.step(500); press(g, g.p, well); expect(m.jobs.jobsIn(g.zone)!.runs.has('well')).toBe(true);
  });
});

describe('somebody walked along a road', () => {
  const setOut = (g: Game, id: string, ...who: PlayerEntity[]): void => { const [w] = at(g, g.p, id, 'walker') as [NpcEntity]; for (const p of who) { take(p, id === 'ore' ? 'ore_wagon' : id); stand(g, p, w.move, 2 + who.indexOf(p)); } g.step(200); m.inter.interact(g.zone, who[0]!, w.id, g.zone.now); g.step(300); };
  const run = (g: Game, id: string): NonNullable<ReturnType<NonNullable<ReturnType<typeof m.jobs.jobsIn>>['runs']['get']>> => m.jobs.jobsIn(g.zone)!.runs.get(id)!;
  /** Beside him all the way. */
  const along = (g: Game, id: string, ...who: PlayerEntity[]): void => { const r = m.jobs.jobsIn(g.zone)!.runs.get(id); if (r) for (const p of who) if (Math.hypot(p.move.x - r.at.x, p.move.z - r.at.z) > 9) m.tele.teleportPlayer(g.zone, p, r.at.x + 3, r.at.z); };
  it('goes at a walk, waits for whoever falls behind, is set upon three times, and counts for both who came', () => {
    const g = game(), ben = g.more('Ben'); setOut(g, 'refugees', g.p, ben); const r = run(g, 'refugees'), who = g.zone.npcs.get(r.walker!.id)!; expect(r.crew.size).toBe(2); expect(r.walker!.company).toHaveLength(3); expect(things(g, 'refugees', 'walker')).toHaveLength(1);
    /* The first time he is set upon a quarter of the way to our gate. */ g.step(6000); const gone = r.walker!.gone; expect(gone).toBeGreaterThan(5); expect(Math.hypot(who.move.x - r.at.x, who.move.z - r.at.z)).toBeLessThan(3); for (const id of r.walker!.company) expect(Math.hypot(g.zone.npcs.get(id)!.move.x - r.at.x, g.zone.npcs.get(id)!.move.z - r.at.z)).toBeLessThan(8);
    for (const p of [g.p, ben]) m.tele.teleportPlayer(g.zone, p, r.at.x + 30, r.at.z); g.step(1000); const waits = r.walker!.gone; g.step(6000); expect(r.walker!.gone).toBe(waits); expect(g.said.get(g.p)!.some((t) => t.includes('waiting for you'))).toBe(true);
    let most = 0; expect(g.until(() => { along(g, 'refugees', g.p, ben); most = Math.max(most, r.lots); if (r.foes.size) { g.step(2500); slay(g, g.p, 'refugees'); } return have(g.p, 'refugees') === 1; }, 500_000)).toBe(true);
    expect(most).toBe(3); expect(have(ben, 'refugees')).toBe(1); again(g.p); expect(m.tales.isReady(m.tales.findTale(g.p, 'tale:shore:refugees')!)).toBe(true);
    // He is there again for the next one.
    g.step(14_000); m.tele.teleportPlayer(g.zone, g.p, m.f.walkAt(m.f.jobOf('refugees') as never, 0).x, m.f.walkAt(m.f.jobOf('refugees') as never, 0).z); expect(g.until(() => things(g, 'refugees', 'walker').length === 1 && things(g, 'refugees', 'company').length === 3, 20_000)).toBe(true);
  }, 200_000);
  it('fights a little himself, and when he falls one asks him again', () => {
    const g = game(); setOut(g, 'cattle', g.p); const r = run(g, 'cattle'), who = g.zone.npcs.get(r.walker!.id)!; expect(g.until(() => { along(g, 'cattle', g.p); return r.foes.size > 0; }, 120_000)).toBe(true);
    expect(g.until(() => who.state === 'combat', 15_000)).toBe(true); expect(g.until(() => { along(g, 'cattle', g.p); return who.hp < 90; }, 30_000)).toBe(true);
    r.walker!.soldier.hurt = 0.99; expect(g.until(() => who.state === 'dead', 20_000)).toBe(true); g.step(1000); expect(have(g.p, 'cattle')).toBe(0); expect(g.said.get(g.p)!.at(-1)).toContain('struck down');
    expect(g.until(() => !m.jobs.jobsIn(g.zone)!.runs.has('cattle') && !m.jobs.jobsIn(g.zone)!.restUntil.has('cattle'), 20_000)).toBe(true);
    const at0 = m.f.walkAt(m.f.jobOf('cattle') as never, 0); quiet(g, at0.x, at0.z); m.tele.teleportPlayer(g.zone, g.p, at0.x + 2, at0.z); expect(g.until(() => things(g, 'cattle', 'walker').length === 1 && !g.p.self.combat, 60_000)).toBe(true); m.inter.interact(g.zone, g.p, things(g, 'cattle', 'walker')[0]!.id, g.zone.now); g.step(300); expect(m.jobs.jobsIn(g.zone)!.runs.has('cattle')).toBe(true);
  }, 200_000);
  it('gets back onto the road even if something stands all round him', () => {
    const g = game(); setOut(g, 'refugees', g.p); const r = run(g, 'refugees'), who = g.zone.npcs.get(r.walker!.id)!; g.step(3000); expect(r.foes.size).toBe(0); quiet(g, r.at.x, r.at.z);
    const x = r.at.x + 9, z = r.at.z, world = g.zone.collision as { query: typeof g.zone.collision.query }, was = world.query, ring = Array.from({ length: 12 }, (_, i) => ({ k: 'circle' as const, x: x + Math.sin(i * 0.5236) * 1.9, z: z + Math.cos(i * 0.5236) * 1.9, r: 0.7, h: 3 })); world.query = (a, b, c) => [...was.call(world, a, b, c), ...ring.filter((o) => Math.hypot(o.x - a, o.z - b) < c + 0.8)];
    try { who.move.x = x; who.move.z = z; g.step(3000); expect(Math.hypot(who.move.x - x, who.move.z - z)).toBeLessThan(2); const gone = r.walker!.gone; g.step(9000); expect(Math.hypot(who.move.x - r.at.x, who.move.z - r.at.z)).toBeLessThan(3); expect(r.walker!.gone).toBeGreaterThan(gone + 3); } finally { world.query = was; }
  }, 200_000);
  it('whoever comes later joins, whoever leaves loses him, and a wagon goes on its wheels', () => {
    const g = game(); ours(g, 5); setOut(g, 'flour', g.p); const r = run(g, 'flour'); g.step(5000); const sue = g.more('Sue'); take(sue, 'flour'); expect(arrow(g, sue, 'flour')).toBeDefined(); m.tele.teleportPlayer(g.zone, sue, r.at.x + 4, r.at.z); g.step(1000); expect(r.crew.size).toBe(2);
    const cart = g.zone.npcs.get(r.walker!.company[0]!)!; expect(cart.spd).toBeGreaterThan(1); for (const p of [g.p, sue]) m.tele.teleportPlayer(g.zone, p, m.f.FRONT_PLAN.start.x, m.f.FRONT_PLAN.start.z);
    expect(g.until(() => !m.jobs.jobsIn(g.zone)!.runs.has('flour'), 30_000)).toBe(true); expect(g.said.get(g.p)!.at(-1)).toContain('lost'); expect(g.zone.npcs.has(cart.id)).toBe(false);
  }, 200_000);
});

describe('tracks', () => {
  it('lead from spot to spot, only the next one can be read, and at the end lives somebody', () => {
    const g = game(), job = m.f.jobOf('horse') as Parameters<typeof m.f.trailOf>[0], l = m.f.trailOf(job); take(g.p, 'horse'); m.tele.teleportPlayer(g.zone, g.p, l[1]!.x + 2, l[1]!.z); expect(g.until(() => things(g, 'horse').length >= 2, 20_000)).toBe(true);
    const mark = (n: number): NpcEntity => things(g, 'horse').find((e) => m.jobs.partOf(e)!.n === n)!; press(g, g.p, mark(1), 1900); expect(have(g.p, 'horse')).toBe(0);
    for (let n = 0; n < l.length; n++) { const to = arrow(g, g.p, 'horse')!; expect(Math.hypot(to.x - l[n]!.x, to.z - l[n]!.z)).toBeLessThan(1); m.tele.teleportPlayer(g.zone, g.p, l[n]!.x + 2, l[n]!.z); expect(g.until(() => mark(n) !== undefined, 20_000)).toBe(true); g.step(200); press(g, g.p, mark(n), 1900); expect(have(g.p, 'horse')).toBe(n + 1); expect(g.said.get(g.p)!).toContain(job.says[n]); if (n === 1) again(g.p); }
    expect(g.until(() => [...g.zone.enemies.values()].some((e) => e.def.id === 'front:hill_bear' && e.state !== 'dead'), 20_000)).toBe(true); const bear = [...g.zone.enemies.values()].find((e) => e.def.id === 'front:hill_bear')!; expect(arrow(g, g.p, 'horse')).toBeDefined();
    bear.credit.add(g.p.id); m.death.die(g.zone, bear, g.p.id); g.step(200); expect(have(g.p, 'horse', 1)).toBe(1);
  });
  it('end at a chest where nobody lives', () => {
    const g = game(), job = m.f.jobOf('cargo') as Parameters<typeof m.f.trailOf>[0], l = m.f.trailOf(job); ours(g, 9); take(g.p, 'cargo', [4]); const end = l.at(-1)!; m.tele.teleportPlayer(g.zone, g.p, end.x + 2, end.z); expect(g.until(() => things(g, 'cargo').some((e) => m.jobs.partOf(e)!.n === 4), 20_000)).toBe(true);
    const chest = things(g, 'cargo').find((e) => m.jobs.partOf(e)!.n === 4)!; expect(chest.name).toBe('Hidden Chest'); press(g, g.p, chest); expect(have(g.p, 'cargo')).toBe(5);
  });
});

it('the dev command leads to each of them, with a quest that asks for it', () => {
  const g = game(); expect(m.toJob.devJob(g.zone, g.p, undefined).split('\n')).toHaveLength(m.f.JOBS.length);
  m.f.JOBS.forEach((j, i) => {
    const said = m.toJob.devJob(g.zone, g.p, i + 1), tale = Object.values(m.s.TALES).find((t) => t.goals.some((q) => q.t === 'war' && q.job === j.id))!;
    expect(said === tale.name || said.includes(`/node phase front ${j.node}`), `${j.id}: ${said}`).toBe(true); expect(m.tales.findTale(g.p, tale.id) !== null && m.tales.findTale(g.p, tale.id) !== undefined).toBe(said === tale.name);
  });
  expect(m.toJob.devJob(g.zone, g.p, 99)).toContain(`${m.f.JOBS.length}`);
});
