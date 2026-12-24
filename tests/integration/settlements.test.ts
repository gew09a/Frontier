import type { CivicAct, CivicDevCommand, TownBook, WireTown } from '@frontier/shared';
import { CHARTER_COST, STAGE_DEFS, canFound, foundingSites, type Stage } from '@frontier/shared/settlements';
import { charterByHold } from '@frontier/shared';
import { beforeAll, describe, expect, it } from 'vitest';
import type { TownChange } from '../../packages/server/src/world/settlements/types.ts';
import { surveyRealm } from '../../packages/server/src/world/realm/settle.ts';
import { heldByRegion } from '../../packages/server/src/world/settlements/regions.ts';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import type { Bot } from '../bots/client.ts';
import { dev, inventory, start } from './adventure.ts';
import { open } from './rig.ts';
import { createDatabase, createHero, play, sleep, sql, until, type Hero } from './support.ts';

/** Settlements survive the process: what was paid for is there, and what is there was paid for. */
const ENV = { START_ZONE: 'continent' }, HOLLOW = 'hollowdown_founding';
const towns = (b: Bot): Map<string, WireTown> => { let all = new Map<string, WireTown>(); for (const m of b.messages) if (m.t === 'towns') { if (m.full) all = new Map(); for (const t of m.towns) all.set(t.id, t); for (const id of m.gone ?? []) all.delete(id); } return all; };
const book = (b: Bot): TownBook | null => { let last: TownBook | null = null; for (const m of b.messages) if (m.t === 'townbook') last = m.book; return last; };
const town = (b: Bot, what: CivicDevCommand['do'], n?: number, id = HOLLOW): void => dev(b, { k: 'town', do: what, ...(n === undefined ? {} : { n }), ...(what === 'found' ? {} : { id }) });
const ask = (b: Bot, act: CivicAct): void => b.send({ t: 'civic', act });
const row = async (db: string, id = HOLLOW): Promise<any> => (await sql(db, 'select * from settlements where id = $1', [id]))[0];
/** Somewhere the land allows a charter. */
function freeGround(): { x: number; z: number } { installRealLand(); surveyRealm(); for (let x = -3600; x < 3600; x += 90) for (let z = -3600; z < 3600; z += 90) if (canFound(x, z, foundingSites().map((s) => ({ id: s.id, x: s.x, z: s.z, stage: 3 as Stage, name: s.id }))).ok && !heldByRegion(x, z) && !charterByHold(x, z, () => 'host')) return { x, z }; throw new Error('no room anywhere'); }
const coinsInDb = async (db: string, h: Hero): Promise<number> => Number((await sql(db, 'select coins from characters where id = $1', [h.character.id]))[0]!.coins);

/** What a server would start with. */
async function loaded(db: string): Promise<TownChange> { const r = await open(db); try { return (await r.p.world.load())!.settlements!; } finally { await r.close(); } }

