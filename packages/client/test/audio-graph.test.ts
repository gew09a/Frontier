import { describe, expect, it } from 'vitest';
import { atRate } from '../src/audio/graph.ts';

describe('impulse response at the rate of the sound card', () => {
  const from = 44_100, d = Float32Array.from({ length: 22_050 }, (_, i) => Math.exp(-i / 4000) * Math.sin((i / from) * 2 * Math.PI * 300));
  /** How loud a tone comes out of a convolution with `x`. */
  const gain = (x: Float32Array, rate: number, hz: number) => {
    let re = 0, im = 0;
    x.forEach((v, i) => { const a = (i / rate) * 2 * Math.PI * hz; re += v * Math.cos(a); im += v * Math.sin(a); });
    return Math.hypot(re, im);
  };
  it.each([8_000, 44_100, 48_000, 96_000, 192_000])('at %i Hz it lasts and sounds the same', (rate) => {
    const out = atRate(d, from, rate, Math.round(0.5 * rate));
    expect(out.length / rate).toBeCloseTo(0.5, 3);
    for (const hz of [100, 300, 900]) expect(gain(out, rate, hz) / gain(d, from, hz)).toBeCloseTo(1, 1);
  });
});
