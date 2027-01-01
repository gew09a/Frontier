import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { NpcEntity, PlayerEntity } from '../src/sim/entities.ts';
import type { World } from '../src/sim/world.ts';
import type { Zone } from '../src/sim/zone.ts';
import type { OutpostId, OutpostsAround, OutpostsWar, Places, WallWorks } from '@frontier/shared/frontline';

/** Our own line: heavily barricaded, all the way round, and manned at all times (the owner, 31 December). No outpost is known by its name here: on another land they lie elsewhere. */
vi.hoisted(() => { process.env.WORLD = 'frontline'; process.env.FRONT = '1'; });
const load = async () => ({ s: await import('@frontier/shared'), f: await import('@frontier/shared/frontline'), land: await import('../src/world/land.ts'), world: await import('../src/sim/world.ts'), tele: await import('../src/sim/teleport.ts'), state: await import('../src/world/frontline/war/state.ts'), o: await import('../src/world/frontline/outposts/state.ts'), run: await import('../src/world/frontline/war/run.ts'), walls: await import('../src/world/frontline/outposts/ours/walls.ts') });
let m: Awaited<ReturnType<typeof load>>;
beforeAll(async () => { m = await load(); m.land.installRealLand(); }, 120_000);
const MIN = 60_000;

/** By the rules alone: the portal is ours, all other places theirs. */
function rules() {
  const plan = m.f.FRONT_PLAN, home = m.f.homeOf(plan).id, net = m.f.outpostNet(plan); let garrison = 30; const side = (id: string) => (id === home ? 'ours' as const : 'theirs' as const), p: Places = { side, men: (id) => (id === home ? garrison : 200), spare: (id) => (id === home ? garrison - 9 : 60), move: (id, n) => { if (id === home) garrison += n; } };
  const g = { plan, net, p, o: m.f.beginOutposts(plan, p, 0), now: 0, site: (id: string) => m.f.siteNo(net, id),
    step(ms: number, near: Partial<Record<OutpostId, number>> = {}) { for (let t = 0; t < ms; t += 5000) { g.now += 5000; const o = m.f.copyOutposts(g.o), a: OutpostsAround = { now: g.now, online: 0, alarm: 0, dice: { dice: 7 }, near, news: [] }; m.f.tendOutposts(plan, o, p, 5000, a); g.o = o; } },
    lay: () => m.f.layOf(net, g.o, p, m.f.siteNo(net, home)), works: (id: string): WallWorks => m.f.wallWorks(net, (s) => m.f.siteNo(net, s), id)!, men: (w: OutpostsWar, by: string) => Object.values(w.posts).reduce((n, q) => n + (q.by === by ? q.men : 0), 0) };
  return g;
}

