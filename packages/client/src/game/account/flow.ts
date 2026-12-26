import type { ClassId, ZoneId } from '@frontier/shared';
import { PASSING, type ConnectionStatus } from '../../net/Connection.ts';
import type { Cast } from '../entryScene.ts';
import { ApiError, type AccountApi, type Character, type Roster } from './api.ts';
import { createCreateScreen } from './create.ts';
import { createLoginScreen, type LoginMode } from './login.ts';
import { createOfflineScreen } from './offline.ts';
import { createRemoveScreen } from './remove.ts';
import { accountCorner, createRosterScreen, type RosterScreen } from './roster.ts';
import { createShell, type Shell } from './shell.ts';
import type { SavedSession, SessionStore } from './store.ts';
import { BEING_RENEWED, EXPIRED, explain, preselect, REPLACED, UNREACHABLE, type Problem } from './text.ts';

export type Note = { text: string; bad: boolean } | null;

/** Whatever stands between the player and the world: this account flow, or the sandbox's name form. */
export interface Front {
  open(note?: Note): void;
  /** The world is on screen. */
  entered(): void;
  /** The server refused to let us in, or threw us out. */
  refused(message: string, code: string): void;
  status(status: ConnectionStatus, renewing: boolean): void;
  /** Play has been pressed and the world is not ready yet: 0..1. */
  loading(share: number): void;
}

export interface AccountFlowDeps {
  root: HTMLElement;
  api: AccountApi;
  store: SessionStore;
  /** Who stands in the scene behind the panel. */
  cast(who: Cast): void;
  enter(who: { token: string; characterId: string }, zone: ZoneId): void;
  /** This is where they will probably go: the world there can be made ready while they look at their characters. */
  prepare?(zone: ZoneId): void;
  /** The page was only loaded again for another look: straight back into the world with whoever was there. */
  back?(): boolean;
  /** Give up on a connection that did not come about. */
  abort(): void;
}

/** About two minutes, and nobody is asked more often than the connection itself asks. */
const RETURNS = 60, RETURN_MS = 1500;

