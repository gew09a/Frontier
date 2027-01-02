import { beforeAll, describe, expect, it } from 'vitest';
import { contRoadDistance, contSlope, depthAt, installLand, STUB_LAND } from '@frontier/shared';
import { BEGIN, isHushed, OURS, MESH, isKey, NET, RING, advance, fedShare, openFront, wholeAt, FRONT_PACE, FRONT_PLAN as plan, pressAnswer, surgeAt, surgeOf, reachOf, ringOf, townStrength, MEN, POST, STRIP, STUFF, TAKE, barricadeOf, beginOutposts, copyOutposts, cutOffAt, etaMs, footway, groundAt, homeOf, isHomely, isTaken, layOf, loadsIn, neighbours, newWar, nextSite, outpostAt, outpostDeed, outpostNet, outpostsFrom, roomOf, siteNo, tendOutposts, type NodeId, type OutpostId, type OutpostNews, type OutpostsAround, type OutpostsWar, type Places } from '@frontier/shared/frontline';
import { readLand } from '../src/world/land.ts';
import { FIELD } from './frontField.ts';

const REAL = readLand(new URL('../../shared/assets/frontline/', import.meta.url)), MIN = 60_000, STEP = 5000;
beforeAll(() => installLand(REAL));

/** The front with the men of the first morning behind it, and nobody else of the war. */
function field(o: { alarm?: number; ours?: readonly NodeId[] } = {}): { o: OutpostsWar; p: Places; a: OutpostsAround; news: OutpostNews[]; pass(min: number, near?: OutpostsAround['near'], online?: number): void; men(): number } {
  const w = newWar(plan, 0, 1), home = homeOf(plan).id, whole = { ...w.budget }, mine = (id: NodeId): boolean => id === home || (o.ours ?? []).includes(id), pool = Object.fromEntries(plan.nodes.map((n) => [n.id, mine(n.id) ? 30 : whole[n.id]!])) as Record<NodeId, number>, news: OutpostNews[] = [];
  const p: Places = { side: (id) => (mine(id) ? 'ours' : 'theirs'), men: (id) => pool[id], spare: (id) => pool[id] - (mine(id) ? MEN.keeps.ours : whole[id]! * 0.62), move: (id, n) => { pool[id] += n; } };
  const f = { o: beginOutposts(plan, p, 0, o.alarm), p, a: { now: 0, online: 1, alarm: o.alarm ?? 0, dice: { dice: 5 }, news } as OutpostsAround, news, pass(min: number, near?: OutpostsAround['near'], online = 1): void { for (let t = 0; t < min * MIN; t += STEP) { f.a = { ...f.a, now: f.a.now + STEP, near: near ?? {}, online }; f.o = copyOutposts(f.o); tendOutposts(plan, f.o, p, STEP, f.a); } }, men: () => (f.o.reserve ?? 0) + Object.values(pool).reduce((a, b) => a + b, 0) + Object.values(f.o.posts).reduce((a, q) => a + q.men + (q.fight?.left ?? 0), 0) + f.o.bands.reduce((a, b) => a + b.men, 0) };
  return f;
}
const net = (): ReturnType<typeof outpostNet> => outpostNet(plan), lay = (f: ReturnType<typeof field>): ReturnType<typeof layOf> => layOf(net(), f.o, f.p, siteNo(net(), homeOf(plan).id));
/** The outposts of theirs that touch ours, the best defended first. */
const rim = (f: ReturnType<typeof field>): OutpostId[] => { const n = net(), l = lay(f); return n.sites.flatMap((s, i) => (s.post && l.side[i] === 'theirs' && neighbours(n, i).some((j) => l.side[j] === 'ours') ? [s.post.id] : [])).sort((a, b) => f.o.posts[b]!.men - f.o.posts[a]!.men || a.localeCompare(b)); };
const at = (f: ReturnType<typeof field>, id: OutpostId): NonNullable<ReturnType<typeof outpostAt>> => outpostAt(net(), f.o, siteNo(net(), id))!;
/** For every site the next one on the shortest way to ours. */
const spreadFrom = (f: ReturnType<typeof field>): number[] => { const n = net(), l = lay(f), to = n.sites.map(() => -1), list = n.sites.flatMap((_, i) => (l.side[i] === 'ours' && l.fed[i] ? [i] : [])), seen = new Set(list); for (const i of list) for (const j of neighbours(n, i)) if (!seen.has(j)) { seen.add(j); to[j] = i; list.push(j); } return to; };
/** Whoever sits there falls, and our banner goes up. */
const take = (f: ReturnType<typeof field>, id: OutpostId): void => { outpostDeed(plan, f.o, f.p, { t: 'fell', id, n: at(f, id).men }, f.a); outpostDeed(plan, f.o, f.p, { t: 'raise', id }, f.a); };

