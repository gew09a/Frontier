import { describe, expect, it } from 'vitest';
import { FRONT_PLAN, TROUBLES, TROUBLE_PACE, WAR, advance, advanceTrouble, breached, deed, foesAt, newWar, noTrouble, openings, sayTrouble, stageNow, troubleDeed, troubleFrom, wildOf, type NodeId, type TroubleKind, type TroubleNews, type Troubles, type War } from '@frontier/shared/frontline';

/** Trouble behind the lines, by rules alone. */
const MIN = 60_000, HOUR = 60 * MIN, plan = FRONT_PLAN, home = plan.nodes.find((n) => n.ring === 0)!.id;
const ours = (n: number): War => { let w = newWar(plan, 0, 3); for (const d of plan.nodes.filter((q) => q.ring > 0).slice(0, n)) w = deed(plan, w, { t: 'phase', node: d.id, to: 'front' }).war; return w; };
const until = (w: War, q: Troubles, ms: number, a: { online: number; there?: Record<number, number> }): { q: Troubles; news: TroubleNews[]; deeds: ReturnType<typeof advanceTrouble>['deeds'] } => advanceTrouble(plan, w, q, { now: q.now + ms, ...a });
const opened = (w: War, kind: TroubleKind, stage = 0): Troubles => { const p = plan.wilds.find((o) => o.kind === TROUBLES[kind].where && w.nodes[o.near].phase !== 'enemy')!; return troubleDeed(plan, noTrouble(w.now), { t: 'open', kind, place: p.id, stage, by: 'land' }).q; };

describe('when something begins', () => {
  it('only where a place of ours is beside it, and never before we have taken anything', () => {
    expect(until(ours(0), noTrouble(0), 12 * HOUR, { online: 3 }).q.list).toEqual([]);
    const w = ours(2), q = until(w, noTrouble(0), 3 * HOUR, { online: 1 });
    expect(q.news.filter((n) => n.t === 'begun').length).toBeGreaterThan(0);
    for (const o of openings(plan, w, noTrouble(0))) expect(['front', 'pacified']).toContain(w.nodes[o.place.near].phase);
  });
  it('never while nobody plays: neither begins anything nor does it grow', () => {
    const w = ours(3), q = opened(w, 'rift'), r = until(w, q, 20 * HOUR, { online: 0 });
    expect(r.q.list).toEqual(q.list); expect(r.news).toEqual([]); expect(r.deeds).toEqual([]); expect(r.q.now).toBe(q.now + 20 * HOUR);
  });
  it('a week in a second, closed soon or late: more of it for more people, never nonstop', () => {
    const made = (online: number, hours: number): { begun: number; most: number; busy: number } => {
      let w = ours(9), q = noTrouble(0, online + 5), begun = 0, most = 0, busy = 0;
      for (const n of Object.values(w.nodes)) if (n.phase === 'front') n.phase = 'pacified';
      for (let day = 0; day < 7; day++) for (let m = 0; m < 24 * 60; m += 5) {
        const on = m < hours * 60 ? online : 0, r = until(w, q, 5 * MIN, { online: on }); w = { ...w, now: r.q.now }; q = r.q;
        begun += r.news.filter((n) => n.t === 'begun').length; most = Math.max(most, q.list.length); if (on && q.list.length) busy++;
        // Every other time somebody goes there after a quarter of an hour, else when it really hurts.
        for (const t of q.list) if (on && t.alone > 15 * MIN && (t.id % 2 || t.stage === TROUBLES[t.kind].stages.length - 1)) { q = troubleDeed(plan, q, { t: 'end', id: t.id }, on).q; }
      }
      return { begun, most, busy: busy / ((hours * 60 * 7) / 5) };
    };
    const one = made(1, 3), six = made(6, 4), twenty = made(20, 8);
    expect(one.begun).toBeGreaterThanOrEqual(7); expect(one.begun).toBeLessThan(30); expect(one.most).toBe(1);
    expect(six.begun).toBeGreaterThan(one.begun); expect(six.most).toBeLessThanOrEqual(2); expect(twenty.most).toBeLessThanOrEqual(4);
    expect(twenty.begun / (8 * 7)).toBeLessThan(4); expect(one.busy).toBeLessThan(0.75);
    if (process.env.SAY) process.stderr.write(JSON.stringify({ one, six, twenty }));
  });
});

