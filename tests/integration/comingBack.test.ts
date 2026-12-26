import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import { WebSocketServer } from 'ws';
import { createConnection, type Answer, type Connection, type ConnectionStatus } from '../../packages/client/src/net/Connection.ts';
import { createSessionStore } from '../../packages/client/src/game/account/store.ts';
import { mayLoadAnew } from '../../packages/client/src/game/renewal.ts';
import { join } from '../../packages/client/test/headless.ts';

/** The server is replaced under the feet of whoever plays (game/renewal.ts, net/Connection.ts). */

const open: (() => unknown)[] = [];
afterEach(async () => { while (open.length > 0) await open.pop()!(); });
const nap = (ms: number): Promise<void> => new Promise((resolve) => { setTimeout(resolve, ms); });
const until = async (what: string, ok: () => boolean, ms = 8000): Promise<void> => { for (const end = Date.now() + ms; !ok(); await nap(10)) if (Date.now() > end) throw new Error(`timed out waiting for ${what}`); };

/** Something that answers every connection the same way. */
async function door(port: number, on: (say: (m: object) => void, close: (code: number, reason: string) => void) => void): Promise<{ port: number; knocks: number[]; shut(): Promise<void> }> {
  const http: Server = createServer((_q, s) => { s.writeHead(503).end(); }), wss = new WebSocketServer({ server: http }), knocks: number[] = [];
  wss.on('connection', (ws) => { knocks.push(Date.now()); on((m) => ws.send(JSON.stringify(m)), (code, reason) => ws.close(code, reason)); });
  await new Promise<void>((resolve) => { http.listen(port, '127.0.0.1', resolve); });
  const shut = async (): Promise<void> => { for (const c of wss.clients) c.terminate(); wss.close(); http.closeAllConnections(); await new Promise<void>((resolve) => { http.close(() => resolve()); }); };
  let done: Promise<void> | null = null;
  const once = (): Promise<void> => (done ??= shut());
  open.push(once);
  return { port: (http.address() as AddressInfo).port, knocks, shut: once };
}

describe('the connection between two servers', () => {
  const start = (port: number, ask?: () => Promise<Answer>): { c: Connection; seen: { status: ConnectionStatus; renewing: boolean }[] } => {
    const seen: { status: ConnectionStatus; renewing: boolean }[] = [];
    const c = createConnection(`ws://127.0.0.1:${port}/`, { onOpen() {}, onMessage() {}, onStatus(status, _n, _w, renewing) { seen.push({ status, renewing }); }, ...(ask ? { ask } : {}) });
    open.push(() => c.close());
    c.open();
    return { c, seen };
  };

  it('knows a goodbye from a lost line, and asks before it knocks again', async () => {
    let answer: Answer = 'now', asked = 0;
    const d = await door(0, (say, close) => { say({ t: 'pong', c: 0, s: 0 }); setTimeout(() => close(1001, 'renewing'), 50); });
    const { c, seen } = start(d.port, async () => { asked++; return answer; });
    await until('the first connection', () => c.status === 'open');
    answer = 'soon';
    await until('the goodbye', () => seen.at(-1)?.status === 'reconnecting');
    expect(seen.at(-1)).toEqual({ status: 'reconnecting', renewing: true });
    await until('some questions', () => asked >= 4, 15_000);
    // The new one is not ready: nobody has knocked.
    expect(d.knocks).toHaveLength(1);
    answer = 'now';
    await until('the second connection', () => c.status === 'open');
    expect(seen.at(-1)).toMatchObject({ status: 'open' });
  }, 30_000);

  it('does not hammer at a server that opens and says no', async () => {
    const d = await door(0, (say, close) => { say({ t: 'error', code: 'unavailable', message: 'not now' }); close(1008, 'unavailable'); });
    start(d.port);
    await until('some tries', () => d.knocks.length >= 4, 20_000);
    const waits = d.knocks.slice(1).map((t, i) => t - d.knocks[i]!);
    expect(waits.at(-1)!).toBeGreaterThan(waits[0]! * 2);
  }, 30_000);

  it('is silent once a newer page is on its way', async () => {
    const d = await door(0, () => {});
    start(d.port, async () => 'never');
    await nap(1500);
    expect(d.knocks).toHaveLength(0);
  });
});

describe('whoever was in the world', () => {
  it('gets back in by himself, also past a server that opens the door only to say no', async () => {
    const { startServer } = await import('../../packages/server/src/server.ts');
    const { SANDBOX } = await import('@frontier/shared');
    const boot = (port: number) => startServer({ ephemeral: true, zones: [SANDBOX], port, devCommands: true, production: false, seed: 1, log: () => {} });
    const first = await boot(0), { port } = first, p = await join(first as never, 'warrior', 'Patient');
    open.push(() => p.close());
    await first.close();
    // What the fifth of five players met at the first change online: a server that is just going.
    const between = await door(port, (say, close) => { say({ t: 'error', code: 'unavailable', message: 'The server cannot reach its database right now.' }); close(1008, 'unavailable'); });
    await until('it to knock', () => between.knocks.length >= 2, 20_000);
    await between.shut();
    const second = await boot(port);
    open.push(() => second.close());
    await p.until('the world again', () => p.core.state.connected && p.core.state.me !== null, 20_000);
    expect([...second.world.zones.values()].reduce((n, z) => n + z.players.size, 0)).toBe(1);
  }, 60_000);
});

describe('a page that is older than the server', () => {
  const shelf = (): Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> => { const m = new Map<string, string>(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => { m.set(k, v); }, removeItem: (k) => { m.delete(k); } }; };

  it('is loaded anew once for each build, and never where that could go on for ever', () => {
    const s = shelf();
    expect(mayLoadAnew('index-a.js', 'index-a.js', s)).toBe(false);
    expect(mayLoadAnew('index-a.js', 'index-b.js', s)).toBe(true);
    expect(mayLoadAnew('index-a.js', 'index-b.js', s)).toBe(false);
    expect(mayLoadAnew('index-a.js', 'index-c.js', s)).toBe(true);
    // Development has no builds.
    expect(mayLoadAnew(null, 'index-b.js', s)).toBe(false);
    expect(mayLoadAnew('index-a.js', null, s)).toBe(false);
    const forgets = { getItem: () => null, setItem: () => {} }, refuses = { getItem: () => null, setItem: () => { throw new Error('full'); } };
    expect(mayLoadAnew('index-a.js', 'index-b.js', forgets)).toBe(false);
    expect(mayLoadAnew('index-a.js', 'index-b.js', refuses)).toBe(false);
  });

  it('brings back in each tab whoever was in that tab', () => {
    const all = shelf(), left = shelf(), right = shelf();
    const a = createSessionStore(() => all, () => left), b = createSessionStore(() => all, () => right);
    a.save({ token: 'A', username: 'a' }); a.rememberCharacter('one');
    b.save({ token: 'B', username: 'b' }); b.rememberCharacter('two');
    // The pages are gone, the tabs are not.
    const again = createSessionStore(() => all, () => left), other = createSessionStore(() => all, () => right), fresh = createSessionStore(() => all, () => shelf());
    expect([again.load()?.token, again.lastCharacter()]).toEqual(['A', 'one']);
    expect([other.load()?.token, other.lastCharacter()]).toEqual(['B', 'two']);
    expect([fresh.load()?.token, fresh.lastCharacter()]).toEqual(['B', 'two']);
    // Logged out here: what another tab is logged in with is carried on with.
    again.clear('A');
    expect(createSessionStore(() => all, () => left).load()?.token).toBe('B');
  });
});
