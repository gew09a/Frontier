import { describe, expect, it } from 'vitest';
import { growthDef, GROWTH_KINDS, type ScatterKind } from '@frontier/shared';
import { NEAR_M, UNDER_N } from '../src/render/env/continent/planting.ts';
import { FINESSE } from '../src/render/env/continent/detail.ts';
import { levelsOf } from '../src/render/env/kit/biomes/index.ts';
import { NODES } from '../src/render/env/continent/grid.ts';
import { PATCH_M } from '../src/render/env/continent/patch.ts';
import { createSelection } from '../src/render/env/continent/select.ts';
import { keepFor } from '../src/render/env/continent/terrain.ts';
import { giveWay, goAway } from '../src/render/env/sight.ts';

/** The tallest trees are models up to here, at a share of 1 (cardFrom in planting.ts). */
const TALLEST = 152;
describe('how far things are seen', () => {
  it('goes by how tall a tree is, whichever list it comes from', () => {
    for (const k of [...GROWTH_KINDS, 'oak', 'beech', 'birch', 'fir', 'tree', 'pine'] as ScatterKind[]) { const { h } = growthDef(k), [near] = levelsOf(k); expect(near, `${k}, ${h} m`).toBe(Math.min(62, Math.max(34, 24 + h * 1.4))); }
    expect(levelsOf('oak')[0]).toBeGreaterThan(55); expect(levelsOf('oak')[0] * FINESSE[3]!.trees[0]).toBeGreaterThan(115);
  });
  it('never lets one change begin before the one before it is over', () => {
    for (const f of FINESSE) {
      // In full, plain, a card, a grove: each has some metres to itself.
      const model = TALLEST * f.trees[1], leaves = 62 * f.trees[0];
      expect(leaves - giveWay(leaves)).toBeGreaterThan(8); expect(model - goAway(model)).toBeGreaterThan(leaves);
      expect(f.cards * 0.9 - 40).toBeGreaterThan(model); expect(f.groves * 0.92 - 200).toBeGreaterThan(f.cards * 1.04);
      // The shade under the trees goes round every sixteen squares: nobody may look so far that he sees it twice.
      expect(f.cards * 1.05 + 90).toBeLessThan((UNDER_N / 2) * NEAR_M);
    }
  });
  it('gives a better machine no less of anything', () => {
    const all = (f: (typeof FINESSE)[number]): number[] => [f.reach, f.green, f.edge, f.cards, f.groves, f.strewn, f.large, ...f.trees, ...f.things];
    for (let i = 1; i < FINESSE.length; i++) all(FINESSE[i]!).forEach((v, k) => expect(v, `${i}: ${k}`).toBeGreaterThanOrEqual(all(FINESSE[i - 1]!)[k]!));
  });
  it('keeps as many chunks of ground as a view needs, from wherever one looks', () => {
    for (const { reach } of [...FINESSE, { reach: 128 }, { reach: 192 }]) {
      const s = createSelection(() => reach); for (let i = 0; i < NODES; i++) s.built(i, 0, 40);
      let most = 0; for (let k = 0; k < 160; k++) { s.update(-3000 + k * 33.7, 30, 500 + k * 22.1); let n = 0; for (let i = 0; i < NODES; i++) if (s.touched[i] === s.run) n++; most = Math.max(most, n); }
      expect(most, `reach ${reach}`).toBeLessThan(keepFor(reach));
    }
  });
  it('has ground to stand on for the outermost tufts, however far the player has gone since it was drawn', () => { expect(PATCH_M / 2 - 22).toBeGreaterThan(88); });
});
