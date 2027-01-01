import { ABILITIES, AURAS, ENEMIES, type ProvingState } from '@frontier/shared';
import { GROUPS, bossOf, modeOf, type Blow, type Report, type Side } from '@frontier/shared/proving';
import { blowName } from '../logic/blows.ts';

export const SIDE_NAMES: readonly [string, string] = ['West', 'East'];
export const clock = (ms: number): string => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
export const tenths = (ms: number): string => `${(ms / 1000).toFixed(1)} s`;
/** What a deed or a blow is called. Damage over time goes by the name of what is on him; a strike of the weapon has no name of its own. */
export const deedName = (abil: string): string => (abil === '' ? 'Weapon' : ABILITIES[abil]?.name ?? AURAS[abil]?.name ?? blowName(abil, null) ?? abil.replaceAll('_', ' '));

/** On the field there is one side only, and what it fights. */
export const isField = (s: ProvingState): boolean => modeOf(s.mode).ground === 'field';
/** What is being fought there, in a few words. */
export function fieldWords(s: ProvingState): string {
  const m = modeOf(s.mode);
  return m.against === 'boss' ? `${bossOf(s.foes.boss).name}, ${m.people} people` : s.foes.group === 'any' ? `${s.foes.count > 1 ? `${s.foes.count} x ` : ''}${ENEMIES[s.foes.kind].name}` : GROUPS.find((g) => g.id === s.foes.group)!.name;
}

/** How it came out, for whoever reads it: on a side, or only watching. */
export function roundWords(s: ProvingState, mine: Side | null): { head: string; tone: 'good' | 'bad' | '' } {
  const end = s.phase === 'over' ? s.result : s.rounds.at(-1);
  if (!end) return { head: '', tone: '' };
  if (isField(s)) {
    if (end.winner === 0) return { head: mine === null ? 'They win' : 'You win', tone: 'good' };
    return { head: end.why === 'time' ? 'Time is up' : mine === null ? 'They lose' : 'You lose', tone: 'bad' };
  }
  const whole = s.phase === 'over' ? 'match' : 'round';
  if (end.winner === 'draw') return { head: end.why === 'time' ? 'Time is up. Nobody wins' : 'Nobody wins', tone: '' };
  if (mine === null) return { head: `${SIDE_NAMES[end.winner]} wins the ${whole}`, tone: '' };
  return end.winner === mine ? { head: `You win the ${whole}`, tone: 'good' } : { head: `You lose the ${whole}`, tone: 'bad' };
}

/** What he was hit by, added up over everybody who used it. The most first. */
export function blowsOf(r: Report): { abil: string; from: readonly number[]; amount: number; hits: number; largest: number }[] {
  const by = new Map<string, Blow[]>();
  for (const b of r.blows) { const l = by.get(b.abil); if (l) l.push(b); else by.set(b.abil, [b]); }
  return [...by].map(([abil, l]) => ({ abil, from: l.map((b) => b.from), amount: l.reduce((s, b) => s + b.amount, 0), hits: l.reduce((s, b) => s + b.hits, 0), largest: Math.max(...l.map((b) => b.largest)) })).sort((a, b) => b.amount - a.amount);
}
