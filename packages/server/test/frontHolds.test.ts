import { beforeAll, describe, expect, it } from 'vitest';
import { MEN, MESH, FRONT_PACE, FRONT_PLAN as plan, advance, deed, emptiesAt, fieldAt, groundIsOurs, homeOf, layOf, lineAt, newWar, openFront, outpostNet, placesOf, siteNo, wantOf, wholeAt, type NodeId, type OutpostId, type OutpostWar, type War } from '@frontier/shared/frontline';
import { atFloor } from '../../shared/src/frontline/outposts/pace.ts';
import { WAR } from '../../shared/src/frontline/tuning.ts';
import { installLand } from '@frontier/shared';
import { readLand } from '../src/world/land.ts';

/** What holds (docs/FRONTLINE.md, "What holds"): what has been dug in, the night, the places, and how far our army goes. By the rules alone. */
const REAL = readLand(new URL('../../shared/assets/frontline/', import.meta.url)); beforeAll(() => installLand(REAL));
const MIN = 60_000, HOUR = 60 * MIN, net = (): ReturnType<typeof outpostNet> => outpostNet(plan), HOME = homeOf(plan).id, NEXT = plan.nodes.find((n) => n.name === 'Greenfield')!.id;
/** The war of the first morning, and whatever is ours besides. */
function field(more: (w: War) => void = () => {}): { w: War; pass(min: number, online?: number): void; post(i: number): OutpostWar; lay(): ReturnType<typeof layOf>; give(i: number, men: number, built: number): void } {
  let w = newWar(plan, 0, 1); w = { ...w, front: openFront(plan, w, null) }; more(w);
  const f = { w, pass(min: number, online = 1): void { for (let t = 0; t < min; t += 0.5) f.w = advance(plan, f.w, { now: f.w.now + MIN / 2, online, near: {}, posts: { near: {}, seen: new Set() } }).war; }, post: (i: number) => f.w.front!.posts[net().sites[i]!.id as OutpostId]!, lay: () => layOf(net(), f.w.front!, placesOf(plan, f.w), siteNo(net(), HOME)),
    give(i: number, men: number, built: number): void { f.w = deed(plan, f.w, { t: 'front', d: { t: 'give', id: net().sites[i]!.id as OutpostId, by: 'ours', men, built } }).war; } }; return f;
}
/** The posts of theirs within so many metres of ours, ours. */
function push(f: ReturnType<typeof field>, n: number): number[] { const out: number[] = []; for (let k = 0; k < n; k++) { const l = f.lay(), h = net().sites[siteNo(net(), HOME)]!, i = net().sites.map((_, j) => j).filter((j) => net().sites[j]!.post && l.side[j] === 'theirs' && l.reach[j] && net().near[j]!.filter((q) => l.side[q] === 'ours').length >= 2).sort((a, b) => Math.hypot(net().sites[a]!.x - h.x, net().sites[a]!.z - h.z) - Math.hypot(net().sites[b]!.x - h.x, net().sites[b]!.z - h.z))[0]!; f.give(i, 5, 1); out.push(i); } return out; }

