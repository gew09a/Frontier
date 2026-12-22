import { describe, expect, it } from 'vitest';
import { INTERP_DELAY_MS, TICK_MS } from '@frontier/shared';
import { EntityTrack, InterpolationClock, type InterpolatedPose } from '../src/net/Interpolation.ts';

const pose = (): InterpolatedPose => ({ x: 0, z: 0, h: 0, alt: NaN, yaw: 0, vx: 0, vz: 0, vh: 0 });

describe('EntityTrack', () => {
  it('plays back constant motion at constant speed', () => {
    const t = new EntityTrack();
    const out = pose();
    let prev = NaN;
    for (let ms = 0; ms < 3000; ms += 10) {
      if (ms % 50 === 0) t.push(ms, ms - 50, ms * 0.005, 0, 0, 0);
      if (ms < 300) continue;
      t.sample(ms - 110, ms - (ms % 50), out);
      if (!Number.isNaN(prev)) expect(out.x - prev).toBeCloseTo(0.05, 9);
      expect(out.vx).toBeCloseTo(5, 6);
      prev = out.x;
    }
  });

  it('turns the short way round', () => {
    const t = new EntityTrack();
    const out = pose();
    t.push(0, -50, 0, 0, 0, 3.1);
    t.push(50, 0, 0, 0, 0, -3.1);
    t.sample(25, 50, out);
    expect(Math.abs(Math.atan2(Math.sin(out.yaw - Math.PI), Math.cos(out.yaw - Math.PI)))).toBeLessThan(0.01);
  });

  it('does not smear the first step across a pause', () => {
    const t = new EntityTrack();
    const out = pose();
    t.push(0, -50, 0, 0, 0, 0);
    // Silence for 2 s means standing still; then it walks.
    t.push(2000, 1950, 0.3, 0, 0, 0);
    t.sample(1000, 2000, out);
    expect(out.x).toBe(0);
    t.sample(1975, 2000, out);
    expect(out.x).toBeCloseTo(0.15, 9);
  });

  it('extrapolates a real gap for at most 120 ms', () => {
    const t = new EntityTrack();
    const out = pose();
    t.push(0, -50, 0, 0, 0, 0);
    t.push(50, 0, 0.25, 0, 0, 0);
    t.sample(100, 50, out);
    expect(out.x).toBeCloseTo(0.5, 9);
    t.sample(1000, 50, out);
    expect(out.x).toBeCloseTo(0.25 + 0.005 * 120, 9);
  });

  it('holds still when newer snapshots simply did not mention it', () => {
    const t = new EntityTrack();
    const out = pose();
    t.push(0, -50, 0, 0, 0, 0);
    t.push(50, 0, 0.25, 0, 0, 0);
    t.sample(200, 250, out);
    expect(out.x).toBe(0.25);
    expect(out.vx).toBe(0);
  });

  it('does not pop backwards when a guess was too long', () => {
    const t = new EntityTrack();
    const out = pose();
    t.push(0, -50, 0, 0, 0, 0);
    t.push(50, 0, 0.25, 0, 0, 0);
    t.sample(150, 50, out);
    const guessed = out.x;
    // It had stopped at 50 ms.
    t.push(100, 50, 0.25, 0, 0, 0);
    t.push(200, 150, 0.25, 0, 0, 0);
    t.sample(160, 200, out);
    expect(guessed - out.x).toBeLessThan(0.02);
    for (let ms = 170; ms < 900; ms += 16) t.sample(ms, 900, out);
    expect(out.x).toBeCloseTo(0.25, 2);
  });

  it('cuts instead of sliding on a teleport', () => {
    const t = new EntityTrack();
    const out = pose();
    t.push(0, -50, 0, 0, 0, 0);
    t.push(50, 0, 20, 0, 0, 0);
    t.sample(49, 50, out);
    expect(out.x).toBe(0);
    t.sample(50, 50, out);
    expect(out.x).toBe(20);
  });
});

describe('InterpolationClock', () => {
  const feed = (c: InterpolationClock, late: (i: number) => number, from = 0, n = 200) => {
    for (let i = from; i < from + n; i++) {
      c.onSnapshot(i * TICK_MS, i, i * TICK_MS + late(i));
      c.update(TICK_MS);
    }
  };

  it('uses the base delay on a good line and reports the tick rate', () => {
    const c = new InterpolationClock();
    feed(c, () => 15);
    expect(c.delay).toBe(INTERP_DELAY_MS);
    expect(c.tickRate).toBeCloseTo(20, 6);
  });

  it('backs off until every snapshot arrives in time', () => {
    const c = new InterpolationClock();
    feed(c, (i) => 60 + (i % 5) * 20);
    expect(c.delay).toBeGreaterThanOrEqual(140 + TICK_MS);
    expect(c.delay).toBeLessThan(140 + TICK_MS + 20);
  });

  it('is not thrown by a single hiccup and comes back slowly', () => {
    const c = new InterpolationClock();
    feed(c, (i) => (i === 100 ? 400 : 10));
    expect(c.delay).toBe(INTERP_DELAY_MS);
    feed(c, () => 200, 200, 60);
    const high = c.delay;
    expect(high).toBeGreaterThan(240);
    c.update(1000);
    feed(c, () => 10, 260, 60);
    c.update(100);
    expect(c.delay).toBeLessThan(high);
  });
});
