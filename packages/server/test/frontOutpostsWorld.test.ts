import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { EnemyEntity, NpcEntity, PlayerEntity } from '../src/sim/entities.ts';
import type { World } from '../src/sim/world.ts';
import type { Zone } from '../src/sim/zone.ts';
import type { OutpostDef, OutpostId, OutpostServerMsg } from '@frontier/shared/frontline';

/** The front that moves as somebody sees it who stands there. World and front have to be named before the first module of the game is loaded. No outpost is known by its name here: on another land they lie elsewhere. */
vi.hoisted(() => { process.env.WORLD = 'frontline'; process.env.FRONT = '1'; });
const load = async () => ({ s: await import('@frontier/shared'), f: await import('@frontier/shared/frontline'), land: await import('../src/world/land.ts'), world: await import('../src/sim/world.ts'), tele: await import('../src/sim/teleport.ts'), state: await import('../src/world/frontline/war/state.ts'), death: await import('../src/sim/combat/death.ts'), run: await import('../src/world/frontline/war/run.ts'), o: await import('../src/world/frontline/outposts/state.ts'), wreck: await import('../src/world/frontline/war/wreck.ts') });
let m: Awaited<ReturnType<typeof load>>;
beforeAll(async () => { m = await load(); m.land.installRealLand(); }, 120_000);

function game() {
  const world: World = m.world.createWorld([m.s.CONTINENT], 3, 0, { start: 'continent' }), zone: Zone = world.startZone, p: PlayerEntity = m.world.spawnPlayer(zone, 'Orla', 'warrior'); p.god = true; let now = 0;
  const f = m.state.warIn(zone)!, o = m.o.frontIn(zone)!, said: OutpostServerMsg[] = [], notices: string[] = [];
  return {
    zone, p, f, o, said, notices,
    step(ms: number, each: () => void = () => {}) { for (let t = 0; t < ms; t += 50) { p.lastInputAt = now; each(); m.world.tickWorld(world, now += 50); for (const q of p.outbox.splice(0)) { if (q.t === 'outposts') said.push(q); if (q.t === 'notice') notices.push(q.text); } for (const q of zone.faults.splice(0)) throw new Error(q.what, { cause: q.err }); } },
    to(x: number, z: number) { m.tele.teleportPlayer(zone, p, x, z); },
    kill(e: EnemyEntity) { e.credit.add(p.id); m.death.die(zone, e, p.id); },
    war: (id: OutpostId) => f.war.front!.posts[id]!,
    theirs: (id: OutpostId): EnemyEntity[] => [...zone.enemies.values()].filter((e) => e.state !== 'dead' && m.o.outpostSpawn(e.slot?.spawn)?.outpost === id),
    ours: (id: OutpostId): NpcEntity[] => [...f.soldiers].filter(([, s]) => s.outpost === id).map(([k]) => zone.npcs.get(k)!),
    /** The nearest one to the portal with a fire of theirs and three men. */
    fire: (): OutpostDef => m.o.postNear(f, f.plan.portal.x, f.plan.portal.z, (id) => { const w = f.war.front!.posts[id]!; return w.by === 'theirs' && w.men >= 2 && w.built >= 1 && w.built < 2; })!,
  };
}

