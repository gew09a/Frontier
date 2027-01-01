import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { EnemyEntity, PlayerEntity } from '../src/sim/entities.ts';
import type { NodeId, OutpostId, War } from '@frontier/shared/frontline';

/** A place that is shut in: who is counted there and who is seen, what hunger does while people of ours stand on the ring, who holds a post, and that a fort has one way in. World and front have to be named before the first module of the game is loaded. */
vi.hoisted(() => { process.env.WORLD = 'frontline'; process.env.FRONT = '1'; });
const load = async () => ({ s: await import('@frontier/shared'), f: await import('@frontier/shared/frontline'), land: await import('../src/world/land.ts'), world: await import('../src/sim/world.ts'), tele: await import('../src/sim/teleport.ts'), build: await import('../src/sim/building.ts'), state: await import('../src/world/frontline/war/state.ts'), death: await import('../src/sim/combat/death.ts'), o: await import('../src/world/frontline/outposts/state.ts') });
let m: Awaited<ReturnType<typeof load>>;
beforeAll(async () => { m = await load(); m.land.installRealLand(); }, 120_000);
const MIN = 60_000;

/** A place with a ring of ours round it, and six of us who stand on that ring all the time. */
function ringed(name: string, food: number): { id: NodeId; w(): War; pass(min: number, us?: number): { sallies: number; strays: number } } {
  const plan = m.f.FRONT_PLAN, net = m.f.outpostNet(plan), d = plan.nodes.find((n) => n.name === name)!; let w = m.f.newWar(plan, 0, 1); w = { ...w, now: 3 * 60 * MIN, front: m.f.openFront(plan, w, null) };
  for (const s of net.sites) { const r = Math.hypot(s.x - d.x, s.z - d.z); if (s.post && r < 620) w = m.f.deed(plan, w, { t: 'front', d: { t: 'give', id: s.id as OutpostId, by: 'ours', men: 9, built: 3 } }).war; }
  const fill = (): void => { w = { ...w, front: { ...w.front!, food: { ...w.front!.food, [d.id]: food } } }; };
  return { id: d.id, w: () => w, pass(min, us = 6) {
    let sallies = 0, strays = 0; const seen = new Set<number>();
    for (let t = 0; t < min; t += 0.5) { fill(); w = m.f.advance(plan, w, { now: w.now + MIN / 2, online: us, near: { [d.id]: us }, posts: { near: {}, seen: new Set() } }).war; for (const b of w.front!.bands) if (b.why === 'sally' && b.home === d.id && !seen.has(b.id)) { seen.add(b.id); sallies++; } if (t > 2) strays = Math.max(strays, m.f.onFeet(w.nodes[d.id]) - m.f.menAt(w, d.id)); }
    return { sallies, strays };
  } };
}
describe('a place that is shut in', () => {
  it('goes hungry and strikes out while people of ours stand on the ring: that alone is no assault', () => {
    const r = ringed('Longbridge', 0.5), whole = m.f.wholeAt(m.f.FRONT_PLAN, r.id); expect(m.f.onFeet(r.w().nodes[r.id])).toBe(whole); const { sallies, strays } = r.pass(75), fed = m.f.fedShare(r.w().front!, r.id);
    expect(r.w().front!.towns?.[r.id]?.cut).toBeDefined(); expect(fed).toBeLessThan(0.75); expect(m.f.menAt(r.w(), r.id)).toBeLessThanOrEqual(Math.round(whole * fed) + 1); expect(sallies).toBeGreaterThan(0); expect(strays).toBeLessThanOrEqual(1);
  }, 120_000);
  it('with nothing left to eat shows nobody who is not counted', () => { const r = ringed('Longbridge', 0), { strays } = r.pass(20), n = r.w().nodes[r.id]; expect(m.f.menAt(r.w(), r.id)).toBeLessThan(m.f.wholeAt(m.f.FRONT_PLAN, r.id) * 0.4); expect(strays).toBeLessThanOrEqual(1); expect(n.quarters.some((q) => q.officer && q.men < 1)).toBe(false); }, 120_000);
  it('with half its stores gone is not full again as soon as somebody attacks it: whoever lies ready inside takes the place of the fallen, and no more', () => {
    const r = ringed('Longbridge', 0.3); r.pass(75); const plan = m.f.FRONT_PLAN, lean = m.f.onFeet(r.w().nodes[r.id]), whole = m.f.wholeAt(plan, r.id), ready = m.f.fieldAt(plan, r.w(), r.id); expect(lean).toBeLessThan(whole * 0.65); expect(ready).toBeGreaterThan(50); let w = r.w(), most = 0;
    for (let t = 0; t < 40; t++) { const q = w.nodes[r.id].quarters.findIndex((c) => c.men > 2); w = m.f.deed(plan, w, { t: 'quarter', node: r.id, quarter: q, worth: 2 }).war; w = m.f.advance(plan, { ...w, front: { ...w.front!, food: { ...w.front!.food, [r.id]: 0.3 } } }, { now: w.now + MIN / 2, online: 12, near: { [r.id]: 12 }, posts: { near: {}, seen: new Set() } }).war; most = Math.max(most, m.f.onFeet(w.nodes[r.id])); }
    expect(m.f.fieldAt(plan, w, r.id)).toBeLessThan(ready - 30); expect(most).toBeLessThanOrEqual(lean + 9);
  }, 120_000);
  it('once one of them has fallen in there it is an assault, as long as somebody is about: nobody spreads out again and nobody sets out', () => {
    const r = ringed('Longbridge', 1); let w = r.w(); const plan = m.f.FRONT_PLAN; r.pass(1); w = m.f.deed(plan, r.w(), { t: 'quarter', node: r.id, quarter: 0 }).war; expect(m.f.isAssault(w.nodes[r.id], w.now)).toBe(true);
    for (let t = 0; t < 14; t++) w = m.f.advance(plan, w, { now: w.now + MIN, online: 6, near: { [r.id]: 6 }, posts: { near: {}, seen: new Set() } }).war; expect(w.now - w.nodes[r.id].aboutAt).toBe(0);
    for (let t = 0; t < 50; t++) w = m.f.advance(plan, w, { now: w.now + MIN, online: 6, near: { [r.id]: 6 }, posts: { near: {}, seen: new Set() } }).war; expect(m.f.isAssault(w.nodes[r.id], w.now)).toBe(false);
  }, 120_000);
});
describe('a town that is open', () => {
  it('shows nobody who has marched out of it, also right after a fight there', () => {
    const plan = m.f.FRONT_PLAN, d = plan.nodes.find((n) => n.name === 'Longbridge')!; let w = m.f.newWar(plan, 0, 1); w = { ...w, now: 3 * 60 * MIN, front: m.f.openFront(plan, w, null) }; w = m.f.deed(plan, w, { t: 'quarter', node: d.id, quarter: 0 }).war; expect(m.f.isAssault(w.nodes[d.id], w.now)).toBe(true); w.budget[d.id]! -= 25;
    w = m.f.advance(plan, w, { now: w.now + 1000, online: 12, near: {}, posts: { near: {}, seen: new Set() } }).war; expect(m.f.onFeet(w.nodes[d.id])).toBeLessThanOrEqual(m.f.menAt(w, d.id) + 0.5);
  }, 120_000);
  it('gets no more help than finds room in what is still theirs: nobody waits in it whom one never sees', () => {
    const plan = m.f.FRONT_PLAN, d = plan.nodes.find((n) => n.name === 'Longbridge')!; let w = m.f.newWar(plan, 0, 1); w = { ...w, now: 3 * 60 * MIN, front: m.f.openFront(plan, w, null) };
    // Twenty-four of us have taken all of it but one camp and the quarter of the officer.
    const n = w.nodes[d.id]; n.camps.forEach((c, i) => { if (i > 0) c.men = 0; }); n.quarters.forEach((c, i) => { if (i < n.quarters.length - 1) c.men = 0; }); w.budget[d.id] = m.f.onFeet(n); let most = 0, sent = 0; const seen = new Set<number>();
    for (let t = 0; t < 60; t++) { const q = w.nodes[d.id].quarters.length - 1; if (w.nodes[d.id].quarters[q]!.men > 6) w = m.f.deed(plan, w, { t: 'quarter', node: d.id, quarter: q }).war; w = m.f.advance(plan, w, { now: w.now + MIN / 2, online: 24, near: { [d.id]: 24 }, inside: { [d.id]: 24 }, posts: { near: {}, seen: new Set() } }).war; for (const b of w.front!.bands) if (b.why === 'help' && !seen.has(b.id)) { seen.add(b.id); sent += b.men; } most = Math.max(most, m.f.menAt(w, d.id) - m.f.onFeet(w.nodes[d.id])); }
    expect(sent).toBeGreaterThan(5); expect(most).toBeLessThan(30);
  }, 120_000);
  it('is what it was when our banner in it falls: nobody is there again who had gone hungry, or had gone out of it', () => {
    const r = ringed('Longbridge', 0.3); r.pass(20); const plan = m.f.FRONT_PLAN, ready = m.f.fieldAt(plan, r.w(), r.id), whole = m.f.wholeAt(plan, r.id); let w = r.w(); const on = (min: number): void => { for (let t = 0; t < min; t++) w = m.f.advance(plan, w, { now: w.now + MIN, online: 12, near: {}, posts: { near: {}, seen: new Set() } }).war; };
    w = m.f.deed(plan, w, { t: 'captain', node: r.id }).war; expect(w.nodes[r.id].phase).toBe('contested'); on(3); expect(w.front!.food?.[r.id]).toBeCloseTo(0.3, 1); for (let i = 0; i < 60 && w.nodes[r.id].phase === 'contested'; i++) on(1);
    expect(w.nodes[r.id].phase).toBe('enemy'); expect(m.f.fieldAt(plan, w, r.id)).toBeLessThanOrEqual(ready + 1); expect(m.f.fieldAt(plan, w, r.id)).toBeGreaterThan(ready * 0.5); expect(m.f.menAt(w, r.id)).toBeLessThanOrEqual(whole * m.f.fedShare(w.front!, r.id) + 1);
  }, 120_000);
});
describe('a street that has been taken', () => {
  it('is come for by men who are counted, and each of them is missing afterwards', () => {
    const plan = m.f.FRONT_PLAN, d = plan.nodes.find((n) => m.f.streetsOf(n))!; let w = m.f.newWar(plan, 0, 1); w = { ...w, now: 60 * MIN, front: m.f.openFront(plan, w, null) }; const n = w.nodes[d.id], siege = m.f.newSiege(d, w.now);
    for (const c of [...n.camps, ...n.quarters]) c.men = 0; siege.won = 1; siege.stages[0]!.men = 0; siege.push = { stage: 0, men: 12, at: w.now, until: null, more: 0 }; n.siege = siege; n.aboutAt = siege.aboutAt = w.now; siege.stages[1]!.hitAt = w.now; w.budget[d.id] = siege.stages[1]!.men + siege.stages[2]!.men;
    const had = w.budget[d.id]!; w = m.f.advance(plan, w, { now: w.now + 1000, online: 20, near: { [d.id]: 20 }, posts: { near: {}, seen: new Set() } }).war; expect(w.nodes[d.id].siege!.push!.until).not.toBeNull(); expect(m.f.menAt(w, d.id)).toBeGreaterThanOrEqual(had + 12);
    for (let i = 0; i < 12; i++) w = m.f.deed(plan, w, { t: 'push', node: d.id }).war; expect(m.f.onFeet(w.nodes[d.id])).toBeLessThanOrEqual(m.f.menAt(w, d.id) + 0.5);
  });
});

