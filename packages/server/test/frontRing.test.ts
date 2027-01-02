import { beforeAll, describe, expect, it } from 'vitest';
import { FRONT_PLAN as plan, MESH, MEN, advance, backingOf, deed, fedShare, fieldAt, frontOf, homeOf, layNow, mendReady, newWar, openFront, outpostNet, placesOf, siteNo, wholeAt, type Band, type News, type NodeId, type OutpostId, type War } from '@frontier/shared/frontline';
import { installLand } from '@frontier/shared';
import { readLand } from '../src/world/land.ts';

/** A ring of ours round a place of theirs (shared outposts/mesh/ring.ts): who comes at it, how often and how many, what that costs the town; what a gap in it does; and who can be stopped on his way to help. By the rules alone. */
const REAL = readLand(new URL('../../shared/assets/frontline/', import.meta.url)); beforeAll(() => installLand(REAL));
const MIN = 60_000, net = (): ReturnType<typeof outpostNet> => outpostNet(plan), TOWN = plan.nodes.find((n) => n.name === 'Longbridge')!;
interface Play { w: War; news: News[]; bands: Map<number, Band & { at0: number }>; ring(): OutpostId[]; give(id: OutpostId, by: 'ours' | 'theirs', men: number, built: number): void; pass(min: number, o?: { online?: number; near?: number; inside?: number; posts?: number; storm?: boolean; each?: () => void }): void }
function play(shut = true): Play {
  let w = newWar(plan, 0, 1); w = { ...w, now: 300 * MIN, front: openFront(plan, w, null) };
  const p: Play = { w, news: [], bands: new Map(), ring: () => [...(p.w.front!.towns?.[TOWN.id]?.ring ?? [])], give(id, by, men, built) { p.w = deed(plan, p.w, { t: 'front', d: { t: 'give', id, by, men, built } }).war; },
    pass(min, o = {}) {
      for (let t = 0; t < min; t += 0.25) {
        if (o.storm && t % 1 === 0) { /* As many as so many of us get down in a minute. */ const all = p.w.nodes[TOWN.id].quarters, q = all.reduce((m, c, i) => (c.men > all[m]!.men ? i : m), 0); if (all[q]!.men > 1) p.w = deed(plan, p.w, { t: 'quarter', node: TOWN.id, quarter: q, worth: Math.max(1, (o.inside ?? o.near ?? 0) * 0.4) }).war; }
        const first = p.ring()[0], r = advance(plan, p.w, { now: p.w.now + MIN / 4, online: o.online ?? 12, near: { [TOWN.id]: o.near ?? 0 }, ...(o.inside !== undefined ? { inside: { [TOWN.id]: o.inside } } : {}), posts: { near: first && o.posts ? { [first]: o.posts } : {}, seen: new Set() } }); p.w = r.war; p.news.push(...r.news); for (const b of p.w.front!.bands) if (!p.bands.has(b.id)) p.bands.set(b.id, { ...b, at0: p.w.now }); o.each?.();
      }
    } };
  // Greenfield behind them is ours as well, and all that lies between it, the portal and the ring: what hangs on nothing would starve.
  if (shut) { const back = plan.nodes.find((n) => n.name === 'Greenfield')!, h = homeOf(plan), off = (s: { x: number; z: number }, a: { x: number; z: number }, b: { x: number; z: number }): number => { const dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((s.x - a.x) * dx + (s.z - a.z) * dz) / (dx * dx + dz * dz))); return Math.hypot(a.x + dx * t - s.x, a.z + dz * t - s.z); }; p.w = deed(plan, p.w, { t: 'phase', node: back.id, to: 'front' }).war; for (const s of net().sites) if (s.post && (Math.hypot(s.x - TOWN.x, s.z - TOWN.z) < 620 || off(s, h, back) < 650 || off(s, back, TOWN) < 600)) p.give(s.post.id, 'ours', 9, 3); } return p;
}
const isShut = (w: War): boolean => backingOf(net(), w.front!, layNow(frontOf(plan, w)!)).shut.has(TOWN.id);
/** Those who have set out for a post of the ring. */
const blows = (p: Play, ring: readonly OutpostId[]): (Band & { at0: number })[] => [...p.bands.values()].filter((b) => b.side === 'theirs' && b.job === 'take' && ring.includes(b.via.at(-1) as OutpostId));