describe('a war gate', () => {
  const w = ours(3);
  it('left alone it grows in an hour, has a road through it in the end, and comes at the place beside it from behind', () => {
    let q = opened(w, 'rift'); const id = q.list[0]!.id;
    let r = until(w, q, 59 * MIN, { online: 1 }); expect(r.q.list.find((t) => t.id === id)!.stage).toBe(0);
    r = until(w, r.q, 2 * MIN, { online: 1 }); expect(r.q.list.find((t) => t.id === id)!.stage).toBe(1); expect(breached(plan, w, r.q)).toEqual([]);
    r = until(w, r.q, 34.5 * MIN, { online: 1 }); q = r.q; const t = q.list.find((o) => o.id === id)!; expect(t.stage).toBe(2);
    const at = breached(plan, w, q)[0]!; expect(at).not.toBe(home);
    r = until(w, q, 3 * MIN, { online: 1 }); const breach = r.deeds.find((d) => d.t === 'breach')!; expect(breach).toMatchObject({ t: 'breach', node: at });
    // The war hears of it: the place is fought for, with nobody on any road.
    const men = w.convoys.length, a = deed(plan, w, breach as never); expect(a.war.nodes[at]).toMatchObject({ phase: 'contested', contest: { why: 'keeping', by: t.place, from: [] } }); expect(a.war.convoys.length).toBe(men);
    // Nobody stays to defend it: they go as they came, and the place is still ours.
    const night = advance(plan, { ...a.war, online: 0 }, { now: a.war.now + 10 * MIN, online: 0 }).war; expect(['front', 'pacified']).toContain(night.nodes[at].phase); expect(night.convoys.every((c) => c.ours || !['front', 'pacified'].includes(night.nodes[c.from].phase))).toBe(true);
    // Somebody is on, nobody comes: it can be lost.
    const lost = advance(plan, a.war, { now: a.war.now + 40 * MIN, online: 1, acted: { [at]: { foes: 4, friends: 0 } } }).war; expect(lost.nodes[at].phase).toBe('enemy');
  });
  it('makes a place at peace a place at the front, and gives it its peace back', () => {
    let peace = ours(9); for (const id of Object.keys(peace.nodes) as NodeId[]) peace = deed(plan, peace, { t: 'phase', node: id, to: 'pacified' }).war;
    const at = plan.nodes[2]!.id, step = (x: War, ms: number): War => advance(plan, x, { now: x.now + ms, online: 1, near: { [at]: 1 } }).war;
    let x = step(deed(plan, peace, { t: 'behind', nodes: [at] }).war, 10_000); expect(x.nodes[at].phase).toBe('front'); expect(x.nodes[plan.nodes[1]!.id].phase).toBe('pacified');
    x = step(deed(plan, x, { t: 'behind', nodes: [] }).war, WAR.calm + MIN); expect(x.nodes[at].phase).toBe('pacified');
  });
  it('does not grow while somebody is there, and mends when he has gone', () => {
    let q = opened(w, 'rift'); const id = q.list[0]!.id;
    q = until(w, q, 3 * HOUR, { online: 1, there: { [id]: 1 } }).q; expect(q.list.find((t) => t.id === id)).toMatchObject({ stage: 0, alone: 0 });
    q = troubleDeed(plan, q, { t: 'part', id, i: 1 }).q; expect(q.list.find((t) => t.id === id)!.parts).toEqual([1, 0, 1]);
    const r = until(w, q, TROUBLE_PACE.mends + MIN, { online: 1 }); expect(r.news).toContainEqual({ t: 'mended', id }); expect(r.q.list.find((t) => t.id === id)!.parts).toEqual([1, 1, 1]);
  });
  it('comes down drum by drum; a great one only when whoever leads them is down, too', () => {
    const w2 = ours(3); let q = opened(w2, 'rift'); let id = q.list[0]!.id; const place = q.list[0]!.place;
    for (const i of [0, 1]) q = troubleDeed(plan, q, { t: 'part', id, i }).q; expect(q.list).toHaveLength(1);
    let r = troubleDeed(plan, q, { t: 'part', id, i: 2 }); expect(r.q.list).toEqual([]); expect(r.news.at(-1)).toMatchObject({ t: 'ended', how: 'done' }); expect(r.q.rest[place]).toBeGreaterThan(r.q.played);
    q = opened(w2, 'rift', 2); id = q.list[0]!.id;
    r = troubleDeed(plan, troubleDeed(plan, q, { t: 'part', id, i: 0 }).q, { t: 'part', id, i: 1 }); expect(r.news.at(-1)).toMatchObject({ t: 'keeper' });
    r = troubleDeed(plan, r.q, { t: 'part', id, i: 2 }); expect(r.q.list[0]!.keeper).toBe('out');
    r = troubleDeed(plan, r.q, { t: 'keeper', id }); expect(r.q.list).toEqual([]);
  });
});

