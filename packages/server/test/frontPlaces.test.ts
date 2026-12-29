import { describe, expect, it } from 'vitest';
import { installLand } from '@frontier/shared';
import { ANSWER, FRONT_PLAN, PLACES, ROUSE, advance, deed, isSeat, layout, layoutBuilt, layoutKey, newWar, placeOf, ringAt, type LayoutMore, type NodeDef, type NodeLayout, type NodeState, type Ready, type War } from '@frontier/shared/frontline';
import { readLand } from '../src/world/land.ts';

/** The places of the natives (shared/src/frontline/places, layouts/natives.ts) on the real land, in every state there is. */
installLand(readLand(new URL('../../shared/assets/frontline/', import.meta.url)));
const real = FRONT_PLAN.nodes.filter((n) => n.ring > 0), /** A war camp stands in no land yet: as if one did, on the ground of a watch. */ theirs: readonly NodeDef[] = [...real, { ...real.find((n) => n.place === 'post' && n.ring === 3)!, id: 'shore.99', name: 'a war camp', place: 'warcamp' }], MIN = 60_000, STEPS = [0, 1, 2, 3] as const;
const state = (o: Partial<NodeState>): NodeState => ({ phase: 'enemy', since: 0, until: null, weak: 0, captain: 'hidden', alert: 0, garrison: 0, growth: 0, goods: {}, plots: {}, ...o });
const PLOTS = { palisade: 1, barracks: 1, workshop: 1, shrine: 1, board: 1 };
const cases = (n: NodeDef): [string, NodeState, LayoutMore][] => [...STEPS.map((ready): [string, NodeState, LayoutMore] => [`ready ${ready}`, state({ ready }), isSeat(n) ? { parts: ready * 2, fallen: [] } : { fallen: [] }]),
  ['contested', state({ phase: 'contested', captain: 'dead', ready: 2 }), {}], ['staging', state({ phase: 'staging', captain: 'dead', ready: 1 }), {}], ['ours 1', state({ phase: 'front', growth: 1 }), {}], ['ours 2', state({ phase: 'front', growth: 2, plots: PLOTS }), {}], ['ours 3', state({ phase: 'pacified', growth: 3, plots: PLOTS }), {}], ['theirs again', state({ ready: 2, plots: { barracks: 0.5, workshop: 0.5 } }), {}]];
/** Metres from a spot to the nearest wall; below 0 it is in one. */
/** Walls of a layout, asked for once; what is further off than any house is wide need not be measured. */
const walls = new WeakMap<NodeLayout, ReturnType<typeof layoutBuilt>['colliders']>(), wallsOf = (l: NodeLayout): ReturnType<typeof layoutBuilt>['colliders'] => { let w = walls.get(l); if (!w) walls.set(l, w = layoutBuilt(l).colliders); return w; };
const clear = (l: NodeLayout, x: number, z: number): { d: number; what: string } => { let d = Infinity, what = ''; for (const c of wallsOf(l)) { if (Math.abs(c.x - x) > 22 || Math.abs(c.z - z) > 22) continue; /* A roof on four posts: one lies under it. */ if (c.tag === 'free_shelter') continue; const dx = x - c.x, dz = z - c.z, q = c.k === 'circle' ? Math.hypot(dx, dz) - c.r : Math.hypot(Math.max(0, Math.abs(dx * Math.cos(c.yaw) - dz * Math.sin(c.yaw)) - c.hx), Math.max(0, Math.abs(dx * Math.sin(c.yaw) + dz * Math.cos(c.yaw)) - c.hz)) - 0.001; if (q < d) { d = q; what = String(c.tag); } } return { d, what }; };

describe('a place of theirs', () => {
  it('is of a kind, and the lands have every kind there is', () => { expect(new Set(real.map(placeOf))).toEqual(new Set(['post', 'village', 'works', 'warcamp', 'town'])); for (const n of theirs) expect(PLACES[placeOf(n)]).toBeDefined(); });
  it('has houses that stay where they are whoever has it, and nobody stands in a wall', () => {
    const wrong: string[] = [];
    for (const n of theirs) {
      const houses = (l: NodeLayout): string[] => l.structures.filter((q) => ['sod_hut', 'lodge', 'byre', 'burrow_hut', 'hide_hut', 'vhar_hall', ...(placeOf(n) === 'warcamp' ? ['war_tent'] : [])].includes(q.kind)).map((q) => `${q.x},${q.z}`), before = new Set(houses(layout(n, state({}), { fallen: [] })));
      expect(before.size, n.name).toBeGreaterThan(2);
      const after = houses(layout(n, state({ phase: 'front', growth: 1 }))); /* In a war camp most tents are those of soldiers, and go with them. */ expect(after.length, n.name).toBeGreaterThan(placeOf(n) === 'warcamp' ? 2 : before.size * 0.3); for (const h of after) expect(before.has(h), `${n.name} ${h}`).toBe(true);
      for (const [name, s, more] of cases(n)) {
        const l = layout(n, s, more), here = l.foes.filter((f) => (f.steps ? s.ready !== undefined && s.ready >= f.steps[0] && s.ready <= f.steps[1] : f.camp === 'captain'));
        for (const list of [l.foes, l.people, l.things]) expect(new Set(list.map((q) => q.key)).size, `${n.name} ${name}`).toBe(list.length);
        for (const q of [...here.filter((f) => /* He stands on it. */ f.up === undefined), ...l.people]) { const { d, what } = clear(l, q.x, q.z); if (d < 0.05) wrong.push(`${n.name}, ${name}: ${q.key} in ${what}`); }
      }
    }
    expect(wrong).toEqual([]);
  }, 30_000);
  it('lets a wagon through on every way in every state', () => {
    const tight: string[] = [];
    for (const n of theirs) for (const [name, s, more] of cases(n)) {
      const l = layout(n, s, more); let least = Infinity, where = '';
      for (const w of FRONT_PLAN.ways) w.points.forEach((a, i) => { const b = w.points[i + 1]; if (!b || Math.hypot(a[0] - n.x, a[1] - n.z) > n.r + 45) return; for (let t = 0; t < 1; t += 0.2) { const { d, what } = clear(l, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t); if (d < least) { least = d; where = what; } } });
      if (least < 1.2) tight.push(`${n.name}, ${name}: ${least.toFixed(2)} m to ${where}`);
    }
    expect(tight).toEqual([]);
  }, 30_000);
  it('shows more of itself with every step, and the children are gone after the first', () => {
    for (const n of theirs) {
      const l = STEPS.map((ready) => layout(n, state({ ready }), { fallen: [] })), men = l.map((q, r) => q.foes.filter((f) => f.steps && r >= f.steps[0] && r <= f.steps[1] && !f.mild).length), keys = STEPS.map((ready) => layoutKey(n, state({ ready }), { fallen: [] }));
      expect(new Set(keys).size).toBe(4); expect(men[1]!, n.name).toBeGreaterThan(men[0]!); expect(men[2]!, n.name).toBeGreaterThan(men[1]!); expect(men[3]!, n.name).toBeGreaterThan(men[2]!);
      expect(l.slice(1).flatMap((q) => q.people.filter((p) => p.key.startsWith('child')))).toEqual([]); expect(l[1]!.structures.length).toBeGreaterThan(l[0]!.structures.length); expect(l[3]!.structures.length).toBeGreaterThan(l[1]!.structures.length); expect(ringAt(n).gates.length).toBeGreaterThan(0);
    }
  });
});

