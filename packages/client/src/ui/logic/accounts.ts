import type { AccountFilter, AccountSort, DevAccount, DevAccountCharacter, DevAccounts } from '@frontier/shared';
import { ACCOUNTS_A_PAGE, AT_HOME } from '@frontier/shared';
import { shownLevel } from './levels.ts';

/** What the page "Accounts" of the desk says. Pure. */
export const SORTS: readonly (readonly [AccountSort, string])[] = [['last', 'Last online'], ['created', 'Newest'], ['played', 'Most played'], ['level', AT_HOME ? 'Highest level' : 'Most power']];
export const FILTERS: readonly (readonly [AccountFilter, string])[] = [['all', 'All'], ['now', 'Online now'], ['day', 'Last 24 hours'], ['week', 'Last 7 days'], ['never', 'Never came in']];

const MIN = 60, HOUR = 60 * MIN, DAY = 24 * HOUR;
const some = (n: number, what: string): string => `${n} ${what}${n === 1 ? '' : 's'} ago`;
/** "3 days ago", for as many seconds. The two clocks need not agree: a little ahead is now. */
export const since = (s: number): string => (s < 2 * MIN ? 'just now' : s < HOUR ? some(Math.floor(s / MIN), 'minute') : s < 2 * DAY ? some(Math.floor(s / HOUR), 'hour') : s < 60 * DAY ? some(Math.floor(s / DAY), 'day') : s < 730 * DAY ? some(Math.floor(s / (30 * DAY)), 'month') : some(Math.floor(s / (365 * DAY)), 'year'));
/** "12 h 05 min" */
export const played = (s: number): string => { const m = Math.floor(s / 60); return s <= 0 ? '–' : m < 1 ? 'under a minute' : m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min`; };
export const day = (ms: number): string => new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

export const lastOf = (a: Pick<DevAccount, 'here' | 'last'>, now: number): { main: string; /** The day, for whoever points at it. */ title: string } => (a.here !== null ? { main: 'Online now', title: '' } : a.last === null ? { main: 'Never', title: '' } : { main: since((now - a.last) / 1000), title: day(a.last) });
/** "level 12 · Larkwell, Briarvale" */
export const stateOf = (c: DevAccountCharacter): string => [c.fresh ? 'never entered the world' : `${AT_HOME ? 'level' : 'power'} ${shownLevel(c.level)}`, ...(c.gone ? ['deleted'] : c.at !== null && !c.fresh ? [c.at] : [])].join(' · ');
/** "101 to 200 of 340" */
export const rangeOf = (page: number, list: Pick<DevAccounts, 'hits' | 'rows'>): string => (list.rows.length === 0 ? '' : `${page * ACCOUNTS_A_PAGE + 1} to ${page * ACCOUNTS_A_PAGE + list.rows.length} of ${list.hits}`);
export const pagesOf = (hits: number): number => Math.max(1, Math.ceil(hits / ACCOUNTS_A_PAGE));
