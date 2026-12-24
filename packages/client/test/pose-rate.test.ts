import { describe, expect, it } from 'vitest';
import { poseEvery, unseenDue } from '../src/game/poseRate.ts';

describe('how often somebody is posed', () => {
  it('is every picture for whoever is near, and less the further away and the quieter he is', () => {
    expect(poseEvery(8 ** 2, true, 1 / 60)).toBe(1); expect(poseEvery(15 ** 2, false, 1 / 60)).toBe(1); expect(poseEvery(15 ** 2, true, 1 / 60)).toBe(2);
    expect(poseEvery(30 ** 2, false, 1 / 60)).toBe(2); expect(poseEvery(50 ** 2, true, 1 / 60)).toBe(4);
    // Never fewer than fifteen a second for a stride, however fast the screen is.
    for (const hz of [60, 75, 120, 144, 240]) expect(hz / poseEvery(50 ** 2, false, 1 / hz)).toBeGreaterThan(15);
  });
  it('leaves nearly half of a full square alone in any one picture', () => {
    // Fifty-five people between 3 and 45 metres away, two thirds of them standing about: what Larkwell is at noon. All of them posed in every picture was 1.6 ms.
    const crowd = Array.from({ length: 55 }, (_, i) => ({ id: 100 + i * 7, far2: (3 + (i / 54) * 42) ** 2, quiet: i % 3 !== 0 })); let most = 0, all = 0;
    for (let f = 0; f < 240; f++) { const n = crowd.filter((c) => (f + c.id) % poseEvery(c.far2, c.quiet, 1 / 60) === 0).length; most = Math.max(most, n); all += n; }
    expect(all / 240).toBeLessThan(55 * 0.6); expect(most).toBeLessThan(55 * 0.7);
  });
  it('spreads a crowd over the pictures', () => {
    // Forty people behind the camera who all came into view at the same moment: once they were all due in the same picture, five times a second.
    const debt = new Map(Array.from({ length: 40 }, (_, i) => [i, 0])); let most = 0, all = 0;
    for (let f = 0; f < 600; f++) { let n = 0; for (const [id, d] of debt) { const now = d + 1 / 60; if (unseenDue(now, f, id)) { n++; debt.set(id, 0); } else debt.set(id, now); } if (f > 30) { most = Math.max(most, n); all += n; } }
    expect(most).toBeLessThan(14); expect(all).toBeGreaterThan(570 / 60 * 40 * 3);
  });
});
