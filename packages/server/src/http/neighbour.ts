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

/** Says whether it was for next door. */
export type Forward = (req: IncomingMessage, res: ServerResponse, url: URL) => Promise<boolean>;
/** `from`: the address of the player, as this server knows it. The other one is told to believe it (TRUST_PROXY) and listens on this machine only. */
export function besideUs(http: Server, n: Neighbour, from: (req: IncomingMessage) => string): Forward {
  const door = `/${n.world}`, sockets = new Set<Socket>();
  const headers = (req: IncomingMessage): Record<string, string | string[] | undefined> => ({ ...req.headers, 'x-forwarded-for': from(req) });
  http.on('upgrade', (req, plain, head) => {
    if (!req.url?.startsWith(`${door}/ws`)) return;
    const socket = plain as Socket, port = n.port();
    if (port === null) { socket.end('HTTP/1.1 503 Service Unavailable\r\nconnection: close\r\n\r\n'); return; }
    const other = connect(port, HOST), end = (): void => { socket.destroy(); other.destroy(); sockets.delete(socket); };
    sockets.add(socket);
    other.once('connect', () => {
      const lines = Object.entries(headers(req)).flatMap(([k, v]) => (Array.isArray(v) ? v.map((x) => `${k}: ${x}`) : v === undefined ? [] : [`${k}: ${v}`]));
      other.write(`GET ${req.url!.slice(door.length)} HTTP/1.1\r\n${lines.join('\r\n')}\r\n\r\n`);
      if (head.length > 0) other.write(head);
      socket.setNoDelay(true); other.setNoDelay(true);
      socket.pipe(other); other.pipe(socket);
    });
    for (const s of [socket, other]) { s.on('error', end); s.on('close', end); }
  });
  http.on('close', () => { for (const s of sockets) s.destroy(); });
  return (req, res, url) => {
    if (!url.pathname.startsWith(`${door}/api/`)) return Promise.resolve(false);
    const port = n.port();
    if (port === null) return Promise.reject(new ApiError('unavailable', ASLEEP));
    return new Promise((resolve, reject) => {
      const out = request({ host: HOST, port, method: req.method, path: url.pathname.slice(door.length) + url.search, headers: headers(req) }, (back) => {
        res.writeHead(back.statusCode ?? 502, back.headers);
        back.pipe(res); back.on('end', () => resolve(true)); back.on('error', reject);
      });
      out.on('error', () => { if (res.headersSent) { res.destroy(); resolve(true); } else reject(new ApiError('unavailable', ASLEEP)); });
      req.pipe(out);
    });
  };
}
