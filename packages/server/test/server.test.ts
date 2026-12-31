import { AOI_ENTER, AOI_LEAVE, PLAYER_SPEED, resolveCollisions, type EntityFull, type ServerMsg, type WireCommand } from '@frontier/shared';
import { mkdtemp, mkdir, rm, symlink, utimes, writeFile } from 'node:fs/promises';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { brotliCompressSync, brotliDecompressSync, gunzipSync, gzipSync } from 'node:zlib';
import { afterEach, describe, expect, it } from 'vitest';
import { WebSocket } from 'ws';
import { createBot, type Bot, type BotOptions } from '../../../tests/bots/client.ts';
import { startServer, type StartOptions } from '../src/server.ts';
import { bootServer, flatZone, sleep } from './helpers.ts';

/** Everything below talks to a real server over real sockets; cleanup runs in reverse order. */
const cleanup: (() => Promise<unknown>)[] = [];
afterEach(async () => { while (cleanup.length > 0) await cleanup.pop()!(); });

async function boot(opts?: StartOptions): ReturnType<typeof bootServer> {
  const server = await bootServer(opts);
  cleanup.push(() => server.close());
  return server;
}
async function bot(opts: BotOptions): Promise<Bot> {
  const b = await createBot(opts);
  cleanup.push(() => b.close());
  return b;
}
const notices = (b: Bot): string[] => b.messages.flatMap((m) => (m.t === 'notice' ? [m.text] : []));
const ofType = <T extends ServerMsg['t']>(b: Bot, t: T): Extract<ServerMsg, { t: T }>[] => b.messages.filter((m): m is Extract<ServerMsg, { t: T }> => m.t === t);

interface Health { ok: boolean; tick: number; players: number; tickMs: Record<string, number>; interval: Record<string, number>; uptime: number }
const health = async (http: string): Promise<Health> => (await fetch(`${http}/api/health`)).json() as Promise<Health>;

describe('startup rules', () => {
  it('refuses to run without persistence unless --ephemeral, and never in production', async () => {
    await expect(startServer({ production: false })).rejects.toThrow(/DATABASE_URL is not set/);
    await expect(startServer({ production: true, ephemeral: true })).rejects.toThrow(/refused when NODE_ENV=production/);
  });
});

describe('http', () => {
  it('serves health, 404s the rest, and only upgrades /ws', async () => {
    const s = await boot();
    await sleep(300);
    const body = await health(s.http);
    expect(body).toMatchObject({ ok: true, players: 0, tick: expect.any(Number), uptime: expect.any(Number) });
    expect(Object.keys(body.tickMs)).toEqual(['mean', 'p95', 'p99', 'max']);
    expect(Object.keys(body.interval)).toEqual(['mean', 'p95']);
    expect((await fetch(`${s.http}/api/secrets`)).status).toBe(404);
    const ws = new WebSocket(`ws://127.0.0.1:${s.port}/other`);
    await expect(new Promise((resolve, reject) => { ws.on('open', resolve); ws.on('error', reject); })).rejects.toThrow(/404/);
  });

  it('serves static files without ever leaving the folder', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'frontier-static-'));
    cleanup.push(() => rm(dir, { recursive: true }));
    await mkdir(join(dir, 'dist/assets'), { recursive: true });
    await writeFile(join(dir, 'dist/index.html'), '<title>Frontier</title>');
    await writeFile(join(dir, 'dist/assets/app.js'), 'ok');
    await writeFile(join(dir, 'secret.txt'), 'secret');
    // Windows lets only administrators and developers make links. Then there is none to follow, which is just as well.
    await symlink(join(dir, 'secret.txt'), join(dir, 'dist/link.txt')).catch((err: NodeJS.ErrnoException) => { if (err.code !== 'EPERM') throw err; });
    const s = await boot({ staticDir: join(dir, 'dist') });
    // Raw requests: fetch() would normalise the interesting paths away.
    const get = (path: string): Promise<{ status: number; body: string }> => new Promise((resolve, reject) => {
      request({ port: s.port, path }, (res) => { let body = ''; res.on('data', (d) => { body += d; }); res.on('end', () => resolve({ status: res.statusCode!, body })); }).on('error', reject).end();
    });
    expect(await get('/')).toEqual({ status: 200, body: '<title>Frontier</title>' });
    expect(await get('/assets/app.js')).toEqual({ status: 200, body: 'ok' });
    for (const path of ['/../secret.txt', '/%2e%2e/secret.txt', '/..%2fsecret.txt', '/assets/..%2f..%2fsecret.txt', '/link.txt', '/index.html::$DATA', '/C:/Windows/win.ini', '/%00', '/%zz', '//secret.txt']) {
      expect((await get(path)).status, path).toBe(404);
    }
  });
});

