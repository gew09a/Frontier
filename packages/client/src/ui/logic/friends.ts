import { powerOf } from '@frontier/shared/frontline';
import { AT_HOME, CLASSES, type WireFriend, type WireKnown } from '@frontier/shared';

const MINUTE = 60, HOUR = 60 * MINUTE, DAY = 24 * HOUR;
const count = (n: number, what: string): string => `${n === 1 ? (what === 'hour' ? 'an' : 'a') : n} ${what}${n === 1 ? '' : 's'} ago`;

/** "2 hours ago". Seconds, or null when nobody knows. */
export function ago(s: number | null): string {
  if (s === null) return 'Not here';
  if (s < 2 * MINUTE) return 'A moment ago';
  if (s < HOUR) return count(Math.floor(s / MINUTE), 'minute');
  const [n, what] = s < DAY ? [s / HOUR, 'hour'] : s < 14 * DAY ? [s / DAY, 'day'] : s < 60 * DAY ? [s / (7 * DAY), 'week'] : [s / (30 * DAY), 'month'];
  const said = count(Math.floor(n as number), what as string);
  return said[0]!.toUpperCase() + said.slice(1);
}

const byName = (a: { name: string }, b: { name: string }): number => a.name.localeCompare(b.name, 'en');
/** Those who are on first, by name; then the others, whoever went last first. */
export const inOrder = (friends: readonly WireFriend[]): WireFriend[] => [...friends].sort((a, b) => (a.at !== null) !== (b.at !== null) ? (a.at !== null ? -1 : 1) : a.at !== null ? byName(a, b) : (a.gone ?? Infinity) - (b.gone ?? Infinity) || byName(a, b));

export const whatOf = (p: Pick<WireKnown, 'classId' | 'level'>): string => (AT_HOME ? `Level ${p.level} ${CLASSES[p.classId].name.toLowerCase()}` : `${CLASSES[p.classId].name}, power ${powerOf(p.level)}`);
export const onOf = (friends: readonly WireFriend[]): string => {
  const on = friends.filter((f) => f.at !== null).length;
  return friends.length === 0 ? 'Friends' : `Friends, ${on} of ${friends.length} here`;
};
/** What the chat says about requests that have not been there a moment ago. Null: nothing new. */
export function newAsks(before: ReadonlySet<string>, asks: readonly WireKnown[], key: string): string | null {
  const fresh = asks.filter((a) => !before.has(a.who));
  if (fresh.length === 0) return null;
  const names = fresh.length > 3 ? `${fresh.length} people` : fresh.map((a) => a.name).join(', ').replace(/, ([^,]*)$/, ' and $1');
  return `${names} would like to be your friend${fresh.length > 1 ? 's' : ''}. Press ${key} to answer.`;
}
