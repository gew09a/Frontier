import type { Graphics } from './graphics.ts';

/**
 * Notices a machine that stays far too slow when everything has been given up already (adaptive.ts), so that the game can offer the graphics
 * made for such machines. Pure arithmetic on frame times. It says so once and never again; it changes nothing by itself.
 */
export interface Rescue {
  /** One picture that took `ms`. `spent`: there is nothing left to give up. True exactly once, when it is time to say something. */
  frame(ms: number, spent: boolean): boolean;
}
/** Under so many pictures a second nobody plays well. Judged in windows of so long, and only when so many of them in a row were slow, all but a few. */
export const STRUGGLES_FPS = 20;
const WINDOW_MS = 5000, SLOW_WINDOWS = 9, FORGIVEN = 1;
/** Longer than this and nobody was looking, or something was loading. */
const PAUSE_MS = 1500;

export function createRescue(said = false): Rescue {
  let sum = 0, frames = 0, slow = 0, fine = 0;
  return {
    frame(ms, spent) {
      if (said) return false;
      if (!spent) { sum = frames = slow = fine = 0; return false; }
      if (!(ms > 0) || ms > PAUSE_MS) return false;
      sum += ms; frames++;
      if (sum < WINDOW_MS) return false;
      const fps = (frames * 1000) / sum; sum = frames = 0;
      if (fps < STRUGGLES_FPS) slow++; else if (++fine > FORGIVEN) slow = fine = 0;
      return slow >= SLOW_WINDOWS ? (said = true) : false;
    },
  };
}
/** What was asked for, and whether shadows, the last thing to go, are gone: then only another kind of picture helps. */
export const isSpent = (graphics: Graphics, quality: string, shadows: boolean): boolean => graphics !== 'potato' && quality === 'auto' && !shadows;
