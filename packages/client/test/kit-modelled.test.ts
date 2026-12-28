// @ts-expect-error node types are not part of the client build
import { readdirSync, readFileSync } from 'node:fs';
import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { KIT_LAYER, MODELS, joiner } from '../src/render/materials/kitPage.ts';
import { surfaceId } from '../src/render/materials/surfaces.ts';
import { block, join, loft, making, rotate, warp, xf } from '../src/render/materials/geo/index.ts';

/** The carved parts, as they lie in their file: small enough to load, light enough to stand in a street by the thousand. */
const file = readFileSync(new URL('../src/render/env/kit/modelled/kit.glb', import.meta.url)), long = file.readUInt32LE(12);
const j = JSON.parse(file.subarray(20, 20 + long).toString('utf8')) as { nodes: { name: string; mesh: number; extras?: { size: number[]; mean: number[] } }[]; meshes: { primitives: { indices: number }[] }[]; accessors: { count: number }[] };
const tris = (n: { mesh: number }): number => j.accessors[j.meshes[n.mesh]!.primitives[0]!.indices]!.count / 3;

describe('the carved parts', () => {
  it('stay under a download of two megabytes', () => { expect(file.subarray(0, 4).toString()).toBe('glTF'); expect(file.length).toBeLessThan(2 * 1024 * 1024); });
  it('are all there: nobody asks for a part that has not been carved', () => {
    const dir = new URL('../src/render/env/kit/', import.meta.url), have = new Set(j.nodes.map((n) => n.name.replace(/(\.far|\.mid)$/, '').replace(/_\d+$/, ''))), files = readdirSync(dir, { recursive: true }).map(String).filter((f: string) => f.endsWith('.ts'));
    for (const f of files) { const s = readFileSync(new URL(f, dir), 'utf8'); for (const m of [...s.matchAll(/\.lay\(([^{]*)\{/g)]) for (const [, name] of m[1]!.matchAll(/(?<!=== )'(\w+)'/g)) expect(have.has(name!), `${name} in ${f}`).toBe(true); for (const [, name] of s.matchAll(/what: 'part', name: '(\w+)'/g)) expect(have.has(name!), `${name} in ${f}`).toBe(true); }
  });
  it('are asked for by their names in the dungeons as well', () => {
    const dir = new URL('../src/render/env/dungeon/', import.meta.url), have = new Set(j.nodes.map((n) => n.name.replace(/(\.far|\.mid)$/, '').replace(/_\d+$/, '')));
    for (const f of readdirSync(dir, { recursive: true }).map(String).filter((q: string) => q.endsWith('.ts'))) for (const m of readFileSync(new URL(f, dir), 'utf8').matchAll(/\bh\.lay\(([^{]*)\{/g)) for (const [, name] of m[1]!.matchAll(/(?<!=== )'(\w+)'/g)) expect(have.has(name!), `${name} in ${f}`).toBe(true);
  });
  it('are light, and lighter from afar', () => { for (const n of j.nodes) { const far = n.name.endsWith('.far'); expect(tris(n), n.name).toBeLessThanOrEqual(far ? 24 : /^(figure|founder|arm|dragon|horse|turned|pot|cloth)_/.test(n.name) ? 560 : 90); if (!far && !n.name.endsWith('.mid')) { expect(j.nodes.some((o) => o.name === `${n.name}.far`), n.name).toBe(true); expect(n.extras?.size.length, n.name).toBe(3); expect(n.extras?.mean.every((v) => v > 0 && v < 1), n.name).toBe(true); } } });
  it('are there only for whoever asks for them, in a layer nobody else has', () => { expect(MODELS).toBe(false); expect(joiner.carved).toBeNull(); expect(joiner.piece).toBeNull(); expect(joiner.heap).toBeNull(); expect(KIT_LAYER).toBeGreaterThan(surfaceId('mud')); });
  it('are laid where a block lay: a shape remembers through turning, bending and joining what it was', () => {
    making.on = true; try {
      const a = xf(block(2, 1, 0.5, { y0: 0, tx: 0.5 }), { p: [3, 0, 0], r: [0, 0.4, 0], s: 2 }), b = join(loft([{ y: 0, r: 1 }, { y: 2, r: 1 }], { n: 8 }), warp(a, (x, y, z) => [x, y + 1, z])), m = b.made!;
      expect(m.map((q) => q.as)).toEqual(['loft', 'block']); expect(m[1]!.from).toBe(m[0]!.to); expect(m[1]!.to).toBe(b.f.length / 3);
      const top = m[1]!.at(1, 0.5, 0.25), q = rotate([1, 2, 0.5], [0, 0.4, 0]); [q[0] + 3, q[1] + 1, q[2]].forEach((v, i) => { expect(top[i]).toBeCloseTo(v, 5); });
    } finally { making.on = false; }
    expect(block(1, 1, 1).made).toBeUndefined();
  });
});

/** What one bumps into is worked out from the old shapes: whatever is carved has to fill the same space, give or take half a step. */
describe('what has been carved', () => {
  it('is as large as before, square or round', async () => {
    vi.stubGlobal('createImageBitmap', async () => ({ width: 1, height: 1 })); vi.stubGlobal('fetch', async (u: string | URL) => new Response(readFileSync(new URL(String(u)))));
    const { carved, shapes } = await import('../src/render/env/kit/modelled/index.ts'), { KIT } = await import('../src/render/env/kit/structures.ts'), { propGeometry } = await import('../src/render/env/kit/prop.ts');
    try {
      await shapes(); const box = (g: THREE.BufferGeometry): THREE.Box3 => { const b = new THREE.Box3(), v = new THREE.Vector3(), q = g.getAttribute('position'); for (const i of g.index!.array) b.expandByPoint(v.fromBufferAttribute(q, i)); return b; };
      for (const id of ['cottage', 'stone_wall', 'round_tower', 'watchtower', 'host_wall', 'host_hall', 'host_kiln', 'tomb_gate', 'mud_house', 'wind_tower', 'desert.cottage', 'steppe.cottage', 'obsidian_wall', 'market', 'wonders_highmarch', 'wonders_crown'] as const) {
        const e = (KIT as Record<string, (typeof KIT)['well'] | undefined>)[id]; if (!e) continue;
        for (const d of [0, 1] as const) { const g = carved(id as 'well', 0, d); expect(g, id).not.toBeNull(); const a = box(propGeometry(e.build(0, d))), b = box(g!); for (const c of ['x', 'z'] as const) { expect(a.min[c] - b.min[c], `${id} ${d} ${c}`).toBeLessThan(0.45); expect(b.max[c] - a.max[c], `${id} ${d} ${c}`).toBeLessThan(0.45); } expect(b.max.y - a.max.y, `${id} ${d} up`).toBeLessThan(0.6); }
      }
    } finally { vi.unstubAllGlobals(); }
  }, 60_000);
});
