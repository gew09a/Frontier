import { beforeAll, describe, expect, it, vi } from 'vitest';
import { installLand } from '@frontier/shared';
import { FRONT_PLAN as plan, MESH, PUSH, beginOutposts, copyOutposts, homeOf, isHomely, layOf, newWar, nodeOf, outpostDeed, outpostNet, outpostsFrom, pressAnswer, quietAt, siteNo, tendOutposts, type Lay, type NodeId, type OutpostId, type OutpostNews, type OutpostsAround, type OutpostsWar, type OutpostWar, type Places, type Push } from '@frontier/shared/frontline';
import { readLand } from '../src/world/land.ts';

/** Where we push more of them show up, they dig in ahead, and push back; elsewhere there are fewer meanwhile; and all of it ebbs away again (shared outposts/push/). */
vi.hoisted(() => { process.env.WORLD = 'frontline'; process.env.FRONT = '1'; });
const REAL = readLand(new URL('../../shared/assets/frontline/', import.meta.url)), MIN = 60_000, STEP = 10_000, EAST = nodeOf(plan, 'shore.5' as NodeId), NORTH = nodeOf(plan, 'shore.1' as NodeId);
beforeAll(() => installLand(REAL));
const net = (): ReturnType<typeof outpostNet> => outpostNet(plan), home = (): number => siteNo(net(), homeOf(plan).id);
class Field {
  pool: Record<NodeId, number>; whole: Record<NodeId, number>; p: Places; o: OutpostsWar; now = 0; news: OutpostNews[] = []; dice = { dice: 5 }; readonly took: number[] = []; near: Partial<Record<OutpostId, number>> = {};
  constructor() {
    const w = newWar(plan, 0, 1); this.pool = Object.fromEntries(plan.nodes.map((n) => [n.id, w.budget[n.id] ?? 60])) as Record<NodeId, number>; this.whole = { ...this.pool };
    this.p = { side: (id) => (id === homeOf(plan).id ? 'ours' : 'theirs'), men: (id) => this.pool[id], spare: (id, urgent) => this.pool[id] - (id === homeOf(plan).id ? 9 : this.whole[id] * (urgent ? 0.42 : 0.62)), move: (id, n) => { this.pool[id] += n; }, lack: (id) => Math.max(0, this.whole[id] - this.pool[id]) }; this.o = beginOutposts(plan, this.p, 0);
  }
  a(online = 1): OutpostsAround { return { now: this.now, online, alarm: 0, dice: this.dice, near: this.near, news: this.news }; }
  pass(min: number, online = 1, step = STEP): void { for (let t = 0; t < min * MIN; t += step) { this.now += step; this.o = copyOutposts(this.o); tendOutposts(plan, this.o, this.p, step, this.a(online)); } }
  /** They stand where they are and fight whoever comes. */
  stay(min: number, people: number): void { for (let t = 0; t < min; t += 0.5) { this.pass(0.5, people); for (const id in this.near) if (this.o.posts[id as OutpostId]!.fight) outpostDeed(plan, this.o, this.p, { t: 'foe', id: id as OutpostId, n: people * 1.5 }, this.a(people)); } }
  lay(): Lay { return layOf(net(), this.o, this.p, home()); }
  war(i: number): OutpostWar { return this.o.posts[net().sites[i]!.id as OutpostId]!; }
  /** Somebody throws out whoever is there and holds it: `people` of them, the next one toward `aim` every `every` minutes. */
  press(aim: { x: number; z: number }, times: number, people: number, every = 5): void {
    for (let k = 0; k < times; k++) {
      const l = this.lay(), d = (i: number): number => Math.hypot(net().sites[i]!.x - aim.x, net().sites[i]!.z - aim.z), i = net().sites.map((_, j) => j).filter((j) => net().sites[j]!.post && l.side[j] !== 'ours' && !this.war(j).held && net().near[j]!.some((q) => l.side[q] === 'ours')).sort((x, y) => d(x) - d(y))[0]!, id = net().sites[i]!.id as OutpostId;
      this.near = { [id]: people }; outpostDeed(plan, this.o, this.p, { t: 'fell', id, n: 99 }, this.a()); outpostDeed(plan, this.o, this.p, { t: 'raise', id }, this.a()); this.took.push(i); this.stay(every, people); /* They stay until ours are there. */ for (let m = 0; m < 12 && this.war(i).held?.by === 'ours'; m++) this.stay(1, people);
    }
  }
  /** In one go: so many of theirs next to ours toward `aim` are ours, a while ago, with five soldiers in each; and so many of us have just done it. */
  sweep(aim: { x: number; z: number }, n: number, people: number): void {
    const at: number[] = []; for (let k = 0; k < n; k++) { const l = this.lay(), v = (i: number): number => Math.hypot(net().sites[i]!.x - aim.x, net().sites[i]!.z - aim.z) + 0.8 * Math.hypot(net().sites[i]!.x - homeOf(plan).x, net().sites[i]!.z - homeOf(plan).z), i = net().sites.map((_, j) => j).filter((j) => net().sites[j]!.post && !net().keys.includes(j) && l.side[j] !== 'ours' && net().near[j]!.some((q) => l.side[q] === 'ours')).sort((x, y) => v(x) - v(y))[0]!; at.push(i); outpostDeed(plan, this.o, this.p, { t: 'give', id: net().sites[i]!.id as OutpostId, by: 'ours', men: 5, built: 1 }, this.a()); this.war(i).at = this.now - 15 * MIN; }
    for (const i of at) this.war(i).won = this.now; const id = net().sites[at.at(-1)!]!.id as OutpostId; this.near = { [id]: people }; this.took.push(...at); outpostDeed(plan, this.o, this.p, { t: 'press', id, people }, this.a(people));
  }
  /** Nobody of theirs pushes back for a while: for whoever looks at something else. */
  held(): this { this.o.pushes = this.o.pushes!.map((p) => ({ ...p, nextAt: this.now + 600 * MIN })); return this; }
  /** All of theirs: at their fires, in their places, on the road. */
  men(): number { return net().sites.reduce((m, s, i) => m + (s.post && this.war(i).by === 'theirs' ? this.war(i).men + (this.war(i).lent ?? 0) : 0), 0) + this.o.bands.reduce((m, b) => m + (b.side === 'theirs' ? b.men : 0), 0) + plan.nodes.reduce((m, n) => m + (n.ring > 0 ? this.pool[n.id] : 0), 0); }
  /** Men at the small nodes of their front, by whether a push is felt there; those nobody has had time to man left out. */
  fires(felt: boolean): number { const l = this.lay(), all = net().sites.flatMap((s, i) => (s.post && l.side[i] === 'theirs' && l.front[i] && l.fed[i] && !l.camp[i] && this.now - (this.war(i).front ?? this.now) > 5 * MIN && (felt ? (l.push?.at[i] ?? 0) > 0.4 : quietAt(l.push, i) > 0) ? [this.war(i).men] : [])); return all.reduce((m, n) => m + n, 0) / Math.max(1, all.length); }
  gathers(): Extract<OutpostNews, { t: 'gathers' }>[] { return this.news.filter((n) => n.t === 'gathers'); }
  backs(): Extract<OutpostNews, { t: 'bandOut' }>[] { return this.news.flatMap((n) => (n.t === 'bandOut' && n.why === 'back' ? [n] : [])); }
}

