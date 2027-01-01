import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { NodeDef, NodeId, NodeState, ThingKey, War } from '@frontier/shared/frontline';
import type { EnemyEntity, PlayerEntity } from '../src/sim/entities.ts';
import type { FrontWar } from '../src/world/frontline/war/state.ts';

/** The way through a town of theirs (shared/src/frontline/places/streets.ts): what stands there, how it goes by the rules, and how it goes when somebody is there to see it. */
vi.hoisted(() => { process.env.WORLD = 'frontline'; });
const load = async () => ({
  s: await import('@frontier/shared'), f: await import('@frontier/shared/frontline'), land: await import('../src/world/land.ts'), world: await import('../src/sim/world.ts'), tele: await import('../src/sim/teleport.ts'), death: await import('../src/sim/combat/death.ts'),
  inter: await import('../src/world/interact.ts'), streets: await import('../src/world/frontline/war/streets.ts'), path: await import('../src/world/realm/path.ts'), st: await import('../src/world/frontline/war/state.ts'), run: await import('../src/world/frontline/war/run.ts'), hands: await import('../src/world/frontline/war/hands.ts'), before: await import('../src/world/frontline/war/before.ts'), people: await import('../src/world/frontline/war/people.ts'), crowd: await import('./frontCrowd.ts'), field: await import('./frontField.ts'),
});
let m: Awaited<ReturnType<typeof load>>;
beforeAll(async () => { m = await load(); m.land.installRealLand(); }, 120_000);
const MIN = 60_000, state = (o: Partial<NodeState> = {}): NodeState => ({ phase: 'enemy', since: 0, until: null, weak: 0, captain: 'hidden', alert: 0, garrison: 0, growth: 0, goods: {}, plots: {}, ready: 2, ...o });