describe('our own line, by the rules', () => {
  it('runs all the way round our ground on the first morning, with nothing left open but water and rock', () => {
    const g = rules(), ids = Object.keys(g.o.line!); expect(ids.length).toBeGreaterThan(8); const works = ids.map(g.works), l = g.lay();
    for (const w of works) { const across = w.items.filter((q) => /^ours_(bank|baskets|wagon|abatis|pale|sacks|stores|gate)$/.test(q.it.kind)); let open = 0; for (const p of w.paces) if (!p.shut && !across.some((q) => Math.hypot(q.it.x - p.x, q.it.z - p.z) < 3.6)) open++; expect(open / w.paces.length, w.plan.id).toBeLessThan(0.06); }
    // Whoever goes straight out from the portal, whichever way, comes to it, or to the sea, before he is on their ground.
    const [n, x0, z0, step] = g.net.grid, home = g.net.sites[g.site(m.f.homeOf(g.plan).id)]!, near = (x: number, z: number): boolean => works.some((w) => w.paces.some((p) => Math.hypot(p.x - x, p.z - z) < 8)); let out = 0, missed = 0;
    for (let k = 0; k < 120; k++) { const a = (k / 120) * Math.PI * 2; let met = false; for (let d = 60; d < 1200; d += 6) { const x = home.x + Math.sin(a) * d, z = home.z + Math.cos(a) * d, i = Math.round((z - z0) / step) * n + Math.round((x - x0) / step), s = g.net.owner[i]!; if (near(x, z)) met = true; if (s < 0) break; if (l.side[s] === 'theirs') { out++; for (let q = d; q < d + 72 && !met; q += 6) met = near(home.x + Math.sin(a) * q, home.z + Math.cos(a) * q); if (!met) { missed++; console.log('open to', Math.round(x), Math.round(z)); } break; } } }
    expect(out).toBeGreaterThan(50); expect(missed / out).toBeLessThan(0.05);
  });
  it('is manned far better than theirs, and everybody at it belongs to a strong point', () => {
    const g = rules(), l = g.lay(), front = g.net.sites.flatMap((s, i) => (s.post && l.front[i] && l.side[i] === 'theirs' ? [g.o.posts[s.post.id]!.men] : [])).reduce((a, b) => a + b, 0), ours = g.men(g.o, 'ours'); expect(ours).toBeGreaterThan(front * 3); expect(g.o.reserve).toBeGreaterThan(20);
    const on = Object.values(g.o.posts).filter((w) => w.by === 'ours' && w.face !== undefined); expect(on.length).toBeGreaterThan(8); for (const w of on) expect(g.o.posts[w.under!]).toMatchObject({ by: 'ours', under: w.under }); const strong = on.filter((w) => g.o.posts[w.under!] === w).length; expect(strong).toBeGreaterThan(2); expect(strong).toBeLessThan(on.length * 0.7);
    // Men stand close together: whoever looks along it from anywhere sees the next one.
    for (const id of Object.keys(g.o.line!)) { const w = g.works(id), at = w.posts.filter((p) => p.doing === 'watch' || p.doing === 'bow'), open = w.paces.filter((p) => !p.shut); expect(open.length / Math.max(1, at.length), id).toBeLessThan(15); }
  });
  it('is the same for whoever knows no more than its name', () => { const g = rules(), id = Object.keys(g.o.line!)[3]!, a = JSON.stringify(g.works(id)), other = { ...g.plan }, net = m.f.takeNet(other, JSON.parse(JSON.stringify(m.f.wireNet(g.plan)))); expect(JSON.stringify(m.f.wallWorks({ ...net, key: 'page' }, (s) => m.f.siteNo(net, s), id)).length).toBe(a.length); });
  it('moves only behind us: the new stretch is built first, and only then the old one is taken apart', () => {
    const g = rules(), was = Object.keys(g.o.line!), l = g.lay(); let out: number[] = [];
    // Three neighbours of theirs right before the line, which we have, with some men.
    const first = g.net.sites.findIndex((s, i) => s.post !== null && l.side[i] === 'theirs' && l.front[i] && g.net.near[i]!.filter((j) => l.side[j] === 'ours').length > 0 && g.net.near[i]!.filter((j) => l.side[j] === 'theirs' && g.net.near[j]!.some((k) => l.side[k] === 'ours')).length > 1); out = [first, ...g.net.near[first]!.filter((j) => g.net.sites[j]!.post && l.side[j] === 'theirs' && g.net.near[j]!.some((k) => l.side[k] === 'ours'))].slice(0, 4);
    for (const i of out) Object.assign(g.o.posts[g.net.sites[i]!.id as OutpostId]!, { by: 'ours', men: 6, built: 1, at: 0 }); g.step(10_000); const now = Object.keys(g.o.line!), fresh = now.filter((k) => !was.includes(k)), old = was.filter((k) => now.includes(k)); expect(fresh.length).toBeGreaterThan(0); expect(old.length).toBe(was.length); for (const k of fresh) expect(g.o.line![k]!.built).toBeLessThan(0.1);
    g.step(4 * MIN); for (const k of fresh) if (g.o.line![k]) expect(g.o.line![k]!.built, k).toBeGreaterThan(0.1); expect(was.every((k) => g.o.line![k]?.built === 1)).toBe(true); let at = 0; for (let t = 4; t < 120 && !at; t++) { g.step(MIN); if (fresh.every((k) => (g.o.line![k]?.built ?? 1) >= 1)) at = t; } expect(at).toBeGreaterThan(9); expect(at).toBeLessThan(70);
    g.step(30 * MIN); const left = was.filter((k) => !g.o.line![k]); expect(left.length).toBeGreaterThan(0); console.log('moved', out.length, 'fresh', fresh.length, 'stood after', at, 'min, gone', left.length);
  });
  it('bends back where nobody was left, and is dug anew behind it', () => {
    const g = rules(), l = g.lay(), i = g.net.sites.findIndex((s, k) => s.post !== null && l.side[k] === 'ours' && l.front[k] && g.o.posts[s.post.id]!.under !== s.id), id = g.net.sites[i]!.id as OutpostId, of = Object.keys(g.o.line!).filter((k) => m.f.planOfWall(g.net, k)!.on.some((q) => q.id === id)); expect(of.length).toBeGreaterThan(0);
    Object.assign(g.o.posts[id]!, { by: 'theirs', men: 6, built: 1 }); g.step(5000); for (const k of of) expect(g.o.line![k]?.ruin, k).toBeDefined(); const fresh = Object.keys(g.o.line!).filter((k) => !of.includes(k) && g.o.line![k]!.built < 0.05); expect(fresh.length).toBeGreaterThan(0);
  });
  it('is relieved from its strong points: with one of them gone nobody comes to those that belonged to it, until another one has taken them over', () => {
    const g = rules(), all = Object.entries(g.o.posts), [id, small] = all.find(([k, w]) => w.by === 'ours' && w.under !== undefined && w.under !== k && w.men > 8)! as [OutpostId, (typeof all)[number][1]], strong = small.under!; const fewer = (): void => { g.o.posts[id]!.men = 5; };
    fewer(); g.step(6 * MIN); expect(g.o.posts[id]!.men + g.o.bands.filter((b) => b.via.at(-1) === id).reduce((n, b) => n + b.men, 0)).toBeGreaterThan(8);
    Object.assign(g.o.posts[strong]!, { by: 'theirs', men: 8, built: 1 }); fewer(); g.o.bands = []; g.step(6 * MIN); if (g.o.posts[id]!.by === 'ours') { expect(g.o.posts[id]!.under).toBe(strong); expect(g.o.posts[id]!.men).toBeLessThanOrEqual(5); expect(g.o.bands.filter((b) => b.side === 'ours' && b.via.at(-1) === id)).toHaveLength(0); g.step(25 * MIN); if (g.o.posts[id]!.by === 'ours') expect(g.o.posts[id]!.under).not.toBe(strong); }
  });
  it('has an army that grows with the ground: the front is manned within the hour, however long it has become; whoever falls is missing for long', () => {
    const g = rules(), under = (): number => g.men(g.o, 'ours') + g.o.reserve! + g.o.bands.reduce((n, b) => n + (b.side === 'ours' ? b.men : 0), 0), missing = (): number => g.lay().ours.lacks;
    // So many have fallen that nobody is left at some of them: their places stay empty.
    let fell = 0; for (const w of Object.values(g.o.posts)) if (w.by === 'ours' && w.men >= 4) { w.men -= 3; fell += 3; } g.o.fell = fell; const was = under(); g.step(60 * MIN); expect(under() - was).toBeLessThan(60 / 7 + fell * 0.08 + 3); expect(g.o.fell).toBeGreaterThan(fell * 0.7);
    // A dozen more posts: theirs are there within the hour, and nobody is taken from those who wait for good.
    const h = rules(), l = h.lay(), more: number[] = []; for (let k = 0; k < 12; k++) { const i = h.net.sites.findIndex((s, j) => s.post !== null && l.side[j] === 'theirs' && !more.includes(j) && h.net.near[j]!.some((q) => l.side[q] === 'ours' || more.includes(q))); more.push(i); Object.assign(h.o.posts[h.net.sites[i]!.id as OutpostId]!, { by: 'ours', men: 5, built: 1, at: 0 }); }
    h.step(10_000); const wants = h.lay().ours.lacks; h.step(75 * MIN); expect(wants).toBeGreaterThan(20); expect(h.lay().ours.lacks).toBeLessThan(wants * 0.3); expect(h.o.reserve).toBeGreaterThan(m.f.OURS.reserve * 0.4); expect(missing()).toBeDefined();
  });
});