describe('packed files', () => {
  it('go to whoever takes them, and only as long as they are what the file says', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'frontier-packed-')), app = 'const words = "'.concat('word '.repeat(500), '";');
    cleanup.push(() => rm(dir, { recursive: true }));
    await mkdir(join(dir, 'assets'));
    await writeFile(join(dir, 'assets/app.js'), app); await writeFile(join(dir, 'assets/app.js.br'), brotliCompressSync(app)); await writeFile(join(dir, 'assets/app.js.gz'), gzipSync(app));
    await writeFile(join(dir, 'assets/land.bin'), 'land'); await writeFile(join(dir, 'assets/land.bin.gz'), 'nobody asked for it');
    const s = await boot({ staticDir: dir });
    const get = (path: string, accept?: string, method = 'GET'): Promise<{ coding: string | undefined; length: number; vary: string | undefined; body: Buffer }> => new Promise((resolve, reject) => {
      request({ port: s.port, path, method, headers: accept === undefined ? {} : { 'accept-encoding': accept } }, (res) => { const parts: Buffer[] = []; res.on('data', (d: Buffer) => parts.push(d)); res.on('end', () => resolve({ coding: res.headers['content-encoding'], length: Number(res.headers['content-length']), vary: res.headers.vary, body: Buffer.concat(parts) })); }).on('error', reject).end();
    });
    const br = await get('/assets/app.js', 'gzip, deflate, br, zstd'), gz = await get('/assets/app.js', 'gzip, deflate'), plain = await get('/assets/app.js');
    expect([br.coding, gz.coding, plain.coding]).toEqual(['br', 'gzip', undefined]);
    expect([brotliDecompressSync(br.body).toString(), gunzipSync(gz.body).toString(), plain.body.toString()]).toEqual([app, app, app]);
    for (const r of [br, gz, plain]) expect([r.length, r.vary]).toEqual([r.body.length, 'accept-encoding']);
    expect((await get('/assets/app.js', 'br', 'HEAD'))).toMatchObject({ coding: 'br', length: br.length });
    expect((await get('/assets/app.js', 'br;q=0, gzip;q=0.5')).coding).toBe('gzip');
    expect((await get('/assets/app.js', 'identity')).coding).toBeUndefined();
    expect(await get('/assets/land.bin', 'gzip')).toMatchObject({ coding: undefined, body: Buffer.from('land') });
    // Built again, and not packed again.
    await utimes(join(dir, 'assets/app.js'), new Date(Date.now() + 5000), new Date(Date.now() + 5000));
    expect((await get('/assets/app.js', 'br, gzip')).body.toString()).toBe(app);
  });
});

describe('timing', () => {
  it('ticks at 20 Hz with a mean interval of 50 ms +/- 2 ms under player load', async () => {
    const s = await boot();
    const bots = await Promise.all([0, 1, 2, 3].map((i) => bot({ url: s.url, name: `Runner ${'abcd'[i]}` })));
    bots.forEach((b, i) => { b.input.mx = Math.sin(i); b.input.mz = -Math.cos(i); });
    const times: number[] = [];
    bots[0]!.onSnap = (snap) => { times.push(snap.time); };
    await sleep(4000);
    const { interval, duration } = s.stats();
    expect(interval.mean).toBeGreaterThan(48);
    expect(interval.mean).toBeLessThan(52);
    expect(duration.mean).toBeLessThan(10);
    expect(times.length).toBeGreaterThan(74);
    // Simulated time is perfectly even, whatever the machine does.
    for (let i = 1; i < times.length; i++) expect(Math.abs(times[i]! - times[i - 1]! - 50 * Math.round((times[i]! - times[i - 1]!) / 50))).toBeLessThan(0.02);
  });
});

