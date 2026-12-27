import type { WireFriend } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import { slashOf } from '../src/game/party/partyState.ts';
import { ACTIONS } from '../src/input/bindings.ts';
import { UI_KEYS } from '../src/ui/keys.ts';
import { ago, inOrder, newAsks, onOf, whatOf } from '../src/ui/logic/friends.ts';
import { FRIENDS_KEY } from '../src/ui/windows/friends.ts';

const friend = (name: string, at: string | null, gone: number | null = null): WireFriend => ({ who: name, name, classId: 'mage', level: 7, at, gone });

describe('the list of friends', () => {
  it('says in plain words how long somebody has been gone', () => {
    expect([null, 0, 119, 120, 3599, 3600, 7300, 86_399, 86_400, 86_400 * 3, 86_400 * 14, 86_400 * 59, 86_400 * 60, 86_400 * 400].map(ago)).toEqual([
      'Not here', 'A moment ago', 'A moment ago', '2 minutes ago', '59 minutes ago', 'An hour ago', '2 hours ago', '23 hours ago', 'A day ago', '3 days ago', '2 weeks ago', '8 weeks ago', '2 months ago', '13 months ago',
    ]);
  });
  it('has those who are here first, then whoever went last', () => {
    const all = [friend('Zoe', null, 50), friend('Una', 'Briarvale'), friend('Bram', null, 9000), friend('Ada', 'Briarvale'), friend('Never', null, null)];
    expect(inOrder(all).map((f) => f.name)).toEqual(['Ada', 'Una', 'Zoe', 'Bram', 'Never']);
    expect(onOf(all)).toBe('Friends, 2 of 5 here'); expect(onOf([])).toBe('Friends');
    expect(whatOf(all[0]!)).toBe('Level 7 mage');
  });
  it('tells of requests once', () => {
    const [a, b, c, d] = ['Ada', 'Bram', 'Cid', 'Dot'].map((n) => friend(n, null)) as [WireFriend, WireFriend, WireFriend, WireFriend];
    expect(newAsks(new Set(), [], 'Y')).toBeNull(); expect(newAsks(new Set(['Ada']), [a], 'Y')).toBeNull();
    expect(newAsks(new Set(['Ada']), [a, b], 'Y')).toBe('Bram would like to be your friend. Press Y to answer.');
    expect(newAsks(new Set(), [a, b, c], 'Y')).toBe('Ada, Bram and Cid would like to be your friends. Press Y to answer.');
    expect(newAsks(new Set(), [a, b, c, d], 'Y')).toBe('4 people would like to be your friends. Press Y to answer.');
  });
  it('has a key of its own', () => {
    const code = `Key${FRIENDS_KEY}`;
    expect(UI_KEYS.filter((k) => k.codes.includes(code))).toHaveLength(1);
    expect(Object.values(ACTIONS).flatMap((a) => [...a.keys])).not.toContain(code);
  });
  it('can be had from the chat as well', () => {
    expect(slashOf('/block Una Mae')).toEqual({ k: 'friend', cmd: { k: 'block', name: 'Una Mae' } }); expect(slashOf('/unblock Una Mae')).toEqual({ k: 'unblock', name: 'Una Mae' }); expect(slashOf('/unblock')).toEqual({ k: 'help' });
    expect(slashOf('/w Una Mae come here')).toEqual({ k: 'whisper', text: 'Una Mae come here' }); expect(slashOf('/r yes')).toEqual({ k: 'reply', text: 'yes' });
    expect(slashOf('/friend Una Mae')).toEqual({ k: 'friend', cmd: { k: 'ask', name: 'Una Mae' } }); expect(slashOf('/block Una')).toEqual({ k: 'friend', cmd: { k: 'block', name: 'Una' } });
    expect(slashOf('/w')).toEqual({ k: 'help' });
  });
});