function game() {
  const world: World = m.world.createWorld([m.s.CONTINENT], 3, 0, { start: 'continent' }), zone: Zone = world.startZone, p: PlayerEntity = m.world.spawnPlayer(zone, 'Orla', 'warrior'); p.god = true; let now = 0; const f = m.state.warIn(zone)!, o = m.o.frontIn(zone)!, took: number[] = [];
  return { zone, p, f, o, took,
    step(ms: number, each: () => void = () => {}) { for (let t = 0; t < ms; t += 50) { p.lastInputAt = now; each(); const a = performance.now(); m.world.tickWorld(world, now += 50); took.push(performance.now() - a); p.outbox.length = 0; for (const q of zone.faults.splice(0)) throw new Error(JSON.stringify(q)); } },
    to(x: number, z: number) { m.tele.teleportPlayer(zone, p, x, z); }, men: (): { e: NpcEntity; s: import('../src/world/frontline/war/state.ts').Soldier }[] => [...f.soldiers].flatMap(([k, s]) => { const e = zone.npcs.get(k); return e && s.outpost !== undefined ? [{ e, s }] : []; }) };
}
/** A stretch between two outposts, long enough to stand before. */
const stretch = (g: ReturnType<typeof game>): WallWorks => { const net = m.f.outpostNet(g.f.plan); return Object.keys(g.f.war.front!.line!).map((id) => m.f.wallWorks(net, (s) => m.f.siteNo(net, s), id)!).filter((w) => w.plan.on.length === 2 && w.paces.length > 120 && w.paces.every((p) => !p.shut)).sort((a, b) => a.plan.id < b.plan.id ? -1 : 1)[0]!; };

