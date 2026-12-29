import type { AbilityDef, PlayerAbilityDef } from '../../data/types.ts';
import type { ThingDef, ThingId } from '../../vale/things.ts';
import { SHOT } from '../../data/abilities/kit.ts';

/**
 * The one spell nobody can speak alone: it breaks a gate, or whatever they have hung in the air instead of one. Two begin it, each
 * further voice makes it faster, up to five. Nobody has to know anything for it: one stands in the circle and speaks.
 */
export const CHORUS = {
  least: 2, most: 5,
  /** Seconds from nothing to broken, by how many are speaking. */
  takes: [Infinity, Infinity, 28, 20, 15, 12] as readonly number[],
  /** Left alone, what has been spoken fades in this time. */ fadeS: 14,
  /** Somebody who has lost this share of his health since he joined loses the thread. */ loses: 0.35,
  /** A word from each of them so often. */ beatMs: 950, flightMs: 320,
  /** One stands within this of its middle. */ reach: 4.5,
} as const;

/** How far it is, 0 to 1, after so many have spoken for so long. */
export function speak(progress: number, voices: number, ms: number): number {
  const step = voices >= CHORUS.least ? ms / 1000 / CHORUS.takes[Math.min(CHORUS.most, voices)]! : -ms / 1000 / CHORUS.fadeS;
  return Math.max(0, Math.min(1, progress + step));
}
/** What the bar over somebody's keys shows: how far it is, and when it is done if nobody comes or goes. One voice alone: it stands. */
export function barOf(progress: number, voices: number, now: number): { start: number; end: number } {
  const all = voices >= CHORUS.least ? CHORUS.takes[Math.min(CHORUS.most, voices)]! * 1000 : 3_600_000;
  return { start: now - progress * all, end: now + (1 - progress) * all };
}
export const voicesText = (n: number): string => (n === 0 ? 'Begin the word' : n < CHORUS.most ? `Join in: ${n} ${n === 1 ? 'speaks' : 'speak'} already` : 'Join in: there are voices enough');

const thing = (id: string, name: string, verb: string, doing: string, ms: number, more: Partial<ThingDef> = {}): ThingDef => ({ id: id as string as ThingId, name, verb, doing, ms, backMs: 0, ...more });
export const CHORUS_THINGS: Readonly<Record<string, ThingDef>> = {
  speaking_circle: thing('speaking_circle', 'Speaking Circle', 'Begin the word', 'Speaking the word', 600_000, { steady: true }),
  /** What they hang in a gateway: for whoever has nothing else to break. */
  hung_ward: thing('hung_ward', 'Hung Ward', '', '', 0),
};

/** On nobody's keys: what is seen and heard of it. One word from one mouth, and the last one, from all of them. */
const seen = (id: string, name: string, more: Partial<PlayerAbilityDef>): PlayerAbilityDef => ({ ...SHOT, id, name, desc: '', classId: 'mage', anyone: true, slot: 9, levelReq: 1, range: 60, school: 'arcane', effects: [], fx: { cast: 'throw' as AbilityDef['fx']['cast'], tier: 'small' }, ...more });
export const CHORUS_ABILITIES: readonly PlayerAbilityDef[] = [
  seen('chorus_word', 'A Word', { projectileSpeed: 40 }),
  seen('chorus_last', 'The Last Word', { projectileSpeed: 0, fx: { cast: 'throw', tier: 'large' } }),
  // A drum of a war gate has had enough (incidents/).
  seen('drum_burst', 'The Drum Bursts', { school: 'physical', projectileSpeed: 0, fx: { cast: 'throw', tier: 'large' } }),
];
