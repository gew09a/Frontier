import { describe, expect, it } from 'vitest';
import { mulberry32 } from '../src/index.ts';
import { toRim } from '../src/town/shape.ts';
import { STONES_UP, surfaceOf } from '../src/town/surface.ts';
import { valeVillages } from '../src/vale/dress.ts';

describe('what one walks on in a market place', () => {
  it('is the same height whether one asks quickly or asks every corner of its rim', () => {
    let plazas = 0;
    for (const { town } of valeVillages()) {
      const m = town.market, s = surfaceOf(town), r = mulberry32(5); let on = 0, beyond = 0;
      if (!m) continue;
      const far = Math.max(...m.rim.map((p) => Math.hypot(p.x - m.x, p.z - m.z))) + 9.01;
      for (let i = 0; i < 20_000; i++) {
        const x = town.x + (r() - 0.5) * 140, z = town.z + (r() - 0.5) * 140, c = s.stones(x, z), up = s.lift(x, z);
        // In the middle it does not ask the rim, and comes out at what the rim would have said.
        if (c < 0) { expect(up).toBe(STONES_UP * Math.min(1, -c / 0.5)); on++; } else expect(up).toBeLessThan(STONES_UP);
        // And beyond the reach it takes for nine metres off, it is.
        if (Math.hypot(x - m.x, z - m.z) > far) { expect(toRim(m.rim, { x, z })).toBeGreaterThanOrEqual(9); beyond++; }
      }
      plazas++; expect(on).toBeGreaterThan(500); expect(beyond).toBeGreaterThan(500);
    }
    expect(plazas).toBeGreaterThan(0);
  });
});
