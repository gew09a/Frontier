import { describe, expect, it } from 'vitest';
import { collisionForZone, contHeight, contSites, CONTINENT, createMoveState, dungeonZone, groundFor, installLand, stepMovement, theLand, type CollisionWorld, type DungeonDef, type Pt } from '@frontier/shared';
import { none } from '../../shared/test/valley.ts';
import { installRealLand } from '../src/world/land.ts';

/** A dungeon that is a piece of the country: what one sees from the road outside and what one walks on inside is one thing. */
const stub = theLand(), at = (land: ReturnType<typeof theLand>): Pt => { const s = land.sites.find((q) => q.id === 'silkfall') ?? contSites()[0]!; return [Math.round(s.x), Math.round(s.z)]; };
const real = installRealLand(), [X, Z] = at(real), OUTLINE: readonly Pt[] = [[-70, -55], [-10, -80], [64, -50], [81, 12], [30, 66], [-44, 58], [-83, 9]].map(([x, z]): Pt => [X + x!, Z + z!]), CLEARED: readonly Pt[] = [[-12, -12], [12, -12], [12, 12], [-12, 12]].map(([x, z]): Pt => [X + x!, Z + z!]);
const def = (more: object = {}): DungeonDef => ({ ...none, rooms: [{ id: 'cove', name: '', top: 400, roof: 'open', style: 'church', storey: 0 }], floors: [], lands: [{ room: 'cove', outline: OUTLINE, y: 0, forms: [], country: { grows: true, cleared: [CLEARED] } }], checkpoints: [{ id: 'in', name: '', x: X, z: Z, yaw: 0 }], ...more });
const spread = (n: number, seed = 1): Pt[] => Array.from({ length: n }, (_, i): Pt => [X - 80 + ((i * 7919 * seed) % 16_000) / 100, Z - 78 + ((i * 5381 * seed) % 14_200) / 100]);

describe('a piece of the country', () => {
  it('has the same ground, to less than a hair', () => {
    const g = groundFor(def()); let n = 0;
    for (const [x, z] of spread(6000)) if (g.inside(x, z)) { n++; expect(Math.abs(g.height(x, z) - contHeight(x, z))).toBeLessThan(1e-9); }
    expect(n).toBeGreaterThan(3000);
  });
  it('and also on a finer grid, where nothing has been done to it', () => {
    const [l] = def().lands!, g = groundFor(def({ lands: [{ ...l!, cell: 1, forms: [{ k: 'heap', x: X, z: Z, r: 8, h: 3 }] }] }));
    for (const [x, z] of spread(4000)) if (g.inside(x, z) && Math.hypot(x - X, z - Z) > 10) expect(Math.abs(g.height(x, z) - contHeight(x, z))).toBeLessThan(1e-3);
    expect(g.height(X, Z) - contHeight(X, Z)).toBeCloseTo(3, 1);
  });
  it('what grows there stands there, but not where it has been cleared, nor under a floor', () => {
    const { wild, colliders } = groundFor(def()), cells = new Set(wild.map((p) => `${p.x},${p.z}`)); expect(cells.size).toBe(wild.length); expect(wild.filter((p) => p.r > 0).length).toBeGreaterThan(5);
    const solid = wild.filter((p) => p.r > 0); for (const p of solid) expect(colliders.some((c) => c.x === p.x && c.z === p.z && c.tag === p.kind)).toBe(true);
    for (const p of wild) expect(Math.abs(p.x - X) < 12 && Math.abs(p.z - Z) < 12).toBe(false);
    const some = solid[0]; if (some) expect(groundFor(def({ floors: [{ room: 'cove', y: 50, shape: [[some.x - 2, some.z - 2], [some.x + 2, some.z - 2], [some.x + 2, some.z + 2], [some.x - 2, some.z + 2]] }] })).wild.some((p) => p.x === some.x && p.z === some.z)).toBe(false);
  });
  it('feet go the same way inside and outside', () => {
    const land = collisionForZone(CONTINENT), here = collisionForZone(dungeonZone(def())), g = groundFor(def()); let walked = 0, apart = 0;
    const go = (w: CollisionWorld, x: number, z: number, a: number): { x: number; y: number; z: number } => { const s = createMoveState(x, z, a, w); for (let i = 0; i < 90; i++) stepMovement(s, { seq: i, mx: Math.sin(a), mz: Math.cos(a), yaw: a, jump: i === 40 }, 6.6, w); return s; };
    spread(150, 3).forEach(([x, z], i) => {
      const a = i * 0.7; for (let r = 0; r <= 14; r += 2) for (let b = 0; b < 6.3; b += 0.5) if (!g.inside(x + Math.sin(b) * r, z + Math.cos(b) * r) || land.water?.(x + Math.sin(b) * r, z + Math.cos(b) * r)) return;
      const p = go(land, x, z, a), q = go(here, x, z, a); walked++; if (Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z) > 0.02) apart++;
    });
    expect(walked).toBeGreaterThan(20); expect(apart / walked).toBeLessThan(0.05);
  });
  it('says so when the country has not been fetched yet, and does not make do with another one', () => {
    installLand(stub); try { expect(() => groundFor(def())).toThrow(/not been fetched/); } finally { installLand(real); }
    expect(groundFor(def()).height(X, Z)).toBeCloseTo(contHeight(X, Z), 9);
  });
});
