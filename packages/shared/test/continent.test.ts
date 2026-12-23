import { describe, expect, it } from 'vitest';
import { REGIONS, REGION_IDS, STUB_LAND, contHeight, regionAt } from '../src/index.ts';
import { checkLand } from './checkLand.ts';

describe('the continent', () => {
  it('has a country for every level from 8 to 50', () => {
    for (let l = 8; l <= 50; l++) expect(REGION_IDS.some((id) => REGIONS[id].levels[0] <= l && REGIONS[id].levels[1] >= l), `level ${l}`).toBe(true);
  });
  it('answers before the real land is there', () => { checkLand(STUB_LAND); expect(contHeight(0, 0)).toBe(STUB_LAND.height(0, 0)); expect(regionAt(-2200, 1300)).toBe('hollowdown'); });
});
