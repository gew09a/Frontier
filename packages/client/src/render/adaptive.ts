/**
 * Finds the resolution a machine can keep up with. Pure arithmetic on frame times, so it can be
 * tested without a graphics card.
 *
 * It judges whole windows of frames, each one started afresh after a change: a running average still
 * full of the old frames once decided that a smaller picture "did not help" and stayed at two
 * pictures a second for good.
 */
export interface Adaptive {
  /** Share of the blades of grass to draw: the first thing to give way, because nobody misses the third blade. See render/env/blades.ts. */
  readonly blades: number;
  /** Share of the full resolution to draw at. */
  readonly scale: number;
  /** Even the smallest picture is too slow with shadows. Switching rebuilds every shader, so they come back only after a long time without trouble, and not often. */
  readonly shadows: boolean;
  /** Gathered shade, bleeding light and grading (finish.ts). The first thing to go when a smaller picture alone is not enough. */
  readonly finish: boolean;
  /** The card itself has proved too slow, or there is none: only then the land is drawn in its shortest ranges. Shadows given up for the processor's sake are no reason for that. */
  readonly slow: boolean;
  /** The card is far from its limit: everything at the greatest detail, and as far as one can see. */
  readonly rich: boolean;
  /** What this machine bears, once it has stayed the same for half a minute; null while that is still being found out. For the next time (see `known`). */
  readonly settled: Settled | null;
  /** One frame of `ms`. Returns true when anything has changed. */
  frame(ms: number): boolean;
  /** How long the graphics card itself worked on a picture, where the browser says so. */
  gpu(ms: number): void;
  /** Something is being loaded or built: for so long nothing is held against the machine. */
  excuse(ms: number): void;
  reset(): void;
}

