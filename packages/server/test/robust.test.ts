import { spawn } from 'node:child_process';
import { connect } from 'node:net';
import { fileURLToPath } from 'node:url';
import { FRONTIER, SANDBOX, type QuestDef } from '@frontier/shared';
import { afterEach, describe, expect, it } from 'vitest';
import { WebSocket } from 'ws';
import { createBot, type Bot } from '../../../tests/bots/client.ts';
import type { StartOptions } from '../src/server.ts';
import { bootServer, flatZone, sleep } from './helpers.ts';

/** What an attacker, a broken connection or one damaged character can do to everybody else: nothing. */
const cleanup: (() => unknown)[] = [];
afterEach(async () => { while (cleanup.length > 0) await cleanup.pop()!(); });

async function boot(opts: StartOptions = {}): Promise<Awaited<ReturnType<typeof bootServer>> & { logs: string[] }> {
  const logs: string[] = [], s = await bootServer({ log: (l) => logs.push(l), ...opts });
  cleanup.push(() => s.close());
  return Object.assign(s, { logs });
}
async function bot(url: string, name: string): Promise<Bot> {
  const b = await createBot({ url, name });
  cleanup.push(() => b.close());
  return b;
}

describe('raw connections', () => {
  /** Ask for an upgrade and tear the line apart before the answer. */
  const slam = (port: number, path: string): Promise<void> => new Promise((resolve) => {
    const s = connect(port, '127.0.0.1', () => {
      s.write(`GET ${path} HTTP/1.1\r\nHost: x\r\nConnection: Upgrade\r\nUpgrade: websocket\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\nSec-WebSocket-Version: 13\r\n\r\n`, () => { s.resetAndDestroy(); });
    });
    s.on('error', () => {});
    s.on('close', () => resolve());
  });

  it('an upgrade that is reset right away does not end the process, on any path', async () => {
    // A process of its own: this is about what kills one.
    const child = spawn(process.execPath, ['--import', 'tsx', 'packages/server/src/main.ts', '--ephemeral'], {
      cwd: fileURLToPath(new URL('../../..', import.meta.url)), env: { ...process.env, NODE_ENV: '', PORT: '0', REQUIRE_PERSISTENCE: '', MAX_SOCKETS_PER_ADDRESS: '3' }, stdio: ['ignore', 'pipe', 'pipe'],
    });
    cleanup.push(() => child.kill('SIGKILL'));
    let text = '';
    for (const stream of [child.stdout, child.stderr]) stream.on('data', (d) => { text += d; });
    while (!/listening on http:\/\/[\d.]+:(\d+)/.test(text) && child.exitCode === null) await sleep(50);
    const port = Number(/listening on http:\/\/[\d.]+:(\d+)/.exec(text)![1]);
    for (const path of ['/nope', '/ws', '/', '/ws?x', '/api/health']) {
      for (let i = 0; i < 60; i++) await slam(port, path);
      await Promise.all(Array.from({ length: 40 }, () => slam(port, path)));
    }
    await sleep(300);
    expect(child.exitCode, text.slice(-600)).toBeNull();
    expect((await fetch(`http://127.0.0.1:${port}/api/health`)).status).toBe(200);
    expect(text).not.toMatch(/crashed|uncaught/i);
  });

  it('one address cannot take all places, nor sit on many without joining', async () => {
    const s = await boot({ maxSocketsPerAddress: 10 }), open: WebSocket[] = [];
    cleanup.push(() => { for (const w of open) w.terminate(); });
    const knock = (): Promise<number> => new Promise((resolve) => {
      const w = new WebSocket(s.url);
      open.push(w);
      w.on('open', () => resolve(101));
      w.on('unexpected-response', (_, res) => resolve(res.statusCode!));
      w.on('error', () => resolve(0));
    });
    const answers = [];
    for (let i = 0; i < 12; i++) answers.push(await knock());
    // Fewer than ten: whoever has not even said who they are gets less room.
    const waiting = answers.filter((a) => a === 101).length;
    expect(waiting).toBeGreaterThanOrEqual(3);
    expect(waiting).toBeLessThan(8);
    expect(answers.at(-1)).toBe(429);
    // Joining makes room for the next one, up to the limit.
    let joined = 0;
    for (const w of open) if (w.readyState === WebSocket.OPEN) { w.send(JSON.stringify({ t: 'join', name: `Guest ${'abcdefghijkl'[joined++]}` })); }
    await sleep(200);
    for (let i = 0; i < 10; i++) { const a = await knock(); if (a === 101) { open.at(-1)!.send(JSON.stringify({ t: 'join', name: `Guest ${'abcdefghijklmnopq'[joined++]}` })); await sleep(60); } }
    expect(joined).toBe(10);
    expect(await knock()).toBe(429);
    // Someone leaves, someone comes.
    open[0]!.close();
    await sleep(100);
    expect(await knock()).toBe(101);
    // And whoever never says a word has to go soon.
    await sleep(5600);
    expect(open.at(-1)!.readyState).toBeGreaterThanOrEqual(WebSocket.CLOSING);
  }, 20_000);
});

