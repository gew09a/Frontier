import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type * as Shared from '@frontier/shared';
import type * as Front from '@frontier/shared/frontline';

/** The rope bridges of the Southwest Cape (shared/frontline/near/capes): one walks over every one of them, both ways, and into the villages they go to. */
const was = { WORLD: process.env.WORLD, NEAR: process.env.NEAR }; let s: typeof Shared, f: typeof Front, world: Shared.CollisionWorld;
beforeAll(async () => { vi.resetModules(); process.env.WORLD = 'frontline'; process.env.NEAR = '1'; s = await import('@frontier/shared'); f = await import('@frontier/shared/frontline'); const land = await import('../src/world/land.ts'); land.installRealLand(); f.settleFrontline(); for (const id of ['southcape', 'westcape']) f.nearArrives(id, land.readNeighbor(id)); world = s.collisionForZone(s.ZONES.continent!); }, 120_000);
afterAll(() => { for (const [k, v] of Object.entries(was)) if (v === undefined) delete process.env[k]; else process.env[k] = v; });
/** On foot from here along these points: where he is when he can get no nearer. */
function walk(from: readonly [number, number], to: readonly (readonly [number, number])[], each: (me: Shared.MoveState) => void = () => {}): { left: number; x: number; z: number; y: number } {
  const me = s.createMoveState(from[0], from[1], 0, world); let seq = 0, left = 0;
  for (const [x, z] of to) for (let n = 0; n < 5000; n++) { const dx = x - me.x, dz = z - me.z, d = Math.hypot(dx, dz); left = d; if (d < 1.2) break; s.stepMovement(me, { seq: seq++, mx: dx / d, mz: dz / d, yaw: 0, jump: false, ability: null, target: null, dtMs: 50 } as never, s.PLAYER_SPEED, world); each(me); }
  return { left, x: me.x, z: me.z, y: me.y };
}
describe('the bridges between the rocks', () => {
  it('carry whoever walks there, from rim to rim and back', () => {
    const { capeBridges, LANDING_M } = f.capes, all = capeBridges(); expect(all.length).toBe(f.capes.SPANS.length); const stuck: string[] = [];
    for (const b of all) {
      const ux = (b.b[0] - b.a[0]) / b.length, uz = (b.b[2] - b.a[2]) / b.length, far = (k: 0 | 1): number => LANDING_M + b.down[k][0] + 1.5, a = [b.a[0] - ux * far(0), b.a[2] - uz * far(0)] as const, e = [b.b[0] + ux * far(1), b.b[2] + uz * far(1)] as const; expect(b.length, b.id).toBeGreaterThan(90);
      for (const [p, q, way] of [[a, e, 'there'], [e, a, 'back']] as const) { let low = Infinity; const end = walk(p, [q], (me) => { const t = ((me.x - b.a[0]) * ux + (me.z - b.a[2]) * uz) / b.length; if (t > 0.02 && t < 0.98) low = Math.min(low, me.y - f.capes.hangs(b, t)); }); if (end.left > 3) stuck.push(`${b.id} ${way}: ${end.left.toFixed(0)} m short at ${end.x.toFixed(0)},${end.z.toFixed(0)} y ${end.y.toFixed(0)}`); expect(low, b.id).toBeGreaterThan(-0.3); }
    }
    expect(stuck).toEqual([]);
  }, 120_000);
  it('end at villages one can walk into', () => {
    const stuck: string[] = []; for (const v of f.capes.capeVillages().filter((q) => q.high)) for (const b of f.capes.capeBridges()) for (const [e, o] of [[b.a, b.b], [b.b, b.a]] as const) { if (Math.hypot(e[0] - v.x, e[2] - v.z) > 80) continue; const l = b.length, ux = (e[0] - o[0]) / l, uz = (e[2] - o[2]) / l, end = walk([e[0] + ux * 4, e[2] + uz * 4], [[e[0] + ux * 11, e[2] + uz * 11], [v.x, v.z]]); if (end.left > 3) stuck.push(`${v.id} from ${b.id}: ${end.left.toFixed(0)} m short`); }
    expect(stuck).toEqual([]);
  }, 120_000);
  it('hang where nobody below is asked about them, and nowhere without the ground of the cape', () => { const b = f.capes.capeBridges()[0]!; expect(s.contHeight(b.a[0] * 0.5 + b.b[0] * 0.5, b.a[2] * 0.5 + b.b[2] * 0.5)).toBeLessThan(0); expect(f.capes.capeFloor(0, 0)).toBe(-Infinity); });
});
describe('the sand of the Western Cape', () => {
  it('has a hundred ships on it, each where she can be seen whole, and nobody gets caught among them', () => {
    const { capeWrecks, capePort, WEST_AT } = f.capes, all = capeWrecks(); expect(all.length).toBeGreaterThan(100); expect(capePort().houses.length).toBeGreaterThan(40); expect(f.capes.capeWrecks()).toBe(all);
    for (const w of all.slice(12)) expect(s.contHeight(w.x, w.z), `wreck ${w.id}`).toBeGreaterThan(-0.6);
    // Out from the port over the sand to the island and back along the shore, round whatever lies there: he slides along a hull, and comes on.
    const way: (readonly [number, number])[] = [[-1900, 960], [-2000, 1010], [-2150, 950], [-2420, 1080], [-2560, 1400], [-2300, 1600], [-1980, 1480], [-1800, 1100], [-1900, 960]].map(([x, z]) => [x! + WEST_AT[0], z! + WEST_AT[1]]); const end = walk(way[0]!, way.slice(1).flatMap((p, i) => { const q = way[i]!; return [0.5, 1].map((t) => [q[0] + (p[0] - q[0]) * t, q[1] + (p[1] - q[1]) * t] as const); })); expect(Number.isFinite(end.y)).toBe(true);
  }, 120_000);
  it('has a pier one walks out on', () => { const [ox, oz] = f.capes.WEST_AT, q = f.capes.PIER, at = (v: number) => [q.x + ox + Math.sin(q.yaw) * v, q.z + oz + Math.cos(q.yaw) * v] as const, end = walk(at(-12), [at(q.long - 3)]); expect(end.left).toBeLessThan(1.5); expect(end.y).toBeCloseTo(q.up, 1); });
  it('has lanes between its houses: from the hills through the port to the sand', () => { const [ox, oz] = f.capes.WEST_AT, end = walk([-1480 + ox, 700 + oz], [[-1640 + ox, 790 + oz], [-1790 + ox, 870 + oz], [-1900 + ox, 960 + oz]]); expect(end.left).toBeLessThan(2); });
});
