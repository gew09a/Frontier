import { beforeAll, describe, expect, it } from 'vitest';
import { installLand } from '@frontier/shared';
import { FRONT_PLAN as plan, MESH, advance, POST, backed, backingOf, beginOutposts, copyOutposts, deed, gatesOf, grownBy, homeOf, isKey, layOf, neighbours, newWar, openFront, openToThem, outpostDeed, outpostNet, partyFor, ranksOf, siegeStep, siteNo, slowAt, storesOf, tendOutposts, type NodeId, type OutpostId, type OutpostNews, type OutpostsAround, type OutpostsWar, type OutpostWar, type Places, type War, emptiesAt } from '@frontier/shared/frontline';
import { readLand } from '../src/world/land.ts';

/** Small nodes hang on camps, camps on towns, towns on each other and on the roads out of the zone; and what happens when one of these ties is cut (shared outposts/mesh/). */
const REAL = readLand(new URL('../../shared/assets/frontline/', import.meta.url)), MIN = 60_000, STEP = 5000;
beforeAll(() => installLand(REAL));
type Field = ReturnType<typeof field>;
function field(): { o: OutpostsWar; p: Places; pool: Record<NodeId, number>; ours: Set<NodeId>; a: OutpostsAround; news: OutpostNews[]; pass(min: number, online?: number, near?: OutpostsAround['near'], step?: number): void } {
  const w = newWar(plan, 0, 1), home = homeOf(plan).id, ours = new Set<NodeId>([home]), whole = { ...w.budget }, pool = Object.fromEntries(plan.nodes.map((n) => [n.id, whole[n.id] ?? 60])) as Record<NodeId, number>, news: OutpostNews[] = [];
  const p: Places = { side: (id) => (ours.has(id) ? 'ours' : 'theirs'), men: (id) => pool[id], spare: (id, urgent) => pool[id] - (ours.has(id) ? 9 : whole[id]! * (urgent ? 0.42 : 0.62)), move: (id, n) => { pool[id] += n; }, lack: (id) => Math.max(0, whole[id]! - pool[id]) };
  return { o: beginOutposts(plan, p, 0), p, pool, ours, a: { now: 0, online: 1, alarm: 0, dice: { dice: 5 }, news }, news, pass(min, online = 1, near = {}, step = STEP) { for (let t = 0; t < min * MIN; t += step) { this.a = { ...this.a, now: this.a.now + step, near, online }; this.o = copyOutposts(this.o); tendOutposts(plan, this.o, p, step, this.a); } } };
}
const net = (): ReturnType<typeof outpostNet> => outpostNet(plan), lay = (f: Field): ReturnType<typeof layOf> => layOf(net(), f.o, f.p, siteNo(net(), homeOf(plan).id)), backs = (f: Field): ReturnType<typeof backingOf> => backingOf(net(), f.o, lay(f));
const war = (f: Field, i: number): OutpostWar => f.o.posts[net().sites[i]!.id as OutpostId]!, give = (f: Field, i: number, by: 'ours' | 'theirs', men = 5, built = 2): void => { outpostDeed(plan, f.o, f.p, { t: 'give', id: net().sites[i]!.id as OutpostId, by, men, built }, f.a); };
/** All of theirs that match. */
const those = (f: Field, ask: (i: number) => boolean): number[] => { const l = lay(f); return net().sites.flatMap((s, i) => (s.post && l.side[i] === 'theirs' && ask(i) ? [i] : [])); };
/** Everything round a place is ours, some hundred metres deep. */
function shutIn(f: Field, id: NodeId): void { const d = plan.nodes.find((n) => n.id === id)!; net().sites.forEach((s, i) => { const m = Math.hypot(s.x - d.x, s.z - d.z); if (s.post && m > 300 && m < 570) give(f, i, 'ours', 6, 2); }); }
const TOWN = plan.nodes.find((n) => n.name === 'Greenfield')!.id;