describe('where the outposts lie', () => {
  it('spreads them over the whole land: near enough to each other, never in anybody\'s way, on ground one can camp on', () => {
    const n = net(), posts = n.sites.flatMap((s) => (s.post ? [s.post] : [])); expect(posts.length).toBeGreaterThan(900); expect(posts.length).toBeLessThan(1600);
    const near = posts.map((p) => Math.min(...posts.filter((q) => q !== p).map((q) => Math.hypot(p.x - q.x, p.z - q.z)))).sort((a, b) => a - b); expect(near[0]).toBeGreaterThan(NET.near * 0.6); expect(near[near.length >> 1]).toBeGreaterThan(NET.near); expect(near[near.length >> 1]).toBeLessThan(NET.wide * 1.3);
    for (const p of posts) {
      expect(depthAt(p.x, p.z), `${p.id} is dry`).toBeLessThan(0.3); expect(contSlope(p.x, p.z, 5), `${p.id} is level`).toBeLessThan(0.5); expect(contRoadDistance(p.x, p.z), `${p.id} is not in the road`).toBeGreaterThan(1.5); expect(isTaken(plan, p.x, p.z), `${p.id} is nobody else's`).toBe(false);
      for (const d of plan.nodes) expect(Math.hypot(d.x - p.x, d.z - p.z), `${p.id} and ${d.name}`).toBeGreaterThan(roomOf(d) + 40);
    }
    // Not a grid, and not all of one kind.
    expect(new Set(posts.map((p) => p.lie)).size).toBeGreaterThan(5); expect(posts.filter((p) => p.road).length).toBeGreaterThan(40);
  });
  it('joins each of them to its neighbours by ways one can walk, and leaves nobody alone', () => {
    const n = net(), seen = new Set([0]); for (const i of seen) for (const j of neighbours(n, i)) seen.add(j); expect(seen.size).toBe(n.sites.length);
    const wet: string[] = []; for (let k = 0; k < n.links.length; k += 5) { const l = n.links[k]!, { points: w, length } = footway(plan, k); expect(w[0]).toEqual([n.sites[l.a]!.x, n.sites[l.a]!.z]); expect(length).toBeGreaterThan(50); if (!w.every(([x, z]) => contRoadDistance(x, z) < 6 || depthAt(x, z) < 1.4)) wet.push(l.id); }
    // Here and there one leads through a river where it is a little too deep: hardly any, and nobody has to go there.
    expect(wet.length, wet.join()).toBeLessThan(n.links.length / 5 / 50);
  });
  it('is the same every time, and another one on another land', () => {
    const was = net(); installLand(readLand(new URL('../../shared/assets/frontline/', import.meta.url))); const again = net(); expect(again).not.toBe(was); expect(again.key).toBe(was.key); expect(again.links.map((l) => l.id)).toEqual(was.links.map((l) => l.id));
    installLand(STUB_LAND); try { const other = outpostNet(FIELD); expect(other.key).not.toBe(was.key); expect(other.sites.length).toBeGreaterThan(FIELD.nodes.length + 6); } finally { installLand(REAL); }
  });
});

describe('what an outpost blocks', () => {
  it('is the road, the bridge or the pass beside it, a few steps wide, and nothing at all where there is only a hill', () => {
    const posts = net().sites.flatMap((s) => (s.post ? [s.post] : [])), bars = posts.flatMap((p) => { const b = barricadeOf(p); return b ? [{ p, b }] : []; }); expect(bars.filter(({ b }) => b.what === 'road').length).toBeGreaterThan(30); expect(bars.length).toBeLessThan(posts.length * 0.8);
    for (const { p, b } of bars) { expect(Math.hypot(b.x - p.x, b.z - p.z), p.id).toBeLessThan(100); expect(b.wide).toBeLessThanOrEqual(34); if (b.what !== 'pass') expect(contRoadDistance(b.x, b.z), p.id).toBeLessThan(0.5); } expect(posts.filter((p) => p.road).every((p) => barricadeOf(p) !== null)).toBe(true);
  });
});

