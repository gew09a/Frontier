import './headless.ts';
import { describe, expect, it } from 'vitest';
import { DUNGEONS, ZONES, buildNav, dungeonZone, groundOf } from '@frontier/shared';
import { createDungeonCollision } from '../src/game/party/dungeonCollision.ts';
import { createDungeon } from '../src/render/env/dungeon/index.ts';
import { QuickBatch } from '../src/render/env/quickBatch.ts';
import { drawn } from './closedEdge.ts';

/** What stands in the batch of stone: laid out by hand, because nothing here has a card to draw it with. */
interface Laid { p: ArrayLike<number>; i: ArrayLike<number>; x: number; y: number; z: number }
function stones(make: () => void): Laid[] {
  const got: Laid[] = [], P = QuickBatch.prototype as unknown as Record<string, (...a: unknown[]) => unknown>, { addGeometry, addInstance, setMatrixAt } = P; let last: Pick<Laid, 'p' | 'i'> | null = null, now: Laid | null = null;
  P.addGeometry = function (this: unknown, g: unknown, ...r) { const q = g as { getAttribute(n: string): { array: Float32Array }; index: { array: Uint16Array } }; last = { p: q.getAttribute('position').array.slice(), i: q.index.array.slice() }; return addGeometry!.call(this, g, ...r); };
  P.addInstance = function (this: { name: string }, ...r) { now = this.name === 'stone' ? { ...last!, x: 0, y: 0, z: 0 } : null; if (now) got.push(now); return addInstance!.apply(this, r); };
  P.setMatrixAt = function (this: unknown, id: unknown, m: unknown) { if (now) { [now.x, now.y, now.z] = [12, 13, 14].map((k) => (m as { elements: number[] }).elements[k]!) as [number, number, number]; now = null; } return setMatrixAt!.call(this, id, m); };
  try { make(); } finally { Object.assign(P, { addGeometry, addInstance, setMatrixAt }); } return got;
}

describe('the doors of the abbey', () => {
  it('from every room into the next one goes through a doorway and not through a drawn wall', () => {
    const def = DUNGEONS.drowned_abbey, got = stones(() => { (createDungeon(dungeonZone(def)).object.userData.whole as () => void)(); });
    const D = drawn(got.map((g) => ({ name: '', updateMatrixWorld() {}, matrixWorld: { elements: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] }, geometry: { index: { count: g.i.length, getX: (n: number) => g.i[n] }, getAttribute: () => ({ isBufferAttribute: true, getX: (n: number) => g.p[n * 3]! + g.x, getY: (n: number) => g.p[n * 3 + 1]! + g.y, getZ: (n: number) => g.p[n * 3 + 2]! + g.z }) } })) as never);
    const g = groundOf('drowned_abbey'), walls = createDungeonCollision(ZONES.drowned_abbey); walls.apply({ id: 'drowned_abbey', size: 1, startedAt: 0, endedAt: null, open: def.gates.map((q) => q.id), used: [], bosses: {}, checkpoint: 'lodge', pools: {} } as never);
    const n = buildNav(walls.world, g.inside, 0.45, false), between = new Map<string, { all: number; shut: number }>();
    for (const p of n.pages) {
      const t = g.tiers.find((q) => q.sheet === p.sheet)!;
      for (let j = 0; j < p.rows; j++) for (let i = 0; i < p.cols; i++) {
        const k = p.from + j * p.cols + i, x = p.minX + i + 0.5, z = p.minZ + j + 0.5, y = n.y[k]!, a = n.free[k] ? t.at(x, z)?.room.id : undefined; if (!a) continue;
        for (const [d, dx, dz] of [[0, 1, 0], [2, 0, 1]] as const) {
          const b = n.links[k]! & (1 << d) ? t.at(x + dx, z + dz)?.room.id : undefined; if (!b || a === b) continue;
          const y2 = n.y[k + dz * p.cols + dx]!, l = Math.hypot(1, y2 - y), key = [a, b].sort().join('/'), e = between.get(key) ?? { all: 0, shut: 0 }; between.set(key, e); e.all++;
          if ([1.3, 1.8].some((up) => D.hit(x, y + up, z, dx / l, (y2 - y) / l, dz / l, 0, l) || D.hit(x + dx, y2 + up, z + dz, -dx / l, (y - y2) / l, -dz / l, 0, l))) e.shut++;
        }
      }
    }
    expect(between.size).toBeGreaterThan(30);
    // A step or two beside a jamb is not the doorway.
    expect([...between].filter(([, e]) => e.shut > e.all * 0.55).map(([k, e]) => `${k}: ${e.shut} of ${e.all}`)).toEqual([]);
  }, 240_000);
});
