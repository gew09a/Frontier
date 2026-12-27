import { readFileSync } from 'node:fs';
import { accountApi, createBot, type Bot } from '../bots/client.ts';
import { answers, container, health, limit, newDatabase, offspring, removeAll, sleep, strain } from './platform.ts';

/**
 * How much memory the server takes while people walk through the continent, as the platform counts it. Needs `npm run build` first.
 *
 *   node --import tsx tests/production/memory.ts [how many walk: 8] [minutes: 5] [NAME=value for the server ...]
 *
 * TREE=<another version, built>: that one. LIMIT=1024,1: in a container of so many megabytes and processors (Linux, sudo).
 */
const [many = '8', minutes = '5', ...settings] = process.argv.slice(2), PORT = 8970;

function measure(pid: number): { rss: number; anon: number; most: number; threads: number } {
  // The version before ran its sources in a process below the one that is started.
  const all = [pid, ...offspring(pid)].flatMap((p) => { try { return [readFileSync(`/proc/${p}/status`, 'utf8')]; } catch { return []; } });
  const of = (k: string): number => all.reduce((n, own) => n + Number(new RegExp(`^${k}:\\s+(\\d+)`, 'm').exec(own)?.[1] ?? 0), 0), mb = (k: string): number => Math.round(of(k) / 1024);
  return { rss: mb('VmRSS'), anon: mb('RssAnon'), most: mb('VmHWM'), threads: of('Threads') };
}

async function main(): Promise<void> {
  const db = await newDatabase('memory');
  try {
    const env = Object.fromEntries(settings.map((s) => [s.slice(0, s.indexOf('=')), s.slice(s.indexOf('=') + 1)]));
    const c = container(db.url, PORT, { tree: process.env.TREE || undefined, env: { MAX_SOCKETS_PER_ADDRESS: '200', ...env } }), [most, cpus] = (process.env.LIMIT ?? '').split(',').map(Number);
    if (most) limit(c, most, cpus ?? 1);
    await answers(c, false);
    const say = (what: string): void => { console.log(`${what.padEnd(26)} ${JSON.stringify(measure(c.pid))}`); if (most) console.log(`${' '.repeat(26)} ${strain(c)}`); void health(c).then((h) => console.log(`${' '.repeat(26)} ticks ${JSON.stringify((h as { tickMs?: object } | null)?.tickMs ?? 'no answer')}`)); };
    say('just started'); await sleep(30_000); say('after half a minute');
    const http = `http://127.0.0.1:${PORT}`, api = accountApi(http), bots: Bot[] = [];
    // All over the continent, near a road each, and strong enough to live for a while.
    for (let i = 0; i < Number(many); i++) {
      const { token } = await api.register(`memory.${i}`), hero = await api.create(token, `Walker${'abcdefghijklmnopqrstuvwxyz'[i % 26]}${'abcdefghijklmnopqrstuvwxyz'[Math.floor(i / 26)]}`, 'warrior'), a = (i / Number(many)) * 2 * Math.PI;
      await db.client.query(`update characters set zone = 'continent', level = 50, x = $2, z = $3, yaw = 0, last_played_at = now() where id = $1`, [hero.id, Math.sin(a) * 2400, Math.cos(a) * 2400]);
      const b = await createBot({ url: `${http.replace('http', 'ws')}/ws`, token, characterId: hero.id, joinTimeoutMs: 60_000 });
      b.input.mz = -1; b.input.yaw = a + 1.2; bots.push(b);
    }
    say(`${many} are there`);
    const until = Date.now() + Number(minutes) * 60_000;
    for (let turn = 0; Date.now() < until; turn++) {
      await sleep(15_000);
      for (const [i, b] of bots.entries()) { b.input.yaw += ((i + turn) % 3 - 1) * 0.9; if (b.me.st === 'dead') b.send({ t: 'respawn' }); }
      if (turn % 2 === 1) say(`walking, ${(turn + 1) * 15} s`);
    }
    const h = await (await fetch(`${http}/api/health`)).json() as { tickMs: object };
    console.log('ticks', JSON.stringify(h.tickMs), 'still there', bots.filter((b) => !b.closed).length, 'alive', bots.filter((b) => b.me.st !== 'dead').length);
    for (const b of bots) await b.close();
    await sleep(45_000); say('all gone for 45 s');
    const code = await c.stop();
    console.log('ended with', code, c.output().split('\n').filter((l) => /planter|unreachable|fail|heap/i.test(l)).join('\n'));
  } finally { await removeAll(); await db.drop(); }
}
main().then(() => process.exit(0), (err: unknown) => { console.error(err); process.exit(1); });
