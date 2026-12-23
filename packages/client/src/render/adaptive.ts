/**
 * Finds the resolution a machine can keep up with. Pure arithmetic on frame times, so it can be
 * tested without a graphics card.
 *
 * It judges whole windows of frames, each one started afresh after a change: a running average still
 * full of the old frames once decided that a smaller picture "did not help" and stayed at two
 * pictures a second for good.
 */
export interface Adaptive {
  /** Share of the full resolution to draw at. */
  readonly scale: number;
  /** Even the smallest picture is too slow with shadows. Decided once: switching rebuilds every shader. */
  readonly shadows: boolean;
  /** Gathered shade, bleeding light and grading (finish.ts). The first thing to go when a smaller picture alone is not enough. */
  readonly finish: boolean;
  /** One frame of `ms`. Returns true when anything has changed. */
  frame(ms: number): boolean;
  reset(): void;
}

/** Below this the picture falls apart, so machines held up by something else keep the full one. */
export const MIN_SCALE = 0.55;
const STEP = 0.85;
const SLOW_FPS = 50, FAST_FPS = 58, HOPELESS_FPS = 24;
const HITCH_MS = 250;
const WINDOW_MS = 1500, WINDOW_FRAMES = 4;
/** The first pictures after a change build shaders and buffers. */
const SETTLE_FRAMES = 2;
/** Quick to go down, patient about going up again. */
const FAST_WINDOWS = 5;

/**
 * `hopeless`: there is no graphics card, the processor paints. It then begins where it would end up anyway:
 * getting there step by step means building every shader anew twice, which takes such a machine minutes.
 */
export function createAdaptive(hopeless = false): Adaptive {
  let scale = hopeless ? MIN_SCALE : 1, shadows = !hopeless, finish = !hopeless;
  let sum = 0, frames = 0, skip = 0, hitches = 0, fast = 0;
  /** Frame time before the last step down; 0 when there is nothing to compare with. */
  let before = 0;
  /** After a smaller picture did not help, stop trying: the processor is the limit, not the pixels. */
  let helps = true;

  const changed = (): true => { sum = 0; frames = 0; skip = SETTLE_FRAMES; fast = 0; return true; };

  return {
    get scale() { return scale; },
    get shadows() { return shadows; },
    get finish() { return finish; },
    frame(ms) {
      // A single hitch (loading, tab switch) says nothing about the machine. One after the other does.
      hitches = ms > HITCH_MS ? hitches + 1 : 0;
      if (hitches === 1 || hitches === 2 || ms > 5000) return false;
      if (skip > 0) { skip--; return false; }
      sum += ms; frames++;
      if (sum < WINDOW_MS || frames < WINDOW_FRAMES) return false;
      const mean = sum / frames, fps = 1000 / mean;
      sum = 0; frames = 0;
      // It costs by the pixel, like everything else, but nobody loses a fight for want of it.
      if (fps < SLOW_FPS && finish && (scale < 0.75 || fps < SLOW_FPS / 3)) { finish = false; before = 0; return changed(); }
      if (fps < SLOW_FPS && helps && scale > MIN_SCALE) {
        if (before > 0 && mean > before * 0.95 && scale < 0.8) { helps = false; before = 0; scale = 1; return changed(); }
        before = mean;
        // Three times too slow does not get better in steps of fifteen percent.
        scale = Math.max(MIN_SCALE, scale * (fps < SLOW_FPS / 3 ? STEP ** 3 : STEP));
        return changed();
      }
      if (fps < HOPELESS_FPS && shadows) {
        shadows = false;
        // A new balance between processor and card: a smaller picture may be worth another try.
        helps = true; before = 0;
        return changed();
      }
      fast = fps > FAST_FPS ? fast + 1 : 0;
      if (fast >= FAST_WINDOWS && scale < 1) { scale = Math.min(1, scale / STEP); before = 0; return changed(); }
      return false;
    },
    reset() { scale = hopeless ? MIN_SCALE : 1; before = 0; helps = true; finish = !hopeless; changed(); },
  };
}