describe('what has been dug in', () => {
  it('is manned and finished within an hour and a half, and holds against those who come for it with nobody of us there', () => {
    const f = field(), mine = push(f, 14); f.pass(90, 0); const l = f.lay(), rim = mine.filter((i) => l.side[i] === 'ours' && l.front[i]); expect(rim.length).toBeGreaterThan(4);
    const dug = rim.filter((i) => lineAt(net(), f.w.front!, net().sites[i]!.id) >= 0.95 && f.post(i).built >= 2.9 && f.post(i).men >= wantOf(net(), f.w.front!, l, i, 0, f.w.now).men * 0.7); expect(dug.length / rim.length).toBeGreaterThan(0.7);
    for (const i of dug.slice(0, 4)) { const id = net().sites[i]!.id as OutpostId; f.w = deed(plan, f.w, { t: 'front', d: { t: 'attack', id, n: 9 } }).war; } f.pass(25, 0); for (const i of dug.slice(0, 4)) expect(f.post(i).by, net().sites[i]!.id).toBe('ours');
  }, 120_000);
  it('falls to a few where nobody has dug in yet', () => { const f = field(), [i] = push(f, 3); f.w.front!.posts[net().sites[i!]!.id as OutpostId]!.men = 1; f.w = deed(plan, f.w, { t: 'front', d: { t: 'attack', id: net().sites[i!]!.id as OutpostId, n: 7 } }).war; f.pass(12, 1); expect(f.post(i!).by).not.toBe('ours'); });
});
describe('the night', () => {
  it('costs a share of what the last day has brought, and a few more', () => {
    const o = (day: number[]): Parameters<typeof atFloor>[0] => ({ tide: { day, at: 0 } }) as Parameters<typeof atFloor>[0], { share, least } = FRONT_PACE.night, lowest = 100 - share * 60 - least;
    expect(atFloor(o([40, 60, 100]), Math.ceil(lowest) + 1, 0)).toBe(false); expect(atFloor(o([40, 60, 100]), Math.floor(lowest), 0)).toBe(true); expect(atFloor(o([40, 60, 100]), 100, 100)).toBe(true); expect(share).toBeLessThan(0.35);
  });
});
describe('the towns', () => {
  it('have men lying ready round them for the front, and keep those who stand in their streets', () => {
    const f = field(), p = placesOf(plan, f.w), whole = wholeAt(plan, NEXT); expect(fieldAt(plan, f.w, NEXT)).toBeCloseTo(whole * MEN.field[1]); expect(p.spare(NEXT, true)).toBeCloseTo(whole * (MEN.front + 1 - MEN.keeps.reserve));
    p.move(NEXT, -30); expect(f.w.budget[NEXT]).toBe(whole); expect(fieldAt(plan, f.w, NEXT)).toBeCloseTo(whole * MEN.field[1] - 30); expect(p.lack!(NEXT)).toBeCloseTo(30); p.move(NEXT, 10); expect(p.lack!(NEXT)).toBeCloseTo(20);
    f.pass(8 * 60, 12); for (const n of plan.nodes) if (n.ring && f.w.nodes[n.id].phase === 'enemy' && f.w.front!.towns?.[n.id]?.cut === undefined) expect(f.w.budget[n.id]!, n.name).toBeGreaterThan(wholeAt(plan, n.id) * (MEN.keeps.reserve - 0.05));
  }, 240_000);
  it('get help on foot while they are open and being stormed, as many as it takes for how many of us are there; shut in nobody comes, and those who lie ready inside go where men have fallen', () => {
    const storm = (us: number, shut: boolean): { came: number; help: number; news: number } => {
      const f = field(), d = plan.nodes.find((n) => n.id === NEXT)!; if (shut) for (const [i, s] of net().sites.entries()) { const m = Math.hypot(s.x - d.x, s.z - d.z); if (s.post && m > 300 && m < 620) f.give(i, 14, 3); } f.pass(1); let help = 0, news = 0, fell = 0;
      for (let t = 0; t < 24; t++) {
        const n = f.w.nodes[NEXT], [what, k] = [...n.quarters.map((q, i) => ['quarter', i, q.men] as const), ...n.camps.map((q, i) => ['camp', i, q.men] as const)].sort((a, b) => b[2] - a[2])[0]!; /* As many as so many of us get down in half a minute. */ const worth = us * 0.25; fell += worth; f.w = deed(plan, f.w, what === 'camp' ? { t: 'camp', node: NEXT, camp: k, worth } : { t: 'quarter', node: NEXT, quarter: k, worth }).war;
        const was = new Set(f.w.front!.bands.map((b) => b.id)), r = advance(plan, f.w, { now: f.w.now + MIN / 2, online: us, near: { [NEXT]: us }, posts: { near: {}, seen: new Set() } }); f.w = r.war; news += r.news.filter((q) => q.t === 'helpComes').length; for (const b of f.w.front!.bands) if (!was.has(b.id) && b.why === 'help') { help += b.men; expect(b.via.at(-1)).toBe(NEXT); }
      }
      return { came: f.w.budget[NEXT]! - (wholeAt(plan, NEXT) - fell), help, news };
    }, few = storm(5, false), many = storm(24, false), ring = storm(24, true);
    expect(few.help).toBeGreaterThan(6); expect(many.help).toBeGreaterThan(few.help * 2.2); expect(many.came).toBeGreaterThan(few.came); expect(many.news).toBe(1); expect(ring.help).toBe(0); expect(ring.came).toBeGreaterThan(0);
  }, 240_000);
  it('do not fall back to them while most of the ground round them is ours', () => {
    const f = field((w) => { Object.assign(w.nodes[NEXT], { phase: 'front', captain: 'dead', ownSince: -HOUR * 60, garrison: 9 }); }); expect(groundIsOurs(plan, f.w, NEXT)).toBe(false); for (const s of net().sites) if (s.post?.of === NEXT) f.w.front!.posts[s.post.id]!.by = 'ours'; f.w = { ...f.w, front: { ...f.w.front! } }; expect(groundIsOurs(plan, f.w, NEXT)).toBe(true); expect(WAR.press.ground).toBeLessThan(0.8);
  });
  it('live on their stores the longer the fewer of us are about', () => { expect(emptiesAt({ crowd: 30 }, 3)).toBeGreaterThan(emptiesAt({ crowd: 3 }, 3) * 3); expect(emptiesAt({}, 3)).toBe(MESH.siege.goes[0]); /* Near the portal it goes on while nobody is on. */ expect(emptiesAt({}, 2)).toBe(MESH.siege.least[2]); });
});
