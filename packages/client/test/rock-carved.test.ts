// @ts-expect-error node types are not part of the client build
import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { cragSteps, CRAG, hasCrag, loadCrag, lumpOf, type Laying } from '../src/render/env/dungeon/world/crag.ts';
import { finish } from '../src/steps.ts';

/** The rock of the dungeons: light enough to load, and never where somebody walks. */
const file = readFileSync(new URL('../src/render/env/dungeon/world/rock.glb', import.meta.url)) as Uint8Array & { readUInt32LE(n: number): number };
beforeAll(async () => { expect(hasCrag()).toBe(false); vi.stubGlobal('fetch', async () => new Response(file as unknown as BodyInit)); try { await loadCrag(false); } finally { vi.unstubAllGlobals(); } });

/** A wall in the plane z = 0, rock behind it, sixty metres long and thirty high. */
function wall(): { pos: Float32Array; quads: Uint32Array } {
  const pos: number[] = [], quads: number[] = [], W = 40, H = 20; for (let j = 0; j <= H; j++) for (let i = 0; i <= W; i++) pos.push(i * 1.5, j * 1.5, 0);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const a = j * (W + 1) + i; quads.push(a, a + 1, a + W + 2, a + W + 1); } return { pos: Float32Array.from(pos), quads: Uint32Array.from(quads) };
}
const laying = (o: Partial<Laying> = {}): Laying => ({ part: () => 0, parts: 1, away: () => 0, loose: [], free: () => -9, built: () => 9, ground: () => 0, water: -999, dip: [0.07, -0.05], seed: 7, paint: (_x, _y, _z, _a, _b, _c, c) => { c[0] = c[1] = c[2] = 0.3; c[3] = 0; }, light: (_x, _y, _z, _a, _b, _c, _r, l) => { l[0] = l[1] = l[2] = 0.5; }, ...o });
const deepest = (g: { getAttribute(n: string): { count: number; getZ(i: number): number } }): number => { const p = g.getAttribute('position'); let z = -Infinity; for (let i = 0; i < p.count; i++) z = Math.max(z, p.getZ(i)); return z; };

describe('carved rock', () => {
  it('is a small download, and its shapes are light', () => { expect(file.length).toBeLessThan(900 * 1024); for (const k of ['ledge', 'crag', 'block', 'worn', 'leaf'] as const) { const l = lumpOf(k, 0)!; expect(l.near.idx.length / 3, k).toBeLessThanOrEqual(200); expect(l.far.idx.length / 3, k).toBeLessThanOrEqual(36); expect(l.size.every((v) => v > 0.5)).toBe(true); } });
  it('stands out of a wall, near and from afar', () => { const [q] = finish(cragSteps(wall(), laying())); expect(q).not.toBeNull(); expect(deepest(q!.near)).toBeGreaterThan(0.3); expect(q!.far.index!.count).toBeLessThan(q!.near.index!.count / 3); expect(q!.near.getAttribute('aLit').getW(0)).toBeCloseTo(CRAG, 2); });
  it('keeps out of the air over a way', () => { const free = (_x: number, _y: number, z: number): number => z - 0.4; const [q] = finish(cragSteps(wall(), laying({ free }))); if (q) expect(deepest(q.near)).toBeLessThan(0.4 + 0.12); });
  it('keeps out of what has been built', () => { const [q] = finish(cragSteps(wall(), laying({ built: () => -1 }))); expect(q).toBeNull(); });
  it('is in its plain dress where nobody ever comes', () => { const [q] = finish(cragSteps(wall(), laying({ away: () => 90 }))); expect(q!.near.index!.count).toBe(q!.far.index!.count); });
});