describe('the first morning', () => {
  it('has a ring of theirs all the way round the camp, men within sight of each other, and stays so as long as nobody touches it', () => {
    const f = field(), n = net(), l = lay(f), home = homeOf(plan), first = n.sites.flatMap((s, i) => (s.post && l.side[i] === 'theirs' && l.front[i] ? [{ s, i, w: at(f, s.post.id) }] : []));
    expect(first.length).toBeGreaterThan(14); const camps = first.filter(({ i }) => l.camp[i]).length; expect(camps).toBeLessThan(first.length / 2); expect(first.length).toBeLessThan(RING.short); expect(first.filter(({ s }) => Math.hypot(s.x - home.x, s.z - home.z) < BEGIN.quiet).length).toBeLessThan(2); /* Nobody sits at a fire where the first evening is played outside our line: the sawmill and the road to it, the diggings, the three lookouts (tales/shore/nodes.ts). */ const empty = first.filter(({ w }) => w.men < 1); expect(empty.filter(({ i }) => !isHushed(n, i)).length).toBeLessThan(2); expect(empty.length).toBeLessThan(8); for (const { w } of first) { if (w.men >= 1) expect(w.men).toBeGreaterThanOrEqual(MESH.node.men); expect(w.built).toBeLessThanOrEqual(2); }
    // From one to the next as one goes round: nobody has to look further than this for the next fire, but over the sea.
    const round = first.map(({ s }) => ({ s, a: Math.atan2(s.x - home.x, s.z - home.z) })).sort((p, q) => p.a - q.a), gaps = round.map(({ s }, k) => { const q = round[(k + 1) % round.length]!.s; return Math.hypot(q.x - s.x, q.z - s.z); }).sort((p, q) => q - p); expect(gaps[1]).toBeLessThan(270); expect(gaps[Math.floor(gaps.length / 2)]).toBeLessThan(170);
    // No way out of our ground but past one of them.
    n.sites.forEach((_, i) => { if (l.side[i] === 'ours') for (const j of neighbours(n, i)) if (l.side[j] === 'theirs') expect(l.front[j]).toBe(true); });
    // A handful of them may try our barricade; nobody of ours goes out, and nothing changes hands.
    f.pass(30); for (const n of f.news) if (n.t === 'bandOut' && n.job === 'take') expect(n.men).toBeLessThanOrEqual(OURS.tries); expect(f.news.some((n) => n.t === 'bandOut' && n.side === 'ours')).toBe(false); expect(f.news.filter((n) => n.t === 'outpost' || n.t === 'outpostTaken')).toHaveLength(0);
  });
  it('is another one where the land has long been awake: the camps have grown into forts, the small nodes have not', () => { const f = field({ alarm: 3 }), l = lay(f), built = (camp: boolean): number[] => net().sites.flatMap((s, i) => (s.post && l.side[i] === 'theirs' && l.front[i] && l.camp[i] === camp ? [at(f, s.post.id).built] : [])); expect(Math.min(...built(true))).toBe(4); expect(Math.max(...built(false))).toBe(MESH.node.top); });
});

describe('taking an outpost', () => {
  it('wants the guards gone first; then it is held and not ours, and nothing grows there', () => {
    const f = field(), id = rim(f)[0]!; outpostDeed(plan, f.o, f.p, { t: 'raise', id }, f.a); expect(at(f, id).by).toBe('theirs');
    take(f, id); expect(at(f, id)).toMatchObject({ by: null, men: 0, held: { by: 'ours', was: 'theirs' } }); const { x, z } = net().sites[siteNo(net(), id)]!; expect(groundAt({ plan, ...f }, x, z)).toBe('held');
    const was = at(f, id).built; f.pass(0.3, { [id]: 1 }); expect(at(f, id).built).toBe(was); expect(at(f, id).held?.by).toBe('ours');
  });
  it('is ours as soon as men have come on foot from the nearest outpost, in a minute or so, and only then', () => {
    const f = field(), id = rim(f)[0]!; take(f, id); f.pass(0.25, { [id]: 3 }); const b = f.o.bands.find((q) => q.job === 'join')!; expect(b.via.at(-1)).toBe(id); expect(b.men).toBeGreaterThan(0); const eta = etaMs(plan, b); expect(eta).toBeGreaterThan(MIN / 4); expect(eta).toBeLessThan(3 * MIN);
    f.pass(eta / MIN - 0.2, { [id]: 3 }); expect(at(f, id).by).toBeNull();
    // Those who come to take it back are beaten by whoever holds it.
    for (let k = 0; k < 40 && at(f, id).by !== 'ours'; k++) { outpostDeed(plan, f.o, f.p, { t: 'foe', id, n: 9 }, f.a); f.pass(0.25, { [id]: 3 }); } expect(at(f, id).by).toBe('ours'); expect(at(f, id).men).toBeGreaterThan(0); expect(f.news.some((n) => n.t === 'outpost' && n.id === id && n.why === 'joined')).toBe(true);
    f.pass(12, { [id]: 3 }); expect(at(f, id).by).toBe('ours'); expect(at(f, id).built).toBeGreaterThanOrEqual(1);
  });
  it('goes back if whoever holds it leaves', () => { const f = field(), id = rim(f)[0]!; take(f, id); f.pass(0.3, { [id]: 1 }); expect(at(f, id).held).toBeDefined(); /* Ours have been stopped on the way. */ f.o.bands = f.o.bands.filter((b) => b.side !== 'ours'); f.pass((TAKE.alone + 2 * STEP) / MIN); expect(at(f, id).held).toBeUndefined(); expect(at(f, id).by).toBe('theirs'); });
  it('is next to hopeless deep in their land: the walk is long, and without a joined line it stays only held', () => {
    const f = field(), n = net(), l = lay(f), deep = n.sites.findIndex((s, i) => s.post !== null && l.deep[i]! >= 4 && Math.hypot(s.x - n.sites[0]!.x, s.z - n.sites[0]!.z) < 1800), id = n.sites[deep]!.post!.id, near = rim(f)[0]!; take(f, id); take(f, near); f.pass(0.1, { [id]: 5, [near]: 5 });
    const [far, close] = [id, near].map((q) => f.o.bands.find((b) => b.job === 'join' && b.via.at(-1) === q)); expect(close).toBeDefined(); if (far) expect(etaMs(plan, far)).toBeGreaterThan(3 * etaMs(plan, close!));
    expect(cutOffAt({ plan, ...f }, n.sites[deep]!.x, n.sites[deep]!.z)).toBe(true); for (let k = 0; k < 100; k++) { outpostDeed(plan, f.o, f.p, { t: 'foe', id, n: 20 }, f.a); f.pass(0.25, { [id]: 5 }); } expect(at(f, id).by).not.toBe('ours');
  });
  it('works the same way for them: what they have stormed goes back to us if none of them is left before the others come', () => {
    const f = field({ alarm: 1 }), id = rim(f)[0]!; outpostDeed(plan, f.o, f.p, { t: 'give', id, by: 'ours', men: 1, built: 1 }, f.a); at(f, id).fight = { left: 12, came: 12, from: id, at: 0 }; let k = 0; while (!at(f, id).held && k++ < 200) f.pass(0.1); expect(at(f, id).held).toMatchObject({ by: 'theirs', was: 'ours' });
    outpostDeed(plan, f.o, f.p, { t: 'fell', id, n: 99 }, f.a); outpostDeed(plan, f.o, f.p, { t: 'raise', id }, f.a); expect(at(f, id).by).toBe('ours');
  });
});

