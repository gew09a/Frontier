/**
 * How long this side may work on what is still missing, in the middle of a picture. Two milliseconds are never felt, but with those alone a country
 * whose helpers have long finished goes on coming up for ten seconds before the eyes of whoever has just arrived, while his machine stands idle for
 * two thirds of every picture. So while there is something to do and the pictures keep their pace, a little more is taken each time, up to four
 * tenths of what a picture has here. The first one that comes late halves it, and for some seconds nobody goes as far again.
 */
export const SLICE_MS = 1.8, SLICE_MOST = 7;
/** Where a picture takes long anyway, a twentieth of it: with two milliseconds out of a hundred one would walk into a town that is not there yet. Milliseconds per second of the last picture. */
const SLOW_SHARE = 50, SLOW_MOST = 16;
const MORE = 0.25, SHARE = 0.4, LATE = 1.3;

export interface Slices { /** For a picture that came `dt` seconds after the one before: milliseconds. `busy`: the last slice was not enough. */ next(dt: number, busy: boolean): number }
export function createSlices(): Slices {
  /** What a picture takes on this screen when nothing is in its way, and what may be taken of it. */
  let usual = 1 / 60, slice = SLICE_MS, roof = SLICE_MOST;
  return {
    next(dt, busy) {
      const late = dt > usual * LATE;
      usual = dt < usual ? Math.max(dt, 1 / 240) : usual + (Math.min(dt, 0.1) - usual) * 0.01;
      roof = late ? Math.max(SLICE_MS, slice * 0.8) : Math.min(SLICE_MOST, roof + 0.005);
      if (late) slice = Math.max(SLICE_MS, slice / 2); else if (busy) slice = Math.min(roof, Math.max(SLICE_MS, usual * 1000 * SHARE), slice + MORE); else slice = Math.max(SLICE_MS, slice - MORE);
      return Math.max(slice, Math.min(SLOW_MOST, dt * SLOW_SHARE));
    },
  };
}
