// @ts-expect-error node types are not part of the client build
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { KIT_LAYER, MODELS, joiner } from '../src/render/materials/kitPage.ts';
import { surfaceId } from '../src/render/materials/surfaces.ts';

/** The carved parts, as they lie in their file: small enough to load, light enough to stand in a street by the thousand. */
const file = readFileSync(new URL('../src/render/env/kit/modelled/kit.glb', import.meta.url)), long = file.readUInt32LE(12);
const j = JSON.parse(file.subarray(20, 20 + long).toString('utf8')) as { nodes: { name: string; mesh: number; extras?: { size: number[]; mean: number[] } }[]; meshes: { primitives: { indices: number }[] }[]; accessors: { count: number }[] };
const tris = (n: { mesh: number }): number => j.accessors[j.meshes[n.mesh]!.primitives[0]!.indices]!.count / 3;

describe('the carved parts', () => {
  it('stay under a download of a megabyte and a quarter', () => { expect(file.subarray(0, 4).toString()).toBe('glTF'); expect(file.length).toBeLessThan(1.25 * 1024 * 1024); });
  it('are light, and lighter from afar', () => { for (const n of j.nodes) { const far = n.name.endsWith('.far'); expect(tris(n), n.name).toBeLessThanOrEqual(far ? 12 : 90); if (!far) { expect(j.nodes.some((o) => o.name === `${n.name}.far`), n.name).toBe(true); expect(n.extras?.size.length, n.name).toBe(3); expect(n.extras?.mean.every((v) => v > 0 && v < 1), n.name).toBe(true); } } });
  it('are there only for whoever asks for them, in a layer nobody else has', () => { expect(MODELS).toBe(false); expect(joiner.carved).toBeNull(); expect(KIT_LAYER).toBeGreaterThan(surfaceId('mud')); });
});
