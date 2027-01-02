import { beforeAll, describe, expect, it, vi } from 'vitest';

/** The front that moves as the page has it, out of nothing but what the server sends. No outpost is known by its name here. */
vi.hoisted(() => { (globalThis as { frontierWorld?: string }).frontierWorld = 'frontline'; (globalThis as unknown as { process: { env: Record<string, string> } }).process.env.FRONT = '1'; });
const load = async () => ({ s: await import('@frontier/shared'), f: await import('@frontier/shared/frontline'), land: await import(/* @vite-ignore */ new URL('../../server/src/world/land.ts', import.meta.url).href) as { installRealLand(): unknown }, g: await import('../src/game/outpostGround.ts'), w: await import('../src/ui/frontline/post.ts') });
let m: Awaited<ReturnType<typeof load>>, open: ReturnType<typeof first>;
function first() {
  const plan = m.f.FRONT_PLAN, war = m.f.newWar(plan, 0, 7), o = m.f.openFront(plan, war, null), front = m.f.frontOf(plan, { ...war, front: o })!, net = JSON.parse(JSON.stringify(m.f.wireNet(plan)));
  return { plan, war, o, front, net, list: (up = new Map()) => JSON.parse(JSON.stringify(m.f.wireOutposts(m.f.frontOf(plan, { ...war, front: { ...o } })!, up))) };
}
beforeAll(async () => { m = await load(); m.land.installRealLand(); m.f.settleFrontline(); open = first(); }, 120_000);

