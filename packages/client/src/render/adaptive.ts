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
  /** A dense screen gets every point it has: the card has room for that, too. Without it the picture has as many as a good screen of the usual kind. */
  readonly sharp: boolean;
  /** What this machine bears, once it has stayed the same for half a minute; null while that is still being found out. For the next time (see `known`). */
  readonly settled: Settled | null;
  /** One frame of `ms`. Returns true when anything has changed. */
  frame(ms: number): boolean;
  /** How long the graphics card itself worked on a picture, where the browser says so. */
  gpu(ms: number): void;
  /** So many times as many points as now would be all that the screen has. 1: it has no more. */
  dense(more: number): void;
  /** The player has said how fine the picture is to be: then that is left alone, and only the rest gives way. */
  hold(on: boolean): void;
  /** A fight is on: nothing is given back in the middle of one, a hitch then costs more than a softer picture. What is too much still goes. */
  fight(on: boolean): void;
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
/** A way down that began below this says nothing about whether it was any use: that is half of the points. */
const WORTH_ASKING = MIN_SCALE * Math.SQRT2;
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
/** All points of a dense screen, if the card would need no more than this for them; and what it may need once it has them. */
const SHARP_MS = 15, BLUNT_MS = 16.5;
/** After so many slow windows it is asked once more whether a smaller picture helps: in another place it may. Three times as many after each time it did not. */
const ASK_WINDOWS = 200, ASK_MOST = 600;
/** So many answers of the card make an opinion. */
const GPU_ANSWERS = 6;
/** The same three patiences for whoever began with little on suspicion only (see `known.light`), until the first of it was too much. */
const LIGHT_CLIMB = 2, LIGHT_WAIT = 2, LIGHT_REGAIN = 4;
/** And before the first of it at least ten seconds in a row without a fight and without being slow; after a fight again. */
const CALM_WINDOWS = 7;
/** So many windows one waits at most for the card to say something: it may stop saying anything at all. */
const PATIENT_WINDOWS = 4;
/** Shares of the blades, step by step. */
export const BLADES = [1, 0.75, 0.52, 0.35] as const;
/** Where a card of a weak kind begins. */
const LIGHT: Settled = { scale: STEP ** 3, blades: 0.35, shadows: false, finish: false, slow: true };

/**
 * `hopeless`: there is no graphics card, the processor paints. It then begins where it would end up anyway:
 * getting there step by step means building every shader anew twice, which takes such a machine minutes.
 * `known.settled`: the same for a weak card, from the last time. It gets things back by the same rules as if it had lost them today.
 * `known.light`: nothing is known but the kind of card, and most of that kind are weak (render/cards.ts). It begins with about what Low shows and
 * gets more quickly as long as that goes well: a minute that becomes finer is a better first one than a minute that stutters.
 */