describe('what stands in the streets', () => {
  /** Every place that has streets, and one of each kind that has them, wherever it may stand one day. */
  const towns = (): NodeDef[] => { const all = m.f.FRONT_PLAN.nodes, watch = all.find((n) => n.ring === 3 && n.place === 'post')!; return [...all.filter((n) => m.f.streetsOf(n)), { ...watch, id: 'shore.99', place: 'warcamp' }]; };
  it('is there in full, wherever it is: posts for everybody, and everything that decides something within reach', () => {
    expect(towns().length).toBeGreaterThan(2);
    for (const n of towns()) {
      const def = m.f.streetsOf(n)!, l = m.f.layout(n, state(), { fallen: [] }), w = m.s.createCollisionWorld({ minX: n.x - 400, maxX: n.x + 400, minZ: n.z - 400, maxZ: n.z + 400 }, m.f.layoutBuilt(l).colliders, () => 0), free = (x: number, z: number): boolean => { const c = m.s.resolveCollisions(w, x, z, 0.4); return Math.hypot(c.x - x, c.z - z) < 0.02; };
      expect(l.stages, n.name).toHaveLength(3); for (const o of l.stages) expect(free(o.x, o.z), n.name).toBe(true);
      for (const k of [0, 1, 2]) expect(l.stages[k], `${n.name} ${k}`).toBeDefined();
      // In the narrow ring of a watch there is no room for a deck; the towns there are have one.
      if (n.id !== 'shore.99') expect(l.foes.filter((q) => q.up !== undefined).length, `${n.name}: slingers up there`).toBeGreaterThan(0);
      for (const t of def.things) {
        const at = l.things.find((q) => q.key === `street.${t.key}`)!; expect(at, `${n.name} ${t.key}`).toBeDefined();
        let best = Infinity; for (let r = 0; r < 3; r += 0.25) for (let a = 0; a < 6.28; a += 0.3) if (free(at.x + Math.sin(a) * r, at.z + Math.cos(a) * r)) best = Math.min(best, r); expect(best, `${n.name}: feet before the ${t.key}`).toBeLessThan(1.7);
        // Seen to, it looks different, and nobody can do it twice.
        const after = m.f.layout(n, state(), { fallen: [], street: { won: 0, done: [t.key] } }); expect(after.key).not.toBe(l.key); expect(after.things.some((q) => q.key === `street.${t.key}`)).toBe(false);
      }
      // One stage after the other, each further from the gate than the last.
      const g = m.f.ringAt(n).gates[m.f.mainGate(n, m.f.ringAt(n).gates)]!, off = l.stages.map((o) => Math.hypot(o.x - g.x, o.z - g.z)); expect(off[0]!).toBeLessThan(off[1]!); expect(off[1]!).toBeLessThan(off[2]! + 5);
    }
  }, 30_000);
  it('can be walked to from the gate, every post and every thing of it, behind the wall', () => {
    for (const n of towns()) for (const [parts, ready] of [[0, 1], [4, 3]] as const) {
      const l = m.f.layout(n, state({ ready }), { fallen: [], parts }), ring = m.f.ringAt(n), g = ring.gates[m.f.mainGate(n, ring.gates)]!, R = Math.ceil(Math.max(...ring.line.map((p) => Math.hypot(p.x - n.x, p.z - n.z)))) + 4, w = m.s.createCollisionWorld({ minX: n.x - 400, maxX: n.x + 400, minZ: n.z - 400, maxZ: n.z + 400 }, m.f.layoutBuilt(l).colliders, m.s.contHeight);
      // Metre by metre from the gate, with the feet of a player: no wall, no water, no cliff. Nobody leaves the town on his way.
      const key = (x: number, z: number): number => (x + 512) * 1024 + z + 512, seen = new Set<number>(), open: [number, number][] = [], d = Math.hypot(g.x - n.x, g.z - n.z), start: [number, number] = [Math.round(g.x - ((g.x - n.x) / d) * 3 - n.x), Math.round(g.z - ((g.z - n.z) / d) * 3 - n.z)];
      const free = (x: number, z: number): boolean => { const X = n.x + x, Z = n.z + z, c = m.s.resolveCollisions(w, X, Z, 0.4); return Math.hypot(c.x - X, c.z - Z) < 0.02 && (m.s.waterAt(X, Z)?.depth ?? 0) < 0.8; }, inTown = (x: number, z: number): boolean => { let odd = false; const q = ring.line, X = n.x + x, Z = n.z + z; for (let i = 0, k = q.length - 1; i < q.length; k = i++) { const a = q[i]!, b = q[k]!; if (a.z > Z !== b.z > Z && X < ((b.x - a.x) * (Z - a.z)) / (b.z - a.z) + a.x) odd = !odd; } return odd; };
      open.push(start); seen.add(key(...start)); for (const [x, z] of open) for (const [i, k] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const X = x + i, Z = z + k; if (Math.abs(X) > R || Math.abs(Z) > R || seen.has(key(X, Z)) || !inTown(X, Z) || !free(X, Z) || Math.abs(m.s.contHeight(n.x + X, n.z + Z) - m.s.contHeight(n.x + x, n.z + z)) > m.s.CONTINENT_CLIMB) continue; seen.add(key(X, Z)); open.push([X, Z]); }
      const off = (q: { x: number; z: number }): number => { let best = Infinity; for (let i = -4; i <= 4; i++) for (let k = -4; k <= 4; k++) { const x = Math.round(q.x - n.x) + i, z = Math.round(q.z - n.z) + k; if (seen.has(key(x, z))) best = Math.min(best, Math.hypot(n.x + x - q.x, n.z + z - q.z)); } return best; };
      expect(open.length, n.name).toBeGreaterThan(1500);
      const lost = [...l.foes.filter((q) => q.stage !== undefined).map((q) => ({ what: q.key, d: off(q), most: q.up === undefined ? 1.2 : 3 })), ...l.things.filter((q) => q.kind === 'street').map((q) => ({ what: q.key, d: off(q), most: 2.3 })), ...l.stages.map((q, i) => ({ what: `stage ${i}`, d: off(q), most: 1.2 })), { what: 'captain', d: off(n.captain), most: 2 }].filter((q) => q.d > q.most);
      expect(lost.map((q) => `${n.name}, parts ${parts}: ${q.what} ${q.d.toFixed(1)}`)).toEqual([]);
    }
  });
  it('whoever is called comes out of a door behind the wall, and there is a way from it to his post', () => {
    const f = m.st.warIn(m.world.createWorld([m.s.CONTINENT], 3, 0, { start: 'continent' }).startZone)!;
    for (const n of m.f.FRONT_PLAN.nodes.filter((q) => m.f.streetsOf(q))) for (const parts of [0, 4]) {
      const l = m.f.layout(n, state(), { fallen: [], parts }), w = m.s.createCollisionWorld({ minX: n.x - 400, maxX: n.x + 400, minZ: n.z - 400, maxZ: n.z + 400 }, m.f.layoutBuilt(l).colliders, m.s.contHeight), lost: string[] = [];
      for (const q of l.foes.filter((o) => o.stage !== undefined && o.up === undefined)) { const door = m.streets.doorNear(f, { id: n.id, layout: l }, q); if (!door) lost.push(`${q.key} no door`); else if (!m.f.behindWall(n, door)) lost.push(`${q.key} out of a door before the wall`); else if (!m.path.searchWay(w, door, { x: q.x, z: q.z }).advance(2000)) lost.push(`${q.key} no way`); }
      expect(lost, `${n.name}, parts ${parts}`).toEqual([]);
    }
  }, 60_000);
  it('is gone when the place is ours, but for what the fight has left', () => { for (const n of towns()) { const l = m.f.layout(n, state({ phase: 'front', growth: 1 })); expect(l.things.some((q) => q.kind === 'street')).toBe(false); expect(l.foes.some((q) => q.stage !== undefined)).toBe(false); expect(l.structures.some((q) => q.kind === 'scaffold' || q.kind === 'host_beacon')).toBe(false); } });
});