describe('the levels', () => {
  it('has camps far more seldom than small nodes, on ground that is worth it, none near another', () => {
    const n = net(), keys = n.keys, worth = (l: readonly number[]): number => l.reduce((m, i) => m + n.sites[i]!.post!.worth, 0) / l.length; expect(keys.length).toBeGreaterThan(50); expect(n.sites.length / keys.length).toBeGreaterThan(10); expect(worth(keys)).toBeGreaterThan(worth(n.sites.flatMap((s, i) => (s.post ? [i] : []))) * 1.35);
    for (const i of keys) for (const j of keys) if (i < j) expect(Math.hypot(n.sites[i]!.x - n.sites[j]!.x, n.sites[i]!.z - n.sites[j]!.z)).toBeGreaterThanOrEqual(MESH.camp.apart);
  });
  it('backs every small node of the first morning from a camp or a place, and every camp from a town; more nodes than one hang on most camps', () => {
    const f = field(), l = lay(f), b = backs(f), rim = those(f, (i) => l.front[i]! && !l.camp[i]), camps = those(f, (i) => l.camp[i]!); expect(camps.length).toBeGreaterThan(3); expect(rim.length).toBeGreaterThan(camps.length * 1.5);
    for (const i of rim) expect(b.by.from[i], net().sites[i]!.id).toBeGreaterThanOrEqual(0); for (const i of camps) { expect(b.town.far[i]).toBeLessThan(MESH.camp.town); expect(war(f, i).men).toBeGreaterThan(MESH.camp.least); expect(war(f, i).built).toBe(2); } expect(b.shut.size).toBe(0); expect(gatesOf(net()).length).toBe(4);
    for (const i of rim) expect(war(f, i).men).toBeLessThanOrEqual(MESH.node.hot);
  });
  it('sends the men of a small node out of its camp, and those of a camp out of a town', () => {
    const f = field(), l = lay(f), b = backs(f), k = those(f, (i) => l.camp[i]!).find((i) => backed(b, l, i).length > 1)!, node = backed(b, l, k)[0]!; war(f, node).men = 0; war(f, k).men = 9; const sent = (to: number): string | undefined => f.news.flatMap((q) => (q.t === 'bandOut' && q.job === 'man' && q.to === net().sites[to]!.id ? [q.from] : []))[0]; f.pass(1); expect(sent(node)).toBe(net().sites[k]!.id);
    war(f, k).men = 3; f.pass(1); expect(sent(k)).toContain('.');
  });
  it('lets a camp grow by the day, and no small node beyond its fire and a tent', () => {
    const f = field(), l = lay(f), k = those(f, (i) => l.camp[i]!)[0]!, small = those(f, (i) => l.front[i]! && !l.camp[i]); const at = war(f, k).built; f.pass(6 * 60, 0, {}, MIN); const six = war(f, k).built; expect(six).toBeGreaterThan(at); expect(six).toBeLessThan(3); f.pass(60 * 60, 0, {}, MIN); expect(war(f, k).built).toBeGreaterThan(six + 0.3); expect(Math.max(...those(f, (i) => lay(f).camp[i]!).map((i) => war(f, i).built))).toBeGreaterThan(3); for (const i of small) if (lay(f).side[i] === 'theirs') expect(war(f, i).built).toBeLessThanOrEqual(MESH.node.top + 0.01);
  }, 120_000);
});

