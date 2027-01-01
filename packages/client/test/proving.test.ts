import { describe, expect, it } from 'vitest';
import type { ProvingPerson, ProvingServerMsg, ProvingState } from '@frontier/shared';
import { COUNTDOWN_MS, USUAL_FOES, USUAL_LINE_UP, usualKit, type Report, type Side } from '@frontier/shared/proving';
import { areRivals, heard, mySide, type ProvingView } from '../src/game/proving.ts';
import { blowsOf, clock, deedName, roundWords } from '../src/ui/proving/words.ts';

const person = (id: number, side: Side | null, fights = true): ProvingPerson => ({ id, name: `p${id}`, bot: false, side, kit: usualKit('mage'), in: fights });
const state = (o: Partial<ProvingState> = {}): ProvingState => ({ room: 'mill', host: 1, mode: 'pit_1', phase: 'fighting', since: 0, until: COUNTDOWN_MS, round: 1, won: [0, 0], rounds: [], result: null, shut: false, people: [person(1, 0), person(2, 1), person(3, 0), person(4, 1, false)], fill: true, skill: 'good', lineUp: USUAL_LINE_UP, foes: USUAL_FOES, wave: null, ...o });
const view = (o: Partial<ProvingState> = {}): ProvingView => ({ s: state(o), reports: [] });
const over = { winner: 0, why: 'fell', ms: 20_000 } as const;
const report: ProvingServerMsg = { t: 'provingReport', round: 1, end: over, reports: [], people: [], foes: [] };

describe('what the page knows of a match', () => {
  it('takes for a rival only who fights on the other side, and nobody before or after', () => {
    expect(areRivals(view(), 1, 2)).toBe(true); expect(areRivals(view(), 1, 3)).toBe(false); expect(areRivals(view(), 1, 1)).toBe(false);
    // He only watches, whichever side he will be on.
    expect(areRivals(view(), 1, 4)).toBe(false); expect(mySide(view(), 4)).toBeNull();
    for (const phase of ['countdown', 'pause'] as const) expect(areRivals(view({ phase }), 1, 2)).toBe(true);
    for (const phase of ['waiting', 'over'] as const) expect(areRivals(view({ phase }), 1, 2)).toBe(false);
    expect(areRivals(null, 1, 2)).toBe(false);
  });
  it('keeps the reports of a match until the next one begins', () => {
    let v = heard(null, { t: 'proving', s: state() }); v = heard(v, report);
    expect(v!.reports).toHaveLength(1);
    v = heard(v, { t: 'proving', s: state({ phase: 'countdown', round: 2, rounds: [over] }) }); expect(v!.reports).toHaveLength(1);
    v = heard(v, { t: 'proving', s: state({ phase: 'countdown' }) }); expect(v!.reports).toHaveLength(0);
    expect(heard(null, report)).toBeNull();
  });
});
describe('what the page says about it', () => {
  it('tells each side how it came out', () => {
    const done = state({ phase: 'pause', rounds: [over] });
    expect(roundWords(done, 0)).toEqual({ head: 'You win the round', tone: 'good' }); expect(roundWords(done, 1).tone).toBe('bad'); expect(roundWords(done, null).head).toBe('West wins the round');
    expect(roundWords(state({ phase: 'over', rounds: [over], result: { winner: 'draw', why: 'time' } }), 0).head).toMatch(/^Time is up/);
    expect(roundWords(state(), 0).head).toBe('');
  });
  it('adds up what hit him by what it was', () => {
    const blow = (abil: string, from: number, amount: number) => ({ abil, from, amount, hits: 1, largest: amount });
    const sums = blowsOf({ blows: [blow('firebolt', 1, 30), blow('', 2, 50), blow('firebolt', 2, 40)] } as unknown as Report);
    expect(sums).toEqual([{ abil: 'firebolt', from: [1, 2], amount: 70, hits: 2, largest: 40 }, { abil: '', from: [2], amount: 50, hits: 1, largest: 50 }]);
    expect(deedName('')).toBe('Weapon'); expect(deedName('firebolt')).toBe('Firebolt'); expect(deedName('deep_wound')).toBe('Deep Wound'); expect(clock(61_000)).toBe('1:01'); expect(clock(-5)).toBe('0:00');
  });
});
