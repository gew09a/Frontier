import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { inflateSync } from 'node:zlib';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type * as Shared from '@frontier/shared';
import type * as Front from '@frontier/shared/frontline';

/** The large things of the zones round the coast (shared/frontline/near/sights): they stand on the land as it is now, and in nobody's way. */
const was = { WORLD: process.env.WORLD, NEAR: process.env.NEAR }; let s: typeof Shared, f: typeof Front;
beforeAll(async () => {
  vi.resetModules(); process.env.WORLD = 'frontline'; process.env.NEAR = '1'; s = await import('@frontier/shared'); f = await import('@frontier/shared/frontline'); const land = await import('../src/world/land.ts');
  land.installRealLand(); f.settleFrontline(); for (const id of ['moors', 'eastwood']) f.nearArrives(id, land.readNeighbor(id as never));
}, 120_000);
afterAll(() => { for (const [k, v] of Object.entries(was)) if (v === undefined) delete process.env[k]; else process.env[k] = v; });

describe('what the neighbor zones have of their own', () => {
  it('is set on the land as it is: after nearzone.py comes sculpt/seat.py', () => {
    expect(f.SITTERS).toHaveLength(7); for (const g of f.SITTERS) { expect(f.nearAt(g.x, g.z)?.id, g.id).toBe('moors'); expect(Math.abs(g.y - s.contHeight(g.x, g.z)), g.id).toBeLessThan(2.6); for (const o of f.SITTERS) if (o !== g) expect(Math.hypot(o.x - g.x, o.z - g.z)).toBeGreaterThan(500); }
    const bridge = s.contSites().find((q) => q.kind === 'bridge' && f.grownOver(q.x, q.z)) ?? s.theLand().sites.find((q) => q.kind === 'bridge' && f.grownOver(q.x, q.z)); expect(bridge?.level).toBeCloseTo(f.OAK.y, 1);
  });
  it('leaves every road free', () => {
    const roads = s.contRoads().flatMap((r) => r.points.map((p) => ({ x: p.x, z: p.z, half: r.half }))).filter((p) => ['moors', 'eastwood'].includes(f.nearAt(p.x, p.z)?.id ?? '')), bad: string[] = []; expect(roads.length).toBeGreaterThan(1000);
    for (const make of [f.SIGHTS.moors!, f.SIGHTS.eastwood!]) for (const c of make().solids) { const r = c.k === 'circle' ? c.r : Math.hypot(c.hx, c.hz); for (const p of roads) if (Math.abs(p.x - c.x) < r + 4 && Math.hypot(p.x - c.x, p.z - c.z) < r + p.half) { bad.push(`${c.x.toFixed(0)},${c.z.toFixed(0)}`); break; } }
    expect(bad).toEqual([]);
  });
  it('has no rings of stones, and a wall four hundred metres high for the fall', () => {
    for (const b of ['moorheath', 'silvergrass'] as const) expect(JSON.stringify(s.BIOME_GROWTH[b])).not.toContain('stonering');
    const { x, z, out: [dx, dz], pool } = f.LONG_FALL, high = Array.from({ length: 40 }, (_, i) => s.contHeight(x + dx * (i * 2 - 10), z + dz * (i * 2 - 10))); expect(Math.max(...high) - pool).toBeGreaterThan(390); expect(Array.from({ length: 24 }, (_, i) => s.waterAt(x + dx * 90 + Math.sin(i) * 45, z + dz * 90 + Math.cos(i) * 45)).filter((w) => w?.kind === 'lake').length).toBeGreaterThan(8);
  });
  it('has sound blocks for the page to lay its skin over', () => {
    const dir = fileURLToPath(new URL('../../client/src/render/frontline/near/blocks/', import.meta.url)), all = readdirSync(dir).filter((n) => n.endsWith('.bin')); expect(all.length).toBeGreaterThanOrEqual(8);
    for (const n of all) { const b = readFileSync(dir + n), k = b.readUInt32LE(0), head = JSON.parse(b.subarray(4, 4 + k).toString()) as { n: [number, number, number] }; expect(inflateSync(b.subarray(4 + k)).length, n).toBe(head.n[0] * head.n[1] * head.n[2]); expect(b.length, n).toBeLessThan(260_000); }
  });
});
