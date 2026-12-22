import { randomUUID } from 'node:crypto';
import { rollItem } from '@frontier/shared';
import { beforeAll, describe, expect, it } from 'vitest';
import type { Bot } from '../bots/client.ts';
import { admin, boot, createDatabase, createHero, createProxy, play, sleep, sql, until } from './support.ts';

let db: string;
beforeAll(async () => { db = await createDatabase('outage'); });
const notices = (b: Bot): string[] => b.messages.flatMap((m) => (m.t === 'notice' ? [m.text] : []));

describe('the database goes away while people are playing', () => {
  it.each(['refuse', 'silent'] as const)('%s: play goes on, nobody new gets in, and everything is saved when it returns', async (how) => {
    const proxy = await createProxy(db);
    const s = await boot(proxy.url, { saveEveryMs: 300 });
    const hero = await createHero(s.api), late = await createHero(s.api);
    const b = await play(s.url, hero);
    const health = (): Promise<{ status: number; body: any }> => s.api.call('GET', '/api/health');
    expect(await health()).toMatchObject({ status: 200, body: { ok: true, db: true } });

    await proxy.cut(how);
    b.send({ t: 'dev', cmd: { k: 'giveItem', base: 'charm', ilvl: 4 } });
    b.send({ t: 'dev', cmd: { k: 'level', level: 5 } });
    await until('the outage to be noticed', async () => { const h = await health(); return h.status === 503 && h.body.unsaved === 1; }, 15_000);
    expect((await health()).body).toMatchObject({ ok: false, db: false });
    await expect(play(s.url, late)).rejects.toThrow('1008 unavailable');
    for (const [method, path, body] of [['GET', '/api/characters'], ['POST', '/api/auth/login', { username: 'a', password: 'b' }], ['POST', '/api/characters', { name: 'Newcomer', classId: 'mage' }]] as const) {
      expect(await s.api.call(method, path, body, hero.token)).toMatchObject({ status: 503, body: { error: { code: 'unavailable' } } });
    }
    // Still playing, and what happens now is kept as well.
    const tick = b.lastSnap!.tick;
    b.send({ t: 'dev', cmd: { k: 'giveItem', base: 'ember', ilvl: 4 } });
    await b.waitFor('both items', () => b.events.filter((e) => e.e === 'loot').length === 2);
    await b.waitFor('the warning', () => notices(b).some((n) => n.includes('cannot save right now')), 10_000);
    expect(b.lastSnap!.tick).toBeGreaterThan(tick);
    // Leaving during the outage must not lose anything either.
    await b.close();
    await until('leaving', () => s.world.startZone.players.size === 0);
    expect((await health()).body.unsaved).toBe(1);
    expect(await sql(db, 'select uid from character_items where character_id = $1', [hero.character.id])).toHaveLength(0);

    await proxy.restore();
    await until('recovery', async () => (await health()).status === 200, 15_000);
    await until('the backlog', async () => (await health()).body.unsaved === 0);
    expect(await sql(db, 'select base from character_items where character_id = $1 order by bag_pos', [hero.character.id])).toEqual([{ base: 'charm' }, { base: 'ember' }]);
    const back = await play(s.url, hero);
    expect(back.me.lvl).toBe(5);
    await play(s.url, late);
  }, 60_000);

  it('a dropped connection is repaired without anybody noticing', async () => {
    const proxy = await createProxy(db);
    const s = await boot(proxy.url, { saveEveryMs: 100 });
    const hero = await createHero(s.api);
    const b = await play(s.url, hero);
    b.input.mz = -1;
    for (let i = 0; i < 5; i++) {
      await proxy.cut('refuse');
      await proxy.restore();
      b.send({ t: 'dev', cmd: { k: 'giveItem', base: 'charm', ilvl: 4 } });
      await sleep(150);
    }
    await until('all five items', async () => (await sql(db, 'select 1 from character_items where character_id = $1', [hero.character.id])).length === 5);
    expect(notices(b)).toEqual([]);
    expect(b.closed).toBeNull();
  });

  it('gives up after the limit: players are told, the server stops, and it says who lost something', async () => {
    const proxy = await createProxy(db);
    let gaveUp: readonly string[] | null = null;
    const s = await boot(proxy.url, { dbDownLimitMs: 1500, onGiveUp: (unsaved) => { gaveUp = unsaved; } });
    const hero = await createHero(s.api);
    const b = await play(s.url, hero);
    await proxy.cut('refuse');
    b.send({ t: 'dev', cmd: { k: 'giveItem', base: 'charm', ilvl: 4 } });
    await expect(b.waitFor('never', () => false, 10_000)).rejects.toThrow('connection closed (1001');
    expect(notices(b).at(-1)).toMatch(/closing now/);
    await until('the server to stop', () => gaveUp !== null, 15_000);
    expect(gaveUp).toEqual([hero.character.name]);
    expect(s.logs.some((l) => l.includes(`NOT SAVED: the latest changes of ${hero.character.name}`))).toBe(true);
    await expect(fetch(`${s.http}/api/health`)).rejects.toThrow();
  }, 30_000);

  it('a database that answers but does not store anything counts as an outage too', async () => {
    const s = await boot(db, { dbDownLimitMs: 2000, onGiveUp: () => {} });
    const hero = await createHero(s.api);
    const b = await play(s.url, hero);
    const name = new URL(db).pathname.slice(1);
    // What a full disk or a failover to a read-only copy looks like: "select 1" is fine, saving is not.
    await sql(db, `alter database "${name}" set default_transaction_read_only = on`);
    try {
      await sql(db, 'select pg_terminate_backend(pid) from pg_stat_activity where datname = current_database() and pid <> pg_backend_pid()').catch(() => {});
      const [p] = [...s.world.startZone.players.values()];
      p!.inv = { ...p!.inv, bag: [rollItem('charm', 3, 'rare', () => 0.5, randomUUID())] };
      await expect(b.waitFor('never', () => false, 15_000)).rejects.toThrow('connection closed (1001');
      expect(s.logs.filter((l) => l.includes('unreachable')).length).toBeLessThan(20);
    } finally {
      await admin((c) => c.query(`alter database "${name}" reset default_transaction_read_only`));
    }
  }, 40_000);
});