describe('one broken thing', () => {
  it('a player whose state makes the server stumble is put out; everyone else plays on', async () => {
    const s = await boot({ zones: [SANDBOX, FRONTIER] }), good = await bot(s.url, 'Good'), bad = await bot(s.url, 'Bad');
    let snaps = 0;
    good.onSnap = () => { snaps++; };
    const p = [...s.world.startZone.players.values()].find((x) => x.name === 'Bad')!;
    // A quest as an older version may have stored it.
    p.quests = { active: [{ def: { id: 'cull:old', name: 'Old quest' } as unknown as QuestDef, progress: 0, status: 'active' }], cooldowns: {} };
    await bad.waitFor('the door', () => bad.messages.some((m) => m.t === 'error'), 3000).catch(() => {});
    snaps = 0;
    await sleep(1000);
    expect(snaps).toBeGreaterThan(15);
    expect(s.world.startZone.players.has(p.id)).toBe(false);
    expect(s.world.startZone.players.has(good.id)).toBe(true);
    expect(s.logs.filter((l) => /failed/.test(l)).join('\n')).toMatch(/Bad/);
    expect(await (await fetch(`${s.http}/api/health`)).json()).toMatchObject({ ok: true });
  });

  it('so is an enemy, and another one takes its place', async () => {
    const s = await boot({ zones: [flatZone(100, [{ enemy: 'skirmisher', x: 20, z: 0, roam: 2, respawnMs: 60_000 }, { enemy: 'brute', x: -20, z: 0, roam: 2 }])] });
    const a = await bot(s.url, 'Asta'), zone = s.world.startZone;
    await a.waitFor('enemies', () => a.entities.size === 3);
    const e = [...zone.enemies.values()].find((x) => x.def.id === 'skirmisher')!;
    (e as { ai: unknown }).ai = null;
    await a.waitFor('its end', () => !a.entities.has(e.id));
    let snaps = 0;
    a.onSnap = () => { snaps++; };
    await sleep(1000);
    expect(snaps).toBeGreaterThan(15);
    expect([...zone.enemies.values()].map((x) => x.def.id)).toEqual(['brute']);
    expect(zone.slots[0]).toMatchObject({ entityId: null, respawnAt: expect.any(Number) });
    expect(zone.slots[0]!.respawnAt).toBeLessThan(zone.now + 60_000);
    expect(s.logs.join('\n')).toMatch(/Skirmisher/);
  });

  it('when every tick fails the server says so and stops, instead of pretending', async () => {
    let unsaved: readonly string[] | null = null;
    const s = await boot({ zones: [flatZone(50)], onGiveUp: (u) => { unsaved = u; } }), a = await bot(s.url, 'Asta');
    Object.defineProperty(s.world.startZone, 'slots', { get() { throw new Error('the spawn list is gone'); } });
    await sleep(1500);
    // Not at the first stumble, and until then everyone is still served.
    expect(unsaved).toBeNull();
    expect(a.closed).toBeNull();
    await a.waitFor('the end', () => a.closed !== null, 10_000).catch(() => {});
    await sleep(200);
    expect(unsaved).toEqual([]);
    expect(s.logs.join('\n')).toMatch(/spawn list is gone[\s\S]*stopping the server/);
  }, 20_000);
});
