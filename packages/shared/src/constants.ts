/** Server simulation rate. Everything authoritative advances on this clock. */
export const TICK_RATE = 20;
export const TICK_MS = 1000 / TICK_RATE;

/** Movement is simulated in fixed 60 Hz commands on both sides so replay is exact. */
export const INPUT_RATE = 60;
export const INPUT_DT = 1 / INPUT_RATE;
export const COMMANDS_PER_TICK = INPUT_RATE / TICK_RATE;
/** Commands a client may bank (network jitter) before the server starts dropping them. */
export const MAX_BANKED_COMMANDS = 18;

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

export const GRAVITY = 22;
export const JUMP_SPEED = 7.4;
export const GROUND_ACCEL = 85;
export const GROUND_DECEL = 95;
export const AIR_ACCEL = 24;

export const OUT_OF_COMBAT_MS = 5000;
export const CORPSE_MS = 25_000;
export const RESPAWN_PROTECTION_MS = 3000;
/** Whoever comes into the world out in the wild is left alone until they move, or this long: their country is still loading. */
export const ARRIVAL_PROTECTION_MS = 30_000;

export const MAX_LEVEL = 50;

/** Interest radius: entities beyond this are not sent. Leave > enter so edges do not flicker. */
export const AOI_ENTER = 62;
export const AOI_LEAVE = 70;
