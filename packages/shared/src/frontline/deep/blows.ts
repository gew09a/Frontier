import type { EnemyDef } from '../../data/enemies.ts';
import type { AuraDef } from '../../data/types.ts';
import type { AbilityDraft } from '../../realm/draft.ts';

/**
 * How skill beats power. Somebody far stronger than I am does not trade blows with me: he goes for the end of it. Every few seconds he winds up for one that takes
 * about half of me, drawn on the ground like every other, and whoever steps out of it has him off balance for a moment: he strikes nobody then, and is hurt
 * more. So a gap is made up for by not being where the blow lands, again and again, for as long as the fight takes. Between equals nobody does it, so an
 * even fight is what it was. Whoever has a drawn blow of his own (axemen, brutes, officers) keeps to that one, and loses his balance over it all the same.
 */
export const BLOWS = {
  /** From so much more power on, as a strength (10 of power is one). */ from: 2,
  /** What it is worth there, and from how much on it is worth all of it: a little above me is not the same as far above me. */ least: 0.55, full: 6,
  /** After one that has struck nobody. */ open: 'front_off_balance',
} as const;
/** Off balance for so long, ms: a moment where he is a little above me, long enough for two blows of mine where he is far above. */
export const openFor = (between: number): number => 1000 + 1200 * Math.max(0, Math.min(1, (between - BLOWS.from) / (BLOWS.full - BLOWS.from)));
/** What a heavy blow is worth by what lies between the two, as strengths. */
export const blowWorth = (between: number): number => BLOWS.least + (1 - BLOWS.least) * Math.max(0, Math.min(1, (between - BLOWS.from) / (BLOWS.full - BLOWS.from)));
const base = { gcd: true, cost: 0, projectileSpeed: 0, impactDelayMs: 0, interruptible: false } as const;
const first = { minRange: 0, weight: 100 } as const;
export const DEEP_ABILITIES: Readonly<Record<string, AbilityDraft>> = {
  /** Whoever fights hand to hand: out of the half before him, to his side or away. */
  d_heavy: { ...base, like: 'e_heavy_blow', name: 'Heavy Blow', school: 'physical', target: 'none', area: { k: 'frontCone', r: 5.4, angle: 2.2, maxTargets: 8 }, range: 3.6, castMs: 1400, cooldownMs: 3600, effects: [{ t: 'damage', base: 14, coeff: 1.85 }], fx: { cast: 'swing', tier: 'large' }, telegraph: { shape: { k: 'cone', r: 5.4, angle: 2.2 }, at: 'self' }, ai: { ...first, maxRange: 3.4 } },
  /** Whoever shoots: a step aside. */
  d_aimed: { ...base, like: 'e_volley_fire', name: 'Aimed Shot', school: 'physical', target: 'none', area: { k: 'line', r: 28, width: 2.2, maxTargets: 8 }, range: 26, castMs: 1400, cooldownMs: 3800, effects: [{ t: 'damage', base: 12, coeff: 2 }], fx: { cast: 'shoot', tier: 'large' }, telegraph: { shape: { k: 'line', len: 28, width: 2.2 }, at: 'self' }, ai: { ...first, maxRange: 26 } },
  /** Whoever sings: out of the circle. */
  d_burst: { ...base, like: 'e_eruption', name: 'Fire Burst', school: 'fire', target: 'none', area: { k: 'aroundTarget', r: 3.2, maxTargets: 8 }, range: 26, castMs: 1500, cooldownMs: 4000, effects: [{ t: 'damage', base: 12, coeff: 1.95 }], fx: { cast: 'slam', tier: 'large' }, telegraph: { shape: { k: 'circle', r: 3.2 }, at: 'target' }, ai: { ...first, maxRange: 26 } },
  /** Whatever goes on four legs: away from where it comes down. */
  d_leap: { ...base, like: 'e_heavy_blow', name: 'Leap', school: 'physical', target: 'none', area: { k: 'aroundTarget', r: 2.6, maxTargets: 8 }, range: 9, castMs: 1200, cooldownMs: 3600, effects: [{ t: 'dash', dir: 'forward', distance: 8, seconds: 0.34, hop: 2.6 }, { t: 'damage', base: 11, coeff: 1.7 }], fx: { cast: 'dash', tier: 'large' }, telegraph: { shape: { k: 'circle', r: 2.6 }, at: 'target' }, ai: { ...first, maxRange: 8 } },
};
/** On whoever runs for help: the page hangs its sign on it. */
export const RUNS_AURA = 'front_runs';
export const DEEP_AURAS: readonly AuraDef[] = [
  { id: RUNS_AURA, name: 'Running for Help', desc: 'Runs to the next post to raise the alarm. Catch up with him or kill him to stop him.', school: 'physical', harmful: false, durationMs: 0, maxStacks: 1 },
  { id: BLOWS.open, name: 'Off Balance', desc: 'Missed a heavy attack. Stunned, and takes 30% more damage.', school: 'physical', harmful: true, durationMs: 2200, maxStacks: 1, stun: true, damageTakenMult: 1.3 },
];
/** Which one he has, by how he fights: null, he has something of the kind already, or is too great for it. `legs`: it goes on four. */
export function blowOf(def: Pick<EnemyDef, 'rank' | 'preferredRange' | 'still' | 'small' | 'auto'>, drawn: boolean, legs: boolean): string | null {
  if (drawn || def.rank !== 'normal' || def.still || def.small) return null;
  return def.preferredRange > 6 ? (def.auto.school === 'physical' ? 'd_aimed' : 'd_burst') : legs ? 'd_leap' : 'd_heavy';
}