describe('snapshots', () => {
  it('welcomes a player and then sends only what changed', async () => {
    const s = await boot();
    const a = await bot({ url: s.url, name: 'Asta', classId: 'ranger' });
    expect(ofType(a, 'welcome')[0]).toMatchObject({ id: a.id, zone: 'sandbox', dev: true, ephemeral: true, you: { k: 'player', d: 'ranger', n: 'Asta', lvl: 1 }, self: { res: 60, mres: 100 }, inv: { bag: [] } });
    expect(Math.hypot(a.me.x, a.me.z - 13.2)).toBeLessThan(2);
    await a.waitFor('enemies', () => a.entities.size === 8);

    let shadow = new Map<number, EntityFull>([...a.entities].map(([id, e]) => [id, structuredClone(e)]));
    let fields = 0, snaps = 0, compared = 0;
    const redundant: string[] = [];
    a.onSnap = (snap) => {
      snaps++;
      for (const d of snap.upd ?? []) {
        const { id, ...rest } = d;
        for (const [k, v] of Object.entries(rest)) {
          fields++;
          if (Object.is(shadow.get(id)?.[k as keyof EntityFull], v)) redundant.push(`${id}.${k}`);
        }
        if (id === a.id && ('x' in d || 'z' in d || 'yaw' in d)) redundant.push('own motion');
      }
      shadow = new Map([...a.entities].map(([id, e]) => [id, structuredClone(e)]));
      // The rebuilt world must equal the server's, field for field, whenever we catch the same tick.
      const zone = s.world.startZone;
      if (snap.tick !== zone.tick) return;
      compared++;
      for (const e of zone.enemies.values()) expect(a.entities.get(e.id)).toEqual(e.wire);
    };
    await sleep(3000);
    expect(redundant).toEqual([]);
    expect(snaps).toBeGreaterThan(50);
    expect(compared).toBeGreaterThan(20);
    // 7 enemies x 12 fields would be 84 per snapshot without deltas.
    expect(fields / snaps).toBeLessThan(25);
  });

  it('shows enemies roaming, outside colliders and away from the player spawn', async () => {
    const s = await boot();
    const a = await bot({ url: s.url });
    await a.waitFor('enemies', () => a.entities.size === 8);
    const seen = new Map<number, { x: number; z: number; far: number }>();
    const zone = s.world.startZone;
    a.onSnap = () => {
      for (const e of a.entities.values()) {
        if (e.k !== 'enemy') continue;
        const first = seen.get(e.id) ?? { x: e.x, z: e.z, far: 0 };
        first.far = Math.max(first.far, Math.hypot(e.x - first.x, e.z - first.z));
        seen.set(e.id, first);
        const p = resolveCollisions(zone.collision, e.x, e.z, zone.enemies.get(e.id)!.radius);
        expect(Math.hypot(p.x - e.x, p.z - e.z)).toBeLessThan(0.002);
        expect(Math.hypot(e.x - zone.def.spawn.x, e.z - zone.def.spawn.z)).toBeGreaterThan(3.99);
      }
    };
    // Some stop to scratch themselves first, or to look about: in the end everyone has gone somewhere.
    const gone = (): number => [...seen.values()].filter((v) => v.far > 0.25).length;
    for (let i = 0; i < 40 && gone() < 7; i++) await sleep(1000);
    expect(gone()).toBe(7);
  });

  it('applies interest range with hysteresis and drops players who disconnect', async () => {
    const zone = flatZone();
    const s = await boot({ zones: [zone] });
    const a = await bot({ url: s.url, zoneDef: zone, name: 'Anchor' });
    const b = await bot({ url: s.url, zoneDef: zone, name: 'Mover' });
    const sees = (): boolean => a.entities.has(b.id);
    const go = async (x: number): Promise<void> => {
      b.send({ t: 'dev', cmd: { k: 'teleport', x, z: 0 } });
      await b.waitFor(`teleport to ${x}`, () => Math.abs((b.server?.x ?? 0) - x) < 0.01);
      await sleep(120);
    };
    const inside = AOI_ENTER - 3, between = (AOI_ENTER + AOI_LEAVE) / 2, outside = AOI_LEAVE + 3;
    await a.waitFor('mover', sees);
    await go(between);
    expect(sees()).toBe(true);
    await go(outside);
    expect(sees()).toBe(false);
    await go(between);
    expect(sees()).toBe(false);
    await go(inside);
    expect(sees()).toBe(true);
    expect(a.entities.get(b.id)).toMatchObject({ n: 'Mover', x: inside });
    await b.close();
    await a.waitFor('mover to leave', () => !sees());
    expect(s.world.startZone.players.size).toBe(1);
  });
});