describe('what one is told', () => { it('speaks of one soldier as one', () => { const say = (n: number): string => m.f.say(m.f.FRONT_PLAN, { t: 'outpostAsked', id: m.f.outpostNet(m.f.FRONT_PLAN).sites.find((q) => q.post)!.post!.id, by: 'ours', men: n } as never)!.text; expect(say(1)).toMatch(/^1 Vhar soldier is attacking/); expect(say(3)).toMatch(/^3 Vhar soldiers are attacking/); }); });
describe('a town whose ward is spoken down', () => {
  it('has those who run out at the speakers missing in its streets, and has them back when they come in again', () => {
    const plan = m.f.FRONT_PLAN, d = plan.nodes.find((n) => m.f.streetsOf(n))!; let w = m.f.newWar(plan, 0, 1); w = { ...w, now: 60 * MIN, front: m.f.openFront(plan, w, null) }; w.nodes[d.id].siege = m.f.newSiege(d, w.now); const had = m.f.menAt(w, d.id), up = m.f.onFeet(w.nodes[d.id]);
    for (let i = 0; i < 9; i++) w = m.f.deed(plan, w, { t: 'sally', node: d.id, men: 1 }).war; expect(m.f.menAt(w, d.id)).toBe(had - 9); expect(m.f.onFeet(w.nodes[d.id])).toBe(up - 9);
    for (let i = 0; i < 4; i++) w = m.f.deed(plan, w, { t: 'sally', node: d.id, men: -1 }).war; expect(m.f.menAt(w, d.id)).toBe(had - 5); expect(m.f.onFeet(w.nodes[d.id])).toBe(up - 5);
  });
});

