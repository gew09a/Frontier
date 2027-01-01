import { execFileSync } from 'node:child_process';
import { cp, mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { cleanup, createDatabase, sql } from './support.ts';

/** A war that was saved when there was one land with nodes n0 to n8, brought up to date by the real migration and read by the real code. */
vi.hoisted(() => { process.env.WORLD = 'frontline'; });

describe('a war from before there were several lands', () => {
  it('is read under the new names and begins anew, with its clock and its book, and from then on it is kept', async () => {
    const [{ MIGRATIONS_DIR, migrate }, { makeSchema, worldUrl }, { openDatabase }, { readFront, writeFront }, { changeOf, warFrom }, { FRONT_PLAN, advance, deed, isOurs }] = await Promise.all([
      import('../../packages/server/src/db/migrate.ts'), import('../../packages/server/src/db/worldSchema.ts'), import('../../packages/server/src/db/database.ts'), import('../../packages/server/src/db/frontline.ts'), import('../../packages/server/src/world/frontline/war/save.ts'), import('@frontier/shared/frontline')]);
    const plain = await createDatabase('frontlands'), url = worldUrl(plain)!, dir = await mkdtemp(join(tmpdir(), 'frontier-501-'));
    cleanup(() => rm(dir, { recursive: true, force: true }));
    for (const from of [MIGRATIONS_DIR, join(MIGRATIONS_DIR, 'frontline')]) for (const f of (await readdir(from)).filter((n) => n.endsWith('.sql') && Number(n.slice(0, 3)) <= 501)) await cp(join(from, f), join(dir, f));
    // The first world is there already, with the accounts.
    execFileSync(process.execPath, ['--import', 'tsx', 'packages/server/src/db/migrateCli.ts'], { env: { ...process.env, WORLD: '', DATABASE_URL: plain }, stdio: 'pipe' });
    await makeSchema(url); await migrate(url, { dir });

    const node = (o: object): object => ({ phase: 'enemy', since: 0, until: null, weak: 0, captain: 'hidden', alert: 3, garrison: 0, growth: 0, goods: {}, plots: {}, camps: [{ men: 4, full: 4, hitAt: 0 }, { men: 4, full: 4, hitAt: 0 }], contest: null, loading: null, ownSince: 0, stirredAt: 0, supplyAt: 9e6, calmSince: null, ...o });
    const nodes: Record<string, object> = {
      n0: node({ phase: 'front', growth: 1, garrison: 10, goods: { salt: 21, timber: 9 }, camps: [], plots: { board: 1, shrine: 1 } }), n1: node({ phase: 'front', growth: 2, garrison: 7, goods: { stone: 14 }, plots: { board: 1, shrine: 1, palisade: 1, barracks: 1, workshop: 0.4 } }),
      n2: node({ phase: 'staging', captain: 'dead', garrison: 2, loading: { from: 'n0', done: 1, ms: 300_000, given: 3, convoy: 7, unpackAt: null } }),
    };
    for (const [id, state] of Object.entries(nodes)) await sql(url, 'insert into front_nodes (id, state) values ($1, $2)', [id, JSON.stringify(state)]);
    const party = (o: object): object => ({ at: 40, mps: 2.2, halted: false, way: 1, length: 535, guard: 4, ambush: null, hurt: 0, hostile: false, ours: true, load: {}, count: 2, ...o });
    await sql(url, 'insert into front_convoys (id, state) values (7, $1), (8, $2)', [JSON.stringify(party({ id: 7, kind: 'pioneers', from: 'n0', to: 'n2', via: ['n2'], ambush: { at: 200, men: 3, from: 'n5', out: false } })), JSON.stringify(party({ id: 8, kind: 'warband', from: 'n6', to: 'n1', via: ['n3', 'n1'], ours: false, hostile: true, count: 9, guard: 0 }))]);
    await sql(url, 'insert into front_land (alert, budget, now, next, more) values (41.5, $1, 5000000, 9, $2)', [JSON.stringify({ n3: 21.25, n8: 77 }), JSON.stringify({ decide: 5_030_000, dice: 12345, restUntil: 5_100_000, onlineSince: 4_000_000, wonAt: null })]);
    await sql(url, "insert into front_history (node, kind, text) values ('n1', 'front', 'Gull Stair is ours.'), (null, 'wagonLost', 'A wagon is lost.')");

    expect((await migrate(url)).at(0)).toBe('502_lands.sql');
    const logs: string[] = [], db = openDatabase({ url, log: (l) => logs.push(l) });
    cleanup(() => db.close());
    const saved = (await db.tx((q) => readFront(q, (l) => logs.push(l))))!, war = warFrom(FRONT_PLAN, saved);
    expect(logs).toEqual([]);
    expect(Object.keys(saved.nodes).sort()).toEqual(['shore.0', 'shore.1', 'shore.2']);
    // What was won in small places for one or two is no measure for these: the war begins anew, and its clock goes on. The book, and everybody in it, stays.
    expect(saved.lands.shore).toMatchObject({ alert: 41.5, wonAt: null }); expect(saved.nodes['shore.1']).toMatchObject({ phase: 'front', growth: 2, garrison: 7 });
    expect(war.now).toBe(5_000_000); expect(war.convoys).toEqual([]); expect(FRONT_PLAN.nodes.filter((d) => isOurs(war.nodes[d.id])).map((d) => d.id)).toEqual(FRONT_PLAN.nodes.filter((d) => d.ring === 0).map((d) => d.id));
    expect((await sql(url, 'select node, text from front_history order by id'))).toEqual([{ node: 'shore.1', text: 'Gull Stair is ours.' }, { node: null, text: 'A wagon is lost.' }]);

    // And it goes on from there, is saved, and is the same again.
    const taken = deed(FRONT_PLAN, war, { t: 'phase', node: 'shore.1', to: 'front' }).war, later = advance(FRONT_PLAN, taken, { now: war.now + 20 * 60_000, online: 1 }).war;
    expect(isOurs(later.nodes['shore.1'])).toBe(true); /* With the new front (FRONT=1) there are outposts instead of them. */ if (FRONT_PLAN.pickets.length) expect(Object.values(later.pickets).filter((q) => q.by === 'them').length).toBeGreaterThan(20); else expect(later.pickets).toEqual({});
    await db.tx((q) => writeFront(q, changeOf(later, null, [])));
    const again = warFrom(FRONT_PLAN, (await db.tx((q) => readFront(q, (l) => logs.push(l))))!);
    expect({ ...again, online: 1 }).toEqual(later); expect(logs).toEqual([]);
  }, 120_000);
});