describe('settlements in the database', () => {
  // Looked for before anybody is connected: a client that does not answer for half a minute is thrown out.
  let ground = { x: 0, z: 0 };
  beforeAll(() => { ground = freeGround(); }, 300_000);

  it('kill -9 right after a claim: the town, its book and the purse agree, and the home is still a home', async () => {
    const db = await createDatabase('towns'), s = await start(db, ENV), hero = await createHero(s.api), b = await play(s.url, hero);
    dev(b, { k: 'coins', amount: 500_000 });
    town(b, 'goto'); town(b, 'stage', 5); town(b, 'standing', 400);
    await b.waitFor('a town', () => towns(b).get(HOLLOW)?.stage === 5, 40_000);
    ask(b, { k: 'look', id: HOLLOW }); ask(b, { k: 'claim', id: HOLLOW });
    await b.waitFor('the keys', () => book(b)?.say === 'steward', 40_000);
    expect(inventory(b).coins).toBe(500_000 - STAGE_DEFS[5]!.claim);
    ask(b, { k: 'home', id: HOLLOW }); ask(b, { k: 'tax', id: HOLLOW, pct: 9 }); ask(b, { k: 'rename', id: HOLLOW, name: 'Ember Hollow' }); ask(b, { k: 'build', id: HOLLOW, kind: 'smithy' }); ask(b, { k: 'give', id: HOLLOW, coins: 1234 });
    await b.waitFor('the works', () => book(b)?.works.some((w) => w.kind === 'smithy') === true && book(b)?.home === true && inventory(b).coins === 500_000 - STAGE_DEFS[5]!.claim - 1234, 40_000);
    const before = book(b)!, left = 500_000 - STAGE_DEFS[5]!.claim - 1234;
    // Written within moments, busy machine or not. What the gift bought is stored with what it cost.
    await until('the gift in the database', async () => (await coinsInDb(db, hero)) === left);
    s.child.process.kill('SIGKILL'); await s.child.exited;
    expect((await row(db)).treasury).toBeGreaterThan(1234);
    expect(await row(db)).toMatchObject({ name: 'Ember Hollow', stage: 5, steward: hero.character.id, state: { tax: 9 } });

    const again = await start(db, ENV), c = await play(again.url, hero);
    await c.waitFor('the town again', () => towns(c).get(HOLLOW)?.name === 'Ember Hollow', 40_000);
    expect(towns(c).get(HOLLOW)).toMatchObject({ stage: 5, steward: hero.character.name, built: before.built });
    ask(c, { k: 'look', id: HOLLOW });
    await c.waitFor('the book again', () => book(c) !== null, 40_000);
    expect(book(c)).toMatchObject({ say: 'steward', home: true, tax: 9, standing: before.standing, works: [expect.objectContaining({ kind: 'smithy' })] });
    expect(Math.abs(book(c)!.treasury - before.treasury)).toBeLessThan(50);
    // Whoever is deleted runs nothing any more.
    await c.close();
    expect((await again.api.call('DELETE', `/api/characters/${hero.character.id}`, { confirmName: hero.character.name }, hero.token)).status).toBe(204);
    await sleep(6000);
    expect(await row(db)).toMatchObject({ steward: null, stage: 5 });
    // What they did stays in the database with the rest of them, and the world does not hear of it again.
    again.child.process.kill('SIGTERM'); await again.child.exited;
    expect((await loaded(db)).deeds).toEqual([]);
  }, 400_000);

  it('two who claim in the same moment: one has it, and only that one has paid', async () => {
    const db = await createDatabase('twoclaims'), s = await start(db, ENV), heroes = [await createHero(s.api), await createHero(s.api)], bots = [await play(s.url, heroes[0]!), await play(s.url, heroes[1]!)];
    for (const b of bots) { dev(b, { k: 'coins', amount: 100_000 }); town(b, 'goto'); }
    town(bots[0]!, 'stage', 4); for (const b of bots) town(b, 'standing', 400);
    for (const b of bots) await b.waitFor('a village', () => towns(b).get(HOLLOW)?.stage === 4 && inventory(b).coins === 100_000, 40_000);
    for (const b of bots) ask(b, { k: 'claim', id: HOLLOW });
    for (const b of bots) await b.waitFor('somebody', () => typeof towns(b).get(HOLLOW)?.steward === 'string', 40_000);
    await until('the claim in the database', async () => (await row(db))?.steward != null);
    s.child.process.kill('SIGKILL'); await s.child.exited;
    const coins = await Promise.all(heroes.map((h) => coinsInDb(db, h))), steward = (await row(db)).steward;
    expect(coins.filter((c) => c === 100_000)).toHaveLength(1);
    expect(coins[heroes.findIndex((h) => h.character.id === steward)]).toBe(100_000 - STAGE_DEFS[4]!.claim);
    // Deleted, and the server died before it could write that the town runs itself again.
    expect((await loaded(db)).towns.find((t) => t.id === HOLLOW)?.steward?.id).toBe(steward);
    await sql(db, 'update characters set deleted_at = now() where id = $1', [steward]);
    const now = await loaded(db);
    expect(now.towns.find((t) => t.id === HOLLOW)).toMatchObject({ steward: null, stage: 4 });
    expect(now.deeds.map((d) => d.characterId)).toEqual(heroes.map((h) => h.character.id).filter((id) => id !== steward));
  }, 400_000);

  it('a charter and what it cost are one thing, and a damaged row does not stop the world', async () => {
    const db = await createDatabase('charter'), s = await start(db, ENV), hero = await createHero(s.api), b = await play(s.url, hero);
    dev(b, { k: 'coins', amount: CHARTER_COST + 7 }); dev(b, { k: 'god', on: true }); dev(b, { k: 'teleport', ...ground });
    await b.waitFor('the coins', () => inventory(b).coins === CHARTER_COST + 7, 40_000); await sleep(400);
    // On the way there the ground is planted first; a charter for somewhere else is refused, and costs nothing.
    for (let i = 0; i < 12 && ![...towns(b).values()].some((t) => t.name === 'New Haven'); i++) { ask(b, { k: 'found', name: 'New Haven' }); await sleep(2000); }
    await b.waitFor('a camp', () => [...towns(b).values()].some((t) => t.name === 'New Haven' && t.stage === 2), 40_000);
    await until('the camp in the database', async () => (await sql(db, "select 1 from settlements where name = 'New Haven'")).length === 1);
    s.child.process.kill('SIGKILL'); await s.child.exited;
    expect(await coinsInDb(db, hero)).toBe(7);
    const [camp] = await sql(db, "select id from settlements where name = 'New Haven'");
    expect(camp).toBeDefined();
    await sql(db, "insert into settlements (id, origin, x, z, yaw, region, name, stage, xp, treasury, state) values ('c_bad', 'charter', 5, 5, 0, 'hollowdown', 'Broken', 4, 2000, 0, '{\"built\": \"everything\"}')");
    const again = await start(db, ENV), c = await play(again.url, hero);
    await c.waitFor('the camp again', () => towns(c).get(camp!.id)?.name === 'New Haven', 40_000);
    expect(towns(c).has('c_bad')).toBe(false);
    expect(await sql(db, "select 1 from quarantine where source = 'settlements'")).toHaveLength(1);
  }, 400_000);
});