describe('the front', () => {
  /** An evening: these are taken one after the other, joined and held, and whoever comes for them is beaten. */
  const push = (f: ReturnType<typeof field>, ids: readonly OutpostId[], took: OutpostId[] = []): OutpostId[] => { for (const id of ids) { take(f, id); took.push(id); for (let k = 0; k < 80 && at(f, id).by !== 'ours'; k++) on(f, took, 0.25); expect(at(f, id).by, id).toBe('ours'); } return took; };
  const on = (f: ReturnType<typeof field>, took: readonly OutpostId[], min: number): void => { for (let k = 0; k < min * 4; k++) { for (const q of took) if (at(f, q).fight) outpostDeed(plan, f.o, f.p, { t: 'foe', id: q, n: 30 }, f.a); f.pass(0.25, Object.fromEntries(took.map((q) => [q, 5]))); } };
  const next = (f: ReturnType<typeof field>, to: OutpostId): OutpostId => rim(f).find((q) => neighbours(net(), siteNo(net(), to)).includes(siteNo(net(), q)))!;
  it('grows with the time it has stood there and with what wagons bring: a camp in a while, earthworks in an hour or more, a fort only after days', () => {
    const f = field(), /* The old works further in have been there for ever. */ old = new Set(Object.entries(f.o.posts).flatMap(([q, w]) => (w.built > 3.5 ? [q] : []))), id = rim(f).find((q) => !lay(f).camp[siteNo(net(), q)])!, took = push(f, [id]); on(f, took, 30); expect(at(f, id).built).toBeGreaterThanOrEqual(2); expect(at(f, id).built).toBeLessThanOrEqual(3); expect(f.news.some((q) => q.t === 'bandOut' && q.side === 'ours' && q.job === 'haul' && q.load > 1)).toBe(true);
    on(f, took, 120); expect(at(f, id).built).toBeGreaterThanOrEqual(3); expect(at(f, id).built).toBeLessThan(4); expect(Object.entries(f.o.posts).some(([q, w]) => w.built > 3.5 && !old.has(q))).toBe(false);
  });
  it('builds nothing without timber', () => { const f = field(), id = rim(f)[0]!, took = push(f, [id]); for (const n of plan.nodes) f.o.stock[n.id] = 0; for (const q of Object.values(f.o.posts)) q.stuff = 0; f.o.bands = f.o.bands.map((b) => ({ ...b, load: 0 })); on(f, took, 4); for (const n of plan.nodes) f.o.stock[n.id] = 0; expect(at(f, id).built).toBeLessThan(1.4); });
  it('moves on: what has no enemy near any more is taken apart, a wagon brings it to those in front, and traces stay', () => {
    const f = field(), n = net(), took = push(f, [rim(f).find((q) => !n.sites[siteNo(n, q)]!.post!.road)!]); on(f, took, 60); const camp = n.sites.flatMap((s) => (s.post && at(f, s.post.id).by === 'ours' && at(f, s.post.id).built >= 2 && !s.post.road ? [s.post.id] : [])); expect(camp.length).toBeGreaterThan(0);
    const old = camp[0]!, i = siteNo(n, old), high = at(f, old).built; /* Their next ones, too: else they come back for it within the hour, and it stays where it is. */ for (const j of new Set(neighbours(n, i).flatMap((k) => [k, ...neighbours(n, k)]))) { const q = n.sites[j]!.post; if (q && at(f, q.id).by !== 'ours') outpostDeed(plan, f.o, f.p, { t: 'give', id: q.id, by: 'ours', men: 4 }, f.a); } expect(lay(f).front[i]).toBe(false);
    const loads = loadsIn(high); f.news.length = 0; let wagons = 0; for (let k = 0; k < 40 * 4 && (at(f, old).built > 0 || at(f, old).stuff >= STUFF.least); k++) f.pass(0.25); for (const q of f.news) if (q.t === 'bandOut' && q.job === 'haul' && q.from === old) wagons += q.load;
    expect(at(f, old).built).toBe(0); expect(at(f, old).trace?.was).toBe(Math.round(high)); expect(wagons).toBeGreaterThan(loads * STRIP.saves * 0.6); expect(f.news.some((q) => q.t === 'outpostStripped' && q.id === old && q.stage === 0)).toBe(true); at(f, old).trace!.at -= STRIP.trace; f.pass(0.2); expect(at(f, old).trace).toBeUndefined();
  });
  it('keeps a small garrison in a fort on a crossing it has left behind, and a fire at a bridge', () => {
    const f = field(), n = net(), l = lay(f), i = n.sites.findIndex((s, k) => s.post?.road === true && s.post.worth >= POST.watchWorth && l.side[k] === 'theirs' && !l.front[k] && !isKey(n, k)), w = at(f, n.sites[i]!.post!.id); expect(w).toMatchObject({ men: POST.watch, built: 1 }); Object.assign(w, { built: 4, men: 10 }); f.pass(40); expect(at(f, n.sites[i]!.post!.id).built).toBe(4); expect(at(f, n.sites[i]!.post!.id).men).toBe(POST.fort);
  });
  it('goes back where theirs would only wait to be cut off: they take the camp down and are gone', () => {
    const f = field(), n = net(), i = n.sites.findIndex((s, k) => s.post !== null && s.post.worth < POST.watchWorth && lay(f).side[k] === 'theirs' && neighbours(n, k).length >= 4 && neighbours(n, k).every((j) => n.sites[j]!.post)), id = n.sites[i]!.post!.id, [keep, ...rest] = neighbours(n, i);
    for (const j of rest) outpostDeed(plan, f.o, f.p, { t: 'give', id: n.sites[j]!.post!.id, by: 'ours', men: 6, built: 2 }, f.a); expect(n.sites[keep!]!.post).not.toBeNull(); Object.assign(at(f, id), { built: 2, men: 5, heat: 2 }); for (let k = 0; k < 30 && at(f, id).by === 'theirs'; k++) f.pass(1); expect(at(f, id).by).not.toBe('theirs'); expect(at(f, id).men).toBeLessThan(1);
  });
  it('gives whoever takes a camp a part of what stood there, and the rest burns', () => { const f = field(), id = rim(f)[0]!; at(f, id).built = 3; const loads = loadsIn(3); take(f, id); expect(at(f, id).built).toBe(1); expect(at(f, id).stuff).toBeGreaterThan(0); expect(at(f, id).stuff).toBeLessThan(loads * 0.6); });
  it('stands on both sides of open country: new fires of theirs behind the gap, sent for from the places there', () => { const f = field(), a = rim(f).find((q) => !lay(f).camp[siteNo(net(), q)])!, took = push(f, [a]); push(f, [next(f, a)], took); on(f, took, 45); const n = net(), l = lay(f), behind = n.sites.flatMap((s, i) => (s.post && l.side[i] === 'theirs' && neighbours(n, i).some((j) => n.sites[j]!.id === took[1]) ? [at(f, s.post.id)] : [])); expect(behind.length).toBeGreaterThan(0); expect(behind.filter((w) => w.men >= 2 && w.built >= 1).length).toBeGreaterThanOrEqual(behind.length / 2); });
  it('does not turn round at the door after it has beaten us on the road; but nobody is run over by a crowd that was sent for somebody who has long gone', () => {
    const come = (met: boolean): number => { const f = field(), n = net(), id = rim(f).find((q) => !lay(f).camp[siteNo(n, q)])!; outpostDeed(plan, f.o, f.p, { t: 'give', id, by: 'ours', men: 4 }, f.a); const from = n.sites[neighbours(n, siteNo(n, id)).find((j) => lay(f).side[j] === 'theirs' && n.sites[j]!.post)!]!.id;
      f.o.bands.push({ id: 777, side: 'theirs', job: 'take', why: 'retake', load: 0, men: 20, came: 20, home: from, from, via: [id], at: 0 }); if (met) { f.a = { ...f.a, seen: new Set(['band:777']) }; f.pass(0.1); expect(f.o.bands.some((b) => b.id === 777)).toBe(true); f.a = { ...f.a, seen: new Set() }; }
      for (let k = 0; k < 60 && !f.news.some((q) => q.t === 'outpostAsked' && q.id === id); k++) f.pass(0.1); return f.news.flatMap((q) => (q.t === 'outpostAsked' && q.id === id ? [q.men] : []))[0]!; };
    expect(come(false)).toBeLessThan(8); expect(come(true)).toBeGreaterThan(17);
  });
  it('takes its men from somewhere: nobody comes out of nothing, and what one place has given it no longer has', () => {
    const f = field(), id = rim(f).find((q) => !lay(f).camp[siteNo(net(), q)])!; outpostDeed(plan, f.o, f.p, { t: 'give', id, by: 'ours', men: 1 }, f.a); let least = Infinity; /* Of theirs, for ours grow with the ground. */ const theirs = (): number => plan.nodes.reduce((m, n) => m + (n.ring ? f.p.men(n.id) : 0), 0) + Object.values(f.o.posts).reduce((m, q) => m + (q.by === 'theirs' ? q.men : 0) + (q.fight?.left ?? 0), 0) + f.o.bands.reduce((m, b) => m + (b.side === 'theirs' ? b.men : 0), 0), all = theirs();
    for (let k = 0; k < 120; k++) { f.pass(0.25); if (f.news.some((n) => n.t === 'outpostAsked')) break; expect(theirs() - all).toBeLessThan(0.01); least = Math.min(least, f.o.reserve!); } expect(least).toBeLessThan(OURS.reserve);
  });
  it('is not manned behind the front, but for a camp, a crossing or a bridge', () => { const f = field({ alarm: 3 }), n = net(), l = lay(f); n.sites.forEach((s, i) => { if (s.post && l.side[i] === 'theirs' && !l.front[i] && !l.camp[i]) expect(at(f, s.post.id).men).toBeLessThanOrEqual(isKey(n, i) ? POST.fort : POST.watch); }); });
  it('leaves whoever is cut off to himself: he builds nothing, gets nobody, and is gone after a while; the ground is ours then', () => {
    const f = field(), n = net(), id = rim(f).find((q) => !lay(f).camp[siteNo(n, q)])!, i = siteNo(n, id); Object.assign(at(f, id), { men: 5, built: 2 }); for (const j of neighbours(n, i)) if (n.sites[j]!.post) Object.assign(at(f, n.sites[j]!.post!.id), { by: 'ours', men: 8, built: 3 }); expect(lay(f).fed[i]).toBe(false);
    f.pass(4); expect(at(f, id).men).toBeLessThanOrEqual(5); expect(at(f, id).built).toBeLessThan(2); expect(f.o.bands.some((b) => b.side === 'theirs' && b.via.at(-1) === id)).toBe(false); f.pass(18); expect(at(f, id).by).not.toBe('theirs');
  });
  it('holds out for ten minutes where the way back to us is lost, and stays if somebody opens it again', () => {
    for (const again of [false, true]) {
      const f = field(), n = net(), l = lay(f), far = n.sites.findIndex((s, i) => s.post && l.side[i] === 'theirs' && !l.camp[i] && neighbours(n, i).every((j) => l.side[j] === 'theirs')), id = n.sites[far]!.post!.id, now = f.a.now; Object.assign(at(f, id), { by: 'ours', men: 2, built: 0, at: now, front: now }); f.o.bands = []; f.pass(9.5, { [id]: 1 }); expect(at(f, id).by).toBe('ours'); expect(at(f, id).men).toBe(2);
      if (again) { for (let way = spreadFrom(f), i = way[far]!; i >= 0; i = way[i]!) { const q = n.sites[i]!.post; if (q && at(f, q.id).by !== 'ours') Object.assign(at(f, q.id), { by: 'ours', men: 4, built: 1, at: f.a.now, front: f.a.now }); } f.o.bands = []; f.pass(0.2, { [id]: 1 }); expect(at(f, id).cut).toBeUndefined(); expect(at(f, id).men).toBe(2); } else { f.pass(5, { [id]: 1 }); expect(at(f, id).men).toBeLessThan(1); }
    }
  });
  it('never comes back to the portal', () => { const f = field({ alarm: 3 }); f.pass(200); net().sites.forEach((s, i) => { if (s.post && isHomely(plan, net(), i)) expect(at(f, s.post.id).by).toBe('ours'); }); });
  it('goes on at night with nobody on, but never throws us back much further than to where we stood a day before', () => {
    const f = field({ alarm: 2 }), n = net(), mine = (): number => Object.values(f.o.posts).filter((q) => q.by === 'ours').length; for (let k = 0; k < 14; k++) outpostDeed(plan, f.o, f.p, { t: 'give', id: rim(f)[0]!, by: 'ours', men: 2 }, f.a);
    const was = mine(); f.o.tide = { day: [was - 5], at: f.a.now }; f.pass(9 * 60, {}, 0); expect(mine()).toBeLessThanOrEqual(was); expect(was - mine()).toBeLessThanOrEqual(5 + 3); expect(n.sites.length).toBeGreaterThan(0);
  });
  it('takes no ground for us with nobody on: whatever they have left stays empty until somebody is there again', () => {
    const f = field({ alarm: 0 }), n = net(), mine = (): number => Object.values(f.o.posts).filter((q) => q.by === 'ours').length, was = mine(); for (const id of rim(f).slice(0, 8)) Object.assign(at(f, id), { by: null, men: 0, built: 0, at: -60 * MIN }); f.o.crowd = 0; f.pass(45, {}, 0); expect(mine()).toBeLessThanOrEqual(was); expect(n.sites.length).toBeGreaterThan(0);
    f.pass(90, {}, 3); expect(mine()).toBeGreaterThan(was);
  });
});