describe('the way through by rules alone', () => {
  const id = 'field.8' as NodeId;
  /** Our siege camp before it, with everything. */
  const besiege = (w: War, to: NodeId): void => { w.nodes[to].before = { from: m.f.linksOf(m.field.FIELD, to).find((l) => m.f.isOurs(w.nodes[l.to]))!.to, given: 99, need: 99, built: 1, engines: 9, rolling: 0, making: 0, wagonAt: 1e15 }; };
  /** Before the open gate of the stronghold: its camps are down, both places before it are ours. */
  const before = (online = 1): ReturnType<typeof m.crowd.game> => {
    const g = m.crowd.game(1); for (const n of ['field.6', 'field.7'] as NodeId[]) { g.do({ t: 'phase', node: n, to: 'front' }); g.war.nodes[n].plots.workshop = 1; } besiege(g.war, id); g.pass(MIN, { online, near: { [id]: online } });
    g.war.nodes[id].camps.forEach((c, camp) => g.do({ t: 'camp', node: id, camp, worth: c.men })); expect(m.f.whyInside(m.field.FIELD, g.war, id)).toBe('ward'); g.do({ t: 'ward', node: id }); return g;
  };
  const q = (g: ReturnType<typeof before>) => g.war.nodes[id].siege!, fell = (g: ReturnType<typeof before>, stage: 0 | 1 | 2, n = 99): void => { g.do({ t: 'street', node: id, stage, officer: true }); for (let i = 0; i < n && q(g).won === stage && q(g).stages[stage]!.men > 0; i++) g.do({ t: 'street', node: id, stage }); };
  const push = (g: ReturnType<typeof before>, online = 1): void => { g.pass(m.f.STREET.pushMs + 2000, { online, near: { [id]: online } }); expect(m.crowd.said(g, 'push').length).toBeGreaterThan(0); while (q(g).push) { g.do({ t: 'push', node: id }); if (q(g).push?.until === null) g.pass(m.f.STREET.againMs + 1000, { online, near: { [id]: online } }); } };
  it('goes from stage to stage: whoever is left runs to the next, and they come once for what they have lost', () => {
    const g = before(), here = { online: 1, near: { [id]: 1 } }; expect(q(g).won).toBe(0); const next = q(g).stages[1]!.men;
    fell(g, 0); expect(q(g).won).toBe(1); const s = m.crowd.said(g, 'street')[0]!; expect(s).toMatchObject({ stage: 0 }); expect(s.t === 'street' && s.left > 0).toBe(true);
    g.pass(m.f.STREET.runMs + 2000, here); expect(q(g).stages[1]!.men).toBe(next + (s.t === 'street' ? s.left : 0));
    // Until they have been beaten off nothing goes further.
    push(g); fell(g, 1); expect(q(g).won).toBe(1);
    // The beacon burns: they keep coming. Out: it is done.
    g.pass(2 * MIN, here); g.do({ t: 'street', node: id, stage: 1 }); g.pass(70_000, here); expect(q(g).stages[1]!.men).toBeGreaterThan(0); expect(q(g).won).toBe(1);
    g.do({ t: 'thing', node: id, key: 'beacon' }); fell(g, 1); expect(q(g).won).toBe(2); push(g);
    const full = q(g).stages[2]!.full; g.do({ t: 'thing', node: id, key: 'store' }); expect(q(g).stages[2]!.full).toBeLessThan(full);
    fell(g, 2); expect(q(g).won).toBe(3); expect(g.war.nodes[id].captain).toBe('out');
    // Three have the say.
    for (const who of m.f.STREET.say.slice(0, 2)) g.do({ t: 'captain', node: id, who }); expect(g.war.nodes[id].phase).toBe('enemy'); g.do({ t: 'captain', node: id, who: m.f.STREET.say[2] });
    // The land has fallen, our wagons are nearly there, and then it is ours.
    expect(g.war.lands.field!.wonAt).not.toBeNull(); expect(g.war.nodes[id].phase).toBe('staging'); expect(m.crowd.said(g, 'won')).toHaveLength(1); g.pass(4 * MIN, here); expect(g.war.nodes[id].phase).toBe('front'); expect(g.war.nodes[id].growth).toBe(1); expect(g.war.nodes[id].siege).toBeUndefined();
  });
  it('what is ours stays ours for twenty minutes without anybody, and as long as somebody is about', () => {
    const g = before(); fell(g, 0); push(g); g.pass(60 * MIN, { online: 1, near: { [id]: 1 } }, 5000); expect(q(g).won).toBe(1); expect(g.war.nodes[id].camps.slice(0, 3).map((c) => c.men)).toEqual([0, 0, 0]);
    g.pass(m.f.STREET.holds - MIN, { online: 1 }, 5000); expect(q(g).won).toBe(1); g.pass(2 * MIN, { online: 1 }, 5000); expect(q(g).won).toBe(0); expect(m.crowd.said(g, 'streetsLost')).toHaveLength(1);
    // And then they spread out again, a squad after the other: but whoever has fallen is missing, until a column comes.
    g.pass(30 * MIN, { online: 1 }, 5000); for (const c of q(g).stages) { expect(c.men).toBeGreaterThan(c.full * 0.5); expect(c.men).toBeLessThan(c.full); expect(c.officer).toBe(true); }
  });
  it('half a stage that nobody can get at does not keep everybody waiting for ever', () => {
    const g = before(), full = q(g).stages[0]!.full; g.do({ t: 'street', node: id, stage: 0, officer: true }); while (q(g).stages[0]!.men > full * 0.2) g.do({ t: 'street', node: id, stage: 0 }); expect(q(g).won).toBe(0); g.pass(m.f.STREET.wearyMs + 5000, { online: 1, near: { [id]: 1 } }); expect(q(g).won).toBe(1);
  });
  it('nothing of it is lost at night: with nobody of ours on at all the time stands still, and nobody hangs the ward again', () => {
    const g = before(); fell(g, 0); push(g); g.pass(9 * 60 * MIN, { online: 0 }, 30_000); expect(q(g).won).toBe(1); expect(m.f.whyInside(m.field.FIELD, g.war, id)).toBe('streets');
    // Somebody is back, and goes somewhere else.
    g.pass(m.f.STREET.holds + 2 * MIN, { online: 1 }, 5000); expect(q(g).won).toBe(0);
  });
  it('whoever leaves a camp standing before the walls has its men at his back', () => {
    const g = before(); g.war.nodes[id].camps[0]!.men = 6; const men = q(g).stages[0]!.men; g.do({ t: 'street', node: id, stage: 0 }); for (let i = 0; i < 4; i++) { g.pass(30_000, { online: 1, near: { [id]: 1 } }); q(g).stages[0]!.hitAt = g.war.now; }
    expect(m.crowd.said(g, 'sent').length).toBeGreaterThan(0); expect(g.war.nodes[id].camps[0]!.men).toBeLessThan(6); expect(q(g).stages[0]!.men + q(g).stages[0]!.due).toBeGreaterThan(men - 1);
  });
  it('there are as many of them whoever comes, and a stage does not break as long as its officer stands', () => {
    const one = before(1), many = before(40); for (const k of [0, 1, 2] as const) { expect(q(many).stages[k]!.full).toBe(q(one).stages[k]!.full); expect(q(one).stages[k]!.full).toBe(m.f.stageMen(m.f.nodeOf(m.field.FIELD, id), k)); }
    for (let i = 0; i < 200; i++) one.do({ t: 'street', node: id, stage: 0 }); expect(q(one).won).toBe(0); expect(q(one).stages[0]!.men).toBe(1); one.do({ t: 'street', node: id, stage: 0, officer: true }); expect(q(one).won).toBe(1); expect(m.crowd.said(one, 'officer')).toHaveLength(1);
  });
  it('comes back from paper as it was', async () => {
    const { changeOf, warFrom } = await import('../src/world/frontline/war/save.ts'), g = before(); fell(g, 0); g.pass(5000, { online: 1, near: { [id]: 1 } }); const c = JSON.parse(JSON.stringify(changeOf(g.war, null, []))) as ReturnType<typeof changeOf>;
    expect({ ...warFrom(m.field.FIELD, { lands: c.lands, budget: c.budget, now: c.now, next: c.next, nodes: c.nodes!, convoys: [...c.convoys!], more: c.more! }), online: 1 }).toEqual(g.war);
  });
});