describe('what is cut off', () => {
  it('leaves the small nodes of a fallen camp to dry up, unless another one takes them over', () => {
    const f = field(), l = lay(f), b = backs(f), camps = those(f, (i) => l.camp[i]!), k = camps.find((i) => backed(b, l, i).length > 1)!, own = backed(b, l, k); for (const i of camps) if (i !== k) expect(backed(b, l, i)).not.toEqual(own);
    // All of them gone: nobody is left who could take them over.
    for (const i of camps) give(f, i, 'ours', 8, 2); const now = backs(f), bare = own.filter((i) => lay(f).side[i] === 'theirs' && lay(f).fed[i] && now.by.from[i]! < 0), had = bare.map((i) => war(f, i).men).reduce((a, c) => a + c, 0); expect(bare.length).toBeGreaterThan(0); f.pass(2); for (const i of bare) if (war(f, i).by === 'theirs' && backs(f).by.from[i]! < 0) expect(war(f, i).dry).toBeDefined(); expect(had).toBeGreaterThan(0);
  });
  it('holds out for a while, then the enslaved go, and the Vhar go at us; nobody of them just fades away', () => {
    const f = field(), l = lay(f), i = those(f, (k) => !l.front[k] && !l.camp[k] && !isKey(net(), k) && neighbours(net(), k).every((j) => net().sites[j]!.post))[5]!; give(f, i, 'theirs', 5, 1); for (const j of neighbours(net(), i)) give(f, j, 'ours', 8, 2); expect(lay(f).fed[i]).toBe(false); f.news.length = 0;
    f.pass(MESH.cut.node / MIN - 1); expect(war(f, i).by).toBe('theirs'); expect(war(f, i).men).toBeGreaterThanOrEqual(3); f.pass(6); expect(f.news.filter((q) => q.t === 'outpostGoes').length).toBeGreaterThan(0); expect(f.news.some((q) => q.t === 'bandOut' && q.why === 'last')).toBe(true); expect(war(f, i).by).not.toBe('theirs');
  });
  it('shuts a town in when the ring round it is closed, and not a moment before', () => {
    const f = field(); expect(backs(f).shut.has(TOWN)).toBe(false); shutIn(f, TOWN); expect(backs(f).shut.has(TOWN)).toBe(true);
    // One node of the ring theirs again, that touches theirs outside and inside: the way is open.
    const l = lay(f), b = backs(f), me = b.part[siteNo(net(), TOWN)]!, ring = net().sites.map((_, i) => i).filter((i) => net().sites[i]!.post && l.side[i] === 'ours'); f.pass(1); expect(f.news.some((q) => q.t === 'shutIn' && q.shut && q.node === TOWN)).toBe(true); expect(siegeStep(f.o, TOWN)).toBe(1);
    const seen = new Set<number>(), row = net().sites.flatMap((_, i) => (b.part[i] === me ? [i] : [])); let open: number[] = []; for (let depth = 0; depth < 8 && !open.length; depth++) { const next = new Set<number>(); for (const i of row) for (const j of neighbours(net(), i)) if (ring.includes(j) && !seen.has(j)) { seen.add(j); next.add(j); } row.push(...next); open = [...next].filter((j) => neighbours(net(), j).some((q) => b.part[q]! >= 0 && b.part[q] !== me)); }
    expect(open.length).toBeGreaterThan(0); for (const i of seen) give(f, i, 'theirs', 3, 1); expect(backs(f).shut.has(TOWN)).toBe(false); f.pass(1); expect(f.news.some((q) => q.t === 'shutIn' && !q.shut && q.node === TOWN)).toBe(true); /* That changes nothing else for a while. */ expect(siegeStep(f.o, TOWN)).toBe(1); f.pass(MESH.siege.opens / MIN + 1); if (!backs(f).shut.has(TOWN)) expect(siegeStep(f.o, TOWN)).toBe(0);
  });
  it('lives on what it has in store: Longbridge for a night and a day, whoever is on, and no less than an evening; a town further in for days, the longer the fewer of us are about', () => {
    const left = (online: number): number => { const f = field(); shutIn(f, TOWN); f.o.crowd = online; f.pass(1, online); const was = f.o.food?.[TOWN] ?? 1; f.o.crowd = online; f.pass(4, online); return ((was - (f.o.food?.[TOWN] ?? 1)) / 4) * 60; }, none = left(0), few = left(3), many = left(30);
    expect(1 / none).toBeGreaterThan(12); expect(1 / none).toBeLessThanOrEqual(25); expect(few).toBeCloseTo(none, 3); expect(many).toBeGreaterThan(few * 3); expect(1 / many).toBeGreaterThan(3);
    const deep = plan.nodes.find((n) => n.ring === 3)!, days = (crowd: number): number => storesOf(deep) / emptiesAt({ crowd }, 3) / 24; expect(days(0)).toBeGreaterThan(60); expect(days(12)).toBeGreaterThan(7); expect(days(60)).toBeGreaterThan(1.5);
  });
  it('wears a town down that is shut in: it strikes out, somebody from outside does, and what it has in store goes down step by step', () => {
    const f = field(); shutIn(f, TOWN); const men = f.pool[TOWN]!; let relief = 0, sally = 0; const keep = (): void => { net().sites.forEach((s, i) => { const d = plan.nodes.find((n) => n.id === TOWN)!, m = Math.hypot(s.x - d.x, s.z - d.z); if (s.post && m > 300 && m < 570 && lay(f).side[i] !== 'ours') give(f, i, 'ours', 6, 2); }); };
    const steps: number[] = []; for (let k = 0; k < 30; k++) { /* As if each of these five minutes were a good part of a day. */ f.o.food = { ...f.o.food, [TOWN]: 1 - k / 28 }; f.pass(5); keep(); steps.push(siegeStep(f.o, TOWN)); } for (const q of f.news) if (q.t === 'bandOut') { if (q.why === 'relief' || (q.why === 'retake' && !String(q.from).includes('.'))) relief++; if (q.why === 'sally') sally++; }
    expect(sally).toBeGreaterThan(0); expect(relief).toBeGreaterThan(0); expect(f.pool[TOWN]).toBeLessThan(men); /* Now and then a column gets through to them for a moment. */ const shut = steps.filter((k) => k > 0); expect(shut.length).toBeGreaterThan(steps.length * 0.8); expect(shut).toEqual([...shut].sort((a, b) => a - b)); expect(steps.at(-1)).toBe(3); expect(slowAt(f.o, TOWN)).toBe(Infinity); expect(f.o.food?.[TOWN]).toBeLessThan(0.2);
  }, 60_000);
});

