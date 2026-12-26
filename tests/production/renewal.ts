import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { AREAS } from '@frontier/shared';
import { accountApi, createBot, type Bot } from '../bots/client.ts';
import { sitDown, type Seat } from './browser.ts';
import { scriptOf } from '../../packages/client/src/game/renewal.ts';
import { answers, BROKEN, check, checked, container, health, newDatabase, NEXT, openEdge, removeAll, root, seconds, sleep, until, versionWith, type Container } from './platform.ts';

/**
 * A new version goes online while people play: two production servers on one database, behind something that does what the platform does
 * (platform.ts). From this version to itself: as it is, with a migration, with one that fails, and with the old server killed. Needs `npm run build` first:
 *
 *   node --import tsx tests/production/renewal.ts [folder for pictures]
 */
const pictures = process.argv[2] ?? null, PORT = Number(process.env.RENEWAL_PORT || '8960'), HTTP = `http://127.0.0.1:${PORT}`;
const LINE = 'The world is being renewed, back in a moment';
const dist = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);

async function main(): Promise<void> {
  if (!existsSync(join(root, 'packages/client/dist/index.html'))) throw new Error('there is no built client: npm run build');
  const db = await newDatabase('renewal'), edge = await openEdge(PORT);
  let seat: Seat | null = null;
  try {
    let a = container(db.url, PORT + 1), next = PORT + 2, tree = root;
    edge.target = a.port;
    await answers(a, false);
    const s = seat = await sitDown(HTTP, 'renewed.browser', 'Emberlyn', pictures);
    check('somebody plays in a browser', true);

    // And one without, who is about to find a place: that is worth experience.
    const api = accountApi(HTTP), { token } = await api.register('renewed.bot'), hero = await api.create(token, 'Wayfarer', 'warrior'), goal = AREAS.northwatch;
    await db.client.query('update characters set x = 60.7, z = -117.3, yaw = 0, last_played_at = now() where id = $1', [hero.id]);
    const enter = (): Promise<Bot> => createBot({ url: `${HTTP.replace('http', 'ws')}/ws`, token, characterId: hero.id, joinTimeoutMs: 60_000 });

    const change = async (what: string, meanwhile: () => Promise<void> = async () => {}): Promise<void> => {
      const old = a, fresh = container(db.url, next++, { tree });
      await answers(fresh, true);
      check(`${what}: the new server answers "waiting" while the old one plays`, (await health(old))?.ok === true);
      await s.forget();
      // From here on nothing is asked of the browser, which may take seconds to answer: whatever happened last has happened just now.
      await meanwhile();
      const since = Date.now();
      let ended = '', again = '';
      edge.target = fresh.port;
      const code = old.stop().then((c) => { ended = seconds(since); return c; }), back = answers(fresh, false).then(() => { again = seconds(since); });
      check(`${what}: the old one ends by itself, with everything saved`, await code === 0 && /everything saved, bye/.test(old.output()), old.output().slice(-600));
      await back;
      console.log(`      the world was away for ${again}: the old one ended after ${ended}`);
      await until('the line', async () => (await s.told()).some((t) => t.includes(LINE)), 60_000).catch(async () => { throw new Error(`the player does not read it, but ${JSON.stringify(await s.told())}`); });
      check(`${what}: the player reads "${LINE}"`, true);
      check(`${what}: nobody took anything away from anybody`, !/taken this world over|continues on another/.test(old.output() + fresh.output()));
      a = fresh;
    };

    // 1. The same client. Whoever walks has the last step, whoever finds something has found it.
    await s.mark();
    await s.page.locator('#view').focus();
    await s.page.keyboard.down('w');
    let bot: Bot | null = null, last = { x: 0, z: 0, xp: 0 }, steps: NodeJS.Timeout | undefined, before = await s.where();
    await change('same client', async () => {
      const b = bot = await enter(), xp = b.self.xp;
      steps = setInterval(() => { if (!b.closed) b.moveToward(goal.x, goal.z); }, 50);
      await b.waitFor('something found', () => b.self.xp > xp, 60_000);
      last = { x: b.server!.x, z: b.server!.z, xp: b.self.xp };
      check('the one on foot has just earned something', last.xp > xp, last);
    });
    clearInterval(steps);
    // It has gone on walking until the old server said goodbye.
    Object.assign(last, { x: bot!.server!.x, z: bot!.server!.z });
    await s.page.keyboard.up('w').catch(() => {});
    await s.inWorld();
    let now = await s.where();
    check('the browser is back in the same world, without a new page and without a login', now.name === 'Emberlyn' && await s.same() && edge.pages === 1, { now, pages: edge.pages });
    await s.snap('same client-back');
    bot = await enter();
    check('the other one has what it earned in the last moment', bot.self.xp === last.xp, { was: last, is: bot.self.xp });
    check('and stands where it was in the last picture from the old server', dist(bot.server!, last) < 0.5, { was: last, is: bot.server, state: bot.me });

    // 2. One that cannot do it: it never says that it is well, so nobody asks the one that plays to stop.
    const lease = async (): Promise<string> => (await db.client.query<{ lease: string }>('select lease from world_owner')).rows[0]!.lease, ours = await lease();
    const broken = container(db.url, next++, { tree: versionWith(BROKEN) });
    let well = false;
    const looking = setInterval(() => void health(broken).then((h) => { well ||= h !== null; }), 100);
    await until('the broken version to have been started three times', () => broken.restarts >= 3, 240_000);
    clearInterval(looking);
    check('a version whose migration fails is never well, and says what is wrong', !well && /cannot take the world over: 901_broken\.sql failed/.test(broken.output()), broken.output().slice(-600));
    check('nothing of it is in the database', (await db.client.query("select 1 from information_schema.columns where table_name = 'broken_things' or column_name = 'broken'")).rowCount === 0);
    check('and nobody has noticed: the same server, the same connections', a.restarts === 0 && await lease() === ours && !bot.closed && (await health(a))?.players === 2 && (await s.covered()) === null, { lease: await lease(), ours, players: (await health(a))?.players });
    await broken.remove();

    // 3. With a newer client and a migration: the page has to be fetched anew, once.
    const main = scriptOf(await (await fetch(HTTP)).text())!.split('/').at(-1)!, newer = main.replace('index-', 'index-newer-');
    check('the page says which client it is', /^index-[\w-]+\.js$/.test(main), main);
    before = await s.where();
    const known = tree;
    tree = versionWith(NEXT);
    await change('newer client', async () => { edge.renamed = { from: main, to: newer }; });
    check('the migration is there, and what was there before is as well', (await db.client.query<{ n: number }>('select count(*)::int as n from characters where next_thing = 7')).rows[0]!.n === 2);
    await until('the newer client', () => s.page.evaluate((name) => document.querySelector<HTMLScriptElement>('script[type="module"]')?.src.includes(name), newer).catch(() => false), 300_000);
    await s.inWorld();
    now = await s.where();
    check('the browser has fetched the newer client, once, and is back by itself', now.name === 'Emberlyn' && !(await s.same()) && edge.pages === 2, { now, pages: edge.pages });
    check('where it was', dist(now, before) < 1.5, { before, now });
    await s.snap('newer client-back');

    // 4. The one before it is started again. It does not know the migration, and that is all that happens.
    const undone = container(db.url, next++, { tree: known }), held = await lease();
    await until('it to have tried three times', () => undone.restarts >= 3, 240_000);
    check('a version from before the migration refuses to start, and disturbs nobody', /has migration 900_next\.sql, which this build does not know/.test(undone.output()) && await lease() === held && a.restarts === 0 && (await s.covered()) === null, undone.output().slice(-400));
    await undone.remove();

    // 5. Killed. And something in between keeps the old page however often it is fetched.
    before = now;
    edge.stale = main.replace('index-', 'index-newest-');
    const killed = a, since = Date.now();
    a = container(db.url, next++, { tree });
    await answers(a, true);
    edge.target = a.port;
    await killed.remove();
    const died = Date.now();
    await answers(a, false);
    console.log(`      killed; the world was away for ${seconds(died)} (${seconds(since)} with the start)`);
    check('after a crash the next one has the world within half a minute', Date.now() - died < 35_000);
    await until('the one more try', () => edge.pages === 3);
    await s.inWorld();
    now = await s.where();
    check('the browser comes back by itself after a crash too', now.name === 'Emberlyn' && dist(now, before) < 4, { before, now });
    await sleep(5000);
    check('and where an old page keeps coming, it is fetched once and not for ever', edge.pages === 3 && (await s.covered()) === null, edge.pages);
    check('the page has no complaints', s.said.length === 0, s.said);
    check('and the last one stops cleanly', await a.stop() === 0, a.output().slice(-400));
  } finally {
    await seat?.close();
    await removeAll();
    edge.close();
    await db.drop();
  }
  console.log(`Renewal: ${checked()} checks passed`);
}

main().then(() => process.exit(0), (err: unknown) => { console.error(`Renewal FAILED after ${checked()} checks. ${err instanceof Error ? err.stack : String(err)}`); process.exit(1); });
