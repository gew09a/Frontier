import { beforeAll, describe, expect, it, vi } from 'vitest';

/** The arrow with their ring round the portal (outposts/): out by our gates, between two small posts or through the weakest of them, and never through a camp. */
vi.hoisted(() => { Object.assign(globalThis, { frontierWorld: 'frontline', frontierFront: true }); });
const load = async () => ({ s: await import('@frontier/shared'), f: await import('@frontier/shared/frontline'), g: await import('../src/ui/logic/route/guide.ts'), at: await import('../src/ui/logic/route/grounds.ts'), a: await import('../src/ui/frontline/avoid.ts') });
let m: Awaited<ReturnType<typeof load>>, home: P, outposts: Parameters<typeof m.f.tellPosts>[1];
interface P { x: number; z: number }
const far = (a: P, b: P): number => Math.hypot(a.x - b.x, a.z - b.z);
beforeAll(async () => {
  m = await load(); (await import(/* @vite-ignore */ new URL('../../server/src/world/land.ts', import.meta.url).href) as { installRealLand(): void }).installRealLand(); const { f } = m, plan = f.FRONT_PLAN, w = f.newWar(plan, 0, 1), front = f.openFront(plan, w, undefined), net = f.outpostNet(plan);
  home = f.homeOf(plan); outposts = f.wireOutposts(f.frontOf(plan, { ...w, front })!, new Map()).map((q) => ({ d: f.outpostOf(net, q.id)!, w: q })); f.tellWorks(f.wireOurs(front));
}, 120_000);
const nodes = () => ({ nodes: new Map(m.f.FRONT_PLAN.nodes.map((n) => [n.id, { phase: n.ring === 0 ? 'front' as const : 'enemy' as const }])) });
function walk(to: P): { line: readonly P[]; past: ReturnType<ReturnType<typeof m.a.createAvoid>['past']> } {
  const g = m.at.aldermarkGround(m.a.WILDER), avoid = m.a.createAvoid(g), guide = m.g.createGuide(g); let now = 1000; expect(avoid.tell(nodes())).toBe(true); expect(avoid.tell(nodes()), 'nothing new').toBe(false);
  for (let i = 0; i < 4000; i++) { now += 50; guide.lead('t', home, 12, to, now); guide.work(50, now); const w = guide.way('t'); if (w) return { line: w.line, past: avoid.past(w.line, 0) }; } return { line: [], past: null };
}
/** On his own feet, and only where the arrow points: metres; Infinity: he never gets there. */
function follow(from: P, to: P, /** Times as fast as he runs: a horse. */ fast: number): number {
  const g = m.at.aldermarkGround(m.a.WILDER), avoid = m.a.createAvoid(g), guide = m.g.createGuide(g), world = m.s.collisionForZone(m.s.ZONES.continent), me = m.s.createMoveState(from.x, from.z, 0, world); let now = 1000, gone = 0, held = 0; avoid.tell(nodes());
  for (let i = 0; i < 16_000; i++, now += m.s.INPUT_DT * 1000) {
    if (far(to, me) < 24) return Math.round(gone); guide.work(50, now); const l = guide.lead('t', me as never, 12, to, now); if (!guide.way('t')) continue;
    const dx = l.x - me.x, dz = l.z - me.z, d = Math.hypot(dx, dz) || 1, { x, z } = me; m.s.stepMovement(me, { seq: i, mx: dx / d, mz: dz / d, yaw: Math.atan2(dx, dz), jump: held > 20 && i % 20 === 0, ability: null, target: null, dtMs: 50 } as never, m.s.PLAYER_SPEED * fast, world);
    const step = Math.hypot(me.x - x, me.z - z); gone += step; held = step < 0.05 ? held + 1 : 0;
  }
  STUCK.push(`${Math.round(me.x)},${Math.round(me.z)}`); return Infinity;
}
const STUCK: string[] = [], FIRST = ['felling', 'scratchings', 'graves', 'counter.0', 'counter.1', 'counter.2'], spotOf = (id: string): P & { r: number } => m.f.HAUNTS.find((q) => q.id === id) ?? { ...m.f.COUNTERS[Number(id.slice(-1))]!, r: 4 };
describe('the arrow and the ring round the portal', () => {
  it('leads to whatever lies beyond it without coming near anybody, and out of our line by a gate', () => {
    m.f.tellPosts(m.f.FRONT_PLAN, outposts); const posts = m.f.frontNow().posts!, bad: string[] = [], net = m.f.outpostNet(m.f.FRONT_PLAN), walls = m.f.frontNow().works!.map((id) => m.f.paceWall(m.f.planOfWall(net, id)!)); expect(posts.length).toBeGreaterThan(20); expect(walls.length).toBeGreaterThan(8);
    // Between two of them, or where nobody of them sits: the first evening's places lie in gaps of their ring, for somebody alone in what he was handed.
    for (const id of [...FIRST, 'kennels', 'rows', 'droves', 'picked', 'stockade']) {
      const h = spotOf(id), { line, past } = walk(h); if (line.length < 2) { bad.push(`no way to ${id}`); continue; } if (past !== 'between' && past !== null) bad.push(`says "${past}" on the way to ${id}`);
      for (const q of posts) { const d = Math.min(...line.map((p) => far(p, q))); if (d < 24 && far(q, h) > h.r + 40) bad.push(`to ${id} past ${q.id} at ${Math.round(d)} m`); }
      line.forEach((p, i) => { if (!i) return; const o = line[i - 1]!, x = (p.x + o.x) / 2, z = (p.z + o.z) / 2; for (const w of walls) if (w.some((q) => !q.shut && Math.hypot(q.x - x, q.z - z) < 4) && !w.some((q) => q.road < 0 && Math.hypot(q.x - x, q.z - z) < 16)) bad.push(`to ${id} over our barricade at ${Math.round(x)},${Math.round(z)}`); });
    }
    expect(bad).toEqual([]);
  }, 240_000);
  it('and whoever only walks where it points gets there, from the portal and from a corner of our own ground', () => {
    m.f.tellPosts(m.f.FRONT_PLAN, outposts); const all = [...FIRST, 'kennels', 'droves', 'picked', 'stockade'].flatMap((id) => { const h = spotOf(id); return ([[home, 1], [home, 1.6], [{ x: 189, z: -937 }, 1]] as const).map(([from, fast]) => ({ id, fast, from: `${Math.round(from.x)},${Math.round(from.z)}`, m: follow(from, h, fast) })); });
    expect(all.filter((q) => q.m === Infinity), STUCK.join(' ')).toEqual([]);
  }, 400_000);
  it('where there is no gap it leads through the weakest one, and says so', () => {
    const one = [...outposts].find((o) => o.w.front)!, n = 62, ring = Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return { x: home.x + Math.sin(a) * 560, z: home.z + Math.cos(a) * 560 }; }), to = m.f.HAUNTS.find((q) => q.id === 'picked')!, gate = ring.reduce((a, b) => (Math.abs(far(b, { x: 400, z: -960 })) < far(a, { x: 400, z: -960 }) ? b : a));
    m.f.tellPosts(m.f.FRONT_PLAN, ring.map((p, i) => ({ d: { ...one.d, id: `o${9000 + i}` as const, ...p }, w: { ...one.w, id: `o${9000 + i}` as const, men: p === gate ? 2 : 9 } })));
    const { line, past } = walk(to); expect(past).toBe('watch'); expect(Math.min(...line.map((p) => far(p, gate)))).toBeLessThan(27);
    // Taken, it is no longer one of theirs, and the way is still there.
    m.f.tellPosts(m.f.FRONT_PLAN, ring.flatMap((p, i) => (p === gate ? [] : [{ d: { ...one.d, id: `o${9000 + i}` as const, ...p }, w: { ...one.w, id: `o${9000 + i}` as const, men: 9 } }])));
    const open = walk(to); expect(Math.min(...open.line.map((p) => far(p, gate)))).toBeLessThan(27);
  }, 240_000);
});