function game() {
  const world = m.world.createWorld([m.s.CONTINENT], 3, 0, { start: 'continent' }), zone = world.startZone, p: PlayerEntity = m.world.spawnPlayer(zone, 'Orla', 'warrior'); p.god = true; let now = 0; const f = m.state.warIn(zone)!;
  return { zone, p, f, /** `still`: he touches no key. */ step(ms: number, still = false) { for (let t = 0; t < ms; t += 50) { if (!still) p.lastInputAt = now; m.world.tickWorld(world, now += 50); p.outbox.length = 0; for (const q of zone.faults.splice(0)) throw new Error(q.what, { cause: q.err }); } } };
}
describe('whoever holds a post', () => {
  it('holds it as long as he stands there, without touching a key for six minutes', () => {
    const g = game(); g.step(1000); const d = m.o.postNear(g.f, g.f.plan.portal.x, g.f.plan.portal.z, (id) => { const w = g.f.war.front!.posts[id]!; return w.by === 'theirs' && w.men >= 2 && w.built < 2; })!; m.tele.teleportPlayer(g.zone, g.p, d.x + 3, d.z + 3); g.step(2000);
    // Nobody can join it, and nobody comes for it: he waits.
    const q = (): NonNullable<typeof g.f.war.front>['posts'][OutpostId] => g.f.war.front!.posts[d.id]!; for (const e of [...g.zone.enemies.values()]) if (m.o.outpostSpawn(e.slot?.spawn)?.outpost === d.id) { e.credit.add(g.p.id); m.death.die(g.zone, e, g.p.id); } g.step(32_000); expect(q().held?.by).toBe('ours');
    for (let i = 0; i < 12; i++) { const h = q().held; if (!h) break; h.sentAt = g.f.war.now + 60 * MIN; h.nextAt = g.f.war.now + 60 * MIN; g.f.war.front!.bands = g.f.war.front!.bands.filter((b) => b.via.at(-1) !== d.id); g.step(30_000, true); } expect(g.zone.now - g.p.lastInputAt).toBeGreaterThan(5.5 * MIN); expect(q().held?.by).toBe('ours');
  }, 240_000);
});
describe('whoever stands between two posts', () => {
  it('is at both of them, and counts once where they add up how many of us there are', async () => {
    const fight = await import('../src/world/frontline/outposts/fight.ts'), g = game(); g.step(1000); const all = m.f.outpostNet(g.f.plan).sites.flatMap((q) => (q.post ? [q.post] : [])), pair = all.flatMap((a) => all.flatMap((b) => { const r = Math.hypot(a.x - b.x, a.z - b.z); return a.id < b.id && r > 60 && r < 90 ? [[a, b] as const] : []; }))[0]!;
    m.tele.teleportPlayer(g.zone, g.p, (pair[0].x + pair[1].x) / 2, (pair[0].z + pair[1].z) / 2); g.step(3000); const q = fight.aboutPosts(g.f)!, sum = (v: Partial<Record<OutpostId, number>>): number => Object.values(v).reduce((n: number, k) => n + (k ?? 0), 0); expect(sum(q.near)).toBeGreaterThan(1); expect(sum(q.heads)).toBe(1);
  }, 240_000);
});
describe('a quarter that is being stormed', () => {
  it('gets its new men running, out of a door or through the gate: nobody stands beside one of us all of a sudden', async () => {
    const people = await import('../src/world/frontline/war/people.ts'), g = game(); g.step(1000); const d = g.f.plan.nodes.find((n) => n.name === 'Longbridge')!, n = (): War['nodes'][NodeId] => g.f.war.nodes[d.id], q = m.f.quartersOf(d)[1]!; m.tele.teleportPlayer(g.zone, g.p, q.x, q.z); g.step(8000);
    const there = (): EnemyEntity[] => [...g.zone.enemies.values()].filter((e) => { const o = people.frontSpawn(e.slot?.spawn); return e.state !== 'dead' && o?.front === d.id && o.quarter === 1; }), all = there(); expect(all.length).toBeGreaterThan(8);
    for (const e of all.slice(0, 7)) { e.credit.add(g.p.id); m.death.die(g.zone, e, g.p.id); } g.step(3000); const was = new Set(there().map((e) => e.id)), left = n().quarters[1]!.men; expect(left).toBeLessThan(all.length); n().quarters[1]!.men = left + 6; g.f.war.budget[d.id]! += 6;
    const first = new Map<number, number>(); for (let t = 0; t < 6000; t += 50) { g.step(50); for (const e of there()) if (!was.has(e.id) && !first.has(e.id)) first.set(e.id, Math.hypot(e.move.x - e.slot!.spawn.x, e.move.z - e.slot!.spawn.z)); } expect(first.size).toBe(6); for (const far of first.values()) expect(far).toBeGreaterThan(4);
  }, 240_000);
});
describe('a fort', () => {
  it('has one way in: with the gate shut nobody walks in beside it, wherever it lies', () => {
    const { zone, f } = game(), net = m.f.outpostNet(f.plan), c = zone.collision, G = 0.5, R = 44, N = (2 * R) / G + 1, open: string[] = [], free = (x: number, z: number): boolean => { const q = m.s.resolveCollisions(c, x, z, 0.45); return Math.hypot(q.x - x, q.z - z) < 0.02; }; expect(net.keys.length).toBeGreaterThan(40);
    for (const i of net.keys) {
      const d = net.sites[i]!.post!, t = m.f.thingsAt(f.plan, d, { side: 'theirs', level: 16, gone: false, shut: true }), { fire } = m.f.yardOf(f.plan, d, 'theirs'); m.build.putUp(zone, 'try', m.f.builtOf(t.structures, t.clears));
      const at = (k: number): { x: number; z: number } => ({ x: fire.x - R + (k % N) * G, z: fire.z - R + Math.floor(k / N) * G }), been = new Uint8Array(N * N), list: number[] = [], mid = (N * N - 1) / 2; for (const o of [4, -4, 4 * N, -4 * N, 6, -6, 6 * N, -6 * N]) { const q = at(mid + o); if (free(q.x, q.z)) { been[mid + o] = 1; list.push(mid + o); } } expect(list.length, d.id).toBeGreaterThan(0);
      for (const k of list) { const p = at(k); if (Math.hypot(p.x - fire.x, p.z - fire.z) > 39) { open.push(`${d.id} ${d.lie}`); break; } for (const o of [1, -1, N, -N]) { const j = k + o; if (j < 0 || j >= N * N || been[j]) continue; const q = at(j); if (!free(q.x, q.z) || Math.abs(c.height(q.x, q.z) - c.height(p.x, p.z)) > G * m.s.CONTINENT_CLIMB + 0.25 || !free((p.x + q.x) / 2, (p.z + q.z) / 2)) continue; been[j] = 1; list.push(j); } }
      m.build.putUp(zone, 'try', null);
    }
    expect(open).toEqual([]);
  }, 240_000);
});
