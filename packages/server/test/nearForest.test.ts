import { beforeAll, describe, expect, it, vi } from 'vitest';

/** The trees of the Giant Forest (shared/frontline/near/forest): where the land has them, out of every road's way, and nobody is shut in between their roots. */
type S = typeof import('@frontier/shared'); type F = typeof import('@frontier/shared/frontline');
let s: S, f: F, before: string;
beforeAll(async () => {
  vi.resetModules(); process.env.WORLD = 'frontline'; process.env.NEAR = '1'; s = await import('@frontier/shared'); f = await import('@frontier/shared/frontline'); const land = await import('../src/world/land.ts'); land.installRealLand(); f.settleFrontline();
  before = JSON.stringify(f.onCoast(() => [s.contHeight(3900, 2500), s.contHeight(0, 0)])); for (const id of ['eastwood', 'southcape', 'forest']) f.nearArrives(id, land.readNeighbor(id));
}, 120_000);

describe('the Giant Forest', () => {
  it('has its trees where its land has lifted the ground for them (scripts/worldgen/sculpt/grove.py, after nearzone.py)', () => {
    expect(f.FOREST_TREES.length).toBeGreaterThan(60); for (const t of f.FOREST_TREES) { expect(Math.abs(s.contHeight(t.x, t.z) - t.y), t.id).toBeLessThan(3); expect(f.nearAt(t.x, t.z)?.id, t.id).toBe('forest'); expect(t.thick).toBeGreaterThanOrEqual(48); }
    // And the light where the land is now: forest-light.ts comes after grove.py.
    for (const [x, z, y] of f.FOREST_SPOTS) expect(Math.abs(s.contHeight(x, z) - y), `${x}, ${z}`).toBeLessThan(1);
    expect(JSON.stringify(f.onCoast(() => [s.contHeight(3900, 2500), s.contHeight(0, 0)]))).toBe(before);
  });
  it('has trunks fifty metres through, and no two of one shape', () => {
    const seen = new Set<string>(); for (const q of f.FOREST_TREES.map(f.forestForm)) { const high = q.y + 60, w = q.strands.map((st) => { const k = st.knots.find((p) => p.y > high) ?? st.knots.at(-1)!; return Math.hypot(k.x - q.giant.x, k.z - q.giant.z) + k.r; }); if (q.tree.shape !== 'stump') expect(2 * Math.max(...w), q.tree.id).toBeGreaterThan(44); seen.add(q.strands.map((st) => st.knots.map((p) => Math.round(p.x - q.giant.x)).join()).join('|')); }
    expect(seen.size).toBe(f.FOREST_TREES.length);
  });
  it('leaves every road free, two metres to each side', () => {
    const walls = f.FOREST_TREES.flatMap(f.forestWalls) as unknown as { x: number; z: number; r: number }[], roads = s.contRoads().filter((r) => r.points.some((p) => f.nearAt(p.x, p.z)?.id === 'forest')); expect(roads.length).toBeGreaterThan(4); const bad: string[] = [];
    for (const r of roads) for (const p of r.points) if (f.nearAt(p.x, p.z)?.id === 'forest') for (const w of walls) if (Math.abs(w.x - p.x) < 20 && Math.hypot(w.x - p.x, w.z - p.z) < w.r + 2) { bad.push(`${Math.round(p.x)},${Math.round(p.z)}`); break; }
    expect(bad).toEqual([]);
  });
  it('has every wall in a cell of its own, and only there', () => {
    const all = f.FOREST_TREES.flatMap(f.forestWalls).length; let found = 0; for (let cx = 66; cx < 126; cx++) for (let cz = 18; cz < 92; cz++) found += f.forestCell(cx, cz)?.solids.length ?? 0; expect(found).toBe(all); expect(all).toBeLessThan(30_000);
  });
  it('shuts nobody in between two roots', () => {
    const walls = f.FOREST_TREES.flatMap(f.forestWalls) as unknown as { x: number; z: number; r: number }[], R = 100, N = 2 * R + 1;
    for (const g of f.FOREST_TREES.filter((_, i) => i % 3 === 0)) {
      const near = walls.filter((w) => Math.abs(w.x - g.x) < R + 12 && Math.abs(w.z - g.z) < R + 12), open = new Uint8Array(N * N).fill(1); for (const w of near) { const r = w.r + 0.5; for (let i = Math.ceil(w.x - r - g.x + R); i <= w.x + r - g.x + R; i++) for (let j = Math.ceil(w.z - r - g.z + R); j <= w.z + r - g.z + R; j++) if (i >= 0 && j >= 0 && i < N && j < N && Math.hypot(i - R + g.x - w.x, j - R + g.z - w.z) < r) open[j * N + i] = 0; }
      const go: number[] = []; for (let i = 0; i < N; i++) go.push(i, (N - 1) * N + i, i * N, i * N + N - 1); while (go.length) { const k = go.pop()!; if (open[k] !== 1) continue; open[k] = 2; const i = k % N, j = (k - i) / N; if (i) go.push(k - 1); if (i < N - 1) go.push(k + 1); if (j) go.push(k - N); if (j < N - 1) go.push(k + N); }
      expect(open.filter((v) => v === 1).length, `m2 shut in round ${g.id}`).toBeLessThan(4);
    }
  });
});
