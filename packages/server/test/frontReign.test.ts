import { beforeAll, describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { (globalThis as { frontierWorld?: string }).frontierWorld = 'frontline'; });
import { CONTINENT, collisionForZone, contHeight, createMoveState, stepMovement, type LandCollision, type Structure } from '@frontier/shared';
import { FRONT_PLAN, STEPPED, layout, layoutBuilt, placeOf, stairOf, steppedTier, type NodeDef, type NodeState } from '@frontier/shared/frontline';
import { installRealLand } from '../src/world/land.ts';

/** What says whose land it is (shared/src/frontline/layouts/reign.ts): there while a place is theirs, gone when it is ours, and the way up to their fires is one for feet. */
beforeAll(() => { installRealLand(); }, 120_000);
const state = (o: Partial<NodeState> = {}): NodeState => ({ phase: 'enemy', since: 0, until: null, weak: 0, captain: 'hidden', alert: 0, garrison: 0, growth: 0, goods: {}, plots: {}, ...o });
const theirs = FRONT_PLAN.nodes.filter((n) => n.ring > 0), kinds = (n: NodeDef, s: NodeState): string[] => layout(n, s).structures.map((q) => q.kind), REIGN = ['vhar_banner', 'vhar_burnt_banner', 'vhar_hanging', 'vhar_torch', 'vhar_mask', 'vhar_shackles', 'vhar_streamers', 'vhar_cages', 'vhar_altar', 'vhar_spikes', 'vhar_drum', 'vhar_tusk_gate', 'vhar_great_tusk_gate', 'vhar_firetower', 'vhar_pyre', 'vhar_temple'];
const HEART = { post: 'vhar_cages', works: 'vhar_altar', village: 'vhar_altar', warcamp: 'vhar_pyre', town: 'vhar_temple' } as const;

describe('whose land it is', () => {
  it('one sees at every place of theirs: banners, fire, a cage, and what its rank has in the middle', () => {
    for (const n of theirs) { const k = kinds(n, state()), of = (kind: string): number => k.filter((q) => q === kind).length; expect(of('vhar_banner'), n.name).toBeGreaterThan(5); expect(of('vhar_torch'), n.name).toBeGreaterThan(4); expect(of('vhar_cages'), n.name).toBeGreaterThan(0); expect(of(HEART[placeOf(n)]), n.name).toBeGreaterThan(0); }
    expect(theirs.filter((n) => kinds(n, state()).some((k) => /tusk_gate$/.test(k))).length).toBeGreaterThan(theirs.length * 0.6);
  });
  it('and nothing of it once our wagons have come; what is of stone is cold', () => {
    for (const n of theirs) for (const growth of [1, 3] as const) { const left = new Set(kinds(n, state({ phase: 'front', growth })).filter((k) => REIGN.includes(k))); expect([...left], n.name).toEqual([]); }
    const of = (place: string): NodeDef => theirs.find((n) => placeOf(n) === place)!; expect(kinds(of('town'), state({ phase: 'front', growth: 1 }))).toContain('vhar_temple_cold'); expect(kinds(of('warcamp'), state({ phase: 'front', growth: 1 }))).toContain('vhar_pyre_cold');
  });
});

describe('a mountain of steps', () => {
  /** Asked for only when the land lies there. */
  const stood = (): { n: NodeDef; q: Structure }[] => theirs.flatMap((n) => layout(n, state()).structures.filter((q) => q.kind in STEPPED).map((q) => ({ n, q }))), world = (n: NodeDef): LandCollision => { const w = collisionForZone(CONTINENT) as LandCollision; w.put('it', layoutBuilt(layout(n, state()))); return w; };
  /** Straight on for so long: where he is then, and how far up. */
  const walk = (w: LandCollision, q: Structure, from: readonly [number, number], to: readonly [number, number], seconds: number): { up: number; u: number; v: number } => {
    const c = Math.cos(q.yaw), s = Math.sin(q.yaw), at = ([u, v]: readonly [number, number]): [number, number] => [q.x + u * c + v * s, q.z - u * s + v * c], [x, z] = at(from), [tx, tz] = at(to), m = createMoveState(x, z, 0, w);
    for (let i = 0; i < seconds * 60; i++) { const l = Math.hypot(tx - m.x, tz - m.z); if (l < 0.3) break; stepMovement(m, { seq: i, mx: (tx - m.x) / l, mz: (tz - m.z) / l, yaw: 0, jump: false }, 7, w); }
    const dx = m.x - q.x, dz = m.z - q.z; return { up: m.y - contHeight(q.x, q.z), u: dx * c - dz * s, v: dx * s + dz * c };
  };
  it('stands in the town and in the war camp', () => { expect(stood().map(({ q }) => q.kind).sort()).toEqual(['vhar_pyre', 'vhar_temple']); });
  it('has a stair that feet get up, to the fire on top', () => { for (const { n, q } of stood()) { const s = STEPPED[q.kind]!, r = walk(world(n), q, [0, stairOf(s).foot + 1.5], [0, stairOf(s).top - 1], 30); expect(r.up, q.kind).toBeCloseTo(s.high, 1); } }, 60_000);
  it('and no other way up, nor through', () => { for (const { n, q } of stood()) { const s = STEPPED[q.kind]!, { hx } = steppedTier(s, 0), w = world(n); for (const e of [-1, 1]) { const r = walk(w, q, [e * (hx + 1.6), s.back], [0, s.back], 6); expect(Math.abs(r.u), `${q.kind} from the side`).toBeGreaterThan(hx - 0.2); expect(r.up).toBeLessThan(1); } } }, 60_000);
});
