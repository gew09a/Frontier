import type { ClientMsg, ServerMsg } from '@frontier/shared';

export type ConnectionStatus = 'idle' | 'connecting' | 'open' | 'reconnecting' | 'closed';

export interface ConnectionHandlers {
  onOpen(): void;
  onMessage(msg: ServerMsg): void;
  /** `retryInMs` is set while waiting to reconnect. `renewing`: the old server has said goodbye, and the new one is not quite ready. */
  onStatus(status: ConnectionStatus, attempt: number, retryInMs: number, renewing: boolean): void;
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

/** Said by a server that is stopping, starting or out of reach of its database. Whoever was in the world already need not decide anything: he gets back in as soon as it can be done. */
export const PASSING: ReadonlySet<string> = new Set(['unavailable', 'renewing', 'join_timeout']);

const BACKOFF_MS = [300, 700, 1500, 3000, 5000];
/** Between two servers it is a matter of seconds, so nobody should sit out a long pause. If it takes longer than this many tries, something else is wrong. */
const RENEWING_MS = 1000, RENEWING_TRIES = 60;
/** What the server closes our connection with when another one takes its place. */
const RENEWING = 'renewing';

/**
 * A server says something twenty times a second. When a line dies without a word (the wireless is gone, the lid was shut), the
 * browser may take minutes to notice: the world stands still and nobody says why. After so many seconds of silence it is over for us.
 * Counted in looks that really happened: whoever froze for ten seconds has ten seconds of messages waiting, and not a dead line.
 */
const SILENT_LOOKS = 8, LOOK_MS = 1000;

/** Same origin on purpose: a link must never be able to point a logged-in player at another server. */
export function defaultSocketUrl(path = '/ws'): string {
  return `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}${path}`;
}

export function createConnection(url: string, h: ConnectionHandlers): Connection {
  let ws: WebSocket | null = null;
  let status: ConnectionStatus = 'idle';
  let attempt = 0, renewing = false, answered = false;
  let retry: ReturnType<typeof setTimeout> | undefined, watch: ReturnType<typeof setInterval> | undefined, silent = 0;
  let bytesIn = 0, messagesIn = 0;
  let rate = 0, windowStart = performance.now(), windowBytes = 0;

  const setStatus = (s: ConnectionStatus, wait = 0) => { status = s; h.onStatus(s, attempt, wait, renewing); };

  const listen = () => { clearInterval(watch); silent = 0; watch = setInterval(() => { if (!ws || !answered || ++silent < SILENT_LOOKS) return; const dead = ws; ws = null; clearInterval(watch); dead.close(); later(); }, LOOK_MS); };
  const later = () => {
    clearInterval(watch);
    const wait = (renewing && attempt < RENEWING_TRIES ? RENEWING_MS : BACKOFF_MS[Math.min(attempt, BACKOFF_MS.length - 1)]!) * (0.8 + Math.random() * 0.4);
    attempt++;
    setStatus('reconnecting', wait);
    retry = setTimeout(connect, wait);
  };
  const connect = () => {
    setStatus(attempt === 0 ? 'connecting' : 'reconnecting');
    const sock = new WebSocket(url);
    ws = sock;
    sock.onopen = () => {
      if (ws !== sock) return;
      answered = false;
      listen();
      setStatus('open');
      h.onOpen();
    };
    sock.onmessage = (ev: MessageEvent) => {
      if (ws !== sock || typeof ev.data !== 'string') return;
      silent = 0;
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
      clearTimeout(retry); clearInterval(watch);
      const sock = ws;
      ws = null;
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
