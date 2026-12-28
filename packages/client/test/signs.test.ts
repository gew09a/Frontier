import { HOLDS, TALES } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import type { HoldNow } from '../src/contracts.ts';
import { goalWhere } from '../src/ui/logic/tales.ts';
import { boardOf } from '../src/ui/logic/war.ts';

const now = (h: Partial<HoldNow>): HoldNow => ({ owner: 'host', strength: 3, at: 0, ...h }) as HoldNow, gate = HOLDS.find((d) => d.id === 'gap_gate')!, camp = HOLDS.find((d) => d.kind === 'camp')!;

describe('what a board says', () => {
  it('at a toll gate: that the road through it is safe, until somebody begins with it', () => {
    expect(boardOf(gate, now({}))).toBe('Toll gate, level 49. Stay on the road and they let you by');
    expect(boardOf(gate, now({ held: 0.3 }))).toMatch(/^Toll gate, level 49\. (Whoever commands it|Bring down)/); expect(boardOf(gate, now({ down: true }))).toMatch(/captain is down/);
    expect(boardOf(gate, now({ owner: 'free' }))).toMatch(/fire is out/); expect(boardOf(camp, now({}))).not.toMatch(/road/);
  });
  it('of a place that has to be held: how strong those are who come for it, and not who lives there', () => {
    const lit = Object.values(TALES).find((t) => t.region === 'sallowfen' && t.goals.some((g) => g.t === 'defend' && g.level === 18))!, g = lit.goals.find((q) => q.t === 'defend')!;
    expect(goalWhere(g, lit, 'mage')).toEqual({ name: 'The Reeve\'s Folly', band: 'Level 18' });
  });
});
