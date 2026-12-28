import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { DUNGEONS, folkAt, groundOf, onRide, phaseStart, rideOf, type FolkNow, type WireDungeon } from '@frontier/shared';
import { ABBEY_LOOK } from '../src/render/env/dungeon/looks/abbey.ts';
import { createAbbeyLife } from '../src/render/env/dungeon/looks/abbeyLife.ts';
import { createEvening, hourOf, shutSky } from '../src/render/env/dungeon/world/evening.ts';
import { riverUniforms } from '../src/render/env/dungeon/world/river.ts';

/** A sky that goes away, and what goes on under it meanwhile: all of it from one clock. */
const def = DUNGEONS.drowned_abbey, o = ABBEY_LOOK.sky!.opens!, clock = def.clocks!.find((c) => c.id === o.clock)!, at = (phase: string, more = 0): number => phaseStart(clock, phase) + more, hour = (t: number): ReturnType<typeof hourOf> => hourOf(o, clock, { from: 0 }, t);
describe('the sky opens', () => {
  it('is as it was until the clock is started, and an evening ever after', () => {
    expect(hourOf(o, clock, { from: 0, stands: 0 }, 5e6).on).toBe(false); expect(hourOf(o, clock, undefined, 5e6).on).toBe(false);
    expect(hour(at('stroke', 100))).toMatchObject({ on: true, hail: 0, part: 0, day: 0 }); for (const t of [at('evening', 1000), at('evening', 3.5e7)]) expect(hour(t)).toMatchObject({ hail: 0, part: 1, day: 1 });
  });
  it('one thing after the other: it hails, they go up, and only then the water draws back', () => {
    const mid = hour(at('hail', 20_000)); expect(mid.hail).toBeGreaterThan(0.9); expect(mid.lead).toBeGreaterThan(0.3); expect(mid.lead).toBeLessThan(1); expect(mid.rising).toBeLessThan(0);
    const up = hour(at('rise', 12_000)); expect(up.rising).toBeCloseTo(12); expect(up.lead).toBe(1); expect(up.part).toBe(0); expect(hour(at('part', 100)).hail).toBe(0);
    let was = -1; for (let t = 0; t < at('evening', 2000); t += 1000) { const { part } = hour(t); expect(part).toBeGreaterThanOrEqual(was); was = part; }
  });
  it('the edge of the water passes over all of the valley, and whoever comes next finds a river', () => {
    const e = createEvening(o, ABBEY_LOOK.sky!.y, () => 0), l = Math.hypot(...o.way), over = (x: number, z: number): boolean => (x * o.way[0] + z * o.way[1]) / l > riverUniforms.uEdge.value; const { x0, x1, z0, z1 } = ABBEY_LOOK.sky!;
    e.update(hour(at('part', 200)), 1); for (const [x, z] of [[-100, 120], [58, 88], [-20, -88]] as const) expect(over(x, z)).toBe(true); e.update(hour(at('evening')), 1); for (const [x, z] of [[x0, z0], [x1, z1], [x1, z0], [x0, z1]] as const) expect(over(x, z)).toBe(false);
    shutSky(); expect(over(x0, z0)).toBe(true); expect(riverUniforms.uRising.value).toBeLessThan(0); e.dispose();
  });
});
describe('those who are there then', () => {
  const now: FolkNow = { x: 0, z: 0, yaw: 0, walks: false, doing: null }, be = (id: string, t: number): FolkNow => ({ ...folkAt(def.folk!.find((f) => f.id === id)!, t, now) });
  it('he goes past, takes the free place beside the last one, and goes on with them', () => {
    const g = groundOf('drowned_abbey'); expect(be('the_last', 1000).walks).toBe(false); expect(be('the_last', 9000).walks).toBe(true);
    const a = be('the_last', 30_000), b = be('row_0_-1', 30_000); expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(2.1); expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(1.2); expect(a.walks || b.walks).toBe(false);
    const c = be('the_last', 44_000), d = be('row_0_-1', 44_000); expect(c.walks && d.walks).toBe(true); expect(Math.hypot(c.x - d.x, c.z - d.z)).toBeLessThan(2.4);
    // And stay where the way ends, for good.
    const e = be('the_last', 1e6), f = be('the_last', 5e6); expect(e.walks).toBe(false); expect([e.x, e.z]).toEqual([f.x, f.z]); const under = g.tiers.find((t) => t.id === 'under')!; expect(under.inside(e.x, e.z)).toBe(true);
  });
});
describe('by hand', () => {
  const state = (more: Partial<WireDungeon>): WireDungeon => ({ id: 'drowned_abbey', size: 1, startedAt: 0, endedAt: null, open: [], pools: {}, used: [], bosses: {}, checkpoint: 'lodge', ...more }), eye = new THREE.Vector3(-40, 30, 90);
  it('the chain in the gutter lies still, runs when the hatch goes up, and runs back', () => {
    const life = createAbbeyLife(groundOf('drowned_abbey')), chain = life.object.getObjectByName('chain') as THREE.InstancedMesh, m = new THREE.Matrix4(), v = new THREE.Vector3(), link = (i: number): THREE.Vector3 => { chain.getMatrixAt(i, m); return v.setFromMatrixPosition(m).clone(); }; expect(chain.count).toBeGreaterThan(300);
    const a = link(150); life.update(0.1, 1000, state({}), eye); expect(link(150).distanceTo(a)).toBe(0); for (let i = 0; i < 50; i++) life.update(0.1, 1000 + i * 100, state({ open: ['vintner_hatch'] }), eye); const b = link(150).distanceTo(a); expect(b).toBeGreaterThan(1.5); expect(b).toBeLessThan(4); for (let i = 0; i < 50; i++) life.update(0.1, 9000 + i * 100, state({}), eye); expect(link(150).distanceTo(a)).toBeLessThan(0.02);
    // In the gutter from end to end, and nowhere two links in one.
    const g = groundOf('drowned_abbey').tiers[0]!; let last = link(0); for (let i = 1; i < chain.count; i++) { const p = link(i); expect(p.distanceTo(last), String(i)).toBeLessThan(0.45); last = p; if (i % 7 === 0 && g.inside(p.x, p.z)) expect(p.y - g.height(p.x, p.z), `${p.x.toFixed(1)}, ${p.z.toFixed(1)}`).toBeGreaterThan(-0.1); } life.dispose();
  });
  it('whoever reaches up from the ladder is met there', () => {
    const life = createAbbeyLife(groundOf('drowned_abbey')), r = rideOf(def, 'last_ladder')!, seen: number[] = []; for (let t = 0; t < r.seconds * 1000; t += 250) { const n = life.object.children.filter((c) => c.visible).length; life.update(0.25, t, state({ riders: { 7: { fixture: 'last_ladder', from: 0, seat: 0 } } }), eye); if (life.object.children.filter((c) => c.visible && c.position.y > 55 && Math.hypot(c.position.x + 57, c.position.z + 65) < 2).length) seen.push(t); void n; }
    expect(seen.length).toBeGreaterThan(5); const top = onRide(r, { fixture: '', from: 0, seat: 0 }, seen[seen.length >> 1]!, { x: 0, y: 0, z: 0, yaw: 0 }); expect(top.y).toBeGreaterThan(53); expect(top.y).toBeLessThan(ABBEY_LOOK.sky!.y - 1.6); life.dispose();
  });
});
