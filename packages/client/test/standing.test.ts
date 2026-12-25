import { TRUNK_TURN, materialOf } from '@frontier/shared/crafts';
import { describe, expect, it } from 'vitest';
import { standAt, standAtWork, standBeside } from '../src/game/standing.ts';

const at = { x: 10, z: 20 }, off = (a: number, d: number) => ({ x: at.x + Math.sin(a) * d, z: at.z + Math.cos(a) * d }), far = (p: { x: number; z: number }) => Math.hypot(p.x - at.x, p.z - at.z);
/** How far beside the thing he stands, seen by whoever looks along `look`. */
const aside = (p: { x: number; z: number }, look: number) => Math.abs((p.x - at.x) * Math.cos(look) - (p.z - at.z) * Math.sin(look));

describe('where one stands to work', () => {
  it('is an arm\'s length off and beside it, from wherever one has come', () => {
    for (let k = 0; k < 16; k++) for (const d of [0.4, 1.3, 2.4]) {
      const look = k * 0.39, me = off(look + Math.PI + 0.1, d), to = standBeside(at, 1.8, me, look)!;
      expect(far(to)).toBeCloseTo(1.8, 5); expect(aside(to, look)).toBeGreaterThan(1.2); expect(Math.hypot(to.x - me.x, to.z - me.z)).toBeLessThan(3.2);
    }
  });
  it('is where one stands already, if that will do, and never across the field', () => {
    expect(standBeside(at, 1.8, off(Math.PI + 1.1, 1.8), 0)).toBeNull(); expect(standBeside(at, 1.8, off(Math.PI, 9), 0)).toBeNull();
    // To the side he stands on already, and not round behind it.
    expect(standBeside(at, 1.8, off(Math.PI + 0.2, 2.4), 0)!.x).toBeLessThan(at.x); expect(standBeside(at, 1.8, off(Math.PI - 0.2, 2.4), 0)!.x).toBeGreaterThan(at.x);
    expect(far(standAtWork(at, 'smith', off(Math.PI, 1.9), 0)!)).toBeCloseTo(1.1, 5);
  });
  it('is the long side of a trunk, on the side one has come from', () => {
    const n = { ...at, yaw: 0.7, material: materialOf('lark_ash')! }, a = n.yaw + TRUNK_TURN;
    for (let k = 0; k < 12; k++) {
      const me = off(k * 0.52 + 0.1, 2.3), to = standAt(n, me, 0);
      if (!to) continue;
      const side = (p: { x: number; z: number }) => (p.x - n.x) * Math.cos(a) - (p.z - n.z) * Math.sin(a);
      expect(Math.abs(side(to))).toBeCloseTo(0.95, 5); expect(Math.sign(side(to))).toBe(Math.sign(side(me)));
    }
  });
});
