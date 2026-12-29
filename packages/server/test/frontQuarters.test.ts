import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { NodeDef, NodeState } from '@frontier/shared/frontline';

/** Places of theirs as large as they are (shared/src/frontline/places/grounds.ts, layouts/quarters.ts), on the real land. */
vi.hoisted(() => { process.env.WORLD = 'frontline'; });
const load = async () => ({ s: await import('@frontier/shared'), f: await import('@frontier/shared/frontline'), land: await import('../src/world/land.ts') });
let m: Awaited<ReturnType<typeof load>>;
beforeAll(async () => { m = await load(); m.land.installRealLand(); }, 120_000);
const state = (o: Partial<NodeState> = {}): NodeState => ({ phase: 'enemy', since: 0, until: null, weak: 0, captain: 'hidden', alert: 0, garrison: 0, growth: 0, goods: {}, plots: {}, ready: 0, ...o });
const drawn = (): NodeDef[] => m.f.FRONT_PLAN.nodes.filter((n) => m.f.lobesOf(n).length > 0), first = (): NodeDef[] => drawn().filter((n) => n.id.startsWith('shore.'));
/** Its quarters, and about as many men in each as the rules put there. */
const keysOf = (n: NodeDef): [string, number][] => { const lobes = m.f.lobesOf(n), { stands } = m.f.PLACE_SIZE[m.f.placeOf(n)]; return m.f.streetsOf(n) ? [['st0', 0.21], ['st1', 0.25], ['st2', 0.3]].map(([k, q]) => [k as string, Math.round(stands * (q as number))]) : lobes.map((o, i) => [`q${i}`, Math.round((stands * 0.68 * (o.last ? 1.35 : 1)) / (lobes.length + 0.35))]); };
const HOUSES = new Set(['hide_hut', 'burrow_hut', 'byre', 'vhar_hall', 'vhar_seat', 'war_tent']);

describe('a place of theirs, quarter by quarter', () => {
  it('has as many houses as so many people need', () => {
    const want: Readonly<Record<string, readonly [number, number]>> = { post: [15, 40], works: [30, 60], village: [45, 85], warcamp: [60, 130], town: [150, 260] };
    for (const n of first()) { const k = m.f.placeOf(n), c = m.f.layout(n, state(), { fallen: [] }).structures.filter((q) => HOUSES.has(q.kind)).length; expect([n.name, k, c, c >= want[k]![0] && c <= want[k]![1]]).toEqual([n.name, k, c, true]); }
  });
  it('gives exactly as many places as there are men, always the same ones, whoever holds a quarter first', () => {
    for (const n of drawn()) for (const [key, men] of keysOf(n)) for (const count of [1, 5, men, men + 3]) {
      const q = m.f.squadsOf(n, key, count, true); expect(q.reduce((k, o) => k + o.men.length, 0), `${n.name} ${key} ${count}`).toBe(count); expect(q.every((o) => o.quarter === key)).toBe(true); expect(m.f.squadsOf(n, key, count, true)).toEqual(q);
      expect(q[0]!.kind, `${n.name} ${key}`).toBe('hard');
      const all = q.flatMap((o) => o.men); expect(new Set(all.map((o) => `${o.x.toFixed(2)},${o.z.toFixed(2)}`)).size, `${n.name} ${key} ${count}: two on one spot`).toBe(count);
    }
    expect(m.f.squadsOf(first()[0]!, 'q9', 10)).toEqual([]); expect(m.f.squadsOf(first()[0]!, 'c0', 10)).toEqual([]);
  });
  it('makes squads of about the size its group is made for, apart from each other', () => {
    for (const n of first()) { const [least, most] = m.f.PLACE_SIZE[m.f.placeOf(n)].squad, all = keysOf(n).flatMap(([key, men]) => m.f.squadsOf(n, key, men)); for (const q of all) { expect(q.men.length, `${n.name} ${q.key}`).toBeGreaterThanOrEqual(Math.min(3, least)); expect(q.men.length, `${n.name} ${q.key}`).toBeLessThanOrEqual(most + 4); } all.forEach((p, i) => { for (const q of all.slice(0, i)) expect(Math.hypot(p.x - q.x, p.z - q.z), `${n.name} ${p.key} and ${q.key}`).toBeGreaterThan(9.9); }); }
  });
  it('lets one walk from a gate to every one of them, asleep and besieged', () => {
    for (const n of first()) for (const ready of [0, 3] as const) {
      const ring = m.f.ringAt(n), R = Math.ceil(Math.max(...ring.line.map((p) => Math.hypot(p.x - n.x, p.z - n.z)))) + 12, w = m.s.createCollisionWorld({ minX: n.x - 500, maxX: n.x + 500, minZ: n.z - 500, maxZ: n.z + 500 }, m.f.layoutBuilt(m.f.layout(n, state({ ready }), { fallen: [] })).colliders, m.s.contHeight);
      const key = (x: number, z: number): number => (x + 512) * 1024 + z + 512, seen = new Set<number>(), g = ring.gates[0]!, open: [number, number][] = [[Math.round(g.x - n.x), Math.round(g.z - n.z)]], free = (x: number, z: number): boolean => { const c = m.s.resolveCollisions(w, x, z, 0.4); return Math.hypot(c.x - x, c.z - z) < 0.02 && (m.s.waterAt(x, z)?.depth ?? 0) < 0.8; };
      seen.add(key(...open[0]!)); for (const [x, z] of open) for (const [i, k] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const X = x + i, Z = z + k; if (Math.abs(X) > R || Math.abs(Z) > R || seen.has(key(X, Z)) || !free(n.x + X, n.z + Z) || Math.abs(m.s.contHeight(n.x + X, n.z + Z) - m.s.contHeight(n.x + x, n.z + z)) > m.s.CONTINENT_CLIMB) continue; seen.add(key(X, Z)); open.push([X, Z]); }
      const near = (p: { x: number; z: number }): boolean => { for (let i = -2; i <= 2; i++) for (let k = -2; k <= 2; k++) if (seen.has(key(Math.round(p.x - n.x) + i, Math.round(p.z - n.z) + k))) return true; return false; }, lost: string[] = [];
      for (const [q, men] of keysOf(n)) for (const o of m.f.squadsOf(n, q, men)) { o.men.forEach((p, i) => { if (!near(p)) lost.push(`${o.key}.${i}`); const c = m.s.resolveCollisions(w, p.x, p.z, 0.4); if (Math.hypot(c.x - p.x, c.z - p.z) > 0.15) lost.push(`${o.key}.${i} in a wall`); }); if (!near(o.door)) lost.push(`${o.key} door`); }
      expect([n.name, ready, lost]).toEqual([n.name, ready, []]);
    }
  }, 120_000);
});
