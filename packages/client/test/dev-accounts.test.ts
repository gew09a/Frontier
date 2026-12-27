import { expect, it } from 'vitest';
import { lastOf, pagesOf, played, rangeOf, since, stateOf } from '../src/ui/logic/accounts.ts';

const DAY = 86_400;
it('says how long ago in the largest word that fits', () => {
  expect([-5, 60, 150, 3600, 3 * 3600, 3 * DAY, 90 * DAY, 800 * DAY].map(since)).toEqual(['just now', 'just now', '2 minutes ago', '1 hour ago', '3 hours ago', '3 days ago', '3 months ago', '2 years ago']);
});
it('says how long somebody has played, and nothing where nothing was counted', () => {
  expect([0, 30, 600, 3900, 360_000].map(played)).toEqual(['–', 'under a minute', '10 min', '1 h 05 min', '100 h 00 min']);
});
it('says when somebody was last here', () => {
  const now = Date.UTC(2026, 11, 27, 12);
  expect(lastOf({ here: 4, last: now - 1000 }, now).main).toBe('Online now');
  expect(lastOf({ here: null, last: null }, now)).toEqual({ main: 'Never', under: 'never came in' });
  expect(lastOf({ here: null, last: now - 3 * DAY * 1000 }, now)).toEqual({ main: '3 days ago', under: '24 Dec 2026' });
  expect(lastOf({ here: null, last: now - 7200_000 }, now)).toEqual({ main: '2 hours ago', under: '' });
});
it('tells the deleted and those who never came in from the others', () => {
  const c = { name: 'Isolde', classId: 'mage', level: 12, at: 'Larkwell, Briarvale', gone: false, fresh: false, on: false } as const;
  expect(stateOf(c)).toBe('level 12 · Larkwell, Briarvale');
  expect(stateOf({ ...c, gone: true })).toBe('level 12 · deleted');
  expect(stateOf({ ...c, level: 1, at: null, fresh: true })).toBe('never entered the world');
});
it('counts pages', () => {
  expect([0, 1, 100, 101].map(pagesOf)).toEqual([1, 1, 1, 2]);
  expect(rangeOf(1, { hits: 101, rows: [{}] as never })).toBe('101 to 101 of 101');
  expect(rangeOf(0, { hits: 0, rows: [] })).toBe('');
});
