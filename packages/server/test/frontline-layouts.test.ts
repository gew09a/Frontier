import { describe, expect, it } from 'vitest';
import { contRoadDistance, contRoads, installLand, waterAt } from '@frontier/shared';
import { FRONT_PLAN, layout, layoutBuilt, layoutKey, ringAt, type NodeDef, type NodeState, type PlotKind } from '@frontier/shared/frontline';
import { readLand } from '../src/world/land.ts';

/** The made-up land every test has knows no roads, so this one stands on the real one, halfway along its first. */
installLand(readLand(new URL('../../shared/assets/frontline/', import.meta.url)));
const road = contRoads()[0]!.points, m = road[Math.floor(road.length / 2)]!, X = m.x, Z = m.z;
const KINDS: readonly PlotKind[] = ['palisade', 'barracks', 'workshop', 'shrine', 'board'];
const node = (id: NodeDef['id']): NodeDef => ({ id, name: id, blurb: '', x: X, z: Z, r: 48, ring: 1, good: 'timber', banner: { x: X, z: Z, yaw: 0 }, captain: { x: X + 24, z: Z + 10, yaw: -1 }, camps: [{ x: X + 110, z: Z, yaw: 0, r: 14 }, { x: X - 100, z: Z + 40, yaw: 2, r: 14 }], yard: { x: X - 24, z: Z - 12, yaw: 1 }, plots: KINDS.map((kind, i) => ({ kind, x: X + Math.sin(i * 1.25) * 30, z: Z + Math.cos(i * 1.25) * 30, yaw: i, w: 9, d: 8 })), landmark: { x: X, z: Z, yaw: 0, kind: 'none' } });
const state = (o: Partial<NodeState>): NodeState => ({ phase: 'enemy', since: 0, until: null, weak: 0, captain: 'hidden', alert: 0, garrison: 0, growth: 0, goods: {}, plots: {}, ...o });

describe('what stands at a node', () => {
  const n = node('n1'), all = Object.fromEntries(KINDS.map((k) => [k, 1])), states = [state({}), state({ weak: 0.5 }), state({ phase: 'contested', captain: 'dead', until: 1 }), state({ phase: 'staging', captain: 'dead' }), state({ phase: 'front', growth: 1 }), state({ phase: 'front', growth: 2, plots: all }), state({ phase: 'pacified', growth: 3, plots: all })];
  it('is the same whoever asks, and keys are never used twice', () => {
    const twin = node('n1');
    for (const s of states) { const a = layout(n, s), b = layout(twin, s); expect(b).toEqual(a); expect(a.key).toBe(layoutKey(n, s)); for (const l of [a.things, a.people, a.posts, a.foes]) expect(new Set(l.map((q) => q.key)).size).toBe(l.length); expect(layoutBuilt(a).colliders.length).toBeGreaterThan(5); }
  });
  it('has one banner at most, and foes only while it is theirs', () => {
    for (const s of states) { const l = layout(n, s); expect(l.things.filter((t) => t.kind === 'banner').length).toBe(1); if (s.phase === 'front' || s.phase === 'pacified') expect(l.foes).toEqual([]); }
    expect(layout(n, states[0]!).foes.filter((f) => f.role === 'captain').length).toBe(1); expect(layout(n, state({ phase: 'contested', captain: 'dead' })).things.some((t) => t.kind === 'banner')).toBe(false);
  });
  it('leaves everything where it was when more comes', () => {
    const at = (s: NodeState): Set<string> => new Set(layout(n, s).structures.filter((q) => q.kind === 'tent').map((q) => `${q.x},${q.z}`)), one = at(states[4]!), two = at(states[5]!);
    expect(one.size).toBeGreaterThan(2); for (const p of one) expect(two.has(p)).toBe(true);
  });
  it('keeps the road free of walls', () => { for (const s of states) for (const q of layout(n, s).structures) if (/palisade$|wall$/.test(q.kind)) expect(contRoadDistance(q.x, q.z), `${q.kind} at ${q.x},${q.z}`).toBeGreaterThan(0.5); });
  it('has walls round everybody at every real node, with no way in but gates, roads and water', () => {
    const inside = (l: readonly { x: number; z: number }[], x: number, z: number): boolean => { let odd = false; for (let i = 0, k = l.length - 1; i < l.length; k = i++) { const a = l[i]!, b = l[k]!; if (a.z > z !== b.z > z && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x) odd = !odd; } return odd; };
    for (const q of FRONT_PLAN.nodes) {
      const r = ringAt(q); expect(r.gates.length, q.id).toBeGreaterThan(0); for (const p of [q.banner, q.captain, q.yard, ...q.plots]) expect(inside(r.line, p.x, p.z), `${q.id} ${p.x},${p.z}`).toBe(true);
      r.line.forEach((a, i) => { const b = r.line[(i + 1) % r.line.length]!, L = Math.hypot(b.x - a.x, b.z - a.z); let run = 0; for (let t = 0; t < L; t += 0.25) { const x = a.x + ((b.x - a.x) * t) / L, z = a.z + ((b.z - a.z) * t) / L, shut = contRoadDistance(x, z) < 1 || (waterAt(x, z)?.depth ?? 0) > 0.8 || r.pieces.some((p) => Math.hypot(p.x - x, p.z - z) < 2.55 * p.s) || r.gates.some((g) => Math.hypot(g.x - x, g.z - z) < 3.9); run = shut ? 0 : run + 0.25; expect(run, `${q.id}: a hole at ${x.toFixed(0)},${z.toFixed(0)}`).toBeLessThan(2.6); } });
    }
  });
  it('says another word only when something changes', () => { expect(layoutKey(n, state({ phase: 'front', growth: 1, garrison: 9, alert: 40 }))).toBe(layoutKey(n, states[4]!)); expect(layoutKey(n, states[4]!, { loading: 0.5 })).not.toBe(layoutKey(n, states[4]!)); });
});
