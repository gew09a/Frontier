import { worldKey } from '../worlds.ts';
/** Who is logged in on this browser. Never the password: only the token the server can revoke. */
export interface SavedSession { token: string; username: string }

export interface SessionStore {
  load(): SavedSession | null;
  save(s: SavedSession): void;
  /** Forget this login. A newer one that another tab has saved meanwhile stays. */
  clear(token: string): void;
  /** Character to preselect next time. */
  lastCharacter(): string | null;
  rememberCharacter(id: string): void;
}

const SESSION_KEY = 'frontier.session', CHARACTER_KEY = worldKey('frontier.character');

type Shelf = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/**
 * Storage can be missing or refuse (private windows, full disk). Then the login lasts for this visit.
 * `tab` belongs to this tab alone and outlives a reload: whoever plays two characters side by side gets
 * each of them back where it was.
 */
export function createSessionStore(storage: () => Shelf, tab: (() => Shelf) | null = null): SessionStore {
  let session: SavedSession | null = null;
  let character: string | null = null;
  const parse = (raw: string | null): SavedSession | null => {
    try {
      const v = JSON.parse(raw ?? 'null') as Partial<SavedSession> | null;
      return v && typeof v.token === 'string' && v.token ? { token: v.token, username: typeof v.username === 'string' ? v.username : '' } : null;
    } catch { return null; /* not ours, or damaged: ask for a login */ }
  };
  const attempt = <T>(fn: (s: Shelf) => T, where = storage): T | null => { try { return fn(where()); } catch { return null; } };
  const mine = <T>(fn: (s: Shelf) => T): T | null => (tab ? attempt(fn, tab) : null);

  return {
    load: () => (session = mine((s) => parse(s.getItem(SESSION_KEY))) ?? attempt((s) => parse(s.getItem(SESSION_KEY))) ?? session),
    save(s) { session = s; const put = (st: Shelf): void => st.setItem(SESSION_KEY, JSON.stringify(s)); attempt(put); mine(put); },
    clear(token) {
      if (session?.token === token) session = null;
      const drop = (s: Shelf): void => { if (parse(s.getItem(SESSION_KEY))?.token === token) s.removeItem(SESSION_KEY); };
      attempt(drop); mine(drop);
    },
    lastCharacter: () => character ?? mine((s) => s.getItem(CHARACTER_KEY)) ?? attempt((s) => s.getItem(CHARACTER_KEY)),
    rememberCharacter(id) { character = id; const put = (s: Shelf): void => s.setItem(CHARACTER_KEY, id); attempt(put); mine(put); },
  };
}