/** Where a machine has ended up. */
export interface Settled { scale: number; blades: number; shadows: boolean; finish: boolean; slow: boolean }
/** Out of a browser's memory, where anything may stand. */
export function readSettled(v: unknown): Settled | null {
  const s = v as Partial<Settled> | null | undefined;
  if (!s || typeof s.scale !== 'number' || !(s.scale >= MIN_SCALE && s.scale <= 1) || !BLADES.some((b) => b === s.blades)) return null;
  return { scale: s.scale, blades: s.blades!, shadows: s.shadows !== false, finish: s.finish !== false, slow: s.slow === true };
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
/** A card that needs less than this for a picture is not what it is waiting for: leaving something out would help nobody. */
const IDLE_CARD_MS = 9;
/** Below this there is room for everything, and above that there is not any more. */
const RICH_MS = 8, POOR_MS = 12.5, RICH_WINDOWS = 6;
/** What was given up for good reasons may have been given up for bad ones: so many fast windows in a row, and it is tried again. Four times as many after each time it did not go well. */
const REGAIN_WINDOWS = 16;
/** So many windows without a change, and it is known what the machine bears: half a minute. */
const SETTLED_WINDOWS = 20;
/** So many answers of the card make an opinion. */
const GPU_ANSWERS = 6;
/** Shares of the blades, step by step. */
export const BLADES = [1, 0.75, 0.52, 0.35] as const;

/**
 * `hopeless`: there is no graphics card, the processor paints. It then begins where it would end up anyway:
 * getting there step by step means building every shader anew twice, which takes such a machine minutes.
 * `known.settled`: the same for a weak card, from the last time. It gets things back by the same rules as if it had lost them today.
 */
export function createAdaptive(hopeless = false, known: { rich?: boolean; settled?: Settled | null } = {}): Adaptive {
  /** The last answers of the card, and how long nothing counts yet. */
  let answers: number[] = [], excused = 0, rich = !hopeless && known.rich === true, idle = 0, busy = 0, regain = REGAIN_WINDOWS, regained = false, stuck = 0;
  /** Something is given up: if it had just been given back, the next try waits longer. */
  const lose = (): void => { if (regained) { regain = Math.min(regain * 4, 1200); regained = false; } };
  const card = (): number => (answers.length < GPU_ANSWERS ? Infinity : [...answers].sort((a, b) => a - b)[answers.length >> 1]!);
  let scale = hopeless ? MIN_SCALE : 1, shadows = !hopeless, finish = !hopeless, slow = hopeless;
  let thin = hopeless ? BLADES.length - 1 : 0, sum = 0, frames = 0, skip = 0, hitches = 0, fast = 0;
  const last = hopeless ? null : known.settled ?? null;
  // Whoever had room to spare the last time has it again: only what was given up takes that away.
  if (last) { ({ scale, shadows, finish, slow } = last); rich &&= scale === 1 && shadows && finish && !slow && last.blades === 1; }
  /** Windows since something changed. */
  let calm = 0;
  if (last) thin = Math.max(0, BLADES.findIndex((b) => b === last.blades));
  /** Frame time with all of the grass, while it is being thinned; whether that was any use; and how long a machine has to be fast before it gets some back: longer each time it could not keep it up. */
  let lush = 0, mows = true, wait = FAST_WINDOWS, regrown = false;
  /** Frame time before the last step down; 0 when there is nothing to compare with. */
  let before = 0;
  /** After a smaller picture did not help, stop trying: the processor is the limit, not the pixels. */
  let helps = true;

  const changed = (): true => { calm = 0; sum = 0; frames = 0; skip = SETTLE_FRAMES; fast = 0; idle = busy = 0; answers = []; return true; };

  return {
    get blades() { return BLADES[thin]!; },
    get scale() { return scale; },
    get shadows() { return shadows; },
    get finish() { return finish; },
    get slow() { return slow; },
    get rich() { return rich && !slow && finish && scale === 1; },
    get settled() { return hopeless || calm < SETTLED_WINDOWS ? null : { scale, blades: BLADES[thin]!, shadows, finish, slow }; },
    gpu(ms) { if (!(ms > 0) || ms > 1000) return; answers.push(ms); if (answers.length > 15) answers.shift(); },
    excuse(ms) { excused = Math.max(excused, ms); sum = 0; frames = 0; },
    frame(ms) {
      // While a country is loading every machine stands still now and then. A card without a driver has been told apart before.
      if (excused > 0 && !hopeless) { excused -= Math.min(ms, 1000); hitches = 0; return false; }
      // A single hitch (loading, tab switch) says nothing about the machine. One after the other does.
      hitches = ms > HITCH_MS ? hitches + 1 : 0;
      if (hitches === 1 || hitches === 2 || ms > 5000) return false;
      if (skip > 0) { skip--; return false; }
      sum += ms; frames++;
      if (sum < WINDOW_MS || frames < WINDOW_FRAMES) return false;
      const mean = sum / frames, fps = 1000 / mean;
      sum = 0; frames = 0; calm++;
      const load = card();
      if (load < IDLE_CARD_MS && fps < SLOW_FPS) {
        // It waits for the processor, the browser or a limit somebody has set. Shadows are asked of the processor, too, but only somebody who is slow for long gives them up.
        fast = 0; stuck = fps < HOPELESS_FPS ? stuck + 1 : 0;
        if (stuck < 6 || !shadows) return false;
        stuck = 0; shadows = false; lose(); return changed();
      }
      stuck = 0;
      idle = load < RICH_MS && fps > FAST_FPS ? idle + 1 : 0; busy = load !== Infinity && load > POOR_MS ? busy + 1 : 0;
      if (rich && busy >= 2) { rich = false; return changed(); }
      if (!rich && !hopeless && idle >= RICH_WINDOWS && scale === 1 && thin === 0 && finish && !slow) { rich = true; return changed(); }
      if (fps < SLOW_FPS && mows && thin < BLADES.length - 1) {
        if (regrown) { wait = Math.min(wait * 3, 200); regrown = false; }
        if (thin === 0 || lush === 0) lush = mean;
        // Three times too slow does not get better blade by blade.
        thin = fps < SLOW_FPS / 3 ? BLADES.length - 1 : thin + 1;
        return changed();
      }
      // All of it mown and nothing gained: the grass was not what it was about, and may grow again.
      if (fps < SLOW_FPS && fps > SLOW_FPS / 3 && mows && lush > 0 && mean > lush * 0.95) { mows = false; thin = 0; lush = 0; return changed(); }
      if (fps < SLOW_FPS) lush = 0;
      // Half of the pixels gone and nothing gained: it is not for them that it is slow. This comes before the finish, which costs by the
      // pixel too: a machine held to thirty pictures a second would lose it for good, and for nothing.
      if (fps < SLOW_FPS && helps && before > 0 && mean > before * 0.95 && scale < 0.8) { helps = false; before = 0; scale = 1; return changed(); }
      // Nobody loses a fight for want of it.
      if (fps < SLOW_FPS && finish && (scale < 0.75 || fps < SLOW_FPS / 3)) { finish = false; before = 0; lose(); return changed(); }
      if (fps < SLOW_FPS && helps && scale > MIN_SCALE) {
        before = mean;
        // Three times too slow does not get better in steps of fifteen percent.
        scale = Math.max(MIN_SCALE, scale * (fps < SLOW_FPS / 3 ? STEP ** 3 : STEP));
        return changed();
      }
      if (fps < HOPELESS_FPS && shadows) {
        shadows = false; slow = true; lose();
        // A new balance between processor and card: a smaller picture may be worth another try.
        helps = true; before = 0;
        return changed();
      }
      fast = fps > FAST_FPS ? fast + 1 : 0;
      if (fast >= FAST_WINDOWS && scale < 1) { scale = Math.min(1, scale / STEP); before = 0; return changed(); }
      // The picture is whole again and there is still room: the grass comes back, one step at a time.
      if (fast >= wait && scale === 1 && thin > 0) { thin--; lush = 0; regrown = true; return changed(); }
      // And so does what was given up while something else held the machine up. First the finish, which costs no new shaders.
      if (!hopeless && fast >= regain && scale === 1 && thin === 0 && !(finish && shadows)) { regained = true; if (!finish) finish = true; else { shadows = true; slow = false; } return changed(); }
      return false;
    },
    reset() { thin = hopeless ? BLADES.length - 1 : 0; lush = 0; mows = true; wait = FAST_WINDOWS; regrown = false; scale = hopeless ? MIN_SCALE : 1; before = 0; helps = true; finish = !hopeless; shadows = !hopeless; slow = hopeless; regain = REGAIN_WINDOWS; stuck = 0; changed(); },
  };
}