describe('the front that moves, on the page', () => {
  it('says nothing before the net has come', () => { expect(m.g.outposts.there()).toBe(false); expect(m.g.outposts.front()).toBeNull(); expect(m.g.outposts.lines()).toEqual([]); expect(m.w.groundHere(0, 0)).toBeNull(); expect(m.w.postSigns(0)).toEqual([]); });
  it('knows whose ground is whose as the server does', () => {
    m.g.outposts.take({ t: 'outposts', full: true, net: open.net, list: open.list(), bands: [] }, 0); m.g.outposts.places((id) => m.f.phasesOf(open.war)(id)); let same = 0, all = 0;
    for (let x = -3200; x <= 3200; x += 170) for (let z = -3200; z <= 3200; z += 170) { /* Beyond the coast everything is theirs, whatever the front is. */ if (m.f.nearAt(x, z)) continue; const a = m.f.groundAt(open.front, x, z), b = m.w.groundHere(x, z)!; all++; if (a === b.side && m.f.cutOffAt(open.front, x, z) === b.cut) same++; } expect(same).toBe(all);
  });
  it('draws the line between their ground and all other, and has it worked out in a moment', () => {
    const lines = m.g.outposts.lines(), f = m.g.outposts.front()!; expect(lines.length).toBeGreaterThan(0); for (const l of lines) for (const [x, z] of l.filter((_, i) => i % 9 === 4)) { const round = [[-9, -9], [9, -9], [-9, 9], [9, 9]].map(([dx, dz]) => m.f.theirsAt(f, x + dx!, z + dz!)); expect(round).toContain(true); expect(round).toContain(false); }
    // None of them runs through the camp at the portal.
    const { x, z } = open.plan.portal; for (const l of lines) for (const [a, b] of l) expect(Math.hypot(a - x, b - z)).toBeGreaterThan(200); const at = performance.now(); for (let i = 0; i < 5; i++) m.f.frontLines(f); expect((performance.now() - at) / 5).toBeLessThan(80);
  });
  it('marks where they gather, for which of ours and when, and takes what they dig in ahead of a push for a camp', () => {
    const net = m.f.outpostNet(open.plan), l = m.f.layNow(open.front), at = net.keys.find((i) => l.camp[i])!, id = net.sites[at]!.id, aim = net.sites.find((_, i) => l.side[i] === 'ours' && l.front[i] && net.sites[i]!.post)!.id, back = net.keys.find((i) => l.side[i] === 'theirs' && !l.camp[i])!, far = net.sites[back]!.id as typeof aim & `o${number}`;
    m.g.outposts.take({ t: 'outposts', full: false, list: [{ id: far, by: 'theirs', men: 7, lvl: 8, dug: true }], gathers: [{ at: id, aim: aim as `o${number}`, men: 22, ms: 240_000 }] }, 1000); const [sign] = m.w.gatherSigns(1000); expect(sign).toMatchObject({ x: net.sites[at]!.x, z: net.sites[at]!.z }); expect(sign!.ties!()[0]!.to).toMatchObject({ x: net.sites[m.f.siteNo(net, aim)]!.x }); expect(m.w.postBoard(m.g.outposts.now(id as `o${number}`), 61_000).line).toMatch(/About 22 soldiers are gathering to attack the outpost .* in 3:00$/);
    expect(m.g.outposts.ties(far).from?.post).toBeNull(); m.g.outposts.take({ t: 'outposts', full: false, list: [], gathers: [] }, 2000); expect(m.w.gatherSigns(2000)).toEqual([]); m.g.outposts.take({ t: 'outposts', full: true, net: open.net, list: open.list(), bands: [] }, 2000);
  });
  it('builds the same yards as the server, and says what there is to do', () => {
    const d = m.g.outposts.all().find((q) => { const w = m.g.outposts.now(q.id); return w.by === 'theirs' && w.men >= 2 && w.lvl === 4 && w.front; })!, cx = Math.floor(d.x / m.s.CELL_M), cz = Math.floor(d.z / m.s.CELL_M), look = m.f.outpostLook(m.g.outposts.now(d.id));
    const there = [-1, 0, 1].flatMap((i) => [-1, 0, 1].flatMap((j) => [...m.g.outposts.cell(cx + i, cz + j)])).filter((q) => Math.hypot(q.x - d.x, q.z - d.z) < 40), own = m.f.thingsAt(open.plan, m.f.outpostOf(m.f.outpostNet(open.plan), d.id)!, look).structures; expect(there.length).toBe(own.length); expect(there.some((q) => q.kind === 'campfire')).toBe(true);
    expect(m.w.postBoard(m.g.outposts.now(d.id), 0).line).toMatch(/^Watchpoint for 1 player\. \d soldiers$/); const seen: number[] = []; m.g.outposts.watch((x) => { seen.push(x); });
    m.g.outposts.take({ t: 'outposts', full: false, list: [{ id: d.id, held: 'ours', men: 0, lvl: 4, due: 185_000 }] }, 1000); expect(seen).toEqual([d.x]); expect(m.w.postBoard(m.g.outposts.now(d.id), 6000).line).toBe('Hold it. Our soldiers arrive in 3:00'); expect(m.w.groundHere(d.x, d.z)?.side).toBe('held');
    m.g.outposts.take({ t: 'outposts', full: false, list: [{ id: d.id, by: 'ours', men: 2, lvl: 4 }] }, 2000); expect(m.w.groundHere(d.x, d.z)?.side).toBe('ours'); expect(m.w.postSigns(0).find((q) => q.key.endsWith(` ${d.id}`))?.look).toContain('is-ours');
  });
  it('says what keeps our soldiers away from one we hold that no ground of ours touches', () => {
    m.g.outposts.take({ t: 'outposts', full: true, net: open.net, list: open.list(), bands: [] }, 0); m.g.outposts.places((id) => m.f.phasesOf(open.war)(id)); const why = (id: Parameters<typeof m.f.whyAlone>[1]) => { m.g.outposts.take({ t: 'outposts', full: false, list: [{ id, held: 'ours', men: 0, lvl: 4 }] }, 1000); return [m.f.whyAlone(m.g.outposts.front()!, id), m.w.postBoard(m.g.outposts.now(id), 1000).line] as const; };
    const all = m.g.outposts.all(), l = m.f.layNow(open.front), net = m.f.outpostNet(open.plan), no = (k: (i: number) => boolean) => all.find((d) => { const i = m.f.siteNo(net, d.id); return l.side[i] === 'theirs' && k(i); })!.id, next = (i: number): boolean => net.near[i]!.some((j) => l.side[j] === 'ours');
    expect(why(no((i) => next(i) && l.reach[i]!))).toEqual([null, 'Hold it. Our soldiers will set out soon']); expect(why(no((i) => !next(i) && l.reach[i]!))).toEqual(['between', 'Our soldiers can\'t reach you here. Take the Vhar posts between here and our lines']); expect(why(no((i) => !l.reach[i]!))).toEqual(['far', 'Our soldiers don\'t come this far. We need a settlement closer to here first']);
  });
  it('says over which place there is fighting when that is what keeps our soldiers from coming, and not that they never come so far', () => {
    const near = open.plan.nodes.find((n) => n.name === 'Greenfield')!, next = open.plan.ways.flatMap((w) => (w.a === near.id ? [w.b] : w.b === near.id ? [w.a] : [])), phase = (is: 'front' | 'contested') => (id: string) => (id === near.id ? { phase: is } : m.f.phasesOf(open.war)(id as never)) as never, net = m.f.outpostNet(open.plan), home = m.f.homeOf(open.plan).id, d = m.g.outposts.all().find((q) => { const { of } = net.sites[m.f.siteNo(net, q.id)]!.post!; return of !== null && of !== home && of !== near.id && next.includes(of) && !open.plan.ways.some((w) => (w.a === home && w.b === of) || (w.b === home && w.a === of)); })!;
    const line = (is: 'front' | 'contested'): string => { m.g.outposts.places(phase(is)); m.g.outposts.take({ t: 'outposts', full: false, list: [{ id: d.id, held: 'ours', men: 0, lvl: 4 }] }, 1000); return m.w.postBoard(m.g.outposts.now(d.id), 1000).line; };
    expect(line('contested')).toBe('Our soldiers can\'t come here until the fight for Greenfield is over'); expect(line('front')).not.toContain('fight for'); m.g.outposts.places((id) => m.f.phasesOf(open.war)(id)); expect(line('front')).toBeTruthy();
  });
  it('lets those on the road walk on between two words of the server', () => {
    const [a, b] = m.g.outposts.all(); m.g.outposts.take({ t: 'outposts', full: false, list: [], bands: [{ id: 5, side: 'ours', job: 'join', men: 2, load: 0, at: 10, mps: 2, way: [a!.x, a!.z, a!.x + 100, a!.z], to: b!.id }] }, 1000);
    const q = [...m.g.outposts.bands()][0]!; expect(m.g.outposts.bandAt(q, 11_000).x).toBeCloseTo(a!.x + 30, 0); expect(m.w.bandBoard(q, 1000).line).toContain('2 soldiers, to the outpost'); m.g.outposts.take({ t: 'outposts', full: false, list: [], bands: [{ id: 5, side: 'ours', job: 'join', men: 2, load: 0, at: 60, mps: 2, to: b!.id }] }, 20_000); expect(m.g.outposts.bandAt([...m.g.outposts.bands()][0]!, 20_000).x).toBeCloseTo(a!.x + 60, 0);
  });
  it('says which camp sends its men to whom, when one points at it, and that a place is cut off', () => {
    m.g.outposts.take({ t: 'outposts', full: true, net: open.net, list: open.list(), bands: [] }, 0); m.g.outposts.places((id) => m.f.phasesOf(open.war)(id)); const all = m.g.outposts.all(), camp = all.find((d) => m.g.outposts.isCamp(d.id) && m.g.outposts.ties(d.id).to.length > 1)!, t = m.g.outposts.ties(camp.id);
    expect(m.w.postBoard(m.g.outposts.now(camp.id), 0).line).toMatch(/^Camp for \d players\. \d+ soldiers\. It sends its men to \d+ watchpoints$/); expect(t.from!.post).toBeNull(); for (const q of t.to) expect(m.g.outposts.ties(q.id).from!.id).toBe(camp.id);
    const sign = m.w.postSigns(0).find((q) => q.key === `post ${camp.id}`)!; expect(sign.from).toBe(0); expect(sign.ties!().length).toBe(t.to.length + 1); expect(sign.size).toBeGreaterThan(m.w.postSigns(0).find((q) => q.key === `post ${t.to[0]!.id}`)!.size);
    const id = open.plan.nodes.find((n) => n.ring === 1)!.id; expect(m.g.outposts.shut(id)).toBeUndefined(); m.g.outposts.take({ t: 'outposts', full: false, list: [], shut: [{ id, left: 0.5, ms: 75 * 60_000 }] }, 1000); expect(m.g.outposts.shut(id)?.left).toBe(0.5); m.g.outposts.take({ t: 'outposts', full: false, list: [], shut: [] }, 2000); expect(m.g.outposts.shut(id)).toBeUndefined();
  });
});