/** Log in, choose or make a character, play, and back. */
export function createAccountFlow(d: AccountFlowDeps): Front {
  const { api, store } = d;
  let shell: Shell | null = null;
  let session: SavedSession | null = null;
  let roster: Roster = { characters: [], max: 6 };
  /** Set while we wait for the world. */
  let entering: RosterScreen | null = null;
  let offline: { dispose(): void } | null = null;
  /** Answers that arrive after the player has moved on are dropped. */
  let turn = 0;
  /** On his way back into the world after an update, with nobody at the keys: so many times more he is taken there, whatever comes in between. */
  let returning = 0;

  const front = (): Shell => {
    offline?.dispose(); offline = null;
    entering = null;
    turn++;
    return (shell ??= createShell(d.root));
  };

  const login = (mode: LoginMode, username: string, note: Note): void => {
    returning = 0;
    const s = front();
    d.cast('everyone');
    const screen = createLoginScreen({
      mode, username, note,
      async onSubmit(m, name, password) {
        const mine = turn;
        screen.busy(true);
        try {
          const r = await (m === 'login' ? api.login(name, password) : api.register(name, password));
          session = { token: r.token, username: r.account.username };
          store.save(session);
          if (mine === turn) await load(null);
        } catch (err) { if (mine === turn) screen.fail(explain(err, m, name)); }
      },
    }, (m, name) => login(m, name, null));
    s.show(screen);
  };

  const signedOut = (note: Note): void => {
    const old = session;
    session = null;
    if (old) store.clear(old.token);
    // Logged in again in another tab: carry on with that instead of asking twice.
    const newer = store.load();
    if (newer && newer.token !== old?.token) { session = newer; void load(null); return; }
    login('login', old?.username ?? '', note);
  };
  const logout = (): void => {
    // Best effort: the login ends here even when the server cannot be told.
    if (session) { store.clear(session.token); void api.logout(session.token).catch(() => {}); }
    session = null;
    login('login', '', null);
  };

  /** Shared ending of every failed call: an expired login always leads back to the login form. */
  const failed = (err: unknown, mine: number, show: (p: Problem) => void, doing: Parameters<typeof explain>[1], subject = ''): void => {
    if (mine !== turn) return;
    if (err instanceof ApiError && err.code === 'unauthorized') signedOut({ text: EXPIRED, bad: false });
    else show(explain(err, doing, subject));
  };

  const load = async (note: Note): Promise<boolean> => {
    if (!session) { login('login', '', note); return true; }
    const mine = turn;
    // Usually too quick to see; on a slow line an empty field would look broken.
    const waiting = setTimeout(() => { if (mine === turn && !shell) (shell = createShell(d.root)).show({ title: 'Loading your characters…', body: document.createElement('div'), focus() {} }); }, 400);
    try {
      roster = await api.characters(session.token);
      if (mine !== turn) return true;
      choose(note);
      return true;
    } catch (err) {
      failed(err, mine, () => {
        if (offline) return;
        const s = front();
        d.cast('everyone');
        const screen = createOfflineScreen(() => load(note), err instanceof ApiError && err.code === 'renewing');
        offline = screen;
        s.show(screen);
      }, 'load');
      return false;
    } finally { clearTimeout(waiting); }
  };

  const choose = (note: Note, wanted: string | null = store.lastCharacter()): void => {
    const selected = preselect(roster.characters, wanted);
    if (!selected) { create(false); return; }
    const s = front();
    const play = (c: Character, tries = 0): void => {
      returning = tries;
      store.rememberCharacter(c.id);
      entering = screen;
      screen.busy(true);
      d.enter({ token: session!.token, characterId: String(c.id) }, c.zone);
    };
    const screen = createRosterScreen({
      roster, selected, note, username: session!.username,
      onSelect: (c) => { d.cast(c); d.prepare?.(c.zone); },
      onPlay: (c) => play(c),
      onCreate: () => create(true),
      onDelete: remove,
      onLogout: logout,
    });
    d.cast(selected);
    d.prepare?.(selected.zone);
    s.show(screen);
    if (note === null && (returning > 0 || d.back?.())) play(selected, returning > 0 ? returning - 1 : RETURNS);
  };

  const create = (canGoBack: boolean): void => {
    returning = 0;
    const s = front();
    const screen = createCreateScreen({
      corner: accountCorner(session!.username, logout),
      onBack: canGoBack ? () => choose(null) : null,
      onSelect: (id) => d.cast(id),
      async onCreate(name, classId) {
        const mine = turn;
        screen.busy(true);
        try {
          const c = await api.create(session!.token, name, classId);
          roster.characters.push(c);
          if (mine === turn) choose(null, c.id);
        } catch (err) { failed(err, mine, (p) => screen.fail(p), 'create', name); }
      },
    });
    s.show(screen);
  };

  const remove = (c: Character): void => {
    const s = front();
    const screen = createRemoveScreen(c, accountCorner(session!.username, logout), () => choose(null, c.id), async (confirmName) => {
      const mine = turn;
      screen.busy(true);
      const gone = () => { roster.characters = roster.characters.filter((x) => x.id !== c.id); if (mine === turn) choose({ text: `${c.name} is gone.`, bad: false }); };
      try { await api.remove(session!.token, c.id, confirmName); gone(); } catch (err) {
        // Deleted in another window already: that is what was asked for.
        if (err instanceof ApiError && err.code === 'not_found') gone(); else failed(err, mine, (p) => screen.fail(p), 'delete', c.name);
      }
    });
    s.show(screen);
  };

  return {
    open(note = null) {
      session ??= store.load();
      void load(note);
    },
    entered() {
      entering = null;
      returning = 0;
      turn++;
      shell?.dispose(); shell = null;
    },
    refused(message, code) {
      if (code === 'unauthorized') { session ??= store.load(); signedOut({ text: EXPIRED, bad: false }); return; }
      if (returning > 0 && PASSING.has(code)) { const mine = turn; setTimeout(() => { if (mine === turn) void load(null); }, RETURN_MS); return; }
      const text = code === 'replaced' ? REPLACED : code === 'not_found' ? 'That character no longer exists.' : code === 'unavailable' ? UNREACHABLE : code === 'renewing' ? BEING_RENEWED : message;
      void load({ text, bad: true });
    },
    loading(share) { entering?.progress(share); },
    status(status, renewing) {
      // Between two servers there is nothing to decide: the connection goes on trying, and Play stays pressed.
      if (!entering || status !== 'reconnecting' || renewing || returning > 0) return;
      const screen = entering;
      entering = null;
      d.abort();
      screen.fail(UNREACHABLE);
    },
  };
}
