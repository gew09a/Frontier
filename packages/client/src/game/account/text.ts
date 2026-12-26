import { ApiError, type Character } from './api.ts';

/** What the server accepts, checked here first so a typo is answered while typing. */
const NAME = /^[\p{L}][\p{L}' -]{1,15}$/u;
export const NAME_RULE = 'Names are 2 to 16 letters. Spaces, hyphens and apostrophes are fine after the first letter.';
/** Typing a name to confirm: case and stray spaces do not matter, to the server either. */
export const sameName = (a: string, b: string): boolean => { const k = (s: string) => s.trim().replace(/\s+/g, ' ').toLowerCase(); return k(a) === k(b); };
export const isCharacterName = (name: string): boolean => NAME.test(name);

const USERNAME = /^[a-z0-9][a-z0-9._-]{2,31}$/i;
export const USERNAME_RULE = 'Usernames are 3 to 32 letters, digits, dots, dashes or underscores, starting with a letter or digit.';
export const isUsername = (name: string): boolean => USERNAME.test(name);

export const MIN_PASSWORD = 8;

export type Doing = 'login' | 'register' | 'load' | 'create' | 'delete' | 'enter';
export type FieldName = 'username' | 'password' | 'name';
/** `field`: the input the player has to change; null when it is not about one of them. */
export interface Problem { text: string; field: FieldName | null }

export const UNREACHABLE = 'The server is not answering. Try again in a moment.';
export const BEING_RENEWED = 'The world is being renewed. Try again in a moment.';
export const EXPIRED = 'Your login has ended. Log in again.';
export const REPLACED = 'This character was opened somewhere else, so it was closed here.';

/** Turns a failed call into what happened and what to do about it. `subject`: the name that was typed. */
export function explain(err: unknown, doing: Doing, subject = ''): Problem {
  const e = err instanceof ApiError ? err : new ApiError('unavailable', '');
  const p = (text: string, field: FieldName | null = null): Problem => ({ text, field });
  switch (e.code) {
    case 'bad_credentials': return p('That username and password do not match.', 'password');
    case 'username_taken': return p(`"${subject}" is taken. Pick another username, or log in if it is yours.`, 'username');
    case 'name_taken': return p(`Somebody is already called ${subject}. Pick another name.`, 'name');
    case 'weak_password': return p(e.message || `Use at least ${MIN_PASSWORD} characters.`, 'password');
    case 'too_many_characters': return p('All your character places are used. Delete one to make room.');
    case 'unauthorized': return doing === 'login' ? p('That username and password do not match.', 'password') : p(EXPIRED);
    case 'not_found': return p('That character no longer exists.');
    case 'rate_limited': return p('Too many tries. Wait a minute, then try again.');
    case 'invalid': return p(e.message || 'The server did not accept that.', doing === 'create' ? 'name' : doing === 'register' ? 'username' : null);
    case 'unavailable': return p(UNREACHABLE);
    case 'renewing': return p(BEING_RENEWED);
  }
}

/** Why a message to the developer has not arrived. It is still there, so nothing has to be written twice. */
export function whyNotSent(err: unknown): string {
  const e = err instanceof ApiError ? err : new ApiError('unavailable', '');
  if ((e.code === 'rate_limited' || e.code === 'invalid') && e.message) return e.message;
  return e.code === 'unauthorized' ? 'Your login has ended. Leave the world, log in again, and send it then.' : UNREACHABLE;
}

const MIN = 60_000, HOUR = 60 * MIN, DAY = 24 * HOUR;
const count = (n: number, what: string) => `${n} ${what}${n === 1 ? '' : 's'}`;

export function lastPlayed(at: string | null, now: number): string {
  const t = at === null ? NaN : Date.parse(at);
  if (Number.isNaN(t)) return 'New';
  const ago = now - t;
  // Clocks differ a little between here and the server.
  if (ago < 2 * MIN) return 'Just now';
  if (ago < HOUR) return `${count(Math.floor(ago / MIN), 'minute')} ago`;
  if (ago < DAY) return `${count(Math.floor(ago / HOUR), 'hour')} ago`;
  if (ago < 30 * DAY) return `${count(Math.floor(ago / DAY), 'day')} ago`;
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(t);
}

/** Who to have ready: the one chosen last on this browser, else the one played last anywhere. */
export function preselect(list: readonly Character[], remembered: string | null): Character | null {
  const known = list.find((c) => c.id === remembered);
  if (known) return known;
  let best: Character | null = null;
  for (const c of list) if (!best || (Date.parse(c.lastPlayedAt ?? '') || 0) > (Date.parse(best.lastPlayedAt ?? '') || 0)) best = c;
  return best;
}
