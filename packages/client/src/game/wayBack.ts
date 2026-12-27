type Shelf = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
const BACK = 'frontier.back';
/** So many pages in a row that never got as far as the world, and he is left with his characters: there he can ask for less of a picture. */
export const MOST_TRIES = 3;

/**
 * Whoever was in the world is in it again on the next page of this tab, whatever has taken this one from him: an update, another look, or a
 * hand that slipped to Back or Reload. `shelf`: what belongs to the tab alone and outlives a reload; asking for it can throw.
 */
export interface WayBack {
  /** The next page goes straight there. */
  mark(): void;
  /** Asked once, when it is known who he is: is he on his way back? */
  take(): boolean;
  /** He is there. */
  arrived(): void;
  /** The page goes. `inside`: he has seen the world on it. `coming`: he is on the way, and that takes a while: a hand can slip twice. */
  leaving(inside: boolean, coming: boolean): void;
}
export function createWayBack(shelf: () => Shelf): WayBack {
  /** Which page in a row this is on the way back. 0: he is not. */
  let tries = 0;
  const put = (n: number): void => { try { shelf().setItem(BACK, String(n)); } catch { /* then he picks his character himself */ } };
  return {
    mark: () => put(1),
    take() {
      try { tries = Number(shelf().getItem(BACK)) || 0; shelf().removeItem(BACK); } catch { tries = 0; }
      if (tries > MOST_TRIES) tries = 0;
      return tries > 0;
    },
    arrived() { tries = 0; },
    leaving(inside, coming) { if (inside) put(1); else if (coming && tries > 0) put(tries + 1); },
  };
}
