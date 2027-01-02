import { describe, expect, it } from 'vitest';
import type { BiomeId } from '@frontier/shared';
import { TALL_GROWTH } from '@frontier/shared/frontline';
import { BIOME_COVER } from '../src/render/env/kit/biomes/index.ts';

/** What the server takes for high growth is what the page plants there (render/env/continent/patch.ts): the same kinds, as thick, in the same patches. */
const HIGH: ReadonlySet<string> = new Set(['tallgrass', 'plumes', 'fern', 'heather', 'reeds']);
describe('what hides one who crouches', () => {
  it('is what one sees there', () => {
    for (const [b, list] of Object.entries(BIOME_COVER) as [BiomeId, (typeof BIOME_COVER)[BiomeId]][]) expect([b, list.flatMap((p, j) => (HIGH.has(p.id) ? [[p.id, p.n, p.patch ?? 0, p.patchM ?? 8, 60 + j * 5]] : []))]).toEqual([b, TALL_GROWTH[b] ?? []]);
  });
});
