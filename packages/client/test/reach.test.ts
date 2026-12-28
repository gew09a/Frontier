import { describe, expect, it } from 'vitest';
import { TIER_SHEET, onSheet } from '@frontier/shared';
import { between, levelIn } from '../src/game/reach.ts';
import { outOfRange } from '../src/ui/logic/slot.ts';
import type { ClientEntity } from '../src/contracts.ts';

/** Somebody at a place, as the client holds him: x where he truly is, his floor beside it, and on the wire both in one number. */
const at = (x: number, y: number, z: number, sheet = 0): ClientEntity => ({ x, y, z, sheet, def: 'nobody', kind: 'enemy', state: 'idle', hostile: true, net: { x: onSheet(x, sheet), z } } as unknown as ClientEntity);
const wide = { floors: {} as never }, blow = { target: 'enemy', range: 3.5 } as const, shot = { target: 'enemy', range: 30 } as const;

describe('how far something of mine gets', () => {
  it('is reckoned over the floors of a wide place, as the server does it', () => {
    const me = at(10, 0, 10), above = at(10.5, 12, 10, TIER_SHEET), beside = at(12, 0.4, 10, TIER_SHEET + 1);
    // Right over me on a bridge: half a metre on the map, and no blow gets there. A shot does.
    expect(between(me, above)).toBeGreaterThan(10); expect(outOfRange(blow, me, above, wide)).toBe(true); expect(outOfRange(shot, me, above, wide)).toBe(false);
    // On a doorstep, which is another floor and lies level with mine.
    expect(between(me, beside)).toBeCloseTo(2, 5); expect(outOfRange(blow, me, beside, wide)).toBe(false);
    // Two on one and the same land, one of them on the rock four metres over the other: near on the map, and out of a blow's reach.
    expect(outOfRange(blow, me, at(11, 4, 10), wide)).toBe(true); expect(levelIn(wide, 3.5, me, at(11, 2.5, 10))).toBe(true);
  });
  it('stays as it was in the open country, where a slope is no wall', () => {
    expect(outOfRange(blow, at(0, 0, 0), at(2, 4, 0), { })).toBe(false); expect(outOfRange(blow, at(0, 0, 0), at(6, 0, 0), null)).toBe(true); expect(between(at(0, 0, 0), at(3, 9, 4))).toBe(5);
  });
  it('knows no way through the rock between the land and a cave under it', () => { expect(outOfRange(shot, at(0, 0, 0), at(1, -20, 0, 1), null)).toBe(true); });
});