describe('the front, where somebody stands before it', () => {
  it('has taken the place of the line and of the checkpoints', () => {
    const g = game(); expect(g.f.plan.pickets).toEqual([]); expect(g.f.war.line).toBeUndefined(); g.step(1500); expect(g.said[0]?.net?.posts.length).toBeGreaterThan(100); expect(g.said[0]?.full).toBe(true);
    // The page has the same net and lays out the same yards out of it.
    const post = g.fire(), own = m.f.yardOf(g.f.plan, post, 'theirs'), other = { ...g.f.plan }, net = m.f.takeNet(other, JSON.parse(JSON.stringify(g.said[0]!.net))), same = net.sites.find((q) => q.id === post.id)!.post!; expect(same).toEqual(post); expect(m.f.yardOf(other, same, 'theirs')).toEqual(own);
  }, 120_000);
  it('is a fire with a few men whom one alone can throw out; our banner goes up while he stands there; men of ours come on foot, and then it is ours', () => {
    const g = game(), d = g.fire(); g.to(d.x + 40, d.z + 20); g.step(4000);
    expect(g.theirs(d.id).length).toBe(Math.ceil(g.war(d.id).men)); expect(g.theirs(d.id).length).toBeLessThanOrEqual(6);
    for (const e of g.theirs(d.id)) g.kill(e); g.step(2000); expect(g.war(d.id).men).toBe(0); expect(g.war(d.id).by).toBe('theirs');
    const y = m.f.yardOf(g.f.plan, d, 'theirs'); g.to(y.fire.x + 3, y.fire.z + 3); g.step(12_000); expect(g.o.raise.get(d.id)).toBeGreaterThan(0.3); g.step(15_000);
    expect(g.war(d.id).held).toMatchObject({ by: 'ours', was: 'theirs' }); expect(g.notices.join(' ')).toContain('Hold it until our soldiers arrive');
    // They set out from the nearest of ours, and are seen on the road.
    g.step(5000); const band = g.f.war.front!.bands.find((b) => b.job === 'join' && b.via.at(-1) === d.id)!; expect(band).toBeDefined(); expect(g.said.some((q) => q.bands?.some((b) => b.id === band.id && (b.way?.length ?? 0) > 3))).toBe(true);
    let onFoot = 0, least = Infinity; for (let i = 0; i < 260 && g.war(d.id).held; i++) { g.step(4000, () => { for (const e of [...g.zone.enemies.values()]) if (e.state !== 'dead' && g.f.foes.get(e.id)?.t === 'outpost') g.kill(e); }); const men = [...g.f.soldiers].filter(([, s]) => s.band === band.id); onFoot = Math.max(onFoot, men.length); for (const [k] of men) { const e = g.zone.npcs.get(k)!; least = Math.min(least, Math.hypot(e.move.x - d.x, e.move.z - d.z)); } }
    expect(g.war(d.id).held).toBeUndefined(); expect(g.war(d.id).by).toBe('ours'); expect(onFoot).toBeGreaterThan(0); expect(least).toBeLessThan(30); g.step(6000); expect(g.ours(d.id).length).toBeGreaterThan(0);
  }, 240_000);
  it('counts nobody who is not there: whoever has run away is missing, none of the ring round us runs, and our banner goes up although somebody was still counted', async () => {
    const front = await import('../src/world/frontline/deep/front.ts'), { removeEntity } = await import('../src/sim/zone.ts'), g = game(), d = g.fire(); g.to(d.x + 40, d.z + 20); g.step(4000); const men = g.theirs(d.id), n = g.war(d.id).men; expect(men.length).toBeGreaterThan(1); expect(men.every((e) => front.inRing(g.f, e))).toBe(true);
    front.leftPost(g.f, men[0]!); removeEntity(g.zone, men[0]!.id); expect(g.war(d.id).men).toBeCloseTo(n - 1, 5); g.step(1500); expect(g.theirs(d.id).length).toBe(n - 1);
    // The others are gone as well, and nobody has said so.
    for (const e of g.theirs(d.id)) removeEntity(g.zone, e.id); expect(g.war(d.id).men).toBeGreaterThan(0.5); const y = m.f.yardOf(g.f.plan, d, 'theirs'); g.to(y.fire.x + 3, y.fire.z + 3); g.step(9000); expect(g.war(d.id).men).toBe(0); expect(g.o.raise.get(d.id) ?? 0).toBeGreaterThan(0);
  }, 120_000);
  it('is manned by people one can see also where it lies in the ground of a place, right before its walls', () => {
    const g = game(), net = m.f.outpostNet(g.f.plan), close = net.sites.flatMap((s) => (s.post && g.f.plan.nodes.some((n) => n.ring > 0 && Math.hypot(n.x - s.x, n.z - s.z) < n.r) ? [s.post] : [])); expect(close.length).toBeGreaterThan(10);
    for (const d of [close[0]!, close[close.length >> 1]!]) { g.to(d.x + 55, d.z + 20); m.run.act(g.f, { t: 'front', d: { t: 'give', id: d.id, by: 'theirs', men: 4, built: 1 } }); g.step(8000); expect(g.war(d.id).men).toBe(4); expect(g.theirs(d.id).length, d.id).toBe(4); }
  }, 120_000);
  it('comes back to them if nobody stays', () => {
    const g = game(), d = g.fire(); g.to(d.x + 40, d.z); g.step(3000); for (const e of g.theirs(d.id)) g.kill(e); g.to(d.x + 3, d.z + 3); g.step(27_000); expect(g.war(d.id).held?.by).toBe('ours'); const w = g.f.war.front!; w.bands = w.bands.filter((b) => b.side !== 'ours');
    g.to(d.x + 900, d.z); g.step(40_000); expect(g.war(d.id)).toMatchObject({ by: 'theirs' }); expect(g.war(d.id).held).toBeUndefined();
  }, 120_000);
  it('sends wagons one can stop, and what was on them is there for whoever has stopped them', () => {
    const g = game(), front = g.f.war.front!; let id = 0;
    // There has been fighting: they build, and what they build with has to come from somewhere.
    for (const w of Object.values(front.posts)) if (w.by === 'theirs' && w.men > 0) w.heat = 3;
    g.f.fast = 20; for (let i = 0; i < 120 && !id; i++) { g.step(5000); id = g.f.war.front!.bands.find((b) => b.side === 'theirs' && b.job === 'haul' && b.load >= 1)?.id ?? 0; } expect(front).toBeDefined(); expect(id, 'a wagon of theirs').toBeGreaterThan(0); g.f.fast = 1;
    const at = (): { x: number; z: number } => m.f.whereBand(g.f.plan, g.f.war.front!.bands.find((b) => b.id === id)!), p = at(); g.to(p.x + 45, p.z + 45); g.step(4000); const c = g.o.columns.get(id)!; expect(c).toBeDefined(); expect(c.cart).not.toBeNull(); expect(c.men.size).toBeGreaterThan(0);
    const was = { ...g.zone.npcs.get(c.cart!)!.move }; g.step(5000); const now = g.zone.npcs.get(c.cart!)!.move; expect(Math.hypot(now.x - was.x, now.z - was.z)).toBeGreaterThan(4);
    for (const k of c.men.keys()) g.kill(g.zone.enemies.get(k)!); g.step(1500); expect(g.f.war.front!.bands.some((b) => b.id === id)).toBe(false); const wreck = [...g.f.wrecks.keys()].map((k) => g.zone.npcs.get(k)!)[0]!; expect(wreck.name).toBe('Vhar Wagon');
  }, 240_000);
  it('is where somebody of theirs runs for help who has found us behind their line: the nearest fire with men, and some of them come out and are missing there', async () => {
    const front = await import('../src/world/frontline/deep/front.ts'), { raise } = await import('../src/world/frontline/deep/alarm.ts'), { deepIn } = await import('../src/world/frontline/deep/state.ts'), { switchDeep } = await import('../src/world/frontline/deep/part.ts'); const g = game(); g.step(1500); switchDeep(g.zone, true);
    try {
      const net = m.f.outpostNet(g.f.plan), l = m.f.layNow(m.f.frontOf(g.f.plan, g.f.war)!), i = net.sites.findIndex((s, k) => s.post && l.deep[k] === 2 && front.postsWithMen(g.f, s.x, s.z, 500).length > 0), at = net.sites[i]!; expect(front.behind(g.f, at.x, at.z)).toBe(true);
      const to = front.postsNear(g.f, at.x, at.z, 900)[0]!; expect(to.id).toMatch(/^o\d+$/); expect(g.war(to.id as OutpostId).men).toBeGreaterThanOrEqual(1); expect(to.name).toMatch(/^the (outpost|camp) /);
      g.to(at.x + 5, at.z); g.step(500); const d = deepIn(g.zone); raise(g.f, d, { n: ++d.count, to, way: [], order: null, id: null, at: 0, movedAt: g.zone.now, who: { enemy: 'front:spear' as never, of: to.place, tier: 0, hp: 1 }, saw: new Set([g.p.id]), where: at, since: g.zone.now, tries: 0, search: null }, 1);
      const h = d.hunts[0]!; expect(h.from).toMatch(/^o\d+$/); const w = g.war(h.from as OutpostId); expect(w.lent).toBe(h.men); g.step(400); expect(g.notices.join(' ')).toMatch(/A patrol of \d men is coming from the (outpost|camp) /); const less = g.war(h.from as OutpostId).men;
      switchDeep(g.zone, false); expect(g.war(h.from as OutpostId).lent).toBeUndefined(); expect(g.war(h.from as OutpostId).men).toBeCloseTo(less + h.set, 5);
    } finally { switchDeep(g.zone, false); }
  }, 120_000);
  it('is a camp with many more of them on ground that matters; and when one that is cut off comes to its end, the enslaved among them leave their weapons and walk off, and are gone', () => {
    const g = game(), net = m.f.outpostNet(g.f.plan), camps = net.keys.map((i) => net.sites[i]!.post!).filter((d) => g.war(d.id).camp !== undefined || g.war(d.id).men >= 8); expect(camps.length).toBeGreaterThan(3); let d: OutpostDef | null = null, held: EnemyEntity[] = [];
    for (const c of camps) { g.war(c.id).men = 20; g.to(c.x + 60, c.z); g.step(2500); expect(g.theirs(c.id).length, c.id).toBeGreaterThan(14); held = g.theirs(c.id).filter((e) => /:(elf|dwarf)_/.test(e.def.id)); if (held.length) { d = c; break; } } expect(d).not.toBeNull();
    const n = g.theirs(d!.id).length; for (const hear of m.state.ON_NEWS) hear(g.f, [{ t: 'outpostGoes', id: d!.id }]); const free = (): NpcEntity | undefined => [...g.zone.npcs.values()].find((e) => e.wire.n === 'Elf' || e.wire.n === 'Dwarf' || /^front:(elf|dwarf)_/.test(e.wire.d)), first = free()!; expect(first).toBeDefined(); const from = { x: first.move.x, z: first.move.z }; g.war(d!.id).men--; g.step(1500); expect(g.theirs(d!.id).length).toBeLessThan(n);
    g.step(8000); const now = free(); if (now) expect(Math.hypot(now.move.x - from.x, now.move.z - from.z)).toBeGreaterThan(5); g.to(d!.x + 900, d!.z + 900); g.step(3000); g.step(200_000); expect(free()).toBeUndefined();
  }, 200_000);
  it('is saved with the war, only what has changed, and is the same when it is read again', async () => {
    const { changeOf, warFrom } = await import('../src/world/frontline/war/save.ts'), g = game(); g.step(3000); const was = g.f.war, one = changeOf(was, null, []), c = JSON.parse(JSON.stringify(one)) as typeof one, o = c.outposts!; expect(o.anew).toBe(true);
    const saved = { lands: c.lands, budget: c.budget, now: c.now, next: c.next, nodes: c.nodes!, convoys: [...c.convoys!], more: c.more!, outposts: { ...o.rest, key: o.key, posts: o.posts } }, again = m.f.openFront(g.f.plan, warFrom(g.f.plan, saved), warFrom(g.f.plan, saved).front); expect(again).toEqual(JSON.parse(JSON.stringify(was.front)));
    const other = m.f.openFront(g.f.plan, was, { ...again, key: 'another land' }); expect(other.key).toBe(again.key); expect(other.ids).toBeLessThanOrEqual(again.ids);
    const d = g.fire(); m.run.act(g.f, { t: 'front', d: { t: 'give', id: d.id, by: 'ours', men: 4, built: 2 } }); const two = changeOf(g.f.war, was, []).outposts!; expect(two.anew).toBe(false); expect(Object.keys(two.posts)).toEqual([d.id]);
  }, 120_000);
  it('gathers at a camp to push back where we push: one hears of it, sees who and when on the map, and then they come as one body, and whoever strikes one has all of them on him', async () => {
    const g = game(), { joinFight } = await import('../src/sim/combat/threat.ts'), net = m.f.outpostNet(g.f.plan), front = () => g.f.war.front!, deed = (d: Parameters<typeof m.run.act>[1]): void => { m.run.act(g.f, d); };
    // Five of theirs side by side, far enough from the portal, are ours, and a dozen of us have just taken them.
    const d = net.sites.filter((q) => q.post && front().posts[q.post.id]!.by === 'theirs' && net.near[m.f.siteNo(net, q.id)]!.some((j) => front().posts[net.sites[j]!.id as OutpostId]?.by === 'ours')).map((q) => q.post!).find((q) => net.keys.some((k) => Math.hypot(net.sites[k]!.x - q.x, net.sites[k]!.z - q.z) < 500))!;
    const lot = net.sites.filter((q) => q.post && Math.hypot(q.x - d.x, q.z - d.z) < 230 && !net.keys.includes(m.f.siteNo(net, q.id))); for (const q of lot) deed({ t: 'front', d: { t: 'give', id: q.post!.id, by: 'ours', men: 4, built: 1 } }); g.to(d.x, d.z); g.step(2000); g.f.fast = 30; g.step(25_000); deed({ t: 'front', d: { t: 'press', id: d.id, people: 12 } });
    for (let i = 0; i < 20 && !front().pushes?.some((q) => q.party); i++) g.step(1000); const party = front().pushes!.find((q) => q.party)!.party!; g.step(2500); expect(party.men).toBeGreaterThan(18); expect(g.notices.join(' ')).toMatch(/About \d+ Vhar soldiers are gathering at .+\. They will attack the outpost .* in about \d+ minutes/); expect(g.said.some((q) => q.gathers?.some((w) => w.at === party.at && w.aim === party.aim && w.ms > 0))).toBe(true);
    let band: ReturnType<typeof front>['bands'][number] | undefined; const aim = net.sites[m.f.siteNo(net, party.aim)]!; g.to(aim.x, aim.z); for (let i = 0; i < 60 && !band; i++) { g.step(500); band = front().bands.find((b) => b.why === 'back'); } g.f.fast = 1; expect(band!.men).toBeGreaterThan(7); expect(g.said.some((q) => q.gathers?.length === 0)).toBe(true);
    const seen = (): EnemyEntity[] => [...(g.o.columns.get(band!.id)?.men.keys() ?? [])].flatMap((id) => { const e = g.zone.enemies.get(id); return e && e.state !== 'dead' ? [e] : []; }); { const b = band!, at = m.f.placeOnWay(m.f.wayOfBand(g.f.plan, b), m.f.metresAlong(g.f.plan, b) + 30); g.to(at.x + Math.cos(at.yaw) * 45, at.z - Math.sin(at.yaw) * 45); } for (let i = 0; i < 60 && !seen().length; i++) g.step(500); g.step(3000); const men = seen(); expect(men.length).toBe(Math.ceil(band!.men)); const far = Math.max(...men.flatMap((a) => men.map((b) => Math.hypot(a.move.x - b.move.x, a.move.z - b.move.z)))); expect(far).toBeLessThan(16);
    g.to(men[0]!.move.x + 9, men[0]!.move.z + 5); joinFight(g.zone, men[0]!, g.p.id, 0); g.step(2500); const all = seen(); expect(all.filter((e) => e.threat.entries.size > 0).length).toBeGreaterThan(all.length * 0.8);
  }, 240_000);
  it('has whoever gathers at a camp stand in ranks before the tents, and the same camp without a party has nobody there', () => {
    const g = game(), net = m.f.outpostNet(g.f.plan), d = net.keys.map((k) => net.sites[k]!.post!).filter((q) => g.f.war.front!.posts[q.id]!.by === 'theirs' && g.war(q.id).camp !== undefined)[0]!, y = m.f.yardOf(g.f.plan, d, 'theirs'), ranks = y.posts.filter((q) => q.rank); expect(ranks.length).toBeGreaterThan(9);
    const inRanks = (): number => g.theirs(d.id).filter((e) => ranks.some((q) => Math.hypot(q.x - e.move.x, q.z - e.move.z) < 1.6)).length, men = (n: number): void => { m.run.act(g.f, { t: 'front', d: { t: 'give', id: d.id, by: 'theirs', men: n, built: 2 } }); };
    men(12); g.to(d.x + 50, d.z + 20); g.step(5000); expect(g.theirs(d.id).length).toBe(12); expect(inRanks()).toBeLessThan(3);
    const front = g.f.war.front!, aim = net.sites.find((q) => q.post && front.posts[q.post.id]!.by === 'ours')!.post!.id; g.f.war = { ...g.f.war, front: { ...front, pushes: [{ id: 9001, since: g.f.war.now, x: d.x, z: d.z, tip: aim, mass: 9, people: 12, knot: 12, force: 1, ahead: [], town: null, party: { at: d.id, aim, men: 20, since: g.f.war.now, until: g.f.war.now + 600_000 } }] } };
    men(26); g.step(1500); expect(g.theirs(d.id).length).toBe(26); expect(inRanks()).toBeGreaterThan(9);
  }, 120_000);
  it('is told in small pieces while nothing happens', () => { const g = game(), d = g.fire(); g.to(d.x + 40, d.z); g.step(8000); const n = g.said.length; g.step(30_000); const size = g.said.slice(n).reduce((s, q) => s + JSON.stringify(q).length, 0); expect(size / 30).toBeLessThan(900); }, 120_000);
});