describe('movement over the wire', () => {
  it('reconciles within 5 cm at 120 ms simulated RTT with jitter, through turns, jumps and rocks', async () => {
    const s = await boot({ simLatencyMs: 120, simJitterMs: 15 });
    const a = await bot({ url: s.url });
    await sleep(500);
    expect(a.rtt).toBeGreaterThan(115);
    a.resetStats();
    for (const [x, z] of [[-6.5, 3.5], [7.2, 1], [0, 0], [0, 12]] as const) {
      a.input.jump = true;
      for (let i = 0; i < 14; i++) { a.moveToward(x, z); await sleep(60); }
    }
    a.stop();
    const run = a.reconcileStats();
    expect(run.count).toBeGreaterThan(50);
    expect(run.max).toBeLessThan(0.05);
    await sleep(400);
    // At rest both sides agree on the exact spot, and it is a different one than where we began.
    expect(Math.hypot(a.predicted.x - a.server!.x, a.predicted.z - a.server!.z)).toBeLessThan(0.001);
  });

  it('shows other players running, jumping and stopping', async () => {
    const s = await boot();
    const a = await bot({ url: s.url });
    const b = await bot({ url: s.url });
    await a.waitFor('b', () => a.entities.has(b.id));
    b.input.mz = -1; b.input.jump = true;
    await a.waitFor('run', () => a.entities.get(b.id)!.spd > PLAYER_SPEED * 0.95);
    await a.waitFor('jump', () => a.entities.get(b.id)!.h > 0.5);
    await a.waitFor('landing', () => a.entities.get(b.id)!.h === 0);
    b.stop();
    await a.waitFor('stop', () => a.entities.get(b.id)!.spd === 0);
    expect(Math.hypot(a.entities.get(b.id)!.x - b.server!.x, a.entities.get(b.id)!.z - b.server!.z)).toBeLessThan(0.01);
  });

  it('bounds a client that sends commands 10x too fast', async () => {
    const zone = flatZone();
    const s = await boot({ zones: [zone] });
    const cheat = await bot({ url: s.url, zoneDef: zone, drive: false });
    await sleep(1200);
    let seq = 0;
    const from = { x: cheat.server!.x, z: cheat.server!.z };
    const start = performance.now();
    // 600 commands per second, against a legal 60.
    while (performance.now() - start < 3000) {
      const due = Math.floor((performance.now() - start) * 0.6);
      while (seq < due) {
        const c: WireCommand[] = [];
        while (c.length < 30 && seq < due) c.push([++seq, 0, 1, 0, 0]);
        cheat.send({ t: 'input', c });
      }
      await sleep(15);
    }
    const elapsed = (performance.now() - start) / 1000;
    await sleep(60);
    const travelled = Math.hypot(cheat.server!.x - from.x, cheat.server!.z - from.z);
    expect(seq).toBeGreaterThan(1500);
    // One extra tick of slack: the last snapshot may cover the 50 ms after we stopped the clock.
    expect(travelled).toBeLessThan(PLAYER_SPEED * (elapsed + 0.05) * 1.05);
    // ...and it is not simply frozen: honest speed is still granted.
    expect(travelled).toBeGreaterThan(PLAYER_SPEED * elapsed * 0.9);
    expect(cheat.closed).toBeNull();
  });
});