describe('our own line, where somebody stands behind it', () => {
  it('has a man every few metres, archers up on the platforms, and never more than one can look at', () => {
    const g = game(), w = stretch(g), c = w.paces[w.paces.length >> 1]!; g.to(c.x - c.nx * 8, c.z - c.nz * 8); g.step(9000); const men = g.men(), at = men.filter(({ e }) => w.paces.some((p) => Math.hypot(p.x - e.move.x, p.z - e.move.z) < 6)); expect(at.length).toBeGreaterThan(w.paces.length / 12);
    const up = at.filter(({ s }) => s.up !== undefined); expect(up.length).toBeGreaterThan(1); for (const { e, s } of up) expect(e.move.y - g.zone.collision.height(s.post.x, s.post.z)).toBeCloseTo(s.up!, 1);
    const near = men.filter(({ e }) => Math.hypot(e.move.x - g.p.move.x, e.move.z - g.p.move.z) < 150).length; console.log('men within 150 m', near, 'at this stretch of', w.paces.length, 'm', at.length, 'all living', g.zone.entities.size, 'ms a step', (g.took.slice(-100).reduce((a, b) => a + b, 0) / 100).toFixed(2)); expect(near).toBeLessThan(95);
    // Somebody is always about: over a minute people have changed places, mended something, walked their round.
    const was = new Map(men.map(({ e }) => [e.id, { x: e.move.x, z: e.move.z }])); let hammer = 0; g.step(60_000, () => { hammer = Math.max(hammer, g.men().filter(({ e }) => e.doing === 'hammer').length); }); const moved = g.men().filter(({ e }) => { const q = was.get(e.id); return q && Math.hypot(q.x - e.move.x, q.z - e.move.z) > 1.5; }).length; console.log('moved', moved, 'hammers', hammer); expect(moved).toBeGreaterThan(3); expect(hammer).toBeGreaterThan(0);
  }, 240_000);
  it('holds a small attack without us, from behind it, and helps up who has gone down', () => {
    const g = game(), w = stretch(g), c = w.paces[w.paces.length >> 1]!, id = w.plan.on[0]!.id as OutpostId; g.to(c.x - c.nx * 14, c.z - c.nz * 14); g.step(9000); const was = g.f.war.front!.posts[id]!.men; m.run.act(g.f, { t: 'front', d: { t: 'attack', id, n: 6 } });
    let most = 0, out = 0, down = 0, helped = 0, calls = 0; const lying = new Set<number>(); let t = 0; for (; t < 240 && (t < 5 || g.f.war.front!.posts[id]!.fight); t++) g.step(1000, () => { most = Math.max(most, [...g.f.foes.values()].filter((q) => q.t === 'outpost').length); for (const { e, s } of g.men()) { if (e.state === 'dead') { if (!lying.has(e.id)) down++; lying.add(e.id); } else if (lying.delete(e.id)) helped++; if (s.errand?.for === 'alarm') calls++; if (s.cover && e.state !== 'dead' && !s.help) { if (e.move.y > g.zone.collision.height(e.move.x, e.move.z) + 1) continue; const near = w.paces.reduce((a, p) => (Math.hypot(p.x - e.move.x, p.z - e.move.z) < Math.hypot(a.x - e.move.x, a.z - e.move.z) ? p : a)); if (Math.hypot(near.x - e.move.x, near.z - e.move.z) < 12) out = Math.max(out, (e.move.x - near.x) * near.nx + (e.move.z - near.z) * near.nz); } } });
    console.log('attack: seconds', t, 'foes', most, 'down', down, 'helped', helped, 'lost', was - g.f.war.front!.posts[id]!.men, 'ran', calls > 0, 'furthest out', out.toFixed(2)); expect(most).toBe(6); expect(g.f.war.front!.posts[id]!.fight).toBeUndefined(); expect(was - g.f.war.front!.posts[id]!.men).toBeLessThanOrEqual(2); expect(calls).toBeGreaterThan(0); expect(out).toBeLessThan(4.5);
  }, 240_000);
  it('gets a man on his feet again if somebody reaches him, and counts him as dead if nobody does', () => {
    const g = game(), w = stretch(g), c = w.paces[w.paces.length >> 1]!; g.to(c.x - c.nx * 14, c.z - c.nz * 14); g.step(9000); const one = g.men().find(({ s, e }) => s.cover && s.up === undefined && s.route === null && Math.hypot(e.move.x - c.x, e.move.z - c.z) < 30)!, from = { x: one.e.move.x, z: one.e.move.z }, was = g.f.war.front!.posts[one.s.outpost!]!.men; one.e.state = 'dead'; one.s.downUntil = g.zone.now + 60_000;
    let far = 0; g.step(30_000, () => { if (one.e.state === 'dead') far = Math.max(far, Math.hypot(one.e.move.x - from.x, one.e.move.z - from.z)); }); expect(one.e.state).not.toBe('dead'); expect(far).toBeGreaterThan(4); expect(g.f.war.front!.posts[one.s.outpost!]!.men).toBe(was);
    const all = g.men().filter(({ s }) => s.outpost === one.s.outpost); for (const { e, s } of all) { e.state = 'dead'; s.downUntil = g.zone.now + 20_000; } g.step(24_000); expect(g.f.war.front!.posts[one.s.outpost!]!.men).toBeLessThan(was - all.length + 3);
  }, 240_000);
});
