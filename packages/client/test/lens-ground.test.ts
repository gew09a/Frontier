import { DUNGEONS, collisionForZone, dungeonZone, groundOf, type CollisionWorld } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import type { Field } from '../src/render/env/dungeon/world/field.ts';
import { closedIn } from '../src/render/env/dungeon/world/lens.ts';

/** Where the lens may hang in a world made by hand, asked of the abbey's valley with no rock in it at all: what is left is what the ground, the walls and the vaults say. */
const def = DUNGEONS.drowned_abbey, world = collisionForZone(dungeonZone(def)) as CollisionWorld, at: { y: number; housed?: boolean } = { y: 0 }, out = { lo: 0, hi: 0 };
const lens = closedIn({ at: () => 99 } as unknown as Field, groundOf('drowned_abbey'), (id) => def.rooms.find((r) => r.id === id)!, 7, at, () => -999);
const air = (x: number, z: number, y: number, housed = false): { lo: number; hi: number; open: boolean } => { at.y = y; at.housed = housed; lens.air!(world, x, z, 0.25, out); return { ...out, open: out.lo <= out.hi }; };

describe('the lens and the ground', () => {
  it('stays out of the terrace behind a dry wall, and off the wall itself, but goes up a ramp behind whoever walks down', () => {
    // On the fourth terrace, his back to the wall of the third.
    expect(air(-30, 93, 18).open).toBe(true); expect(air(-30, 96.4, 18).open).toBe(false); expect(air(-30, 100, 18).open).toBe(false);
    // Down the ramp from the second to the third: the ground behind him is higher, and it hangs over that.
    const up = air(-66.2, 105, 23.8); expect(up.open).toBe(true); expect(up.lo).toBeGreaterThan(25.5);
  });
  it('knows how low a vault hangs beside the wall', () => {
    const middle = air(35.2, -111, -9), side = air(33, -111.6, -9); expect(side.open).toBe(true); expect(side.hi).toBeLessThan(middle.hi - 0.3);
  });
  it('does not look at somebody in a house out of the rock beside it', () => {
    expect(air(-110, -60, 6).open).toBe(true); expect(air(-110, -60, 6, true).open).toBe(false);
  });
});
