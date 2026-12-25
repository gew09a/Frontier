/** Server simulation rate. Everything authoritative advances on this clock. */
export const TICK_RATE = 20;
export const TICK_MS = 1000 / TICK_RATE;

/** Movement is simulated in fixed 60 Hz commands on both sides so replay is exact. */
export const INPUT_RATE = 60;
export const INPUT_DT = 1 / INPUT_RATE;
export const COMMANDS_PER_TICK = INPUT_RATE / TICK_RATE;
/**
 * Commands a client may bank before the server starts dropping them: 430 ms of time that has really passed. A browser that stood
 * still catches up on a quarter of a second in its next frame (client MAX_FRAME_S), and the frames after it come in the same tick.
 */
export const MAX_BANKED_COMMANDS = 26;

/** Remote entities are drawn this far in the past so there are always two snapshots to blend. */
export const INTERP_DELAY_MS = 110;

export const GCD_MS = 1000;
/** Pressing an ability this close to the end of a GCD/cast/cooldown queues it. */
export const SPELL_QUEUE_MS = 400;
/** Moving in the last moments of a cast does not cancel it (slide-casting). */
export const SLIDE_CAST_MS = 200;

export const PLAYER_RADIUS = 0.45;
export const PLAYER_SPEED = 6.6;
export const MELEE_RANGE = 3.2;
/** Slack on range checks: covers latency between what the player saw and what the server has. */
export const RANGE_TOLERANCE = 0.75;

/** What pulls whoever was thrown or leaps by an ability. */
export const GRAVITY = 22;
/**
 * A jump: two metres high, quick on the way up and heavier on the way down, seven tenths of a second in all.
 * That clears a fence, a hedge and most rocks with something to spare, and no palisade.
 */
export const JUMP_SPEED = 11, JUMP_GRAVITY = 29, FALL_GRAVITY = 36;
/** In commands: so long before touching down a jump may be asked for, and so long after running off an edge. */
export const JUMP_EARLY = 8, JUMP_LATE = 6;
/** Things up to this height are stepped onto in passing; in the air one still gets a foot onto what is this much too high. */
export const STEP_UP = 0.45, STEP_AIR = 0.25;
export const GROUND_ACCEL = 85;
export const GROUND_DECEL = 95;
/** In the air one steers nearly as on the ground, and without a key held one flies on. */
export const AIR_ACCEL = 60, AIR_DECEL = 24;

export const OUT_OF_COMBAT_MS = 5000;
export const CORPSE_MS = 25_000;
export const RESPAWN_PROTECTION_MS = 3000;
/** Whoever comes into the world out in the wild is left alone until they move, or this long: their country is still loading. */
export const ARRIVAL_PROTECTION_MS = 30_000;

export const MAX_LEVEL = 50;

/** Interest radius: entities beyond this are not sent. Leave > enter so edges do not flicker. */
export const AOI_ENTER = 62;
export const AOI_LEAVE = 70;
/**
 * Beyond that one is still told where somebody is and what he looks like, now and then, and nothing one could act on: so that
 * nobody appears in the middle of a meadow. A person of this distance is ten pixels high. Things that lie about are seen less far, whoever is as big as a house further.
 */
export const AFAR_M = 150, AFAR_SMALL_M = 105, AFAR_BIG_M = 230;
/** This much further out they are let go of again. */
export const AFAR_SLACK_M = 10;
/** Whoever has to come from somewhere, or to go, without anybody seeing it, does it further off than this from everybody. */
export const OUT_OF_SIGHT_M = AFAR_M + AFAR_SLACK_M + 2;
/** Ticks between two words about somebody that far away; from `AFAR_RARE_M` on it is every second one of those. */
export const AFAR_EVERY_TICKS = 4, AFAR_RARE_M = 105;