describe('a push is seen', () => {
  it('where several of theirs have been taken close together by more than two of us, with what it threatens before it', () => {
    const f = new Field(); expect(f.o.pushes).toBeUndefined(); f.press(EAST, 7, 4); const [p, ...more] = f.o.pushes!; expect(more).toEqual([]);
    expect(p!.force).toBeGreaterThan(0.25); expect(f.took).toContain(siteNo(net(), p!.tip)); const tip = net().sites[siteNo(net(), p!.tip)]!, at = homeOf(plan); expect(tip.x).toBeGreaterThan(at.x + 400);
    expect(p!.ahead.length).toBeGreaterThan(1); for (const id of p!.ahead) { const i = siteNo(net(), id); expect(net().keys).toContain(i); expect(f.lay().side[i]).toBe('theirs'); expect(f.lay().camp[i]).toBe(true); } expect(p!.town).toBe(EAST.id);
  });
  it('not where one or two take one now and then, and not where five take a few in an evening', () => {
    const two = new Field(); two.press(EAST, 8, 2, 12); expect(two.o.pushes ?? []).toEqual([]); const five = new Field(); five.press(EAST, 6, 5, 20); expect(five.o.pushes ?? []).toEqual([]);
  });
  it('counts a crowd that takes a few for more than four who do the same, and keeps two ways apart', () => {
    const few = new Field(), many = new Field(); few.sweep(EAST, 5, 4); many.sweep(EAST, 5, 12); expect(many.o.pushes![0]!.force).toBeGreaterThan(few.o.pushes![0]!.force * 1.3);
    many.sweep(NORTH, 6, 12); const [a, b] = many.o.pushes!; expect(Math.hypot(a!.x - b!.x, a!.z - b!.z)).toBeGreaterThan(500); expect(a!.force + b!.force).toBeLessThanOrEqual(PUSH.sum + 0.02);
  });
  it('is over an hour or two after the last one, or sooner when nobody is on, and what they have built stays', () => {
    const f = new Field(); f.sweep(EAST, 8, 12); f.held().stay(25, 12); const had = f.o.pushes![0]!.force, felt = f.fires(true); f.near = {}; f.pass(18, 4); expect(f.o.pushes![0]!.force).toBeLessThan(had); const built = Math.max(...f.o.pushes![0]!.ahead.map((id) => f.war(siteNo(net(), id)).built)); f.pass(140, 4); expect(f.o.pushes).toBeUndefined();
    f.pass(60, 4); const l = f.lay(), rim = net().sites.flatMap((s, i) => (s.post && l.side[i] === 'theirs' && l.front[i] && l.fed[i] && !l.camp[i] ? [f.war(i).men] : [])); expect(Math.max(...rim)).toBeLessThanOrEqual(MESH.node.most); expect(rim.reduce((a, b) => a + b, 0) / rim.length).toBeLessThan(felt); expect(Math.max(...net().keys.map((i) => (l.side[i] === 'theirs' ? f.war(i).built : 0)))).toBeGreaterThanOrEqual(Math.min(built, 3) - 0.05);
  }, 60_000);
});

