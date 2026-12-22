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

const SESSION_KEY = 'frontier.session', CHARACTER_KEY = 'frontier.character';

/** Storage can be missing or refuse (private windows, full disk). Then the login lasts for this visit. */
export function createSessionStore(storage: () => Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>): SessionStore {
  let session: SavedSession | null = null;
  let character: string | null = null;
  const parse = (raw: string | null): SavedSession | null => {
    try {
      const v = JSON.parse(raw ?? 'null') as Partial<SavedSession> | null;
      return v && typeof v.token === 'string' && v.token ? { token: v.token, username: typeof v.username === 'string' ? v.username : '' } : null;
    } catch { return null; /* not ours, or damaged: ask for a login */ }
  };
  const attempt = <T>(fn: (s: ReturnType<typeof storage>) => T): T | null => { try { return fn(storage()); } catch { return null; } };

  return {
    load: () => (session = attempt((s) => parse(s.getItem(SESSION_KEY))) ?? session),
    save(s) { session = s; attempt((st) => st.setItem(SESSION_KEY, JSON.stringify(s))); },
    clear(token) {
      if (session?.token === token) session = null;
      attempt((s) => { if (parse(s.getItem(SESSION_KEY))?.token === token) s.removeItem(SESSION_KEY); });
    },
    lastCharacter: () => character ?? attempt((s) => s.getItem(CHARACTER_KEY)),
    rememberCharacter(id) { character = id; attempt((s) => s.setItem(CHARACTER_KEY, id)); },
  };
}
