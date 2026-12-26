import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { accountApi, createBot, type Bot } from '../bots/client.ts';
import { sitDown, type Seat } from './browser.ts';
import { answers, check, checked, container, health, newDatabase, NEXT, openEdge, removeAll, root, seconds, sleep, until, versionWith, type Container } from './platform.ts';

/**
 * The first change to a server that waits for its turn, from one that knows nothing of owners: that one takes the world from whoever has it,
 * ends with code 1 when it is taken from it in turn, is started again by the platform for that, and takes it back (first seen online on 26 December).
 * Three ways: `plain`, both ways round, and with the old one dying in the middle of it; `migration`, where the old one cannot come back;
 * `killed`, where nobody gives it the time to store anything.
 *
 *   node --import tsx tests/production/fromBefore.ts <checkout of the older build, built> plain|migration|killed [folder for pictures]
 */
const before = process.argv[2] ?? '', how = process.argv[3] ?? 'plain', pictures = process.argv[4] ?? null, PORT = Number(process.env.RENEWAL_PORT || '8980'), HTTP = `http://127.0.0.1:${PORT}`;

async function main(): Promise<void> {
  if (!existsSync(join(before, 'packages/client/dist/index.html'))) throw new Error(`there is no older build at "${before}"`);
  const db = await newDatabase('before'), edge = await openEdge(PORT);
  const lease = async (): Promise<string> => (await db.client.query<{ lease: string }>('select lease from world_state')).rows[0]!.lease;
  let seat: Seat | null = null;
  try {
    let next = PORT + 1;
    const older = (): Container => container(db.url, next++, { tree: before }), tree = how === 'migration' ? versionWith(NEXT) : root, newer = (): Container => container(db.url, next++, { tree });
    const old = older();
    edge.target = old.port;
    await answers(old, false);
    const s = seat = await sitDown(HTTP, 'before.browser', 'Emberlyn', pictures);
    await s.mark();
    const api = accountApi(HTTP), people = await Promise.all(['a', 'b', 'c', 'd'].map(async (x) => { const { token } = await api.register(`before.${x}`), c = await api.create(token, `Walker${x}`, 'warrior'); return { token, id: c.id, bot: null as Bot | null, last: { x: 0, z: 0, xp: 0 } }; }));
    /** As a client does it: again and again until it is let in. */
    const enter = (): Promise<unknown> => Promise.all(people.map(async (p) => { p.bot = await until(`somebody to get in`, () => createBot({ url: `${HTTP.replace('http', 'ws')}/ws`, token: p.token, characterId: p.id, joinTimeoutMs: 20_000 }).catch(() => null), 120_000); p.bot.input.mz = -1; p.bot.input.yaw = people.indexOf(p) * 1.5; }));
    const note = (): void => { for (const p of people) p.last = { x: p.bot!.server!.x, z: p.bot!.server!.z, xp: p.bot!.self.xp }; };
    /** Everybody is in again where he was in the last picture he got, with what he had; `far`: how much may be lost, in metres. The server from before takes whoever has walked into too strong a country back to the town, so there it is no matter. */
    const same = async (what: string, far: number): Promise<void> => {
      note();
      await enter();
      check(`${what}: everybody is there again, where he was and with what he had`, people.every((p) => Math.hypot(p.bot!.server!.x - p.last.x, p.bot!.server!.z - p.last.z) < far && p.bot!.self.xp >= p.last.xp), people.map((p) => ({ was: p.last, is: { x: p.bot!.server!.x, z: p.bot!.server!.z, xp: p.bot!.self.xp } })));
    };
    await enter();
    check('five play on the server from before', (await health(old))?.players === 5);

    // 1. The usual way.
    const one = newer();
    await answers(one, true);
    const held = await lease();
    await sleep(8000);
    check('the new server waits, also for one that does not know that it is waited for', (await health(one))?.waiting === true && (await health(old))?.ok === true && await lease() === held && old.restarts === 0);
    let since = Date.now();
    edge.target = one.port;
    if (how === 'killed') await old.remove();
    else check('asked to stop, the old one ends for good', await old.stop() === 0 && /everything saved, bye/.test(old.output()), old.output().slice(-500));
    await answers(one, false);
    console.log(`      the world was away for ${seconds(since)}`);
    // It stores every five seconds where somebody is.
    await same('from the old to the new', how === 'killed' ? 45 : 3);
    // The page finds out by itself that it is yesterday's, and that takes it a moment (game/renewal.ts).
    await until('the new page', async () => !(await s.same().catch(() => true)), 120_000);
    await s.inWorld();
    check('the browser has loaded the new page, once, and is back in the world by itself', (await s.where()).name === 'Emberlyn' && edge.pages === 2, edge.pages);
    await s.snap('from before');
    if (how !== 'plain') {
      // Somebody starts the old one once more, or the platform does.
      const again = older(), ours = await lease();
      if (how === 'migration') {
        await until('the old one to have tried four times', () => again.restarts >= 4, 240_000);
        check('the old one does not know the migration, and disturbs nobody however often it is started', /which this build does not know/.test(again.output()) && await lease() === ours && one.restarts === 0 && people.every((p) => !p.bot!.closed) && (await health(one))?.players === 5, { restarts: one.restarts, players: (await health(one))?.players });
      } else {
        await answers(again, false);
        await until('the new one to have made room', async () => one.restarts === 1 && (await health(one))?.waiting === true, 60_000);
        check('started again, it takes the world as it always did; the new one waits for its end', again.restarts === 0);
        await again.remove();
        await answers(one, false);
        await same('when that one is gone', 45);
      }
      check('the last one stops cleanly', await one.stop() === 0, one.output().slice(-400));
      return;
    }

    // 2. Back again (somebody has to undo an update): the old one takes the world by force. The new one must not fight for it.
    const undone = older();
    await answers(undone, false);
    edge.target = undone.port;
    await until('the new one to find out', () => one.restarts === 1, 60_000);
    await answers(one, true);
    const theirs = await lease();
    await sleep(8000);
    check('robbed of the world, the new server stores nothing more, and started again it waits', (await health(one))?.waiting === true && await lease() === theirs && one.restarts === 1 && undone.restarts === 0, { one: one.restarts, undone: undone.restarts });
    check('and goes when it is asked to', await one.stop() === 0, one.output().slice(-400));
    await same('back to the old one', Infinity);

    // 3. The old one dies while the new one waits, and the platform starts it again.
    const two = newer();
    await answers(two, true);
    undone.crash();
    since = Date.now();
    edge.target = two.port;
    // Now both want it: the new one has it at once, the old one comes up again seconds later and takes it by force.
    await until('the old one to be started again', () => undone.restarts === 1);
    await answers(undone, false);
    await until('the dust to settle', async () => two.restarts >= 1 && (await health(two))?.waiting === true, 60_000);
    check('asked to stop, the one from before ends for good', await undone.stop() === 0, undone.output().slice(-500));
    await answers(two, false);
    console.log(`      from its death until the new one had the world for good: ${seconds(since)}`);
    await same('after all that', 45);
    const mine = await lease();
    // The page has been through four servers of two versions by now, and may be loading itself anew once more.
    await s.inWorld();
    await until('the browser to be there too, by itself', async () => (await health(two))?.players === 5, 20_000);
    await sleep(20_000);
    check('and there it stays', await lease() === mine && undone.restarts === 1 && two.restarts === 1 && (await health(two))?.players === 5, { players: (await health(two))?.players, undone: undone.restarts, two: two.restarts });
    await s.inWorld();
    check('the browser is there too, by itself', (await s.where()).name === 'Emberlyn');
    for (const p of people) await p.bot!.close();
    check('the last one stops cleanly', await two.stop() === 0, two.output().slice(-400));
  } finally {
    await seat?.close();
    await removeAll();
    edge.close();
    await db.drop();
  }
}

main().then(() => { console.log(`From before (${how}): ${checked()} checks passed`); process.exit(0); }, (err: unknown) => { console.error(`From before FAILED after ${checked()} checks. ${err instanceof Error ? err.stack : String(err)}`); process.exit(1); });