describe('how it wakes', () => {
  const run = (w: War, ms: number, online = 1): { war: War; said: string[] } => { const said: string[] = []; for (let t = 0; t < ms; t += 5000) { const r = advance(FRONT_PLAN, w, { now: w.now + 5000, online }); w = r.war; said.push(...r.news.map((n) => n.t)); } return { war: w, said }; };
  const near = theirs.find((n) => n.ring === 1)!, mid = theirs.find((n) => n.ring === 2)!, seat = theirs.find(isSeat)!;
  it('sleeps until a camp has fallen, rings a bell, and is held only when soldiers have marched there', () => {
    let { war, said } = run(newWar(FRONT_PLAN, 0), 10 * MIN); expect(war.nodes[near.id]!.ready).toBe(0); expect(said).not.toContain('bell');
    while (war.nodes[near.id]!.camps[0]!.men > 0) war = deed(FRONT_PLAN, war, { t: 'camp', node: near.id, camp: 0 }).war;
    ({ war, said } = run(war, 5000)); expect(war.nodes[near.id]!.ready).toBe(1); expect(said).toContain('bell');
    // The place next to it is lost: they know who is coming.
    war = deed(FRONT_PLAN, war, { t: 'phase', node: near.id, to: 'front' }).war; ({ war } = run(war, 5000)); const next = FRONT_PLAN.ways.flatMap((w) => (w.a === near.id ? [w.b] : w.b === near.id ? [w.a] : [])).find((id) => theirs.some((n) => n.id === id && n.ring === 2))!; expect(war.nodes[next]!.ready).toBe(1);
    ({ war, said } = run(war, ROUSE.heldAfter[2] * ROUSE.few.longer + 10_000)); expect(said).toContain('called'); expect(war.nodes[next]!.ready).toBe(1); expect(war.convoys.some((c) => c.id === war.nodes[next]!.column)).toBe(true);
    ({ war, said } = run(war, 15 * MIN)); expect(said).toContain('manned'); expect(war.nodes[next]!.ready as Ready).toBeGreaterThanOrEqual(2);
  });
  it('forgets again when nobody comes', () => { let war = deed(FRONT_PLAN, newWar(FRONT_PLAN, 0), { t: 'wake', node: mid.id, to: 1 }).war; ({ war } = run(war, 5 * 60 * MIN, 0)); expect(war.nodes[mid.id]!.ready).toBe(0); });
  it('answers with a war camp before the main place of the land, part by part, and each falls like a camp', () => {
    let war = deed(FRONT_PLAN, newWar(FRONT_PLAN, 0), { t: 'alert', n: 60 }).war, said: string[]; const camps = seat.camps.length;
    ({ war, said } = run(war, 2 * ANSWER.each[0])); expect(said).toContain('answer'); expect(said).toContain('camped'); expect(war.nodes[seat.id]!.camps.length).toBeGreaterThan(camps);
    ({ war } = run(war, 3 * ANSWER.each[0])); expect(war.nodes[seat.id]!.camps.length).toBe(camps + ANSWER.most[0]);
    while (war.nodes[seat.id]!.camps[camps]!.men > 0) war = deed(FRONT_PLAN, war, { t: 'camp', node: seat.id, camp: camps }).war;
    ({ war } = run(war, 60_000)); expect(war.nodes[seat.id]!.camps[camps]!.men).toBe(0); 
  });
});

describe('poles', () => {
  it('stop feet and no shots, however large they are drawn', () => {
    const l = layout(real[0]!, state({})), poles = layoutBuilt(l).colliders.filter((c) => c.tag === 'war_banner' || c.tag === 'ember_brazier' || c.tag === 'vhar_post');
    expect(poles.length).toBeGreaterThan(3); expect(poles.filter((c) => c.h >= 1.6)).toEqual([]);
    expect(layoutBuilt(l).colliders.some((c) => c.h >= 1.6), 'tents still do').toBe(true);
  });
});