describe('the ring as it gets longer', () => {
  /** As if we had come so far on all sides. */
  const wide = (r: number): ReturnType<typeof field> => { const f = field(), home = homeOf(plan); for (const s of net().sites) if (s.post) { const w = at(f, s.post.id); if (Math.hypot(s.x - home.x, s.z - home.z) < r) Object.assign(w, { by: 'ours', men: 6, built: 2 }); } f.p.side = (id) => { const d = plan.nodes.find((n) => n.id === id)!; return Math.hypot(d.x - home.x, d.z - home.z) < r ? 'ours' : 'theirs'; }; return f; };
  const count = (f: ReturnType<typeof field>): Record<string, number> => { const l = lay(f), out: Record<string, number> = { held: 0, camp: 0, between: 0 }; net().sites.forEach((s, i) => { if (s.post && l.side[i] === 'theirs' && l.front[i] && l.fed[i]) out[l.rank[i]!]!++; }); return out; };
  it('is held man by man while it is short; when it is long no empty one lies next to another, and patrols walk along it', () => {
    const near = count(field()); expect(near.between).toBe(0); const f = wide(2200), far = count(f); expect(far.between).toBeGreaterThan(8); expect(far.held).toBeGreaterThan(far.between!); const l = lay(f), n = net();
    n.sites.forEach((s, i) => { if (s.post && l.rank[i] === 'between') { expect(s.post.road).toBe(false); expect(neighbours(n, i).some((j) => l.rank[j] === 'between' && l.front[j] && l.side[j] === 'theirs')).toBe(false); } }); f.pass(60);
    // Somebody walks along it, turns round at the end, and is where he was not a while ago.
    const rounds = f.o.bands.filter((b) => b.job === 'round'); expect(rounds.length).toBeGreaterThan(2); const { id, turn } = rounds[0]!; f.pass(25); const later = f.o.bands.find((b) => b.id === id); if (later) expect(later.turn ?? 0).toBeGreaterThan(turn ?? 0); expect(f.o.bands.filter((b) => b.job === 'round').length).toBeGreaterThan(2);
  });
  it('closes where we have broken in: within minutes there are men behind the gap, or a camp is next to it', () => {
    const f = field(), id = rim(f)[0]!, i = siteNo(net(), id); take(f, id); for (let k = 0; k < 24; k++) { if (at(f, id).fight) outpostDeed(plan, f.o, f.p, { t: 'foe', id, n: 30 }, f.a); f.pass(0.25, { [id]: 5 }); } expect(at(f, id).by).toBe('ours');
    const l = lay(f), behind = neighbours(net(), i).filter((j) => l.side[j] === 'theirs' && l.front[j]); expect(behind.length).toBeGreaterThan(0); let shut = 0; for (const j of behind) { const here = at(f, net().sites[j]!.post!.id).men + f.o.bands.filter((b) => b.side === 'theirs' && b.via.at(-1) === net().sites[j]!.id).reduce((m, b) => m + b.men, 0), back = neighbours(net(), j).some((q) => l.camp[q]); if (here >= 2 || back) shut++; } expect(shut).toBeGreaterThanOrEqual(behind.length * 0.6);
  });
});

