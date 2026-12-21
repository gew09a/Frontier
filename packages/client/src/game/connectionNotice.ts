import type { ConnectionStatus } from '../net/Connection.ts';

export interface ConnectionNotice { update(status: ConnectionStatus, attempt: number, wasInWorld: boolean): void }

/** Covers the view while the link is down, so nobody fights ghosts. */
export function createConnectionNotice(root: HTMLElement): ConnectionNotice {
  const el = document.createElement('div');
  el.className = 'link-lost';
  el.hidden = true;
  el.setAttribute('role', 'alert');
  el.innerHTML = '<strong>Connection lost</strong><span></span>';
  root.appendChild(el);
  const detail = el.querySelector('span')!;
  return {
    update(status, attempt, wasInWorld) {
      el.hidden = !(wasInWorld && status === 'reconnecting');
      detail.textContent = attempt > 3 ? `Still trying to reach the server (attempt ${attempt}).` : 'Reconnecting…';
    },
  };
}
