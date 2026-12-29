import { createServer, request, type Server } from 'node:http';
import { connect, type AddressInfo, type Socket } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import { besideUs, type Neighbour } from '../src/http/neighbour.ts';
import { sendError } from '../src/http/router.ts';
import { ApiError } from '../src/http/errors.ts';

/** The first server's door to the second one: strangers knock on it, so nothing that comes in may end the server, hang for good, or be believed. */
const open: { close(): void }[] = [];
afterEach(() => { for (const s of open.splice(0)) s.close(); });
const listen = (s: Server): Promise<number> => new Promise((r) => { s.listen(0, '127.0.0.1', () => { open.push({ close() { s.closeAllConnections(); s.close(); } }); r((s.address() as AddressInfo).port); }); });
const wait = (ms: number): Promise<void> => new Promise((r) => { setTimeout(r, ms); });
/** Whatever a door that lets an error through would have ended the process with. */
const faults: unknown[] = [], note = (e: unknown): void => { faults.push(e); };

async function first(n: Partial<Neighbour>, o: { gateway?: boolean; patience?: number } = {}): Promise<{ http: Server; port: number }> {
  const http = createServer((req, res) => { void beside(req, res, new URL(`http://x${req.url}`)).then((ours) => { if (!ours) { res.statusCode = 418; res.end('first'); } }, (e: unknown) => { if (res.headersSent) res.destroy(); else sendError(res, e instanceof ApiError ? e : new ApiError('internal', String(e))); }); });
  const beside = besideUs(http, { world: 'frontline', port: () => null, ...n }, () => '9.9.9.9', o.patience);
  if (o.gateway) http.on('upgrade', (req, socket) => { if (req.url?.startsWith('/frontline/')) return; socket.on('error', () => {}); socket.end('HTTP/1.1 101 ours\r\n\r\n'); });
  return { http, port: await listen(http) };
}
/** Knocks, and says what came back until the line was closed; `reset`: slams the door instead of waiting. */
function knock(port: number, path: string, o: { reset?: number; headers?: string } = {}): Promise<string> {
  return new Promise((resolve) => {
    let said = ''; const s: Socket = connect(port, '127.0.0.1', () => { s.write(`GET ${path} HTTP/1.1\r\nhost: x\r\nconnection: Upgrade\r\nupgrade: websocket\r\n${o.headers ?? ''}\r\n`); if (o.reset !== undefined) setTimeout(() => { s.resetAndDestroy(); }, o.reset); });
    s.on('data', (d) => { said += d.toString(); }); s.on('error', () => {}); s.on('close', () => { resolve(said); });
  });
}
const catching = async (work: () => Promise<void>): Promise<void> => { const had = process.listeners('uncaughtException'); process.removeAllListeners('uncaughtException'); process.on('uncaughtException', note); faults.length = 0; try { await work(); await wait(50); } finally { process.removeListener('uncaughtException', note); for (const l of had) process.on('uncaughtException', l); } expect(faults).toEqual([]); };

