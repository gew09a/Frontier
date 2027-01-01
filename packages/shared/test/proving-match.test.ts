import { describe, expect, it } from 'vitest';
import { GROUNDS, ROOM_FOR } from '../src/proving/grounds.ts';
import { COUNTDOWN_MS, PAUSE_MS, createMatch, gateOf, isLive, standing, stepMatch, type Match, type MatchEvent } from '../src/proving/match.ts';
import { MODES, modeOf, type ModeId } from '../src/proving/modes.ts';

const play = (m: Match, now: number, ...evs: MatchEvent[]): Match => evs.reduce((s, e) => stepMatch(s, e, now), m);
const tick: MatchEvent = { t: 'tick' }, down = (id: number): MatchEvent => ({ t: 'down', id });
/** So many on each side: 1, 2, … against 101, 102, … */
const filled = (mode: ModeId, n: number): Match => Array.from({ length: n }, (_, i) => i).reduce((m, i) => play(m, 0, { t: 'join', id: 1 + i, side: 0 }, { t: 'join', id: 101 + i, side: 1 }), createMatch(mode, 0));
const fighting = (mode: ModeId, n: number): Match => play(play(filled(mode, n), 0, { t: 'start' }), COUNTDOWN_MS, tick);
/** From the end of a round into the next. */
const next = (m: Match): Match => { const a = play(m, m.until, tick); return play(a, a.until, tick); };

describe('the modes', () => {
  it('have room on their ground, and names of their own', () => {
    expect(new Set(MODES.map((m) => m.id)).size).toBe(MODES.length);
    for (const m of MODES) { expect(GROUNDS[m.ground]).toBeDefined(); expect(ROOM_FOR[m.ground]).toBeGreaterThanOrEqual(m.people); }
    expect(MODES.filter((m) => m.ground === 'pit').map((m) => m.people)).toEqual([1, 3, 5]);
    expect(MODES.filter((m) => m.against === 'boss').map((m) => m.people)).toEqual([3, 5, 10, 25]);
  });
});

