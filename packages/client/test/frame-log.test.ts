import { describe, expect, it } from 'vitest';
import { browserName, createFrameMeter } from '../src/debug/frameLog.ts';

describe('what is remembered of a minute of pictures', () => {
  it('says the middle one, the slowest hundredth, the longest and whose fault that was', () => {
    const m = createFrameMeter();
    m.frame(16);
    for (let i = 0; i < 400; i++) {
      // Four in a hundred are slow, and one of them stands still because of the ground.
      const slow = i % 100 === 7, stop = i === 107;
      m.lap('sim', 1); m.lap('env', stop ? 90 : 0.5); m.lap('render', 2);
      m.frame(stop ? 120 : slow ? 40 : 16);
    }
    const r = m.take()!;
    expect(r.frames).toBe(401); expect(r.median).toBe(16); expect(r.worst).toBe(60); expect(r.longest).toBe(120);
    expect(r.hitchIn).toBe('env'); expect(r.hitchPart).toBe(90);
    expect(r.own.sim).toBeCloseTo(1, 1); expect(r.own.actors).toBe(0); expect(r.peak).toEqual({ sim: 1, actors: 0, env: 90, modules: 0, render: 2 }); expect(r.gpu).toBeNull();
    // Everything is said once.
    expect(m.take()).toBeNull();
  });
  it('blames nobody of ours for a picture that was not ours, and forgets the time in another tab', () => {
    const m = createFrameMeter();
    for (let i = 0; i < 50; i++) { m.lap('render', 3); m.gpu(9 + (i % 3)); m.frame(i === 20 ? 200 : i === 30 ? 60_000 : 16); }
    const r = m.take()!;
    expect(r.hitchIn).toBe('outside'); expect(r.longest).toBe(200); expect(r.frames).toBe(49); expect(r.gpu).toEqual({ median: 10, longest: 11 });
  });
  it('knows the browsers apart', () => {
    const chrome = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36';
    expect(browserName(chrome)).toBe('Chrome 143'); expect(browserName(`${chrome} Edg/143.0.0.0`)).toBe('Edge 143');
    expect(browserName('Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:145.0) Gecko/20100101 Firefox/145.0')).toBe('Firefox 145'); expect(browserName('')).toBe('unknown');
  });
});
