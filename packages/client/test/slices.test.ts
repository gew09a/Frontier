import { describe, expect, it } from 'vitest';
import { createSlices, SLICE_MOST, SLICE_MS } from '../src/render/env/continent/slices.ts';

describe('how long one may work in the middle of a picture', () => {
  it('takes more while the pictures keep their pace, and never more than four tenths of one', () => {
    for (const hz of [60, 144]) { const s = createSlices(); let ms = 0; for (let i = 0; i < 200; i++) ms = s.next(1 / hz, true); expect(ms).toBeGreaterThan(SLICE_MS); expect(ms).toBeLessThanOrEqual(Math.min(SLICE_MOST, (1000 / hz) * 0.4) + 0.01); }
  });
  it('gives half of it back when a picture comes late, and all of it when there is nothing to do', () => {
    const s = createSlices(); for (let i = 0; i < 60; i++) s.next(1 / 60, true); const full = s.next(1 / 60, true); expect(full).toBeGreaterThan(6);
    s.next(1 / 30, true); expect(s.next(1 / 60, true)).toBeLessThan(full * 0.56); for (let i = 0; i < 60; i++) s.next(1 / 60, false); expect(s.next(1 / 60, false)).toBe(SLICE_MS);
  });
  it('settles where a machine that has little to spare still keeps its pace', () => {
    // Twelve of its sixteen milliseconds are taken; what goes beyond costs a whole picture.
    const s = createSlices(); let dt = 1 / 60, late = 0; for (let i = 0; i < 1200; i++) { const ms = s.next(dt, true); dt = 12 + ms > 16.7 ? 1 / 30 : 1 / 60; if (dt > 0.02) late++; } expect(late).toBeLessThan(1200 * 0.03);
  });
  it('is not taken in by a machine that is slow throughout', () => { const s = createSlices(); let ms = 0; for (let i = 0; i < 600; i++) ms = s.next(0.1, true); expect(ms).toBeLessThanOrEqual(SLICE_MOST); expect(ms).toBeGreaterThanOrEqual(5); });
});