describe('more of them show up there', () => {
  it('about twice as many at a fire before it as on quiet stretches, where there are fewer than on the first morning; and nobody comes out of nothing', () => {
    const f = new Field(), first = f.fires(false) || 3; const all = f.men(); f.sweep(EAST, 8, 12); f.held().stay(25, 12);
    expect(f.fires(true)).toBeGreaterThan(f.fires(false) * 1.8); expect(f.fires(false)).toBeLessThan(first); expect(f.men()).toBeLessThanOrEqual(all);
    // They have set out from camps elsewhere and from towns, on foot.
    const from = new Set(f.news.flatMap((n) => (n.t === 'bandOut' && n.side === 'theirs' && n.job === 'man' ? [n.from] : []))); expect([...from].some((id) => id.includes('.'))).toBe(true); expect([...from].some((id) => id.startsWith('o'))).toBe(true); expect(f.news.some((n) => n.t === 'bandOut' && n.side === 'theirs' && n.job === 'home')).toBe(true);
  });
  it('so a second group elsewhere finds fewer of them than without the first', () => {
    const f = new Field(), calm = new Field(); f.sweep(EAST, 8, 12); f.held().stay(30, 12); calm.pass(30, 12); const l = calm.lay(), there = net().sites.flatMap((s, i) => (s.post && !isHomely(plan, net(), i) && l.side[i] === 'theirs' && (l.front[i] || l.camp[i]) && Math.hypot(s.x - NORTH.x, s.z - NORTH.z) < Math.hypot(NORTH.x - homeOf(plan).x, NORTH.z - homeOf(plan).z) * 0.8 ? [i] : [])), men = (q: Field): number => there.reduce((m, i) => m + q.war(i).men, 0); expect(there.length).toBeGreaterThan(4); expect(men(f)).toBeLessThan(men(calm) * 0.85);
  });
  it('what shows up because of the pace of the whole zone shows up only there', () => { const a = pressAnswer('shore', 0.3, 20), b = pressAnswer('shore', 0.3, 20, 2); expect(b.men).toBe(a.men); expect(b.come).toBe(a.come); expect(b.rate).toBeGreaterThan(a.rate); expect(b.surge).toBe(2); });
});

