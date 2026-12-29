import type { SoundDef } from '../bank.ts';
import * as P from './place.recipes.ts';
import * as W from './war.recipes.ts';

/**
 * What is only heard in the second world. All of it `late`: the old one neither makes nor keeps a second of it. Like abbeyBank.ts in a
 * file without a word about when it is played, because the helper that makes the sounds reads this one.
 */
const def = (make: SoundDef['make'], len: number, peak: number, prio: number, o: Partial<SoundDef> = {}): SoundDef => ({ make, len, peak, prio, takes: 1, late: true, ...o });
/** One voice out there, now and then. */
const call = (make: SoundDef['make'], len: number, peak: number, takes: number, reach = 26): SoundDef => ({ make, len, peak, prio: 0, takes, reach, bus: 'ambience', late: true });
/** What goes on, in pieces: each fades in over the one before it. */
const run = (make: SoundDef['make'], len: number, peak: number, takes: number): SoundDef => ({ make, len, peak, prio: 1, takes, bus: 'ambience', late: true });

export const FRONT_BANK = {
  // Horns
  war_horn: def(W.warHorn, 3.7, -12.5, 5, { takes: 2 }), horn_answer: def(W.hornAnswer, 4.4, -14, 5), their_horn: def(W.theirHorn, 3.2, -13, 5, { takes: 2 }),
  // A place
  village_bell: def(W.villageBell, 2.3, -14, 4, { takes: 4 }), banner_up: def(W.bannerUp, 2.7, -14, 5), banner_down: def(W.bannerDown, 2.4, -12, 5), place_taken: def(W.placeTaken, 4, -12, 5), place_lost: def(W.placeLost, 4.4, -13, 5), camp_down: def(W.campDown, 1.3, -14, 4, { takes: 2 }),
  // They are coming
  war_drum: def(W.warDrum, 1.1, -12.5, 4, { takes: 3 }), war_rattle: def(W.warRattle, 0.36, -17, 3, { takes: 3 }), war_shout: def(W.warShout, 1.7, -13.5, 4, { takes: 2 }), march: run(W.march, W.MARCH_S, -20, 3),
  // On the road
  wagon_roll: run(W.wagonRoll, W.TURN_S * 2, -23, 3), ox_low: def(W.oxLow, 1.9, -20, 1, { takes: 3, bus: 'ambience' }), driver_call: def(W.driverCall, 1.15, -21, 1, { takes: 4, bus: 'ambience' }), wagon_break: def(W.wagonBreak, 1.9, -12, 5), thieves_off: def(W.thievesOff, 2.7, -17, 4),
  // Hands
  mallet: call(P.mallet, 0.2, -21, 5), saw: call(P.saw, 1.9, -25, 3), plank: call(P.plank, 0.4, -21, 3),
  // A gate of theirs, the hole we came by, and what gives way
  gate_drum: def(P.gateDrum, 1.5, -14.5, 3, { takes: 4, bus: 'ambience' }), gate_song: run(P.gateSong, P.PIECE_S, -21, 2), gate_up: def(P.gateUp, 3.4, -12.5, 5), drum_burst: def(P.drumBurst, 1.4, -11.5, 5, { takes: 2 }), gate_down: def(P.gateDown, 2.9, -12, 5), portal_air: run(P.portalAir, P.PIECE_S, -26, 2), portal_glass: call(P.portalGlass, 1.4, -31, 4), gate_breaks: def(P.gateBreaks, 4.4, -11.5, 5),
  // Who lives there, and the land itself
  dog_far: call(P.dogFar, 1.7, -20, 5), children: call(P.children, 2, -21.5, 4), talk: call(P.talk, 3, -22, 4), flag: call(P.flag, 1.1, -24, 4), goat_bell: call(P.goatBell, 1.9, -23.5, 3), forge_far: call(P.forgeFar, 2.6, -21, 3),
  ground_breath: call(P.groundBreath, 5.4, -22, 2), great_creak: call(P.greatCreak, 3.7, -23, 3), pass_moan: run(P.passMoan, P.PIECE_S, -26, 2),
} as const satisfies Record<string, SoundDef>;
export type FrontSound = keyof typeof FRONT_BANK;
export const FRONT_SOUNDS = Object.keys(FRONT_BANK) as FrontSound[];
