import type { ServerMsg } from '@frontier/shared';
import { beforeAll, describe, expect, it } from 'vitest';
import { WebSocket } from 'ws';
import type { PlayerEntity } from '../../packages/server/src/sim/entities.ts';
import { FRONTIER, SANDBOX } from '@frontier/shared';
import { boot, createDatabase, createHero, play, sleep, sql, until, type Hero, type TestServer } from './support.ts';

/** Leaving and coming back must not be worth anything: no fresh cooldowns, no escaped fights, no extra steps. */
let db: string;
beforeAll(async () => { db = await createDatabase('reconnect'); });
const world = (over = {}): Promise<TestServer> => boot(db, { zones: [SANDBOX, FRONTIER], devCommands: true, ...over });
const inWorld = (s: TestServer, h: Hero): PlayerEntity | undefined => [...s.world.zones.values()].flatMap((z) => [...z.players.values()]).find((p) => p.characterId === h.character.id);

/** A client without manners: joins, runs its script, and can vanish at any moment. */
async function raw(s: TestServer, h: Hero, onWelcome: (send: (m: unknown) => void, m: Extract<ServerMsg, { t: 'welcome' }>) => void): Promise<{ ws: WebSocket; messages: ServerMsg[] }> {
  const ws = new WebSocket(s.url), messages: ServerMsg[] = [];
  await new Promise((resolve, reject) => { ws.once('open', resolve); ws.once('error', reject); });
  ws.on('error', () => {});
  ws.on('message', (d) => { const m = JSON.parse(String(d)) as ServerMsg; messages.push(m); if (m.t === 'welcome') onWelcome((x) => ws.send(JSON.stringify(x)), m); });
  ws.send(JSON.stringify({ t: 'join', token: h.token, characterId: h.character.id }));
  return { ws, messages };
}