describe('the way through while somebody is there', () => {
  function game() {
    const world = m.world.createWorld([m.s.CONTINENT], 3, 0, { start: 'continent' }), zone = world.startZone, f: FrontWar = m.st.warIn(zone)!, seat = f.plan.nodes.find(m.f.isSeat)!, id = seat.id; let now = 0;
    const p: PlayerEntity = m.world.spawnPlayer(zone, 'Orla', 'warrior'); p.god = true;
    const g = {
      zone, f, p, id, seat, node: () => f.war.nodes[id], siege: () => f.war.nodes[id].siege!, site: () => f.sites.get(id)!,
      step(ms: number) { for (let t = 0; t < ms; t += 50) { p.lastInputAt = now; m.world.tickWorld(world, now += 50); for (const q of zone.faults.splice(0)) throw new Error(q.what, { cause: q.err }); } },
      until(ok: () => boolean, ms: number) { for (let t = 0; t < ms; t += 250) { if (ok()) return true; g.step(250); } return ok(); },
      to(x: number, z: number) { m.tele.teleportPlayer(zone, p, x, z); },
      men: (stage: number): EnemyEntity[] => [...zone.enemies.values()].filter((e) => e.state !== 'dead' && m.people.frontSpawn(e.slot?.spawn)?.front === id && m.people.frontSpawn(e.slot?.spawn)?.stage === stage),
      out: (t: string): EnemyEntity[] => [...f.foes].filter(([, r]) => r.t === t).flatMap(([k]) => { const e = zone.enemies.get(k); return e && e.state !== 'dead' ? [e] : []; }),
      kill(e: EnemyEntity) { m.death.die(zone, e, p.id); },
      /** Presses F and waits. */
      use(key: ThingKey) { const e = [...zone.npcs.values()].find((o) => m.st.roleOf(o)?.key === `street.${key}`)!; expect(e, key).toBeDefined(); g.to(e.move.x, e.move.z); g.step(200); for (let i = 0; i < 6 && !g.siege().done.includes(key); i++) { if (!p.casting) m.inter.interact(zone, p, e.id, zone.now); g.until(() => g.siege().done.includes(key) || !p.casting, 9000); } expect(g.siege().done).toContain(key); },
    };
    for (const n of f.plan.nodes) if (m.f.landOf(n.id) === m.f.landOf(id) && n !== seat && n.ring > 0) { m.run.act(f, { t: 'phase', node: n.id, to: 'front' }); Object.assign(f.war.nodes[n.id], { growth: 2, garrison: 10, plots: { board: 1, shrine: 1, palisade: 1, barracks: 1, workshop: 1 } }); }
    f.war.nodes[id].before = { from: m.f.linksOf(f.plan, id).find((l) => m.f.isOurs(f.war.nodes[l.to]))!.to, given: 99, need: 99, built: 1, engines: 9, rolling: 0, making: 0, wagonAt: 1e15 };
    g.to(seat.x, seat.z); g.step(3000); f.war.nodes[id].camps.forEach((c, camp) => m.run.act(f, { t: 'camp', node: id, camp, worth: c.men })); m.run.act(f, { t: 'ward', node: id }); g.step(3000); return g;
  }
  it('they stand in what is there, run when it breaks, come back for it once, and with the last three the land falls', () => {
    const g = game(); if (g.f.war.front) g.f.war.front.food = { ...g.f.war.front.food, [g.id]: 0 }; /* Starved by now. */ expect(m.f.whyInside(g.f.plan, g.f.war, g.id)).toBe('streets');
    expect(g.men(0)).toHaveLength(g.siege().stages[0]!.men); expect(g.men(0).some((e) => e.perch !== undefined && e.move.y > g.zone.collision.height(e.move.x, e.move.z) + 1)).toBe(true); expect(g.men(1).length).toBeGreaterThan(4);
    // The kettle runs where they stand.
    const hurt = g.men(0); g.use('pitch'); expect(hurt.some((e) => e.state === 'dead' || e.hp < e.stats.maxHp * 0.6)).toBe(true);
    for (let i = 0; i < 90 && g.siege().won === 0; i++) { const e = g.men(0)[0]; if (e) g.kill(e); g.step(100); } expect(g.siege().won).toBe(1);
    // Nobody vanishes: whoever is left is on his way, and is counted where he runs to.
    const due = g.siege().stages[1]!.due; g.step(1100); expect(g.out('flee').length).toBeGreaterThanOrEqual(Math.min(1, due)); const o = g.site().layout!.stages[0]!; g.to(o.x, o.z);
    // Whoever falls now wakes up in our siege camp, one street behind those who hold the next one; and two of ours hold the first.
    const camp = m.before.campSpot(g.f, g.id)!; expect(m.hands.wakeAt(g.zone, o.x + 30, o.z)).toMatchObject({ x: camp.x, z: camp.z }); expect(g.until(() => [...g.zone.npcs.values()].filter((e) => m.st.roleOf(e)?.key.startsWith('holds.0')).length === 2, 5000)).toBe(true);
    expect(g.until(() => g.out('push').length > 0, 70_000)).toBe(true); expect(g.out('push')).toHaveLength(Math.ceil(g.siege().push!.men)); for (const e of g.out('push')) g.kill(e); g.step(1500); expect(g.siege().push).toBeUndefined();
    g.use('beacon'); for (let i = 0; i < 130 && g.siege().won === 1; i++) { const e = g.men(1)[0]; if (e) g.kill(e); g.step(250); } expect(g.siege().won).toBe(2); expect(m.hands.wakeAt(g.zone, o.x + 30, o.z)).toMatchObject({ x: o.x, z: o.z });
    expect(g.until(() => g.out('push').length > 0, 70_000)).toBe(true); for (const e of g.out('push')) g.kill(e); g.step(1500);
    g.use('bell'); for (let i = 0; i < 130 && g.siege().won === 2; i++) { const e = g.men(2)[0]; if (e) g.kill(e); g.step(250); } expect(g.siege().won).toBe(3); expect(g.node().captain).toBe('out');
    const c = g.seat.captain; g.to(c.x + Math.sin(c.yaw) * 12, c.z + Math.cos(c.yaw) * 12);
    const say = (): EnemyEntity[] => [...g.zone.enemies.values()].filter((e) => { const q = e.state === 'dead' ? null : m.people.frontSpawn(e.slot?.spawn); return q?.front === g.id && m.f.STREET.say.some((k) => k === q.key); });
    expect(g.until(() => say().length === 3, 8000)).toBe(true); g.kill(say()[0]!); g.step(1500); expect(g.node().phase).toBe('enemy'); expect(say()).toHaveLength(2); for (const e of say()) g.kill(e);
    expect(g.f.war.lands[m.f.landOf(g.id)]!.wonAt).not.toBeNull(); expect(g.node().phase).toBe('staging');
    // Those who lived there are on the road, and in a while nobody of them is left; our wagons roll in meanwhile.
    expect(g.out('flee').length).toBeGreaterThan(8); expect(g.until(() => g.node().phase === 'front', 5 * MIN)).toBe(true); expect(g.until(() => g.out('flee').filter((e) => e.threat.entries.size === 0 && Math.hypot(e.move.x - g.seat.x, e.move.z - g.seat.z) < 90).length === 0, 60_000)).toBe(true);
  }, 240_000);
});