describe('a ring that is closed', () => {
  it('gets one blow in eight to ten minutes, a real one that is heard of before, mostly out of the town, where they are missing afterwards', () => {
    const p = play(); p.pass(1); const ring = p.ring(); expect(isShut(p.w)).toBe(true); expect(ring.length).toBeGreaterThan(4); const ready = fieldAt(plan, p.w, TOWN.id); expect(ready).toBeCloseTo(wholeAt(plan, TOWN.id) * MEN.field[TOWN.ring]!, -1);
    // Whoever takes one is thrown out again: it is about how often they come.
    p.pass(120, { near: 12, posts: 6, each: () => { for (const id of ring) if (p.w.front!.posts[id]!.by !== 'ours') p.give(id, 'ours', 9, 3); } });
    const all = blows(p, ring), town = all.filter((b) => b.home === TOWN.id); expect(all.length).toBeGreaterThanOrEqual(10); expect(all.length).toBeLessThanOrEqual(15); expect(town.length / all.length).toBeGreaterThan(0.55); expect(town.length).toBeLessThan(all.length); for (const b of town) { expect(b.came).toBeGreaterThanOrEqual(24); expect(b.came).toBeLessThanOrEqual(29); }
    expect(all.every((b) => b.why === 'sally' || b.why === 'retake' || b.why === 'relief')).toBe(true); const said = p.news.filter((n) => n.t === 'gathers'); expect(said.length).toBeGreaterThanOrEqual(all.length - 1);
    const sent = town.reduce((m, b) => m + b.came, 0); expect(fieldAt(plan, p.w, TOWN.id)).toBeLessThanOrEqual(ready - sent * 0.95); expect(sent).toBeGreaterThan(180);
  }, 240_000);
  it('with five of us about gets about fifteen at a time', () => { const p = play(); p.pass(1); const ring = p.ring(); p.pass(50, { near: 5, posts: 5, online: 5, each: () => { for (const id of ring) if (p.w.front!.posts[id]!.by !== 'ours') p.give(id, 'ours', 9, 3); } }); const town = blows(p, ring).filter((b) => b.home === TOWN.id); expect(town.length).toBeGreaterThan(1); for (const b of town) { expect(b.came).toBeGreaterThanOrEqual(13); expect(b.came).toBeLessThanOrEqual(16); } }, 240_000);
  it('holds by itself while nobody of us is there: fewer come, less often, and posts that have been dug in stand', () => {
    const p = play(); p.pass(1); const ring = p.ring(); p.pass(240, { online: 12 }); const all = blows(p, ring); expect(all.length).toBeGreaterThan(5); expect(all.length).toBeLessThanOrEqual(16); for (const b of all) expect(b.came).toBeLessThanOrEqual(9); expect(ring.filter((id) => p.w.front!.posts[id]!.by !== 'ours' && blows(p, [id]).length)).toEqual([]); expect(isShut(p.w)).toBe(true);
  }, 240_000);
  it('is not tried again at the post that has just been weakened while nobody of us is there', () => {
    const p = play(); p.pass(1); const ring = p.ring(), weak = ring[0]!; p.pass(360, { online: 2, each: () => { const w = p.w.front!.posts[weak]!; if (!w.fight) w.men = 3; } }); const all = blows(p, ring); expect(all.length).toBeGreaterThan(10); expect(blows(p, [weak])).toEqual([]);
  }, 240_000);
  it('with five men in each post that has been dug in lasts a night and a day with nobody there', () => {
    const p = play(); p.pass(1); const ring = p.ring(); for (const id of ring) p.give(id, 'ours', 5, 3); let open = 0; p.pass(18 * 60, { online: 2, each: () => { if (!isShut(p.w)) open += 0.25; } }); expect(blows(p, ring).length).toBeGreaterThan(20); expect(open).toBe(0); expect(p.w.front!.food![TOWN.id]).toBeLessThan(0.3);
  }, 240_000);
  it('keeps half of its men for its own walls: beyond that only those go who would go hungry otherwise', () => {
    const p = play(); p.pass(1); const ring = p.ring(), whole = wholeAt(plan, TOWN.id) * MEN.field[TOWN.ring]!, food = (): number => p.w.front!.food?.[TOWN.id] ?? 1, had = food(); (p.w.front!.field ??= {})[TOWN.id] = whole * had * MESH.ring.keeps + 30;
    p.pass(150, { near: 12, posts: 6, each: () => { for (const id of ring) if (p.w.front!.posts[id]!.by !== 'ours') p.give(id, 'ours', 9, 3); } }); const all = blows(p, ring), town = all.filter((b) => b.home === TOWN.id), sent = town.reduce((m, b) => m + b.came, 0);
    expect(sent).toBeGreaterThan(20); expect(sent).toBeLessThanOrEqual(30 + whole * (had - food()) * MESH.ring.keeps + 1); expect(fieldAt(plan, p.w, TOWN.id)).toBeGreaterThan(whole * food() * MESH.ring.keeps - 2); expect(all.length).toBeLessThan(13); for (const b of town) expect(b.came).toBeGreaterThan(14);
  }, 240_000);
  it('a large party that finds them gone home sets out as a small one', () => {
    const p = play(); p.pass(1); const ring = p.ring(), town = p.w.front!.towns![TOWN.id]!; p.pass(5.5, { near: 12, posts: 6 }); for (let i = 0; i < 40 && !p.w.front!.towns![TOWN.id]!.blow; i++) p.pass(0.25, { near: 12, posts: 6 }); const blow = p.w.front!.towns![TOWN.id]!.blow!; expect(town.cut).toBeDefined(); expect(blow.men).toBeGreaterThan(20); (blow as { until: number }).until += 12 * MIN; p.pass(18, { online: 2 });
    const all = blows(p, ring); expect(all.length).toBe(1); expect(all[0]!.came).toBeLessThanOrEqual(MESH.ring.few[1]);
  }, 240_000);
});
describe('the ground of a place that is being surrounded', () => {
  it('gets one of the larger attacks in eight to ten minutes, however many of them the whole zone is good for', () => {
    const p = play(false), ground = (): { id: OutpostId; x: number; z: number }[] => net().sites.flatMap((q) => (q.post?.of === TOWN.id ? [{ id: q.post.id, x: q.x, z: q.z }] : [])), half = [...ground()].sort((a, b) => a.z - b.z).slice(0, Math.ceil(ground().length / 2)); for (const q of half) p.give(q.id, 'ours', 9, 3); p.pass(12, { near: 12 });
    p.bands.clear(); p.pass(90, { near: 12, each: () => { p.w.front!.pressAt = p.w.now; for (const q of half) if (p.w.front!.posts[q.id]!.by !== 'ours') p.give(q.id, 'ours', 9, 3); } }); expect(isShut(p.w)).toBe(false);
    const came = [...p.bands.values()].filter((b) => { const q = net().sites[siteNo(net(), b.via.at(-1)!)]!; return b.why === 'retake' && b.side === 'theirs' && Math.hypot(q.x - TOWN.x, q.z - TOWN.z) < 620; }); expect(came.length).toBeGreaterThan(3); expect(came.length).toBeLessThanOrEqual(12);
  }, 240_000);
});
describe('a ring that has been broken open', () => {
  it('loses nothing for ten minutes; after that the stores fill slowly, and whoever has starved does not come back with the first man who gets through', () => {
    const p = play(); p.pass(1); p.w = { ...p.w, front: { ...p.w.front!, food: { ...p.w.front!.food, [TOWN.id]: 0.3 } } }; p.pass(3); const starved = fieldAt(plan, p.w, TOWN.id), food = (): number => p.w.front!.food![TOWN.id]!; expect(starved).toBeLessThan(wholeAt(plan, TOWN.id) * MEN.field[TOWN.ring]! * 0.31);
    const belt = net().sites.flatMap((q) => (q.post && Math.hypot(q.x - TOWN.x, q.z - TOWN.z) < 800 ? [q.post.id] : [])), open = (): void => { for (const id of belt) if (p.w.front!.posts[id]!.by !== 'theirs') p.give(id, 'theirs', 6, 2); }; open(); const had = food(); p.pass(MESH.siege.opens / MIN - 1.5, { each: open }); expect(isShut(p.w)).toBe(false); expect(food()).toBeCloseTo(had, 2); expect(fieldAt(plan, p.w, TOWN.id)).toBeLessThanOrEqual(starved + 1);
    // Closed again in time: it goes on where it stood. Otherwise an hour brings a twenty-fourth of it.
    for (const id of belt) p.give(id, 'ours', 9, 3); p.pass(3); expect(isShut(p.w)).toBe(true); expect(food()).toBeLessThanOrEqual(had);
    open(); p.pass(MESH.siege.opens / MIN + 61, { each: open }); expect(food()).toBeGreaterThan(had + 0.02); expect(food()).toBeLessThan(had + 0.08); expect(fieldAt(plan, p.w, TOWN.id)).toBeLessThan(starved + 400);
  }, 240_000);
});
describe('whom hunger has taken', () => {
  it('does not lie ready again before there is something to eat for him, also when the way in is open', () => {
    const w = play(false).w, whole = wholeAt(plan, TOWN.id) * MEN.field[TOWN.ring]!, f = w.front!; f.food = { ...f.food, [TOWN.id]: 0.2 }; (f.field ??= {})[TOWN.id] = whole * 0.1; for (let h = 0; h < 12; h++) mendReady(plan, w, TOWN.id, 60 * MIN); expect(fieldAt(plan, w, TOWN.id)).toBeGreaterThan(whole * 0.15); expect(fieldAt(plan, w, TOWN.id)).toBeLessThanOrEqual(whole * 0.2);
    delete f.food[TOWN.id]; for (let h = 0; h < 12; h++) mendReady(plan, w, TOWN.id, 60 * MIN); expect(fieldAt(plan, w, TOWN.id)).toBeGreaterThan(whole * 0.9);
  });
});
describe('a town that was starved and is open again', () => {
  it('gets no more men by road than its stores feed', () => {
    const w = play(false).w, f = w.front!, room = wholeAt(plan, TOWN.id) * MEN.field[TOWN.ring]!, lack = (): number => placesOf(plan, w).lack!(TOWN.id), set = (food: number, men: number): void => { f.food = { ...f.food, [TOWN.id]: food }; (f.field ??= {})[TOWN.id] = men; w.budget[TOWN.id] = wholeAt(plan, TOWN.id) * fedShare(f, TOWN.id); };
    set(0.2, room * 0.2); expect(lack()).toBeLessThan(1); set(0.2, 0); expect(lack()).toBeCloseTo(room * 0.2, 0); set(0.6, room * 0.2); expect(lack()).toBeCloseTo(room * 0.4, 0); delete f.food![TOWN.id]; f.field![TOWN.id] = 0; w.budget[TOWN.id] = wholeAt(plan, TOWN.id); expect(lack()).toBeCloseTo(room, 0);
  });
});
describe('a camp that wins back a post which is only held', () => {
  it('is missing those men for a while, as after any other blow: nobody is sent there, and it has fewer for the next time', () => {
    const p = play(false), sites = net().sites, side = (id: string): string | null => p.w.front!.posts[id as OutpostId]?.by ?? null, l = layNow(frontOf(plan, p.w)!), home = homeOf(plan);
    // The camp next to our line that lies nearest to the portal, and a small post of theirs beside it.
    const pairs = sites.flatMap((c, k) => (c.post && l.camp[k] && side(c.id) === 'theirs' ? net().near[k]!.flatMap((i) => (sites[i]!.post && !l.camp[i] && side(sites[i]!.id) === 'theirs' ? [{ camp: c.post!.id, post: sites[i]!.post!.id, m: Math.hypot(c.x - home.x, c.z - home.z) }] : [])) : [])).sort((x, y) => x.m - y.m), { camp, post } = pairs[0]!;
    p.give(camp, 'theirs', 14, 2); p.give(post, 'theirs', 0, 0); p.w = deed(plan, p.w, { t: 'front', d: { t: 'raise', id: post } }).war; expect(p.w.front!.posts[post]!.held?.by).toBe('ours'); const step = (): void => { p.w = advance(plan, p.w, { now: p.w.now + 5000, online: 5, near: {}, posts: { near: { [post]: 5 }, seen: new Set() } }).war; }, sent = (): Band | undefined => p.w.front!.bands.find((b) => b.job === 'take' && b.via.at(-1) === post && b.from === camp);
    for (let i = 0; i < 24 && !sent(); i++) step(); expect(sent()).toBeDefined(); const left = p.w.front!.posts[camp]!; expect(left.short! - p.w.now).toBeGreaterThan(11 * MIN); const men = left.men; for (let i = 0; i < 100; i++) step(); expect(p.w.front!.posts[camp]!.men).toBeLessThanOrEqual(men + 0.5); expect(p.w.front!.bands.some((b) => b.side === 'theirs' && b.job === 'join' && b.via.at(-1) === camp)).toBe(false);
  }, 120_000);
});
describe('those who come to help a town that is being stormed', () => {
  it('come for whoever is in it, not for those who hold the roads round it, and whoever is stopped on the road is not replaced at once', () => {
    const help = (o: { near: number; inside?: number; stop: boolean }): { sent: number; got: number } => { const p = play(false); let sent = 0; const seen = new Set<number>(); p.pass(20, { near: o.near, ...(o.inside !== undefined ? { inside: o.inside } : {}), online: 20, storm: true, each: () => { for (const b of p.w.front!.bands) if (b.why === 'help' && b.via.at(-1) === TOWN.id) { if (!seen.has(b.id)) { seen.add(b.id); sent += b.men; } } if (o.stop) for (const b of [...p.w.front!.bands]) if (b.why === 'help') p.w = deed(plan, p.w, { t: 'front', d: { t: 'band', band: b.id, n: 99 } }).war; } }); return { sent, got: sent }; };
    const twelve = help({ near: 12, inside: 12, stop: false }), roads = help({ near: 20, inside: 12, stop: false }), all = help({ near: 20, stop: false }), stopped = help({ near: 20, inside: 12, stop: true }), nobody = help({ near: 8, inside: 0, stop: false });
    expect(roads.sent).toBeLessThan(twelve.sent * 1.25); expect(all.sent).toBeGreaterThan(roads.sent * 1.25); expect(nobody.sent).toBe(0); expect(stopped.sent).toBeLessThan(12 * MESH.help.each * 5); expect(stopped.sent).toBeGreaterThan(12);
  }, 240_000);
});
