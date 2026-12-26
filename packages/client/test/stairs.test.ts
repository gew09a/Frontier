import { describe, expect, it } from 'vitest';
import { installLand } from '@frontier/shared';
import { PRACTICE_LAND } from '../src/preview/practice-land.ts';
import { Line, type Town } from '@frontier/shared/town';
import { createBuilder, newArrays } from '../src/render/env/continent/build.ts';
import { toneOfLand } from '../src/render/env/continent/earth.ts';
import { ORIGIN, SIDE, cellOf, nodeId, sizeOf } from '../src/render/env/continent/grid.ts';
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

describe('the earth of a lane', () => {
  it('has the colour of the land it lies on, or one would see where the town begins', () => {
    installLand(PRACTICE_LAND); const out = newArrays(), builder = createBuilder(PRACTICE_LAND), tone = toneOfLand();
    for (const [x, z] of [[-2200, 1300], [1150, -200], [-4000, -1700], [3000, 2900], [-600, -4200]] as const) {
      const i = Math.floor((x - ORIGIN) / sizeOf(0)), j = Math.floor((z - ORIGIN) / sizeOf(0)), x0 = ORIGIN + i * sizeOf(0), z0 = ORIGIN + j * sizeOf(0), cell = cellOf(0); for (const _ of builder.build(nodeId(0, i, j), out)) { /* until it is done */ }
      const land = [0, 0, 0], lane = [0, 0, 0]; let n = 0;
      for (let k = 0; k < SIDE; k += 4) for (let m = 0; m < SIDE; m += 4) { const v = (k * SIDE + m) * 4, t = tone(x0 + m * cell, z0 + k * cell); if (out.tone[v + 3]! > 20) continue; n++; for (let c = 0; c < 3; c++) { land[c]! += (out.tone[v + c]! / 255) ** 2; lane[c]! += t[c]!; } }
      expect(n).toBeGreaterThan(20); for (let c = 0; c < 3; c++) expect(lane[c]! / land[c]!, `${x}, ${z}: ${lane.map((v) => (v / n).toFixed(3))} for ${land.map((v) => (v / n).toFixed(3))}`).toBeGreaterThan(0.93), expect(lane[c]! / land[c]!).toBeLessThan(1.07);
    }
  }, 60_000);
});
