import { describe, expect, it } from 'vitest';
import { contHeight, contSlope, depthAt, installLand, resolveCollisions, type Collider, type CollisionWorld } from '@frontier/shared';
import { FRONT_PLAN as plan, LINE, SQUADS, bordersOf, burn, cutOffBy, fallen, groundOf, homeOf, lineFrom, lineNear, linksOf, oursAt, roadStretch, stretchLook, stretchOf, tendLine, viewAt, wayOpen, wireLines, worksBuilt, worksOf, type LineState, type NodeId, type Phases, type Stretch } from '@frontier/shared/frontline';
import { readLand } from '../src/world/land.ts';

installLand(readLand(new URL('../../shared/assets/frontline/', import.meta.url)));
const home = homeOf(plan).id, ours = (...ids: NodeId[]): Phases => (id) => ({ phase: id === home || ids.includes(id) ? 'front' : 'enemy' }), none = new Set<never>(), first = (): LineState => tendLine(plan, ours(), undefined, 0, none), next = linksOf(plan, home).map((l) => l.to);
const some = (s: LineState): Stretch => { const b = bordersOf(plan).find((q) => s.fronts[q.id] && /* not our own ground on the first day */ !q.id.split('|').includes(home) && q.stretches.some((r) => r.road))!; return b.stretches.find((r) => r.road)!; };

/** Nothing but these. */
const wall = (list: readonly Collider[]): CollisionWorld => ({ bounds: { minX: -1e5, maxX: 1e5, minZ: -1e5, maxZ: 1e5 }, height: () => 0, query: (x: number, z: number, r: number) => list.filter((c) => Math.hypot(c.x - x, c.z - z) < r + 12) }) as unknown as CollisionWorld;

describe('whose ground a spot is', () => {
  it('gives every place its own ground, and all of a road to the two at its ends, where the land can be shut', () => {
    for (const n of plan.nodes) for (const [dx, dz] of [[0, 0], [n.r * 0.6, 0], [0, -n.r * 0.6]] as const) if (depthAt(n.x + dx, n.z + dz) < 0.2 && /* under a rock on which a place stands it is not its own ground */ Math.abs(contHeight(n.x + dx, n.z + dz) - contHeight(n.x, n.z)) < 22) expect(groundOf(plan, n.x + dx, n.z + dz), n.name).toBe(n.id);
    for (const l of plan.lands) if (l.narrows) for (const w of l.ways) for (const [x, z] of w.points) expect([w.a, w.b], `${w.a} ${w.b} at ${x}, ${z}`).toContain(groundOf(plan, x, z));
    expect(groundOf(plan, 5000, 5000)).toBeNull();
  });
  it('meets where the land can be shut', () => {
    for (const l of plan.lands) for (const q of l.narrows ?? []) if (q.way) { const b = bordersOf(plan).find((o) => q.way!.includes(o.a) && q.way!.includes(o.b)); expect(b?.stretches.length, q.id).toBeGreaterThan(1); expect(b!.stretches.filter((s) => s.road).length, q.id).toBe(1); }
  });
});

