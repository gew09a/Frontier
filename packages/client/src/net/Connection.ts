import type { ClientMsg, ServerMsg } from '@frontier/shared';

export type ConnectionStatus = 'idle' | 'connecting' | 'open' | 'reconnecting' | 'closed';

/** `soon`: a server is there, but does not have the world yet. `never`: this page is about to be replaced by a newer one. */
export type Answer = 'now' | 'soon' | 'never';

export interface ConnectionHandlers {
  onOpen(): void;
  onMessage(msg: ServerMsg): void;
  /** `retryInMs` is set while waiting to reconnect. `renewing`: the old server has said goodbye, or the new one is not quite ready. */
  onStatus(status: ConnectionStatus, attempt: number, retryInMs: number, renewing: boolean): void;
  /** Asked before every connection; see game/renewal.ts. */
  ask?(): Promise<Answer>;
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
/** Between two servers it is a matter of seconds, so nobody should sit out a long pause. If it takes longer than this many tries, something else is wrong. */
const RENEWING_MS = 1000, RENEWING_TRIES = 60;
/** What the server closes our connection with when another one takes its place. */
const RENEWING = 'renewing';

/** Same origin on purpose: a link must never be able to point a logged-in player at another server. */
export function defaultSocketUrl(path = '/ws'): string {
  return `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}${path}`;
}

export function createConnection(url: string, h: ConnectionHandlers): Connection {
  let ws: WebSocket | null = null;
  let status: ConnectionStatus = 'idle';
  let attempt = 0, turn = 0, renewing = false, answered = false;
  let retry: ReturnType<typeof setTimeout> | undefined;
  let bytesIn = 0, messagesIn = 0;
  let rate = 0, windowStart = performance.now(), windowBytes = 0;

  const setStatus = (s: ConnectionStatus, wait = 0) => { status = s; h.onStatus(s, attempt, wait, renewing); };

  const later = () => {
    const wait = (renewing && attempt < RENEWING_TRIES ? RENEWING_MS : BACKOFF_MS[Math.min(attempt, BACKOFF_MS.length - 1)]!) * (0.8 + Math.random() * 0.4);
    attempt++;
    setStatus('reconnecting', wait);
    retry = setTimeout(connect, wait);
  };
  const connect = () => {
    setStatus(attempt === 0 ? 'connecting' : 'reconnecting');
    const mine = ++turn;
    if (!h.ask) return dial();
    void h.ask().then((answer) => {
      if (mine !== turn || answer === 'never') return;
      if (answer === 'now') return dial();
      renewing = true;
      later();
    });
  };
  const dial = () => {
    const sock = new WebSocket(url);
    ws = sock;
    sock.onopen = () => {
      if (ws !== sock) return;
      answered = false;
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
      // Only now: a server that opens the door and says no straight away must not be asked three times a second.
      if (!answered && msg.t !== 'error') { answered = true; attempt = 0; renewing = false; }
      h.onMessage(msg);
    };
    sock.onclose = (ev) => {
      if (ws !== sock) return;
      ws = null;
      if (status === 'closed') return;
      if (ev.reason === RENEWING) renewing = true;
      later();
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
      turn++;
      attempt = 0;
      renewing = false;
      setStatus('closed');
      sock?.close();
    },
    get status() { return status; },
    get bytesIn() { return bytesIn; },
    get messagesIn() { return messagesIn; },
    get bytesPerSecond() { return rate; },
  };
}