describe('dens and ruins', () => {
  it('a den eats from the stores of the place beside it and goes by itself; a ruin takes the watch, but not the last two', () => {
    let w = ours(9); for (const n of plan.nodes) w = deed(plan, w, { t: 'phase', node: n.id, to: 'pacified' }).war;
    let r = until(w, opened(w, 'den'), 95 * MIN, { online: 1 }); const robbed = r.deeds.filter((d) => d.t === 'robbed'); expect(robbed.length).toBeGreaterThan(5);
    const at = (robbed[0] as { node: NodeId }).node; let v = w; for (const d of robbed) v = deed(plan, v, d).war; expect(Object.values(v.nodes[at].goods).reduce((a, b) => a! + b!, 0)).toBeLessThan(Object.values(w.nodes[at].goods).reduce((a, b) => a! + b!, 0)!);
    r = until(w, r.q, 10 * MIN, { online: 1 }); expect(r.news.some((n) => n.t === 'ended' && n.how === 'gone')).toBe(true);
    r = until(w, opened(w, 'ruin', 1), 3 * HOUR, { online: 1 }); expect(r.deeds.some((d) => d.t === 'soldier')).toBe(true);
    for (const n of Object.values(w.nodes)) n.garrison = 2; expect(until(w, opened(w, 'ruin', 1), 3 * HOUR, { online: 1 }).deeds.filter((d) => d.t === 'soldier')).toEqual([]);
  });
});

describe('the data', () => {
  it('every kind has words for everything that happens to it, and room for everybody in it', () => {
    let w = ours(9); for (const n of plan.nodes) w = deed(plan, w, { t: 'phase', node: n.id, to: 'pacified' }).war;
    for (const kind of Object.keys(TROUBLES) as TroubleKind[]) TROUBLES[kind].stages.forEach((s, stage) => {
      const t = opened(w, kind, stage).list[0]!, p = wildOf(plan, t.place)!;
      expect(sayTrouble(plan, { t: stage ? 'grown' : 'begun', id: 1 }, t)?.text, `${kind} ${stage}`).toMatch(/^[A-Z].*[.]$/);
      expect(stageNow(t)).toBe(s); expect(sayTrouble(plan, { t: 'ended', id: 1, how: 'done', was: t }, t)).not.toBeNull();
      const foes = foesAt(p, t); expect(new Set(foes.map((f) => f.key)).size).toBe(foes.length); expect(foes.length).toBe(s.parts.at.length + s.guards.flat().length);
      for (const f of foes) expect(Math.hypot(f.x - p.x, f.z - p.z)).toBeLessThan(p.r + s.far);
    });
  });
  it('nothing of it goes by how many are on, and a gate has no word of what we ran from', () => {
    const w = ours(3), q = opened(w, 'rift', 2), one = until(w, q, 40 * MIN, { online: 1 }), forty = until(w, q, 40 * MIN, { online: 40 }), men = (r: typeof one): number[] => r.deeds.flatMap((d) => (d.t === 'breach' ? [d.men] : [])); expect(men(one)).toEqual(men(forty)); expect(men(one)[0]).toBeGreaterThan(12);
    for (const s of TROUBLES.rift.stages) { expect(s.guards.every((g) => g.length >= 4 && g.length <= 7)).toBe(true); expect(s.press!.men).toBeGreaterThanOrEqual(4); expect(`${s.name} ${s.todo}`).not.toMatch(/tear|rift|void|hole|door/i); }
  });
  it('comes back as it was, and leaves out what is not there any more', () => {
    const w = ours(3), q = until(w, opened(w, 'rift'), 61 * MIN, { online: 1 }).q, saved = JSON.parse(JSON.stringify(q)) as Troubles;
    expect(troubleFrom(plan, q.now, saved)).toEqual(q); expect(troubleFrom(plan, 5, null).list).toEqual([]);
    saved.list[0]!.place = 'gone'; expect(troubleFrom(plan, q.now, saved).list).toEqual(q.list.slice(1));
  });
});
