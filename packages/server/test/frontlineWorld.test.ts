import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { beforeAll, describe, expect, it } from 'vitest';
import type * as Shared from '@frontier/shared';
import type * as Front from '@frontier/shared/frontline';

/** The second world, as a process of its own sees it: the word is said before anything is loaded (src/which.ts). */
let s: typeof Shared, f: typeof Front;
beforeAll(async () => {
  (globalThis as { frontierWorld?: string }).frontierWorld = 'frontline';
  s = await import('@frontier/shared'); f = await import('@frontier/shared/frontline');
  const at = (name: string): URL => new URL(`../../shared/assets/frontline/${name}`, import.meta.url), meta = JSON.parse(readFileSync(at('land.json'), 'utf8')) as Shared.LandMeta, blob = readFileSync(at('land.bin'));
  s.installLand(s.createLand(meta, Object.fromEntries(meta.layers.map((l) => [l.name, new Uint8Array(inflateSync(blob.subarray(l.at, l.at + l.bytes)))]))));
  f.settleFrontline();
}, 60_000);

describe('the second world', () => {
  it('has countries of its own and nothing that lies in those of the Aldermark', () => {
    expect(s.WORLD.id).toBe('frontline');
    expect(s.REGION_IDS).toEqual(f.FRONT_COUNTRIES.map((c) => c.id));
    expect(s.FIND_LIST).toEqual([]);
    // Its own caves, by rule out of its places of the wild, and none of the other land's.
    expect(s.CAVES.map((c) => c.id)).toEqual(f.FRONT_PLAN.wilds.filter((w) => w.kind === 'cave').map((w) => w.id));
    expect(s.dungeonDoors().map((d) => d.id)).toEqual(f.HALLS.map((h) => h.lives[0]));
    expect(s.contSites().filter((q) => q.kind === 'founding')).toEqual([]);
    expect(s.waystoneSites()).toEqual([]);
    for (const b of s.BOOKS) expect(s.planOf(b.id)).toBeNull();
    expect(s.HOLDS).toEqual([]);
  });
  it('puts everybody down on dry level ground, and every node as well', () => {
    const { start, nodes } = f.FRONT_PLAN;
    for (const p of [start, ...nodes.map((n) => n.banner), ...nodes.map((n) => n.yard)]) {
      expect(s.waterAt(p.x, p.z), `${p.x} ${p.z}`).toBeNull();
      expect(s.contSlope(p.x, p.z, 4), `${p.x} ${p.z}`).toBeLessThan(0.45);
      expect(s.regionAt(p.x, p.z)).not.toBeNull();
    }
    expect(s.CONTINENT.spawn).toMatchObject({ x: start.x, z: start.z });
  });
  it('joins its nodes by roads, two to nearly each of them', () => {
    const { ways, nodes } = f.FRONT_PLAN, roads = new Map(nodes.map((n) => [n.id, 0]));
    for (const w of ways) { roads.set(w.a, roads.get(w.a)! + 1); roads.set(w.b, roads.get(w.b)! + 1); }
    expect([...roads.values()].filter((n) => n < 2).length).toBeLessThan(2);
  });
  it('clears the ground the portal stands on, the same for whoever asks', () => {
    const { x, z } = f.FRONT_PLAN.portal, g = s.cellGround(Math.floor(x / 64), Math.floor(z / 64));
    expect(g.scatter.some((t) => Math.hypot(t.x - x, t.z - z) < 16)).toBe(false);
  });
});
