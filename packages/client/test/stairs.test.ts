import { describe, expect, it } from 'vitest';
import { Line, type Town } from '@frontier/shared/town';
import { climbsOf, onClimb, treadsOf } from '../src/render/env/continent/stairs.ts';

/** A street that climbs: 20 m level, 20 m at the given steepness, 20 m level again. */
const hill = (steep: number) => (_x: number, z: number): number => Math.max(0, Math.min(20, z - 20)) * steep;
const street = { id: 0, kind: 'main', line: new Line([{ x: 0, z: 0 }, { x: 0, z: 30 }, { x: 0, z: 60 }]), half: 2, more: 0.8, from: 3, out: [false, false] } as unknown as Town['streets'][number];
const town = { streets: [street] };

describe('steps in a street', () => {
  it('come where no cart gets up, and nowhere else', () => {
    expect(climbsOf(town, hill(0.2))).toEqual([]);
    const [c, ...more] = climbsOf(town, hill(0.5)); expect(more).toEqual([]);
    expect(c!.sheer).toBe(false); expect(c!.from).toBeGreaterThan(16); expect(c!.from).toBeLessThan(22); expect(c!.to).toBeGreaterThan(38); expect(c!.to).toBeLessThan(44);
  });
  it('are as high as a foot goes, one after the other without a gap', () => {
    for (const steep of [0.35, 0.5, 0.8, 1.1]) {
      const high = hill(steep), c = climbsOf(town, high)[0]!, treads = treadsOf(c, high, false); expect(treads[0]!.a).toBe(c.from); expect(treads.at(-1)!.b).toBe(c.to);
      treads.forEach((t, i) => { if (i) expect(t.a).toBe(treads[i - 1]!.b); expect(t.b - t.a).toBeGreaterThan(0.2); expect(Math.abs(high(0, t.b) - high(0, t.a)), `${steep}`).toBeLessThan(0.34); });
    }
  });
  it('do not climb a cliff: there the street ends and goes on above', () => {
    const l = climbsOf(town, hill(3)); expect(l.some((c) => c.sheer && c.to - c.from > 17)).toBe(true); expect(l.filter((c) => !c.sheer).reduce((n, c) => n + c.to - c.from, 0)).toBeLessThan(6);
  });
  it('take the place of the stones there, from kerb to kerb', () => {
    const on = onClimb(climbsOf(town, hill(0.5))[0]!, false); expect(on.in(0, 30)).toBeGreaterThan(1.5); expect(on.in(0, 10)).toBeLessThan(0); expect(on.in(6, 30)).toBeLessThan(0);
  });
});