describe('the line', () => {
  it('runs behind the places next to the portal on the first morning, and beside its own ground only where that meets one no road leads to; nobody there is cut off', () => {
    const s = first(); expect(Object.keys(s.fronts).length).toBeGreaterThan(2);
    for (const [id, f] of Object.entries(s.fronts)) { if (id.startsWith(`${home}|`)) expect(next, id).not.toContain(id.slice(home.length + 1)); expect(f.held).not.toBe(home); expect(next).not.toContain(f.held); expect(viewAt(s, bordersOf(plan).find((b) => b.id === id)!.stretches[0]!, 0)).toMatchObject({ step: 4, look: 'whole' }); }
    for (const n of plan.nodes) expect(cutOffBy(plan, ours(), n.x, n.z), n.name).toBe(n.id !== home && !next.includes(n.id));
  });
  it('is dug anew before the next places when one is taken, over an hour, and lies in ruins where nobody needs it any more', () => {
    const s = first(), taken = some(s), held = s.fronts[taken.border]!.held, near = held === taken.a ? taken.b : taken.a, t = tendLine(plan, ours(near, held), s, 1000, none);
    // Whoever goes round and has the far one first puts up something of his own there.
    expect(viewAt(tendLine(plan, ours(held), s, 1000, none), taken, 1000)).toBeNull(); expect(oursAt(plan, ours(held)).every((w) => w.kind === 'post')).toBe(true);
    expect(t.fronts[taken.border]).toBeUndefined(); expect(viewAt(t, taken, 1000)).toMatchObject({ look: 'ruin' });
    const fresh = Object.entries(t.fronts).find(([id]) => !s.fronts[id as keyof typeof s.fronts])!; expect(fresh[1].at).toBe(1000);
    const st = bordersOf(plan).find((b) => b.id === fresh[0])!.stretches[0]!, steps = [0, 10, 25, 40, 56].map((m) => viewAt(t, st, 1000 + m * 60_000)!.step); expect(steps).toEqual([0, 1, 2, 3, 4]);
    expect(viewAt(tendLine(plan, ours(near, held), t, 1000 + LINE.ruin + 1, none), taken, 1000 + LINE.ruin + 1)).toBeNull();
    // Lost again: they stand there as before, and have to dig.
    expect(tendLine(plan, ours(), t, 5000, none).fronts[taken.border]).toEqual({ held, at: 5000 });
  });
  it('opens squad by squad: those before the gate, then those who come out of it; and is manned again', () => {
    let s = first(), sally = 0, through = 0; const st = some(s), men = [...SQUADS.gate, ...SQUADS.back].filter((m) => worksOf(st, s.fronts[st.border]!.held).posts.some((p) => p.man === m));
    men.forEach((m, i) => { const r = fallen(plan, s, st.id, m, 1000 + i); s = r.line; if (r.sally) sally = i + 1; if (r.through) through = i + 1; });
    expect(sally).toBe(SQUADS.gate.length); expect(through).toBe(men.length); expect(stretchLook(s.stretches[st.id])).toBe('open');
    expect(wireLines(plan, s, 1000).find((l) => l.id === st.border)?.open).toEqual([[st.n, 'open']]);
    const end = s.stretches[st.id]!.openUntil!; expect(tendLine(plan, ours(), s, end + 1, new Set([st.id])).stretches[st.id]).toBeDefined(); expect(tendLine(plan, ours(), s, end + 1, none).stretches[st.id]).toBeUndefined();
    const black = burn(s, st.id, 2000); expect(stretchLook(black.stretches[st.id])).toBe('burnt'); expect(tendLine(plan, ours(), black, end + 1, none).stretches[st.id]).toBeDefined();
    expect(lineFrom(plan, JSON.parse(JSON.stringify(s)))).toEqual(s); expect(lineFrom(plan, { fronts: { nonsense: 1 }, stretches: [3] })).toEqual({ fronts: {}, stretches: {}, ruins: {} });
  });
  it('stays open for a camp of ours beyond it, as long as that stands and a while longer', () => {
    let s = first(); const st = some(s); expect(roadStretch(plan, st.b, st.a)?.id).toBe(st.id); expect(wayOpen(plan, s, st.a, st.b)).toBe(false);
    for (const m of [...SQUADS.gate, ...SQUADS.back]) s = fallen(plan, s, st.id, m, 0).line; expect(wayOpen(plan, s, st.a, st.b)).toBe(true);
    const day = 24 * 3_600_000; let t = 0; for (; t < day; t += 60_000) s = tendLine(plan, ours(), s, t, none, new Set([st.id])); expect(wayOpen(plan, s, st.a, st.b)).toBe(true);
    s = tendLine(plan, ours(), s, t + LINE.open + 1, none, none); expect(wayOpen(plan, s, st.a, st.b)).toBe(false);
  });
  it('is known to whoever else wants to put something there', () => { const s = first(), st = some(s); expect(lineNear(plan, s, st.x, st.z, 20)).toBe(true); expect(lineNear(plan, s, homeOf(plan).x, homeOf(plan).z, 60)).toBe(false); });
});

describe('the works', () => {
  const s = first(), all = Object.keys(s.fronts).flatMap((id) => bordersOf(plan).find((b) => b.id === id)!.stretches.map((st) => ({ st, held: s.fronts[id as keyof typeof s.fronts]!.held })));
  it('has room for a party\'s fight in each, on ground one can stand on and in nobody\'s wall', () => {
    let full = 0; for (const { st, held } of all) {
      const w = worksOf(st, held), built = worksBuilt(w, { step: 4, look: 'whole' }), world = wall(built.colliders); if (w.posts.length >= 20) full++;
      for (const p of w.posts) { if (p.up !== undefined) continue; expect(contSlope(p.x, p.z, 2), `${st.id} ${p.man}`).toBeLessThan(0.75); const q = resolveCollisions(world, p.x, p.z, 0.35); expect(Math.hypot(q.x - p.x, q.z - p.z), `${st.id} ${p.man} in a wall`).toBeLessThan(0.15); }
      expect(new Set(w.posts.map((p) => p.man)).size).toBe(w.posts.length);
    }
    expect(full).toBeGreaterThan(all.length * 0.4);
  });
  it('is shut as long as it is whole: nobody walks through between the rocks', () => {
    for (const { st, held } of all) {
      const w = worksOf(st, held), shut = worksBuilt(w, { step: 4, look: 'whole' }).colliders, open = worksBuilt(w, { step: 4, look: 'open' }).colliders, f = { x: Math.sin(w.gate.yaw), z: Math.cos(w.gate.yaw) };
      const blocked = (list: typeof shut, x: number, z: number, fx: number, fz: number): boolean => { for (let d = 6; d > -6; d -= 0.4) { const q = resolveCollisions(wall(list), x + fx * d, z + fz * d, 0.35); if (Math.hypot(q.x - (x + fx * d), q.z - (z + fz * d)) > 0.01) return true; } return false; };
      const out = held === st.b ? 1 : -1; for (const [i, p] of st.points.entries()) if (!p.shut && i > 0 && i < st.points.length - 1) expect(blocked(shut, p.x, p.z, p.nx * out, p.nz * out), `${st.id} at ${i} of ${st.points.length}`).toBe(true);
      if (st.gate >= 0) expect(blocked(open, w.gate.x, w.gate.z, f.x, f.z), `${st.id} open`).toBe(false);
    }
  });
});
