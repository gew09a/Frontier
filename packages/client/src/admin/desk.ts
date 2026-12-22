import type { NodeId, WireNode } from '@frontier/shared';
import type { AdminOverview, DirectiveRecord, DmStatus } from '@frontier/shared/admin';
import { failure, type AdminApi } from './api.ts';

/** What the dashboard knows, refreshed on a slow beat, and who wants to hear about it. */
export interface Desk {
  readonly api: AdminApi;
  readonly overview: AdminOverview | null;
  readonly status: DmStatus | null;
  /** Newest first. Null until the first answer. */
  readonly pending: readonly DirectiveRecord[] | null;
  readonly nodes: ReadonlyMap<NodeId, WireNode>;
  /** Why the last refresh failed, and since when what is shown may be old. Null while all is well. */
  readonly trouble: { message: string; since: number } | null;
  on(fn: () => void): void;
  /** Ask now instead of at the next beat. */
  refresh(): Promise<void>;
  start(): void;
  stop(): void;
}

const BEAT_MS = 4000, AWAY_MS = 30_000;

export function createDesk(api: AdminApi): Desk {
  const listeners: (() => void)[] = [];
  let overview: AdminOverview | null = null, status: DmStatus | null = null, pending: DirectiveRecord[] | null = null;
  let nodes: ReadonlyMap<NodeId, WireNode> = new Map(), trouble: Desk['trouble'] = null, good = Date.now();
  let timer = 0, running = false, asked = 0, shown = 0;

  const refresh = async (): Promise<void> => {
    const turn = ++asked;
    try {
      const [o, s, p] = await Promise.all([api.overview(), api.status(), api.list({ status: 'PENDING_APPROVAL', limit: 50 })]);
      // An answer overtaken by a later one is old news.
      if (turn < shown) return;
      shown = turn;
      overview = o; status = s; pending = p; nodes = new Map(o.nodes.map((n) => [n.id, n]));
      trouble = null; good = Date.now();
    } catch (err) {
      if (turn < shown) return;
      const f = failure(err);
      if (f.status !== 401) trouble = { message: f.message, since: good };
    }
    for (const fn of listeners) fn();
  };
  const beat = async (): Promise<void> => {
    await refresh();
    window.clearTimeout(timer);
    if (running) timer = window.setTimeout(() => void beat(), document.hidden ? AWAY_MS : BEAT_MS);
  };
  const back = () => { if (running && !document.hidden) void beat(); };

  return {
    api, refresh,
    get overview() { return overview; }, get status() { return status; }, get pending() { return pending; }, get nodes() { return nodes; }, get trouble() { return trouble; },
    on(fn) { listeners.push(fn); },
    start() { running = true; document.addEventListener('visibilitychange', back); void beat(); },
    stop() { running = false; window.clearTimeout(timer); document.removeEventListener('visibilitychange', back); },
  };
}
