import { describe, expect, it } from 'vitest';
import { PING_MS } from '@frontier/shared';
import { partyView, pinged } from '../src/game/party/partyState.ts';
import { hallSheet } from '../src/ui/map/hallPaper.ts';
import { toMap } from '../src/ui/map/geometry.ts';
import { fromMap } from '../src/ui/map/marks.ts';
import { toVale } from '../src/ui/map/valeGeometry.ts';

describe('what my party points at', () => {
  it('lies where the hand was, on every map', () => {
    for (const to of [toVale, toMap, hallSheet('drowned_abbey').to, (x: number, z: number) => ({ x: (x - 700) * 0.17 + 380, y: (z + 40) * 0.17 + 320 })]) {
      const p = to(37.5, -61), back = fromMap(to, p.x, p.y);
      expect(back.x).toBeCloseTo(37.5, 6); expect(back.z).toBeCloseTo(-61, 6);
    }
  });
  it('is one place for each of us, and forgotten when its time is over', () => {
    const a = { who: 'a', x: 1, z: 1, at: 0 }, b = { who: 'b', x: 2, z: 2, at: 100 }, again = { who: 'a', x: 9, z: 9, at: 200 };
    expect(pinged(pinged([a], b), again)).toEqual([b, again]);
    expect(pinged([b, again], { ...b, at: 150 + PING_MS })).toEqual([again, { ...b, at: 150 + PING_MS }]);
  });
  it('follows what the server says about waypoints, also when it says nothing about one any more', () => {
    const m = { who: 'a', name: 'Anna', classId: 'warrior', level: 9, id: 3, here: true, zone: 'briarvale' } as const, way = { zone: 'briarvale', x: 4, z: 5 } as const;
    const first = partyView({ leader: 'a', me: 'a', members: [{ ...m, way }] }, null, []);
    expect(first!.members[0]!.way).toEqual(way);
    expect(partyView({ leader: 'a', me: 'a', members: [m] }, first, [])!.members[0]!.way).toBeUndefined();
  });
});