export function createAdaptive(hopeless = false, known: { rich?: boolean; sharp?: boolean; settled?: Settled | null; light?: boolean } = {}): Adaptive {
  /** The last answers of the card, and how long nothing counts yet. */
  let answers: number[] = [], excused = 0, rich = !hopeless && known.rich === true, idle = 0, busy = 0, regain = REGAIN_WINDOWS, regained = false, stuck = 0;
  /** Something is given up: if it had just been given back, the next try waits longer. */
  const lose = (): void => { if (regained) { regain = Math.min(Math.max(regain, REGAIN_WINDOWS) * 4, 1200); regained = false; } };
  const card = (): number => (answers.length < GPU_ANSWERS ? Infinity : [...answers].sort((a, b) => a - b)[answers.length >> 1]!);
  /** What it says about the picture as it is now: its last three answers, not those from the place before. */
  const says = (): number => (answers.length < 3 ? Infinity : answers.slice(-3).sort((a, b) => a - b)[1]!);
  let scale = hopeless ? MIN_SCALE : 1, shadows = !hopeless, finish = !hopeless, slow = hopeless;
  let thin = hopeless ? BLADES.length - 1 : 0, sum = 0, frames = 0, skip = 0, hitches = 0, fast = 0;
  const light = !hopeless && known.light === true && !known.settled, last = hopeless ? null : light ? LIGHT : known.settled ?? null;
  // Whoever had room to spare the last time has it again: only what was given up takes that away.
  if (last) { ({ scale, shadows, finish, slow } = last); rich &&= scale === 1 && shadows && finish && !slow && last.blades === 1; }
  let more = 1, held = false, sharp = !hopeless && known.sharp === true && (!last || (last.scale === 1 && last.finish && last.shadows)), sharpen = REGAIN_WINDOWS;
  /** Is there a fight, was there one in this window, and windows in a row that were fast and without one. */
  let fighting = false, fought = false, quiet = 0;
  /** Windows since something changed. */
  let calm = 0;
  if (light) regain = LIGHT_REGAIN;
  if (last) thin = Math.max(0, BLADES.findIndex((b) => b === last.blades));
  /** Frame time with all of the grass, while it is being thinned; whether that was any use; and how long a machine has to be fast before it gets some back: longer each time it could not keep it up. */
  let lush = 0, mows = true, wait = light ? LIGHT_WAIT : FAST_WINDOWS, regrown = false;
  /** Frame time before the first step down, and whether the finish went on the way; 0 when there is nothing to compare with. And what the card said to that picture, and what size it had. */
  let whole = 0, shed = false, wholeCard = Infinity, wholeSize = 1;
  /** How long it has to be fast before the picture gets larger again: longer each time that did not go well. */
  let climb = light ? LIGHT_CLIMB : FAST_WINDOWS, climbed = false;
  /** After a smaller picture did not help, stop trying: the processor is the limit, not the pixels. How long that was with the smallest one, until the full one has shown that it is no slower; and how long until it is asked again. */
  let helps = true, least = 0, slowed = 0, ask = ASK_WINDOWS;

  const changed = (): true => { calm = 0; sum = 0; frames = 0; skip = SETTLE_FRAMES; fast = 0; idle = busy = 0; answers = []; return true; };

  return {
    get blades() { return BLADES[thin]!; },
    get scale() { return scale; },
    get shadows() { return shadows; },
    get finish() { return finish; },
    get slow() { return slow; },
    get sharp() { return sharp && scale === 1; },
    get rich() { return rich && !slow && finish && scale === 1; },
    get settled() { return hopeless || calm < SETTLED_WINDOWS ? null : { scale, blades: BLADES[thin]!, shadows, finish, slow }; },
    gpu(ms) { if (!(ms > 0) || ms > 1000) return; answers.push(ms); if (answers.length > 15) answers.shift(); },
    dense(v) { more = v; },
    hold(on) { if (held === on) return; held = on; if (on) { scale = 1; whole = least = 0; sharp = false; } changed(); },
    fight(on) { fighting = on; if (on) fought = true; },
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
      const fierce = fought; fought = fighting;
      const load = card();
      // The card is about to say whether it is its fault: a guess can wait for that.
      if (light && load === Infinity && answers.length > 0 && calm <= PATIENT_WINDOWS && fps < SLOW_FPS && fps > HOPELESS_FPS) return false;
      const waits = load < IDLE_CARD_MS && fps < SLOW_FPS;
      if (waits) {
        // It waits for the processor, the browser or a limit somebody has set. Shadows are asked of the processor, too, but only somebody who is slow for long gives them up.
        stuck = fps < HOPELESS_FPS ? stuck + 1 : 0;
        // Held to thirty by the browser or a battery, and with little only on suspicion: the card says that there is room, so it gets on as if it were fast.
        if (!light || stuck > 0) {
          fast = 0;
          if (stuck < 6 || !shadows) return false;
          stuck = 0; shadows = false; lose(); return changed();
        }
      } else stuck = 0;
      const tooSlow = fps < SLOW_FPS && !waits;
      idle = load < RICH_MS && fps > FAST_FPS && !fierce ? idle + 1 : 0; busy = load !== Infinity && load > POOR_MS ? busy + 1 : 0;
      if (sharp && more > 1.05 && (tooSlow || (load !== Infinity && load > BLUNT_MS))) { sharp = false; sharpen = Math.min(sharpen * 4, 1200); return changed(); }
      if (rich && busy >= 2) { rich = false; return changed(); }
      if (!rich && !hopeless && idle >= RICH_WINDOWS && scale === 1 && thin === 0 && finish && !slow) { rich = true; return changed(); }
      if (tooSlow) quiet = 0;
      if (tooSlow && mows && thin < BLADES.length - 1) {
        if (regrown) { wait = Math.min(Math.max(wait, FAST_WINDOWS) * 3, 200); regrown = false; }
        if (thin === 0 || lush === 0) lush = mean;
        // Three times too slow does not get better blade by blade.
        thin = fps < SLOW_FPS / 3 ? BLADES.length - 1 : thin + 1;
        return changed();
      }
      // All of it mown and nothing gained: the grass was not what it was about, and may grow again.
      if (tooSlow && fps > SLOW_FPS / 3 && mows && lush > 0 && mean > lush * 0.95) { mows = false; thin = 0; lush = 0; return changed(); }
      if (tooSlow) lush = 0;
      // The smallest picture there is and nothing gained: it is not for the pixels that it is slow, and it gets back what went on the way. This is
      // asked at the end and not before. A screen shows a picture at its next turn, so one that takes 30 ms and one that takes 17 are both there
      // after 33: half of the way down looked like no gain at all, and machines stayed at thirty pictures a second that could have had sixty.
      // Where the card says how long it takes, it is asked itself: 30 ms and 18 are one and the same on such a screen.
      // Whoever began near the end, because that is where he was the last time, has not gone far enough to tell.
      if (tooSlow && !fierce && helps && whole > 0 && wholeSize >= WORTH_ASKING && scale <= MIN_SCALE) {
        const at = says(); if (answers.length > 0 && at === Infinity && wholeCard !== Infinity && calm <= PATIENT_WINDOWS && fps > SLOW_FPS / 3) return false;
        // What it would say to the full one, going by the two it has seen.
        const full = at + ((wholeCard - at) * (1 - MIN_SCALE ** 2)) / (wholeSize ** 2 - MIN_SCALE ** 2);
        if (at !== Infinity && wholeCard !== Infinity ? at > full * 0.9 : mean > whole * 0.95) { helps = false; least = mean; slowed = 0; scale = 1; if (shed) finish = true; return changed(); }
      }
      // The full picture is slower after all: what it was compared with came from another place.
      if (!helps && least > 0) {
        const worse = !held && mean > least * 1.1; least = 0;
        if (worse) { helps = true; whole = mean; wholeCard = says(); wholeSize = 1; scale = MIN_SCALE; if (shed) finish = false; return changed(); }
        whole = 0; shed = false;
      }
      if (!helps && !held && tooSlow && !fierce && ++slowed >= ask) { helps = true; ask = Math.min(ask * 3, ASK_MOST); whole = mean; wholeCard = says(); wholeSize = 1; shed = false; scale = MIN_SCALE; return changed(); }
      // Nobody loses a fight for want of it.
      if (tooSlow && finish && (scale < 0.75 || held || fps < SLOW_FPS / 3)) { finish = false; shed = whole > 0; lose(); return changed(); }
      if (tooSlow && helps && !held && scale > MIN_SCALE) {
        // A window more, if need be, and the card has said what this picture costs: that is worth it, unless every second counts.
        if (whole === 0 && answers.length > 0 && says() === Infinity && calm <= PATIENT_WINDOWS && fps > SLOW_FPS / 3) return false;
        if (whole === 0) { whole = mean; wholeCard = says(); wholeSize = scale; }
        // It is a weak one, then.
        if (light) climb = Math.max(climb, FAST_WINDOWS);
        if (climbed) { climb = Math.min(Math.max(climb, FAST_WINDOWS) * (light ? 4 : 3), 200); climbed = false; }
        // Three times too slow does not get better in steps of fifteen percent.
        scale = Math.max(MIN_SCALE, scale * (fps < SLOW_FPS / 3 ? STEP ** 3 : STEP));
        return changed();
      }
      if (fps < HOPELESS_FPS && shadows) {
        shadows = false; slow = true; lose();
        // A new balance between processor and card: a smaller picture may be worth another try.
        helps = true; whole = least = 0; shed = false;
        return changed();
      }
      const well = (fps > FAST_FPS || waits) && !fierce;
      fast = well ? fast + 1 : 0; quiet = well ? quiet + 1 : 0;
      if (light && quiet < CALM_WINDOWS) return false;
      // Not if the card has said already that it could not.
      if (fast >= climb && scale < 1 && (load === Infinity || load < BLUNT_MS * STEP ** 2)) { scale = Math.min(1, scale / STEP); whole = 0; shed = false; climbed = true; return changed(); }
      // The picture is whole again and there is still room: the grass comes back, one step at a time.
      if (fast >= wait && scale === 1 && thin > 0) { thin--; lush = 0; regrown = true; return changed(); }
      // And so does what was given up while something else held the machine up. First the finish, which costs no new shaders.
      // Shadows and the far land are asked of the processor, too: whoever waits for that, or may be, gets no more of them.
      if (!hopeless && fast >= regain && scale === 1 && thin === 0 && !(finish && (shadows || waits))) { regained = true; if (!finish) finish = true; else { shadows = true; slow = false; } return changed(); }
      if (!hopeless && !sharp && !held && more > 1.05 && scale === 1 && thin === 0 && finish && shadows && !slow && (load === Infinity ? fast >= sharpen : fast >= FAST_WINDOWS && load * more < SHARP_MS)) { sharp = true; return changed(); }
      return false;
    },
    reset() { quiet = 0; thin = hopeless ? BLADES.length - 1 : 0; lush = 0; mows = true; wait = FAST_WINDOWS; regrown = false; scale = hopeless ? MIN_SCALE : 1; whole = least = slowed = 0; ask = ASK_WINDOWS; shed = false; climb = FAST_WINDOWS; climbed = false; sharp = false; sharpen = REGAIN_WINDOWS; helps = true; finish = !hopeless; shadows = !hopeless; slow = hopeless; regain = REGAIN_WINDOWS; stuck = 0; changed(); },
  };
}