describe('hostile and chatty clients', () => {
  it('disconnects garbage, floods and oversized frames without disturbing anyone else', async () => {
    const s = await boot();
    const good = await bot({ url: s.url, name: 'Honest' });
    const garbage = await bot({ url: s.url, name: 'Garbage' });
    const flood = await bot({ url: s.url, name: 'Flood' });
    const huge = await bot({ url: s.url, name: 'Huge' });
    await good.waitFor('everyone', () => [...good.entities.values()].filter((e) => e.k === 'player').length === 4);

    garbage.sendRaw('{"t":"input","c":"all"}');
    await garbage.waitFor('error', () => ofType(garbage, 'error').some((m) => m.code === 'invalid_message'));
    for (let i = 0; i < 20; i++) garbage.sendRaw(i % 2 ? '{{{' : '{"t":"godmode"}');
    for (let i = 0; i < 2000; i++) flood.send({ t: 'ping', c: i });
    huge.sendRaw(JSON.stringify({ t: 'chat', text: 'x'.repeat(100_000) }));

    for (const [b, code] of [[garbage, 1008], [flood, 1008], [huge, 1009]] as const) {
      await sleep(0);
      await expect(b.waitFor('never', () => false, 3000)).rejects.toThrow('connection closed');
      expect(b.closed!.code).toBe(code);
    }
    expect(ofType(flood, 'error').some((m) => m.code === 'kicked')).toBe(true);
    await good.waitFor('others gone', () => [...good.entities.values()].filter((e) => e.k === 'player').length === 1);
    expect(good.closed).toBeNull();
    expect((await health(s.http)).players).toBe(1);
  });

  it('ignores intents before join, answers pings, and refuses a second join', async () => {
    const s = await boot();
    const ws = new WebSocket(s.url);
    const got: ServerMsg[] = [];
    ws.on('message', (d) => got.push(JSON.parse(String(d)) as ServerMsg));
    cleanup.push(async () => ws.terminate());
    await new Promise((resolve) => { ws.once('open', resolve); });
    ws.send(JSON.stringify({ t: 'dev', cmd: { k: 'heal' } }));
    ws.send(JSON.stringify({ t: 'ping', c: 7 }));
    await sleep(150);
    expect(got).toEqual([{ t: 'pong', c: 7, s: expect.any(Number) }]);
    ws.send(JSON.stringify({ t: 'join', name: 'Twice', classId: 'mage' }));
    ws.send(JSON.stringify({ t: 'join', name: 'Twice', classId: 'mage' }));
    await sleep(150);
    expect(got.filter((m) => m.t === 'welcome')).toHaveLength(1);
    expect(got).toContainEqual(expect.objectContaining({ t: 'error', code: 'already_joined' }));
    expect(s.world.startZone.players.size).toBe(1);
  });

  it('gives duplicate names a suffix and relays chat with a speech event', async () => {
    const s = await boot();
    const a = await bot({ url: s.url, name: 'Asta' });
    const b = await bot({ url: s.url, name: 'Asta' });
    expect(b.me.n).toBe('Asta 2');
    b.send({ t: 'chat', text: 'hello\u202e there' });
    await a.waitFor('chat', () => ofType(a, 'chat').length > 0);
    expect(ofType(a, 'chat')[0]).toEqual({ t: 'chat', from: 'Asta 2', text: 'hello there', ch: 'say' });
    await a.waitFor('bubble', () => a.events.some((e) => e.e === 'say' && e.id === b.id));
  });
});

describe('dev commands and stubs', () => {
  it('teleports with a zone message and a full resend, and resets the scene', async () => {
    const s = await boot();
    const a = await bot({ url: s.url });
    await a.waitFor('enemies', () => a.entities.size === 8);
    const oldIds = [...a.entities.values()].filter((e) => e.k === 'enemy').map((e) => e.id);
    a.send({ t: 'dev', cmd: { k: 'teleport', x: 400, z: -6 } });
    await a.waitFor('zone message', () => ofType(a, 'zone').length === 1);
    await a.waitFor('resend', () => a.entities.size === 8);
    // Clamped into the field, and the player's own record is part of the resend.
    expect(a.server!.x).toBeCloseTo(15.55, 2);
    expect(a.entities.get(a.id)).toMatchObject({ x: 15.55, z: -6 });
    a.send({ t: 'dev', cmd: { k: 'scene', id: 'combat_sandbox' } });
    await a.waitFor('scene', () => ofType(a, 'zone').length === 2 && a.entities.size === 8);
    expect(a.server!.z).toBeCloseTo(13.2, 2);
    for (const id of oldIds) expect(a.entities.has(id)).toBe(false);
    a.send({ t: 'dev', cmd: { k: 'scene', id: 'active_siege' } });
    await a.waitFor('the frontier', () => ofType(a, 'zone').at(-1)?.zone === 'frontier' && ofType(a, 'sieges').at(-1)?.sieges.length === 1);
  });

  it('refuses dev commands when they are disabled, and names the reason a cast is declined', async () => {
    const s = await boot({ devCommands: false });
    const a = await bot({ url: s.url });
    const before = { x: a.server!.x, z: a.server!.z };
    a.send({ t: 'dev', cmd: { k: 'teleport', x: 0, z: 0 } });
    await a.waitFor('refusal', () => notices(a).some((n) => n.includes('disabled')));
    expect(a.server).toMatchObject(before);
    a.send({ t: 'cast', req: 5, abil: 'shield_slam', target: null, seq: a.lastSeq });
    await a.waitFor('castResult', () => ofType(a, 'castResult').length > 0);
    expect(ofType(a, 'castResult')[0]).toEqual({ t: 'castResult', req: 5, ok: false, reason: 'noTarget' });
  });
});
