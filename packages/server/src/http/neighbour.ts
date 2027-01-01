import { request, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { connect, type Socket } from 'node:net';
import type { CouncilAsk } from '@frontier/shared/frontline/orders';
import type { CouncilAnswer } from '../world/frontline/master/desk.ts';
import { ApiError } from './errors.ts';

/**
 * The second world is a server of its own beside this one, and players reach it through this one: under `/<world>/api/…` and
 * `/<world>/ws`. So one address and one port are enough for both, and nobody outside has to know. Nothing is looked into here:
 * what comes in goes on as it is, with the name of whoever it comes from, and the other one checks it as if it stood alone.
 */
export interface Neighbour { /** Its name in the address. */ world: string; /** Null: it is not there at the moment. */ port(): number | null; /** Its game master, for this server's desk. */ ask?(question: CouncilAsk): Promise<CouncilAnswer> }
const HOST = '127.0.0.1', ASLEEP = 'The other world is not there right now. Try again in a moment.';
/** So long the other one may take to say its first word: whoever waits for longer is told that it is not there. */
const PATIENCE_MS = 20_000;
/** So many sockets may be waiting for that word at once. Whoever has had it is counted over there, by his address. */
const WAITING = 200;
/** What concerns one piece of the line only, and not whoever is at its end. */
const HERE_ONLY: ReadonlySet<string> = new Set(['connection', 'keep-alive', 'transfer-encoding', 'upgrade', 'te', 'trailer', 'proxy-connection']);
type Headers = Record<string, string | string[] | undefined>;
const passed = (h: Headers): Headers => Object.fromEntries(Object.entries(h).filter(([k]) => !HERE_ONLY.has(k)));

/** A server that plays a world behind nobody: what is asked for under that world's name is meant for it. Before anybody else looks at the address. */
export function byItsName(http: Server, world: string): void {
  const door = `/${world}`, strip = (req: IncomingMessage): void => { if (req.url?.startsWith(`${door}/`)) req.url = req.url.slice(door.length); };
  http.prependListener('request', strip); http.prependListener('upgrade', strip);
}

/** Says whether it was for next door. */
export type Forward = (req: IncomingMessage, res: ServerResponse, url: URL) => Promise<boolean>;
/** `from`: the address of the player, as this server knows it. The other one is told to believe it (TRUST_PROXY) and listens on this machine only. */
export function besideUs(http: Server, n: Neighbour, from: (req: IncomingMessage) => string, patienceMs = PATIENCE_MS): Forward {
  const door = `/${n.world}`, sockets = new Set<Socket>();
  let waiting = 0;
  const headers = (req: IncomingMessage): Headers => ({ ...req.headers, 'x-forwarded-for': from(req) });
  http.on('upgrade', (req, plain, head) => {
    const socket = plain as Socket, path = (req.url ?? '').split('?')[0]!, no = (why: string): void => { socket.end(`HTTP/1.1 ${why}\r\nconnection: close\r\n\r\n`, () => { socket.destroy(); }); };
    // The game's own (net/gateway.ts). While this server waits for its world there is nobody else to answer.
    const ours = path.startsWith(`${door}/`);
    if (!ours && http.listenerCount('upgrade') > 1) return;
    // Node takes its own handler off when it hands the socket over. Without one, a reset at the wrong moment ends the process.
    socket.on('error', () => socket.destroy());
    if (ours && path !== `${door}/ws`) return no('404 Not Found');
    const port = ours ? n.port() : null;
    if (port === null || waiting >= WAITING) return no('503 Service Unavailable');
    const other = connect(port, HOST);
    let state: 'waiting' | 'through' | 'over' = 'waiting';
    const heard = (now: 'through' | 'over'): void => { if (state === 'waiting') { waiting--; clearTimeout(late); } state = now; };
    const end = (): void => { heard('over'); socket.destroy(); other.destroy(); sockets.delete(socket); };
    /** It has not said a word: he is told, and not only cut off. */
    const refuse = (why: string): void => { if (state !== 'waiting') return end(); heard('over'); other.destroy(); no(why); };
    const late = setTimeout(() => refuse('504 Gateway Timeout'), patienceMs);
    waiting++; sockets.add(socket);
    other.once('connect', () => {
      const lines = Object.entries(headers(req)).flatMap(([k, v]) => (Array.isArray(v) ? v.map((x) => `${k}: ${x}`) : v === undefined ? [] : [`${k}: ${v}`]));
      other.write(`GET ${req.url!.slice(door.length)} HTTP/1.1\r\n${lines.join('\r\n')}\r\n\r\n`);
      if (head.length > 0) other.write(head);
      socket.setNoDelay(true); other.setNoDelay(true);
      socket.pipe(other);
      other.once('data', (first: Buffer) => { heard('through'); socket.write(first); other.pipe(socket); });
    });
    other.on('error', () => refuse('503 Service Unavailable'));
    other.on('close', () => { if (state !== 'over') refuse('503 Service Unavailable'); });
    socket.on('close', end);
  });
  http.on('close', () => { for (const s of sockets) s.destroy(); });
  return (req, res, url) => {
    if (!url.pathname.startsWith(`${door}/api/`)) return Promise.resolve(false);
    const port = n.port();
    if (port === null) return Promise.reject(new ApiError('unavailable', ASLEEP));
    return new Promise((resolve, reject) => {
      // A line of its own for each: one that is kept may just be closed over there when it is used again. A body is as long as he has said, or comes in pieces.
      const body = req.headers['transfer-encoding'] === undefined ? {} : { 'transfer-encoding': 'chunked' };
      const out = request({ host: HOST, port, method: req.method, path: url.pathname.slice(door.length) + url.search, headers: { ...passed(headers(req)), ...body, connection: 'close' }, agent: false }, (back) => {
        res.writeHead(back.statusCode ?? 502, passed(back.headers));
        back.pipe(res); back.on('end', () => resolve(true)); back.on('error', reject);
      });
      out.setTimeout(patienceMs, () => { out.destroy(); });
      // Whoever has gone is not waited for, here or over there.
      res.on('close', () => { if (!res.writableFinished) { out.destroy(); resolve(true); } });
      out.on('error', () => { if (res.headersSent) { if (!res.writableEnded) res.destroy(); resolve(true); } else reject(new ApiError('unavailable', ASLEEP)); });
      req.pipe(out);
    });
  };
}
