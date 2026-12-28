import { describe, expect, it } from 'vitest';
import { contourSteps, withoutLumps, type Skin } from '../src/render/env/dungeon/world/contour.ts';
import { both, fieldSteps, type Solid } from '../src/render/env/dungeon/world/field.ts';
import type { Steps } from '../src/steps.ts';

/** A lump that hangs over the edge of a quay is nobody's rock. What was cut off because nobody sees the rest of it stays. */
const done = <T>(s: Steps<T>): T => { for (;;) { const r = s.next(); if (r.done) return r.value; } };
const ball = (cx: number, cy: number, cz: number, r: number): Solid => (x, y, z) => Math.hypot(x - cx, y - cy, z - cz) - r, ground: Solid = (_x, y) => y - 0.3, box = { x0: -20, y0: -6, z0: -20, x1: 20, y1: 14, z1: 20 };
const skinOf = (s: Solid, unseen: (x: number, y: number) => boolean = () => false): Skin => done(contourSteps(done(fieldSteps(s, box, 1)), s, (x, y) => (unseen(x, y) ? -1 : 0)));
const high = (s: Skin): number => { let y = -99; for (const k of s.quads) y = Math.max(y, s.pos[k * 3 + 1]!); return y; };

describe('rock that hangs together with nothing', () => {
  it('goes, and the ground under it stays whole', () => {
    const with_ = skinOf(both(ground, ball(3.2, 7.1, -2.3, 2.6))), clean = withoutLumps(with_), alone = skinOf(ground);
    expect(high(with_)).toBeGreaterThan(8); expect(high(clean)).toBeLessThan(1); expect(clean.part.length).toBe(alone.part.length); expect(clean.quads.length).toBe(clean.part.length * 4);
  });
  it('stays when it is large, when it stands on something, and when it was cut open', () => {
    const s = both(ground, ball(3.2, 7.1, -2.3, 2.6)); expect(high(withoutLumps(skinOf(s), 5))).toBeGreaterThan(8);
    expect(high(withoutLumps(skinOf(both(ground, ball(0.2, 2.1, 0.3, 4)))))).toBeGreaterThan(5);
    expect(high(withoutLumps(skinOf(s, (x, y) => y > 3 && x > 3)))).toBeGreaterThan(8);
  });
});