describe('they dig in ahead', () => {
  it('a camp it threatens gets earthworks within the evening, and a good spot behind it becomes a camp; without a push that takes a day', () => {
    const f = new Field(), calm = new Field(); const all = new Set<OutpostId>(); for (let k = 0; k < 24; k++) { f.press(EAST, 1, 12, 7); for (const id of f.o.pushes?.[0]?.ahead ?? []) all.add(id); } expect(all.size).toBeGreaterThan(2); /* The old works further in have stood for ever. */ const ahead = [...all].filter((id) => calm.o.posts[id]!.built < 2.9); expect(ahead.length).toBeGreaterThan(0); calm.pass(210, 12);
    const top = (q: Field): number => Math.max(...ahead.filter((id) => q.o.posts[id]!.by === 'theirs').map((id) => q.o.posts[id]!.built)); expect(top(f)).toBeGreaterThanOrEqual(2.9); expect(top(calm)).toBeLessThan(2.3);
  }, 60_000);
});

describe('they push back', () => {
  it('out of a camp where they gather first, for some minutes, as many as it takes for those of us who are there', () => {
    for (const [people, least, most] of [[4, 11, 16], [12, 17, 31]] as const) {
      const f = new Field(); f.sweep(EAST, 8, people); const first = f.o.pushes![0]!; /* As it is when they have only just noticed: the large one is not the first. */ f.o.pushes = [{ id: first.id, since: first.since, x: first.x, z: first.z, tip: first.tip, mass: first.mass, people: first.people, knot: first.knot, force: first.force, ahead: first.ahead, town: first.town }]; for (let k = 0; k < 16 && !f.gathers().some((q) => q.men >= least); k++) { for (const i of f.took) if (f.war(i).by === 'ours') f.war(i).won = f.now; f.stay(12, people); } const g = f.gathers(), b = f.backs(); expect(g.length).toBeGreaterThan(0); expect(b.length).toBeGreaterThan(0); expect(g[0]!.ms).toBeGreaterThanOrEqual(PUSH.back.gathers[0] - PUSH.back.tells - 2 * STEP); expect(g[0]!.ms).toBeLessThanOrEqual(PUSH.back.gathers[1] + 1);
      const large = Math.max(...g.map((q) => q.men)); expect(large, `${people} of us`).toBeGreaterThanOrEqual(least); expect(large).toBeLessThanOrEqual(most);  for (const q of b) { expect(q.men).toBeGreaterThanOrEqual(PUSH.back.least); expect(q.men).toBeLessThanOrEqual(PUSH.back.men.at(-1)!); }
    }
  }, 60_000);
  it('whoever goes for them while they gather has won that much, and the camp they have left is short of men for a while', () => {
    const start = (): Field => { const f = new Field(); f.sweep(EAST, 8, 12); for (let k = 0; k < 60 && !f.o.pushes?.some((p) => p.party && net().sites[siteNo(net(), p.party.at)]!.post); k++) f.stay(0.5, 12); return f; }, party = (f: Field): NonNullable<Push['party']> => f.o.pushes!.find((p) => p.party)!.party!;
    const f = start(), at = party(f).at as OutpostId, i = siteNo(net(), at); expect(net().sites[i]!.post).not.toBeNull(); f.near = {}; for (let k = 0; k < 30 && !f.backs().length; k++) f.pass(0.5, 12); expect(f.backs().length).toBe(1); const left = f.war(i).men; expect(left).toBeLessThan(f.backs()[0]!.men); f.pass(6, 12); expect(f.war(i).men).toBeLessThanOrEqual(left + 4);
    const g = start(), { at: to, since, men } = party(g), there = to as OutpostId; g.near = {}; for (let k = 0; k < 300 && g.o.pushes?.some((p) => p.party?.since === since); k++) { outpostDeed(plan, g.o, g.p, { t: 'fell', id: there, n: 9 }, g.a()); g.pass(1 / 12, 12); } /* Out of that camp; somebody else may come meanwhile. */ expect(g.backs().filter((q) => q.from === there).reduce((m, q) => m + q.men, 0)).toBeLessThan(men * 0.5); expect(f.backs()[0]!.men).toBeGreaterThan(men * 0.5);
  }, 60_000);
  it('whoever has gathered in a camp does not march off while that camp is being attacked, and goes once it is quiet there', () => {
    // The same evening twice: once somebody strikes at the camp every minute, and no more falls there than a scratch.
    const play = (struck: boolean): number | null => { const f = new Field(); f.sweep(EAST, 8, 12); for (let k = 0; k < 60 && !f.o.pushes?.some((p) => p.party && net().sites[siteNo(net(), p.party.at)]!.post); k++) f.stay(0.5, 12); const { at, until } = f.o.pushes!.find((p) => p.party)!.party!; f.near = {}; for (let k = 0; f.now < until + 12 * MIN; k++) { if (struck && k % 2 === 0) outpostDeed(plan, f.o, f.p, { t: 'fell', id: at as OutpostId, n: 0.001 }, f.a()); f.pass(0.5, 12); if (f.backs().some((b) => b.from === at)) return (f.now - until) / MIN; } return null; };
    expect(play(false)).not.toBeNull(); expect(play(true)).toBeNull();
  }, 60_000);
  it('nothing of it while nobody is on', () => { const f = new Field(); f.press(EAST, 9, 12); f.near = {}; f.news.length = 0; const own = (q: Field): number => q.lay().side.filter((s) => s === 'ours').length, g = new Field(); g.o = copyOutposts(f.o); delete g.o.pushes; for (const w of Object.values(g.o.posts)) delete w.won; g.pool = { ...f.pool }; g.now = f.now; f.pass(180, 0, 10_000); g.pass(180, 0, 10_000); expect(f.gathers()).toEqual([]); expect(f.backs()).toEqual([]); expect(f.o.pushes).toBeUndefined(); expect(own(f)).toBeGreaterThanOrEqual(own(g) - 1); });
});

it('goes on with a front that was written down before any of this, and with its own', () => {
  const f = new Field(); f.press(EAST, 8, 12); const own = outpostsFrom(plan, JSON.parse(JSON.stringify(f.o)))!; expect(own.pushes).toEqual(f.o.pushes); f.o = own; f.pass(3, 12); expect(f.o.pushes!.length).toBe(1);
  const old = JSON.parse(JSON.stringify(new Field().o)) as OutpostsWar; delete old.pushes; delete old.sawAt; expect(old.key).toBe('asqa0j'); const g = new Field(); g.o = outpostsFrom(plan, old)!; g.press(EAST, 7, 12); expect(g.o.pushes!.length).toBe(1);
});
