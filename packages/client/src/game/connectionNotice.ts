import type { ConnectionStatus } from '../net/Connection.ts';
import { createCover } from './cover.ts';

export interface ConnectionNotice { update(status: ConnectionStatus, attempt: number, wasInWorld: boolean): void }

/** Covers the view while the link is down, so nobody fights ghosts. */
export function createConnectionNotice(root: HTMLElement): ConnectionNotice {
  const cover = createCover(root);
  return {
    update(status, attempt, wasInWorld) {
      if (!wasInWorld || status !== 'reconnecting') cover.hide();
      else cover.show('Connection lost', attempt > 3 ? `The server does not answer. Still trying (attempt ${attempt}); you will be back where you were.` : 'Reconnecting…');
    },
  };
}