describe('coming back', () => {
  it('a cooldown runs on while one is away', async () => {
    const s = await world(), h = await createHero(s.api, 'ranger');
    const a = await play(s.url, h);
    a.send({ t: 'dev', cmd: { k: 'teleport', x: 0, z: 262 } });
    await sleep(300);
    await a.close();
    let dashes = 0, refused = 0;
    const from = { x: inWorld(s, h)?.move.x ?? 0, t: performance.now() };
    while (performance.now() - from.t < 3000) {
      const { ws, messages } = await raw(s, h, (send) => { send({ t: 'input', c: [[1, 0, 0, Math.PI / 2, 0]] }); send({ t: 'cast', req: 1, abil: 'disengage', target: null, seq: 1 }); for (let i = 0; i < 10; i++) send({ t: 'input', c: [[2 + i * 2, 0, 0, Math.PI / 2, 0], [3 + i * 2, 0, 0, Math.PI / 2, 0]] }); });
      await until('an answer', () => messages.some((m) => m.t === 'castResult' || m.t === 'error') || ws.readyState !== WebSocket.OPEN, 3000);
      for (const m of messages) if (m.t === 'castResult') { if (m.ok) dashes++; else refused++; }
      await sleep(120);
      ws.close();
      await sleep(30);
    }
    expect(dashes).toBe(1);
    expect(refused).toBeGreaterThan(0);
    expect(Math.abs(inWorld(s, h)!.move.x - from.x)).toBeLessThan(12);
  });

  it('who drops out of a fight stays in it: standing, hurtable, and saved', async () => {
    const s = await world(), h = await createHero(s.api);
    const a = await play(s.url, h), p = inWorld(s, h)!;
    const zone = s.world.zones.get('frontier')!, foe = [...zone.enemies.values()].find((e) => e.def.id === 'skirmisher' && e.slot?.spawn.node === 'dawnhold')!;
    a.send({ t: 'dev', cmd: { k: 'teleport', x: foe.move.x + 1.5, z: foe.move.z } });
    await until('a fight', () => p.self.combat && foe.target === p.id);
    a.input.mx = 1;
    await sleep(100);
    const hp = p.hp;
    a.cut();
    await sleep(300);
    expect(inWorld(s, h)).toBe(p);
    const at = { x: p.move.x, z: p.move.z };
    await until('a blow', () => p.hp < hp - 1);
    expect(Math.hypot(p.move.x - at.x, p.move.z - at.z)).toBeLessThan(0.6);
    // The same body, with the same wounds and the same enemy.
    const b = await play(s.url, h);
    expect(b.id).toBe(p.id);
    expect(b.me.hp).toBeLessThan(hp);
    expect(foe.threat.entries.has(p.id)).toBe(true);
    await sleep(300);
    expect((await sql(db, 'select count(*)::int as n from characters where id = $1', [h.character.id]))[0]!.n).toBe(1);
  });

  it('nobody stays for ever, and who has nothing to run from goes at once', async () => {
    const s = await world({ lingerMs: 1500 }), h = await createHero(s.api, 'ranger');
    const a = await play(s.url, h);
    await sleep(200);
    await a.close();
    await sleep(100);
    expect(inWorld(s, h)).toBeUndefined();
    const b = await play(s.url, h);
    b.cast('disengage', null);
    await b.waitFor('the cooldown', () => b.self.cds.disengage !== undefined);
    await b.close();
    await sleep(500);
    expect(inWorld(s, h)).toBeDefined();
    await until('the end of the wait', () => inWorld(s, h) === undefined, 4000);
    // Gone and stored: the next visit starts from the database again.
    const c = await play(s.url, h);
    expect(c.me.n).toBe(h.character.name);
  });

  it('a shutdown saves those who linger, and a deleted character does not linger', async () => {
    const s = await world(), h = await createHero(s.api, 'ranger'), gone = await createHero(s.api, 'ranger');
    for (const x of [h, gone]) {
      const b = await play(s.url, x);
      b.send({ t: 'dev', cmd: { k: 'level', level: 7 } });
      b.cast('disengage', null);
      await b.waitFor('the cooldown', () => b.self.cds.disengage !== undefined && b.me.lvl === 7);
      b.cut();
    }
    await sleep(200);
    expect(inWorld(s, h)).toBeDefined();
    expect((await s.api.call('DELETE', `/api/characters/${gone.character.id}`, { confirmName: gone.character.name }, gone.token)).status).toBe(204);
    expect(inWorld(s, gone)).toBeUndefined();
    expect(await s.close()).toEqual([]);
    expect(await sql(db, 'select level from characters where id = $1', [h.character.id])).toEqual([{ level: 7 }]);
  });

  it('changing hands again and again does not make anyone faster', async () => {
    const s = await world(), h = await createHero(s.api), a = await play(s.url, h);
    a.send({ t: 'dev', cmd: { k: 'teleport', x: -60, z: 262 } });
    await sleep(300);
    const p = inWorld(s, h)!, from = { x: p.move.x, t: performance.now() }, open: WebSocket[] = [];
    while (performance.now() - from.t < 4000) {
      const { ws } = await raw(s, h, (send) => { let seq = 0; const pump = (): void => { if (ws.readyState === WebSocket.OPEN) send({ t: 'input', c: Array.from({ length: 12 }, () => [++seq, 1, 0, 0, 0]) }); }; pump(); setTimeout(pump, 40); });
      open.push(ws);
      await sleep(90);
    }
    const speed = Math.abs(p.move.x - from.x) / ((performance.now() - from.t) / 1000);
    for (const w of open) w.terminate();
    console.log(`taken over ${open.length} times in 4 s: ${speed.toFixed(2)} m/s`);
    expect(speed).toBeLessThan(6.6 * 1.05);
  });

  it('a character can only be entered so often', async () => {
    const s = await world({ rateLimitScale: 1 }), h = await createHero(s.api), codes: string[] = [];
    for (let i = 0; i < 14; i++) {
      const { ws, messages } = await raw(s, h, () => {});
      await until('an answer', () => messages.some((m) => m.t === 'welcome' || m.t === 'error'), 3000);
      codes.push(messages.map((m) => (m.t === 'error' ? m.code : m.t)).find((t) => t === 'welcome' || t === 'unavailable')!);
      ws.close();
      await sleep(20);
    }
    expect(codes.slice(0, 5)).toEqual(Array(5).fill('welcome'));
    expect(codes.filter((c) => c === 'unavailable').length).toBeGreaterThan(2);
  });
});
