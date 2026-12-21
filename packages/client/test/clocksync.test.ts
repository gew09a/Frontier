import { describe, expect, it } from 'vitest';
import { mulberry32 } from '@frontier/shared';
import { createClockSync } from '../src/net/ClockSync.ts';

/** Server clock runs `skew` ms ahead of ours; each trip takes `base` ms plus random jitter. */
function run(seconds: number, skew: number, base: number, jitter: number, seed = 1) {
  const c = createClockSync();
  const rng = mulberry32(seed);
  c.seed(skew - base, 0);
  let now = 0, worst = 0;
  for (let i = 0; i < seconds * 60; i++) {
    now = i * (1000 / 60);
    c.update(now);
    if (i % 60 === 0) {
      const up = base + rng() * jitter, down = base + rng() * jitter;
      c.onPong(now, now + up + skew, now + up + down);
    }
    if (now > 6000) worst = Math.max(worst, Math.abs(c.serverNow(now) - (now + skew)));
  }
  return { c, worst };
}

describe('ClockSync', () => {
  it('is exact on a steady line', () => {
    expect(run(10, 123_456, 60, 0).worst).toBeLessThan(0.01);
  });

  it('stays within a few ms under heavy one-sided jitter', () => {
    const { c, worst } = run(40, -5000, 60, 80, 7);
    expect(worst).toBeLessThan(22);
    expect(c.ping).toBeGreaterThan(150);
    expect(c.jitter).toBeGreaterThan(5);
  });

  it('never runs backwards while correcting', () => {
    const c = createClockSync();
    c.seed(1000, 0);
    for (let i = 0; i < 6; i++) c.onPong(i, 1000 + i, i);
    let prev = -Infinity;
    for (let i = 0; i < 600; i++) {
      const now = 100 + i * 16;
      if (i === 50) c.onPong(now, now + 950, now);
      c.update(now);
      const t = c.serverNow(now);
      expect(t).toBeGreaterThanOrEqual(prev);
      prev = t;
    }
  });

  it('jumps when it is badly wrong', () => {
    const c = createClockSync();
    c.seed(0, 0);
    for (let i = 0; i < 8; i++) c.onPong(i, i, i);
    for (let i = 0; i < 30; i++) c.onPong(1000 + i, 60_000 + i, 1000 + i);
    expect(c.serverNow(2000)).toBeCloseTo(61_000, 0);
  });
});