describe('what is saved, and what others ask', () => {
  it('comes back as it was, and begins anew on another land', () => { const f = field(); f.pass(2); expect(outpostsFrom(plan, JSON.parse(JSON.stringify(f.o)))).toEqual(f.o); expect(outpostsFrom(plan, { ...f.o, key: 'other' })).toBeNull(); expect(outpostsFrom(plan, { key: f.o.key, posts: {} })).toBeNull(); expect(outpostsFrom(plan, 3)).toBeNull(); });
  it('gives a place that was ours already the ground round it', () => { const next = plan.nodes.find((n) => n.ring === 1)!, f = field({ ours: [next.id] }), mine = net().sites.filter((s) => s.post?.of === next.id); expect(mine.length).toBeGreaterThan(3); for (const s of mine) expect(at(f, s.post!.id).by).toBe('ours'); });
  it('says whose ground it is, where the next one of theirs sits, and who is behind their line', () => {
    const f = field(), q = { plan, ...f }, home = homeOf(plan), seat = plan.nodes.find((n) => n.ring === 4)!; expect(groundAt(q, home.x, home.z)).toBe('ours'); expect(cutOffAt(q, home.x, home.z)).toBe(false); expect(groundAt(q, seat.x, seat.z)).toBe('theirs'); expect(cutOffAt(q, seat.x, seat.z)).toBe(true);
    const near = nextSite(q, home.x, home.z, 'theirs', true)!; expect(near.men).toBeGreaterThan(0); expect(near.far).toBeGreaterThan(BEGIN.quiet - 60); expect(near.far).toBeLessThan(900);
  });
});