describe('what they do against us', () => {
  it('pays every push out of the ones who back that ground, and a camp without men sends nobody', () => {
    const f = field(), l = lay(f), camps = those(f, (i) => l.camp[i]!), node = camps.map((k) => backed(backs(f), l, k)[0]).find((i) => i !== undefined)!; /* Theirs alone: ours come through the portal. */ const total = (): number => plan.nodes.reduce((a, n) => a + (f.p.side(n.id) === 'theirs' ? f.pool[n.id]! : 0), 0) + Object.values(f.o.posts).reduce((a, q) => a + (q.by === 'theirs' ? q.men : 0) + (q.fight && (q.by ?? q.held?.by) !== 'theirs' ? q.fight.left : 0), 0) + f.o.bands.reduce((a, b) => a + (b.side === 'theirs' ? b.men : 0), 0);
    give(f, node, 'ours', 4, 1); const all = total(); f.pass(4); expect(total()).toBeLessThanOrEqual(all + 1e-6);
    const g = field(), id = net().sites[node]!.id as OutpostId; for (const i of camps) war(g, i).men = 3; for (const n of plan.nodes) if (n.ring > 0) g.pool[n.id] = 0; outpostDeed(plan, g.o, g.p, { t: 'fell', id, n: 9 }, g.a); outpostDeed(plan, g.o, g.p, { t: 'raise', id }, g.a); g.pass(5, 1, { [id]: 2 }); expect(g.news.some((q) => q.t === 'bandOut' && q.job === 'take')).toBe(false);
  });
  it('leaves us alone with nobody on but for a few', () => { const f = field(); for (const i of those(f, (k) => lay(f).front[k]!).slice(0, 6)) give(f, i, 'ours', 6, 2); f.news.length = 0; f.pass(180, 0); expect(f.news.filter((q) => q.t === 'bandOut' && q.why === 'push')).toEqual([]); });
});

describe('the empire', () => {
  it('sends columns on the roads out of the zone to whoever is short of men, and nobody once these are ours', () => {
    const f = field(), far = plan.nodes.filter((n) => n.ring > 0); for (const n of far) f.pool[n.id]! *= 0.4; const before = far.reduce((m, n) => m + f.pool[n.id]!, 0); f.o.due = { shore: MESH.empire.column[0] }; f.pass(1); const first = f.o.bands.find((b) => b.job === 'haul' && b.men === MESH.empire.column[0])!; expect(gatesOf(net()).map((i) => net().sites[i]!.id)).toContain(first.home); expect(first.via.at(-1)).toContain('.'); expect(far.reduce((m, n) => m + f.pool[n.id]!, 0)).toBeLessThanOrEqual(before);
    const g = field(); for (const n of far) g.pool[n.id]! *= 0.4; for (const i of gatesOf(net())) give(g, i, 'ours', 9, 3); g.o.due = { shore: MESH.empire.column[0] }; g.pass(1); expect(g.o.bands.some((b) => b.job === 'haul' && b.men >= MESH.empire.column[0])).toBe(false);
  });
  it('gets slowly harder with the days on which somebody plays, up to a ceiling, and stands still while nobody does', () => {
    const day = 24 * 60 * MIN, row = [0, 1, 4, 10, 30, 90].map((d) => grownBy({ age: d * day })); for (const k of ['fresh', 'camp', 'patrols', 'tier'] as const) { const v = row.map((q) => q[k]); expect(v).toEqual([...v].sort((a, b) => a - b)); } expect(row.at(-1)!.camp).toBe(MESH.empire.camp.at(-1)); const f = field(); f.pass(3, 0); expect(f.o.age ?? 0).toBe(0); f.pass(3, 2); expect(f.o.age).toBeGreaterThan(MIN); expect(ranksOf).toBeTypeOf('function'); expect(POST.watch).toBe(2);
  });
});

