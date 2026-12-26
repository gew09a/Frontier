import type { ConnectionStatus } from '../net/Connection.ts';
import { createCover } from './cover.ts';

/** Also what the server calls it. */
export const RENEWING = 'The world is being renewed, back in a moment';

export interface ConnectionNotice { update(status: ConnectionStatus, attempt: number, wasInWorld: boolean, renewing: boolean): void }

/** Covers the view while the link is down, so nobody fights ghosts. */
export function createConnectionNotice(root: HTMLElement): ConnectionNotice {
  const cover = createCover(root);
  return {
    update(status, attempt, wasInWorld, renewing) {
      if (!wasInWorld || status !== 'reconnecting') cover.hide();
      else if (renewing) cover.show(RENEWING, attempt > 30 ? 'This takes longer than usual. Still trying; you will be back where you were.' : 'You will be back where you were.');
      else cover.show('Connection lost', attempt > 3 ? `The server does not answer. Still trying (attempt ${attempt}); you will be back where you were.` : 'Reconnecting…');
    },
  };
}