describe('the door to the second world', () => {
  it('survives whoever slams it, whatever he asked for, and whether or not anybody is there', () => catching(async () => {
    const slow = await listen(createServer()), there = await first({ port: () => slow }, { gateway: true }), gone = await first({}, { gateway: true }), early = await first({ port: () => slow });
    for (const path of ['/frontline/ws', '/frontline/nothing', '/frontline/wsx', '/ws', '/other']) for (const at of [there, gone, early]) for (let i = 0; i < 5; i++) await Promise.race([knock(at.port, path, { reset: i }), wait(200)]);
  }));
  it('answers everybody who wants a socket, also for what is not there, and before the game itself is open', async () => {
    const gone = await first({}, { gateway: true }), early = await first({});
    const said = async (port: number, path: string): Promise<string> => Promise.race([knock(port, path), wait(1500).then(() => 'nothing')]);
    expect(await said(gone.port, '/frontline/ws')).toMatch(/^HTTP\/1.1 503/);
    expect(await said(gone.port, '/frontline/nothing')).toMatch(/^HTTP\/1.1 404/);
    expect(await said(gone.port, '/frontline/wsx')).toMatch(/^HTTP\/1.1 404/);
    expect(await said(gone.port, '/ws')).toMatch(/^HTTP\/1.1 101 ours/);
    expect(await said(early.port, '/ws')).toMatch(/^HTTP\/1.1 503/);
  });
  it('does not wait for ever for one that is there and says nothing', async () => {
    const mute = createServer(); mute.on('upgrade', () => {}); mute.on('request', () => {});
    const at = await first({ port: ((p) => () => p)(await listen(mute)) }, { gateway: true, patience: 150 });
    expect(await Promise.race([knock(at.port, '/frontline/ws'), wait(1500).then(() => 'nothing')])).toMatch(/^HTTP\/1.1 504/);
    const r = await fetch(`http://127.0.0.1:${at.port}/frontline/api/config`); expect(r.status).toBe(503); expect(await r.json()).toMatchObject({ error: { code: 'unavailable' } });
  });
  it('one that has just gone is answered for, also in the middle of a word', async () => {
    const back = createServer((_, res) => { res.writeHead(200, { 'content-length': '100' }); res.write('half'); setTimeout(() => { res.destroy(); }, 20); }), port = await listen(back), at = await first({ port: () => port }, { gateway: true });
    await expect(fetch(`http://127.0.0.1:${at.port}/frontline/api/x`).then((r) => r.text())).rejects.toThrow();
    const nobody = await first({ port: () => 1 }, { gateway: true });
    expect(await knock(nobody.port, '/frontline/ws')).toMatch(/^HTTP\/1.1 503/); expect((await fetch(`http://127.0.0.1:${nobody.port}/frontline/api/x`)).status).toBe(503);
  });
  it('says who somebody is, whatever he says himself, and hands on what he brings and gets', async () => {
    const heard: { url?: string; from?: unknown; body: string }[] = [];
    const back = createServer((req, res) => { let body = ''; req.on('data', (d) => { body += String(d); }); req.on('end', () => { heard.push({ url: req.url, from: req.headers['x-forwarded-for'], body }); res.writeHead(201, { 'content-type': 'text/plain', 'x-made': 'yes' }); res.end('made'); }); });
    back.on('upgrade', (req, socket) => { heard.push({ url: req.url, from: req.headers['x-forwarded-for'], body: '' }); socket.on('error', () => {}); socket.end('HTTP/1.1 101 Switching Protocols\r\n\r\nhello'); });
    const port = await listen(back), at = await first({ port: () => port }, { gateway: true });
    const r = await fetch(`http://127.0.0.1:${at.port}/frontline/api/things?a=1`, { method: 'POST', body: '{"n":1}', headers: { 'x-forwarded-for': '1.2.3.4' } });
    expect([r.status, r.headers.get('x-made'), await r.text()]).toEqual([201, 'yes', 'made']);
    // In pieces, as long as nobody knows.
    await new Promise<void>((done, fail) => { const q = request({ host: '127.0.0.1', port: at.port, path: '/frontline/api/pieces', method: 'POST' }, (res) => { res.resume(); res.on('end', done); }); q.on('error', fail); q.write('one '); setTimeout(() => { q.end('two'); }, 20); });
    expect(await knock(at.port, '/frontline/ws?x=2', { headers: 'x-forwarded-for: 1.2.3.4\r\nX-Forwarded-For: 5.6.7.8\r\n' })).toMatch(/hello$/);
    expect(heard).toEqual([{ url: '/api/things?a=1', from: '9.9.9.9', body: '{"n":1}' }, { url: '/api/pieces', from: '9.9.9.9', body: 'one two' }, { url: '/ws?x=2', from: '9.9.9.9', body: '' }]);
  });
  it('whoever has gone is not waited for over there either', async () => {
    let left = false; const back = createServer((req) => { req.on('close', () => { left = true; }); }), port = await listen(back), at = await first({ port: () => port }, { gateway: true });
    const q = request({ host: '127.0.0.1', port: at.port, path: '/frontline/api/x' }); q.on('error', () => {}); q.end(); await wait(60); expect(left).toBe(false); q.destroy(); await wait(80); expect(left).toBe(true);
  });
});