describe('a place of ours behind our line', () => {
  /** The war itself with the front in it: Greenfield is ours, and the ring round it, as far as `gap` says. */
  const war60 = (gap: boolean): War => {
    let w = newWar(plan, 0, 3); w = { ...w, front: openFront(plan, w, null) }; w = deed(plan, w, { t: 'phase', node: TOWN, to: 'front' }).war; const n = net(), d = plan.nodes.find((q) => q.id === TOWN)!, home = homeOf(plan);
    // All between the portal and the town, and 700 m round it.
    n.sites.forEach((s) => { if (s.post && (Math.hypot(s.x - d.x, s.z - d.z) < 700 || Math.hypot(s.x - home.x, s.z - home.z) < 700)) Object.assign(w.front!.posts[s.post.id]!, { by: 'ours', men: 8, built: 3 }); });
    if (gap) n.sites.forEach((s) => { if (s.post && Math.hypot(s.x - d.x, s.z - d.z) < 760 && Math.hypot(s.x - home.x, s.z - home.z) > Math.hypot(d.x - home.x, d.z - home.z)) Object.assign(w.front!.posts[s.post.id]!, { by: 'theirs', men: 4, built: 1 }); }); return w;
  };
  it('is out of their reach as long as the ring round it is ours, and open to them where it is not', () => { expect(openToThem(plan, war60(false), TOWN)).toBe(false); expect(openToThem(plan, war60(true), TOWN)).toBe(true); });
  it('is never attacked by more than those who are on could hope to stop', () => { expect(partyFor(15, 60)).toBe(15); expect(partyFor(15, 4)).toBeLessThanOrEqual(6); expect(partyFor(8, 1)).toBeLessThanOrEqual(5); });
  it('gets no help for its banner either: from the neighbours nobody comes through a closed ring, and what is taken back is a place with few men in it', () => {
    const play = (cut: boolean): { waves: number[]; from: number; back: number } => {
      const id = plan.nodes.find((n) => n.name === 'Northwatch')!.id, w0 = newWar(plan, 0, 1); let w: War = { ...w0, online: 5, front: openFront(plan, w0, undefined) }; w.nodes[id].captain = 'out'; if (cut) w.front!.towns = { [id]: { cut: 0, sallyAt: 1e12 } }; const waves: number[] = []; let from = 0;
      const a = (): Parameters<typeof deed>[3] => ({ now: w.now, online: 5 }) as never, hear = (r: ReturnType<typeof deed>): void => { w = r.war; for (const q of r.news) if (q.t === 'wave' && q.node === id) { waves.push(q.men); from += q.from.length; } };
      hear(deed(plan, w, { t: 'captain', node: id }, a() as never)); expect(w.nodes[id].phase).toBe('contested'); hear(deed(plan, w, { t: 'plant', node: id }, a() as never)); for (let k = 0; k < 400 && w.nodes[id].phase === 'contested'; k++) { hear(advance(plan, w, { now: w.now + 5000, online: 5, near: { [id]: 5 } })); if (w.nodes[id].contest && waves.length === w.nodes[id].contest!.of) w.nodes[id].contest!.hold = 0; }
      return { waves, from, back: w.budget[id]! };
    };
    const open = play(false), shut = play(true); expect(open.from).toBeGreaterThan(0); expect(shut.from).toBe(0); expect(shut.waves.length).toBe(open.waves.length); shut.waves.forEach((n, i) => expect(n).toBeLessThan(open.waves[i]! * 0.5)); expect(shut.back).toBeLessThan(open.back * 0.6);
  });
});
