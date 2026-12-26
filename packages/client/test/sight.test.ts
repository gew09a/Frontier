import { BRIARVALE, collisionForZone, lineOfSightBlocked } from '@frontier/shared';
import { CRAFT_NODES } from '@frontier/shared/crafts';
import { describe, expect, it } from 'vitest';
import type { ClientState } from '../src/contracts.ts';
import { createPlaceSight } from '../src/ui/logic/sight.ts';

describe('what one sees from the road', () => {
  const world = collisionForZone(BRIARVALE), me = { x: 0, z: 0 }, state = { zone: 'briarvale', me } as unknown as ClientState;
  /** One from which the thing can be seen, and one from which something stands before it. */
  const both = CRAFT_NODES.flatMap((n) => {
    if (n.zone !== 'briarvale') return [];
    const round = Array.from({ length: 24 }, (_, i) => ({ x: n.x + Math.sin(i * 0.262) * 24, z: n.z + Math.cos(i * 0.262) * 24 })), hid = (p: { x: number; z: number }) => lineOfSightBlocked(world, p.x, p.z, n.x, n.z);
    const open = round.find((p) => !hid(p)), shut = round.find(hid);
    return open && shut ? [{ n, open, shut }] : [];
  })[0]!;
  it('is not what stands behind a house, and is not lost behind the first trunk', () => {
    const { n, open, shut } = both, sees = createPlaceSight(state), look = (at: { x: number; z: number }) => { Object.assign(me, at); return sees(n.id, n.x, n.z); };
    expect(look(shut)).toBe(false); expect(look(open)).toBe(true);
    // Three looks past something in between, and it is still there; whoever stays behind it loses it, and finds it with the first look round the corner.
    expect([look(shut), look(shut), look(shut)]).toEqual([true, true, true]); expect(look(shut)).toBe(false); expect(look(open)).toBe(true);
  });
  it('is everything where there are no walls to know of', () => { expect(createPlaceSight({ zone: 'sandbox', me } as unknown as ClientState)('x', 1, 1)).toBe(true); });
});
