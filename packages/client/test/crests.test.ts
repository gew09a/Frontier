import { describe, expect, it } from 'vitest';
import { crest } from '../src/render/env/kit/city/crests.ts';
import { STYLES, type StyleId } from '../src/render/env/kit/city/culture.ts';
import { KIT, type KitId } from '../src/render/env/kit/structures.ts';

/** What a country puts on its roofs has to find them: sixteen styles, ten kinds of house, and nothing in the air or in the doorway. */
const HOUSES: readonly KitId[] = ['cottage_open', 'longhouse_open', 'townhouse_open', 'fine_house_open', 'inn_open', 'store_open', 'storehouse_open', 'smithy_open', 'armory_open', 'lodge_open', 'guildhall_open'];
const box = (p: readonly { poly: { p: readonly number[] } }[]): { lo: number[]; hi: number[] } => { const lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9]; for (const { poly } of p) poly.p.forEach((v, i) => { lo[i % 3] = Math.min(lo[i % 3]!, v); hi[i % 3] = Math.max(hi[i % 3]!, v); }); return { lo, hi }; };

describe('roofs', () => {
  it('every country has something on every one of its houses, where the ridge is', () => {
    for (const kind of HOUSES) for (let v = 0; v < KIT[kind].variants; v++) {
      const house = KIT[kind].build(v, 0), h = box(house);
      for (const style of Object.keys(STYLES) as StyleId[]) for (const d of [0, 1] as const) {
        const c = crest(style, house, v, d), say = `${style} ${kind} ${v}`; if (style === 'desert') { expect(c).toEqual([]); continue; }
        expect(c.length, say).toBeGreaterThan(0);
        const b = box(c); for (const n of [...b.lo, ...b.hi]) expect(Number.isFinite(n), say).toBe(true);
        for (const i of [0, 2]) { expect(b.lo[i]!, say).toBeGreaterThan(h.lo[i]! - 1.6); expect(b.hi[i]!, say).toBeLessThan(h.hi[i]! + 1.6); }
        expect(b.hi[1]!, say).toBeLessThan(h.hi[1]! + 2.4);
        // Only a rod's wire goes to the ground.
        if (style !== 'storm') expect(b.lo[1]!, say).toBeGreaterThan(1.2);
      }
    }
  });
});
