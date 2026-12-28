import { afterEach, describe, expect, it, vi } from 'vitest';
import { lookForPrey } from '../src/sim/ai/senses.ts';
import { openAir } from '../src/sim/openAir.ts';
import { createArena, emptyField } from '../../../tests/bots/arena.ts';

/** As if the continent had a road wherever one asks, and a house here in the middle. */
const asked = vi.hoisted(() => ({ n: 0 }));
vi.mock('@frontier/shared', async (original) => ({
  ...await original<typeof import('@frontier/shared')>(),
  isQuiet: () => { asked.n++; return true; },
  insideHouse: (_x: number, z: number) => { asked.n++; return z > 5 ? null : { s: { x: 0, z: 0, yaw: 0, s: 1 }, room: { door: [0, 0] }, front: 5 }; },
}));

describe('Briarvale', () => {
  afterEach(() => { asked.n = 0; });
  it('does not care what lies at the same numbers on the continent: neither about its roads nor about its houses', () => {
    const a = createArena(emptyField([{ enemy: 'skirmisher', x: 0, z: 0, roam: 0 }]), 3), e = a.enemy('skirmisher'), { zone } = a; a.join('warrior', 0, 4); a.run(0);
    const sees = (): number => { e.threat.entries.clear(); for (let i = 0; i < 6; i++) { zone.tick++; lookForPrey(zone, e); } return e.threat.entries.size; };
    zone.realm = { away: new Set(), scenes: [] };
    expect(sees(), 'beside a road of the continent').toBe(0); expect(openAir(zone, 1, 1, 0.5)).not.toMatchObject({ x: 1, z: 1 }); expect(asked.n).toBeGreaterThan(0);
    asked.n = 0; zone.vale = {} as NonNullable<typeof zone.vale>;
    expect(sees(), 'in Briarvale').toBe(1); expect(openAir(zone, 1, 1, 0.5)).toMatchObject({ x: 1, z: 1 }); expect(asked.n, 'nobody has asked').toBe(0);
  });
});
