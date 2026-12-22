import type { Cover } from './cover.ts';
import { RELOAD } from './cover.ts';

/**
 * Between pressing Play and the first picture of the world a lot can go wrong that only shows on
 * the player's machine. If nothing moves for too long, this says where it stopped, and why if known.
 */
export interface Arrival {
  /** Play was pressed. */
  begin(): void;
  /** In the world, refused, or given up. */
  end(): void;
  /** Something threw. Only of interest while we are on the way in. */
  failed(err: unknown): void;
  /** Call about once a second. */
  check(nowMs: number): void;
}

export interface ArrivalDeps {
  cover: Cover;
  /** What the game is waiting for, in words. Any change counts as progress. Null: somebody else is already explaining it. */
  stage(): string | null;
  /** How far that is; a change counts as progress too. */
  share(): number;
  /** A hidden tab draws nothing, so nobody can arrive in one. */
  hidden(): boolean;
}

/** Software rendering needs a good ten seconds for its first picture; a real card one or two. */
export const PATIENCE_MS = 25_000;
/** After an error there is little left to hope for. */
export const PATIENCE_AFTER_ERROR_MS = 4_000;

export function createArrival(d: ArrivalDeps): Arrival {
  let on = false, shown = false, since = -1, last = '', error = '';
  const end = () => { on = false; if (shown) d.cover.hide(); shown = false; };
  return {
    begin() { end(); on = true; since = -1; last = ''; error = ''; },
    end,
    failed(err) { if (on && !error) error = err instanceof Error ? `${err.name}: ${err.message}` : String(err); },
    check(now) {
      if (!on) return;
      const stage = d.stage(), mark = `${stage}|${d.share()}`;
      if (stage === null || d.hidden() || since < 0 || mark !== last) {
        since = now; last = mark;
        if (shown) { d.cover.hide(); shown = false; }
        return;
      }
      if (shown || now - since < (error ? PATIENCE_AFTER_ERROR_MS : PATIENCE_MS)) return;
      shown = true;
      d.cover.show('The world does not open', `Stopped while ${stage}. ${error || 'No error was reported. The browser console (F12) may say more.'}`, RELOAD);
    },
  };
}
