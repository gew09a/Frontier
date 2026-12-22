import type { ClientMsg, ServerMsg } from '@frontier/shared';

export type ConnectionStatus = 'idle' | 'connecting' | 'open' | 'reconnecting' | 'closed';

export interface ConnectionHandlers {
  onOpen(): void;
  onMessage(msg: ServerMsg): void;
  /** `retryInMs` is set while waiting to reconnect. */
  onStatus(status: ConnectionStatus, attempt: number, retryInMs: number): void;
}

export interface Connection {
  open(): void;
  /** Dropped silently when not connected: intents are worthless once stale. */
  send(msg: ClientMsg): void;
  /** Close for good, without reconnecting. */
  close(): void;
  readonly status: ConnectionStatus;
  readonly bytesIn: number;
  readonly messagesIn: number;
  /** Received bytes per second, averaged over about a second. */
  readonly bytesPerSecond: number;
}

const BACKOFF_MS = [300, 700, 1500, 3000, 5000];

/** Same origin on purpose: a link must never be able to point a logged-in player at another server. */
export function defaultSocketUrl(path = '/ws'): string {
  return `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}${path}`;
}

export function createConnection(url: string, h: ConnectionHandlers): Connection {
  let ws: WebSocket | null = null;
  let status: ConnectionStatus = 'idle';
  let attempt = 0;
  let retry: ReturnType<typeof setTimeout> | undefined;
  let bytesIn = 0, messagesIn = 0;
  let rate = 0, windowStart = performance.now(), windowBytes = 0;

  const setStatus = (s: ConnectionStatus, wait = 0) => { status = s; h.onStatus(s, attempt, wait); };

  const connect = () => {
    setStatus(attempt === 0 ? 'connecting' : 'reconnecting');
    const sock = new WebSocket(url);
    ws = sock;
    sock.onopen = () => {
      if (ws !== sock) return;
      attempt = 0;
      setStatus('open');
      h.onOpen();
    };
    sock.onmessage = (ev: MessageEvent) => {
      if (ws !== sock || typeof ev.data !== 'string') return;
      bytesIn += ev.data.length;
      windowBytes += ev.data.length;
      messagesIn++;
      const now = performance.now();
      if (now - windowStart >= 1000) {
        rate = (windowBytes * 1000) / (now - windowStart);
        windowStart = now; windowBytes = 0;
      }
      let msg: ServerMsg;
      try { msg = JSON.parse(ev.data) as ServerMsg; } catch { return; }
      h.onMessage(msg);
    };
    sock.onclose = () => {
      if (ws !== sock) return;
      ws = null;
      if (status === 'closed') return;
      const wait = BACKOFF_MS[Math.min(attempt, BACKOFF_MS.length - 1)]! * (0.8 + Math.random() * 0.4);
      attempt++;
      setStatus('reconnecting', wait);
      retry = setTimeout(connect, wait);
    };
  };

  return {
    // A retry may already be scheduled; two sockets would fight over one character.
    open() { if (!ws) { clearTimeout(retry); connect(); } },
    send(msg) { if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify(msg)); },
    close() {
      clearTimeout(retry);
      const sock = ws;
      ws = null;
      attempt = 0;
      setStatus('closed');
      sock?.close();
    },
    get status() { return status; },
    get bytesIn() { return bytesIn; },
    get messagesIn() { return messagesIn; },
    get bytesPerSecond() { return rate; },
  };
}