describe('how long it takes', () => {
  it('answers more the more of the zone we have and the more of us are on, and hardly at all in the beginning', () => {
    const at = (share: number, on: number): ReturnType<typeof pressAnswer> => pressAnswer('shore', share, on), first = at(0, 6); expect(first).toMatchObject({ men: 1, come: 1, tier: 0 }); expect(first.rate).toBeLessThan(1.2); expect(first.more).toBe(0);
    for (const k of ['men', 'come', 'rate', 'tier', 'fresh'] as const) { const row = [0, 0.1, 0.25, 0.5, 0.75, 1].map((q) => at(q, 30)[k]); expect(row).toEqual([...row].sort((a, b) => a - b)); expect(row.at(-1)).toBeGreaterThan(row[0]!); } expect(at(0.5, 60).rate).toBeGreaterThan(at(0.5, 10).rate * 1.5);
  });
  it('answers harder the faster we push, whoever and however many we are, and not at all while we take no more than a zone gives away in a day', () => {
    const all = 1000, day = (from: number): { tide: { day: number[]; at: number } } => ({ tide: { day: Array.from({ length: 25 }, () => from), at: 0 } }), u = FRONT_PACE.surge; expect(surgeOf(day(200), 200 + all * u.day, all)).toBe(0); expect(surgeOf(day(200), 200 + all * u.day * 2, all)).toBeCloseTo(1, 6); expect(surgeOf(day(200), 100, all)).toBe(0); expect(surgeOf(day(0), all, all)).toBe(u.most);
    const calm = pressAnswer('shore', 0.3, 20), hot = pressAnswer('shore', 0.3, 20, 2); for (const k of ['rate', 'more', 'tier', 'fresh'] as const) expect(hot[k], k).toBeGreaterThan(calm[k]); /* More men, and more who come, only where the pushes are. */ for (const k of ['men', 'come'] as const) { expect(hot[k]).toBe(calm[k]); expect(surgeAt(hot, 1, k)).toBeGreaterThan(1.4); expect(surgeAt(hot, 0, k)).toBe(1); }
  });
  it('lets our men go no further than one road past the last place we have', () => {
    const home = homeOf(plan).id, reach = reachOf(plan, (id) => (id === home ? 'ours' : 'theirs')), next = plan.ways.flatMap((w) => (w.a === home ? [w.b] : w.b === home ? [w.a] : [])); expect([...reach].sort()).toEqual([home, ...new Set(next)].sort()); expect(reachOf(plan, (id) => (id === home || next.includes(id) ? 'ours' : 'theirs')).size).toBeGreaterThan(reach.size);
    // Whoever takes one beyond that holds it alone: nobody sets out for it.
    const f = field(); f.p.reach = () => reach; const n = net(), far = n.sites.find((s) => s.post?.of && !reach.has(s.post.of))!.post!.id, gate = rim(f).find((id) => reach.has(n.sites[siteNo(n, id)]!.post!.of!))!; take(f, far); take(f, gate); f.pass(0.2, { [far]: 3, [gate]: 3 }); expect(f.o.bands.some((b) => b.job === 'join' && b.via.at(-1) === far)).toBe(false); expect(f.o.bands.some((b) => b.job === 'join' && b.via.at(-1) === gate)).toBe(true);
  });
  it('leaves fewer men in a place that has nothing left in store, in its camps and within, and all of them come back with the food', () => {
    const id = plan.nodes.find((d) => d.ring === 2)!.id; let w = newWar(plan, 0, 1); w = { ...w, front: openFront(plan, w, null) }; const whole = wholeAt(plan, id), feet = (): number => { const n = w.nodes[id]; return [...n.camps, ...n.quarters].reduce((m, c) => m + c.men, 0); }, full = feet(); expect(fedShare(w.front, id)).toBe(1);
    const pass = (food: number, min: number): void => { for (let k = 0; k < min * 6; k++) { w.front!.food = { ...w.front!.food, [id]: food }; w = advance(plan, w, { now: w.now + 10_000, online: 1 }).war; } }; pass(0, 30); expect(w.budget[id]).toBeLessThanOrEqual(Math.ceil(whole / FRONT_PACE.siege.full)); expect(feet()).toBeLessThan(full * 0.5); const least = feet(); pass(1, 20 * 60); expect(feet()).toBeGreaterThan(least * 1.2);
  });
});
