import { FEEDBACK_MAX } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import { ApiError } from '../src/game/account/api.ts';
import { UNREACHABLE, whyNotSent } from '../src/game/account/text.ts';
import { createMinute, draftOf, roomLeft } from '../src/ui/logic/feedback.ts';
import { UI_KEYS } from '../src/ui/keys.ts';
import { ACTIONS } from '../src/input/bindings.ts';
import { FEEDBACK_KEY } from '../src/ui/windows/feedback.ts';

describe('the last minute of pictures', () => {
  it('says the mean and the longest, of this minute only', () => {
    const m = createMinute();
    expect(m.read(0)).toBeNull();
    let now = 1000;
    m.frame(now); m.frame(now += 300);
    for (let i = 0; i < 100; i++) m.frame(now += 20);
    expect(m.read(now)).toEqual({ mean: 22.8, worst: 300 });
    // A minute later the slow one is forgotten.
    for (let i = 0; i < 3100; i++) m.frame(now += 20);
    expect(m.read(now)).toEqual({ mean: 20, worst: 20 });
    expect(m.read(now + 70_000)).toBeNull();
  });
  it('takes neither another tab nor a computer that slept for a picture', () => {
    const m = createMinute();
    m.frame(1000); m.frame(1016); m.pause(); m.frame(4000); m.frame(4016); m.frame(60_000); m.frame(60_016);
    expect(m.read(60_016)!.worst).toBe(16);
  });
});

describe('the sheet one writes on', () => {
  it('counts down only near the end', () => {
    expect([0, 700, FEEDBACK_MAX - 201].map(roomLeft)).toEqual(['', '', '']);
    expect(roomLeft(FEEDBACK_MAX - 200)).toBe('Room for 200 more'); expect(roomLeft(FEEDBACK_MAX - 1)).toBe('Room for 1 more'); expect(roomLeft(FEEDBACK_MAX)).toBe('No more room');
  });
  it('keeps what one character has begun, and shows it to no other', () => {
    draftOf('Una').text = 'half a sen'; draftOf('Una').along = false;
    expect(draftOf('Una')).toMatchObject({ text: 'half a sen', along: false });
    expect(draftOf('Rowan')).toEqual({ who: 'Rowan', kind: 'broken', text: '', along: true });
    expect(draftOf('Una').text).toBe('');
  });
  it('says in a sentence why it has not arrived', () => {
    expect(whyNotSent(new ApiError('rate_limited', 'Please send this one in 4 minutes.'))).toBe('Please send this one in 4 minutes.');
    expect(whyNotSent(new ApiError('unauthorized', 'Please log in again.'))).toMatch(/log in again, and send it then/);
    for (const e of [new ApiError('unavailable', 'Failed to fetch'), new ApiError('not_found', ''), new TypeError('x is undefined')]) expect(whyNotSent(e)).toBe(UNREACHABLE);
  });
  it('has a key of its own', () => {
    const code = `Key${FEEDBACK_KEY}`;
    expect(UI_KEYS.filter((k) => k.codes.includes(code))).toHaveLength(1);
    expect(Object.values(ACTIONS).flatMap((a) => [...a.keys])).not.toContain(code);
  });
});