describe('a match', () => {
  it('waits for both sides, counts down five seconds, and only then is live', () => {
    const one = play(createMatch('pit_1', 0), 0, { t: 'join', id: 1, side: 0 }, { t: 'start' }, tick);
    expect(one.phase).toBe('waiting');
    const m = play(one, 1000, { t: 'join', id: 101, side: 1 }, { t: 'start' });
    expect(m).toMatchObject({ phase: 'countdown', until: 6000 }); expect(isLive(m)).toBe(false);
    expect(play(m, 5999, tick).phase).toBe('countdown'); expect(isLive(play(m, 6000, tick))).toBe(true);
  });
  it('takes nobody twice and nobody too many', () => {
    const m = play(filled('pit_1', 1), 0, { t: 'join', id: 1, side: 0 }, { t: 'join', id: 1, side: 1 }, { t: 'join', id: 2, side: 0 });
    expect(m.fighters.map((f) => f.id)).toEqual([1, 101]);
  });
  it('is the best of three: two rounds are enough, one is not', () => {
    const a = play(fighting('pit_1', 1), 9000, down(101), tick);
    expect(a).toMatchObject({ phase: 'pause', won: [1, 0], until: 9000 + PAUSE_MS, rounds: [{ winner: 0, why: 'fell', ms: 4000 }] });
    const b = next(a);
    expect(b).toMatchObject({ phase: 'fighting', round: 2 }); expect(standing(b, 1)).toBe(1);
    expect(play(b, b.since + 1, down(101), tick)).toMatchObject({ phase: 'over', won: [2, 0], result: { winner: 0, why: 'fell' } });
    const c = next(play(b, b.since + 1, down(1), tick));
    expect(c).toMatchObject({ round: 3, won: [1, 1] });
    expect(play(c, c.since + 1, down(1), tick)).toMatchObject({ phase: 'over', won: [1, 2], result: { winner: 1 } });
  });
  it('goes on until the last of a side is down', () => {
    const m = play(fighting('pit_3', 3), 9000, down(1), down(2), tick);
    expect(m.phase).toBe('fighting'); expect(play(m, 9001, down(3), tick).won).toEqual([0, 1]);
  });
  it('is nobody\'s when both fall in the same tick, in whichever order that is told', () => {
    for (const order of [[1, 101], [101, 1]]) expect(play(fighting('pit_1', 1), 9000, ...order.map(down), tick).rounds).toEqual([{ winner: 'draw', why: 'fell', ms: 4000 }]);
  });
  it('is a draw when time is up, and three of those are a draw as a whole', () => {
    let m = fighting('pit_1', 1);
    expect(m.until - m.since).toBe(modeOf('pit_1').longestMs);
    for (let i = 0; i < 3; i++) { expect(m).toMatchObject({ phase: 'fighting', round: i + 1 }); m = play(m, m.until, tick); if (i < 2) m = next(m); }
    expect(m).toMatchObject({ phase: 'over', result: { winner: 'draw', why: 'time' } });
  });
  it('after a draw one round won is enough only when nobody can catch up', () => {
    let m = next(play(fighting('pit_1', 1), 9000, down(1), down(101), tick));
    m = play(m, m.since + 1, down(101), tick);
    expect(m).toMatchObject({ phase: 'pause', won: [1, 0] });
    m = next(m); expect(play(m, m.since + 1, down(1), tick)).toMatchObject({ phase: 'over', won: [1, 1], result: { winner: 'draw' } });
  });
  it('goes on one fewer when somebody leaves, and is won when nobody is left over there', () => {
    const m = play(fighting('pit_3', 3), 9000, { t: 'leave', id: 101 }, tick);
    expect(m.phase).toBe('fighting');
    expect(play(m, 9001, down(102), { t: 'leave', id: 103 }, tick).won).toEqual([1, 0]);
    expect(play(m, 9001, { t: 'leave', id: 102 }, { t: 'leave', id: 103 })).toMatchObject({ phase: 'over', result: { winner: 0, why: 'left' } });
  });
  it('goes back to waiting when somebody leaves before anything was fought', () => {
    const m = play(filled('pit_1', 1), 0, { t: 'start' }, { t: 'leave', id: 101 });
    expect(m).toMatchObject({ phase: 'waiting', until: Infinity, result: null });
    expect(play(m, 1, { t: 'leave', id: 1 }).fighters).toEqual([]);
  });
  it('lets whoever comes late stand up in the next round, and enemies come at any time', () => {
    const m = play(fighting('pit_3', 2), 9000, { t: 'join', id: 3, side: 0 });
    expect(standing(m, 0)).toBe(2); expect(standing(next(play(m, 9001, down(101), down(102), tick)), 0)).toBe(3);
    const f = play(fighting('alone', 1), 9000, { t: 'join', id: 102, side: 1 }, down(101), tick);
    expect(f.phase).toBe('fighting'); expect(play(f, 9001, down(102), tick)).toMatchObject({ phase: 'over', result: { winner: 0 } });
  });
  it('starts again with the same people at any time', () => {
    const m = play(fighting('pit_1', 1), 9000, down(1), tick, { t: 'again' });
    expect(m).toMatchObject({ phase: 'countdown', round: 1, won: [0, 0], rounds: [] }); expect(standing(m, 0)).toBe(1);
  });
  it('changes gates from round to round, in the pit only', () => {
    const at = (mode: ModeId, round: number): number => gateOf({ ...createMatch(mode, 0), round }, 0);
    expect([1, 2, 3].map((r) => at('pit_3', r))).toEqual([0, 1, 0]); expect(at('boss_5', 2)).toBe(0);
  });
  it('never changes what it was given', () => {
    const freeze = (m: Match): Match => { Object.freeze(m.fighters); m.fighters.forEach((f) => Object.freeze(f)); return Object.freeze(m); };
    const m = freeze(fighting('pit_1', 1)), was = JSON.stringify(m);
    for (const e of [down(1), tick, { t: 'leave', id: 1 }, { t: 'again' }, { t: 'start' }] as MatchEvent[]) stepMatch(m, e, 9000);
    expect(JSON.stringify(m)).toBe(was);
  });
});
