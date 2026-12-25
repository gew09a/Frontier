import { valeWork } from '@frontier/shared';
import type { PlayerEntity } from '../../../sim/entities.ts';
import { crewOf, next, type Piece } from '../pieces.ts';

/**
 * Ambrose has said it: "If it starts to sound like a kettle, stand still, and tell them something nice." On the long way
 * from his hives to the orchard it does. Whoever has listened knows what to do; whoever has not, reads it once more.
 */
const STILL_MPS = 0.5, /** So long one stands before it helps, and for every word after that. */ WORD_MS = 2600, /** And so long they put up with it. */ TEMPER_MS = 22_000;
const NICE: readonly string[] = ['"Very good bees," you say.', '"You\'ll like Harold. He\'s quiet."', '"That\'s a lovely hum."'];
/** With the basket in both hands: Ambrose has filled it, and Dilys does not have it yet. */
const carries = (p: PlayerEntity): boolean => p.tales.active.some((t) => t.id === 'tale:bees' && (t.parts[0] ?? 0) >= 1);

export const KETTLE: Piece = {
  id: 'piece:kettle', title: 'Like a Kettle', at: { x: -84, z: 186 }, r: 38, everyMs: 11 * 60_000, atOnce: true,
  meant: (p) => carries(p) && !p.self.combat,
  begin(_zone, run) { run.text = 'The basket has begun to hum'; run.of = NICE.length; /* It is wherever I am: no arrow back to the middle of it. */ run.aim = null; },
  tick(zone, run) {
    const age = zone.now - run.stepAt, all = crewOf(zone, run);
    if (all.length === 0) return zone.now - run.began > TEMPER_MS ? 'bad' : null;
    if (run.step === 0) { if (age > 1800) next(zone, run, 'It sounds like a kettle. Stand still'); return null; }
    if (zone.now - run.began > TEMPER_MS) return 'bad';
    // In a fight nobody talks to bees, and they know it.
    const still = all.some((p) => p.spd < STILL_MPS && !p.self.combat);
    if (!still) { run.stepAt = zone.now; return null; }
    if (age < WORD_MS) return null;
    if (run.done === NICE.length) return 'good';
    next(zone, run, NICE[run.done]); run.done++;
    return null;
  },
  end: { good: 'It has gone off the boil. They are listening, in case there is more.', bad: 'One of them has told you what it thinks, in your left ear. Now they are quiet.' },
  pay: (_p, how) => ({ xp: Math.round((valeWork(3) * (how === 'good' ? 0.3 : 0.1)) / 5) * 5, coins: 0 }),
};
