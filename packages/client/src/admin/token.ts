/**
 * The key to the game master's desk. It arrives in the link's fragment, which browsers never send
 * to a server, and must not stay in the address bar where it gets copied, synced and photographed.
 */
const KEY = 'frontier.admin.token';

export function tokenFromHash(hash: string): string | null {
  const t = new URLSearchParams(hash.replace(/^#/, '')).get('token')?.trim();
  return t || null;
}

interface Place { readonly hash: string; readonly pathname: string; readonly search: string }
/** Reads the token and wipes it from the address bar and from this tab's history entry. */
export function takeToken(at: Place, history: Pick<History, 'replaceState'>, store: Pick<Storage, 'getItem' | 'setItem'>): string | null {
  const t = tokenFromHash(at.hash);
  if (!t) return store.getItem(KEY);
  store.setItem(KEY, t);
  history.replaceState(null, '', at.pathname + at.search);
  return t;
}
export const keepToken = (t: string): void => sessionStorage.setItem(KEY, t);
export const dropToken = (): void => sessionStorage.removeItem(KEY);
