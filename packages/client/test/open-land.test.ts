import { describe, expect, it } from 'vitest';
import { groundFor } from '@frontier/shared';
import { DEF } from '../../shared/test/valley.ts';
import { ABBEY_LOOK } from '../src/render/env/dungeon/looks/abbey.ts';
import type { Look } from '../src/render/env/dungeon/looks/types.ts';
import { planOf } from '../src/render/env/dungeon/world/ofGround.ts';

/** Behind the walls of a yard the rock stands back and is not drawn. Land under an open sky has no walls: there it is drawn up to the edge, or one looks through it. */
const { districts, rock, stands } = ABBEY_LOOK, look: Look = { districts, rock, stands, hollows: [], lamps: [] };
describe('rock beside a room without a roof', () => {
  const g = groundFor(DEF), ground = g.tiers[0]!, { hidden, free } = planOf(DEF, g, look, { cell: 1, mirror: 0, key: 256 }).place.rock;
  /** Out of the valley, over its long southern side. */
  const beside = (x: number, out: number): readonly [number, number, number] => { const z = 62 - ((x + 20) / 58) * 7; return [x, ground.height(x, z - 0.5) + 2, z + out]; };
  it('is drawn up to the edge of open land', () => {
    for (const x of [-10, 0, 10, 20, 30]) { const p = beside(x, 1); expect(ground.inside(p[0], p[2]), `${x}`).toBe(false); expect(hidden!(...p), `${x}`).toBe(false); }
    // And over the land itself there is air as before.
    expect(free(...beside(10, -3))).toBeGreaterThan(0);
  });
  it('stands back behind the walls of what is built', () => { expect(ground.at(29.5, -34)?.land).toBeNull(); expect(hidden!(30.6, 8, -34)).toBe(true); });
});
