import { fork } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { ClassId } from '@frontier/shared';
import type { Bot } from '../bots/client.ts';
import { answers, container, limit, newDatabase, offspring, removeAll, seconds, sleep, strain, until } from './platform.ts';

/**
 * What the finished build costs with both worlds in it, as it is started online: how long until it answers, memory at rest and with people in both who fight, and how long the steps take. Needs `npm run build`.
 *
 *   node --import tsx tests/production/both.ts [in the first: 10] [in the second: 40] [minutes: 6] [megabytes of heap for each: 700] [NAME=value for the server ...]
 *
 * LIMIT=1024,1: in a container of so many megabytes and processors (Linux, sudo).
 */
const PORT = 8990, args = process.argv.slice(2), http = `http://127.0.0.1:${PORT}`;
const CLASSES: readonly ClassId[] = ['warrior', 'mage', 'ranger'], KIT = { warrior: ['savage_strike', 'cleave'], mage: ['firebolt', 'meteor'], ranger: ['quick_shot', 'aimed_shot'] } as const;
const letters = (n: number): string => String.fromCharCode(97 + Math.floor(n / 26) % 26, 97 + (n % 26));

/** People in one world (WORLD says which), in a process of their own: groups of five, each at another place, go for whoever is near, and get up again. */
async function people(from: number, many: number): Promise<void> {
  const { AT_HOME } = await import('@frontier/shared'), { FRONT_PLAN } = await import('@frontier/shared/frontline'), { installRealLand } = await import('../../packages/server/src/world/land.ts'), { accountApi, createBot } = await import('../bots/client.ts');
  installRealLand();
  const first = accountApi(http), door = AT_HOME ? '' : '/frontline', api = accountApi(http + door), bots: { b: Bot; cls: ClassId; home: { x: number; z: number }; next: number; down: number }[] = [], nodes = AT_HOME ? [] : [...FRONT_PLAN.lands[0]!.nodes];
  for (let i = from; i < from + many; i++) {
    const { token } = await first.register(`both${door ? 2 : 1}.${i}`), cls = CLASSES[i % 3]!, c = await api.create(token, `Folk${letters(i)}`, cls), b = await createBot({ url: `${http.replace('http', 'ws')}${door}/ws`, token, characterId: c.id, keep: 200, sendEveryMs: 50, joinTimeoutMs: 60_000 });
    if (AT_HOME) b.send({ t: 'dev', cmd: { k: 'ready', level: 12 + (i % 4) * 8 } });
    else { const at = nodes[Math.floor(i / 5) % nodes.length]!.banner, a = i * 2.4; b.send({ t: 'dev', cmd: { k: 'teleport', x: at.x + Math.sin(a) * 14, z: at.z + Math.cos(a) * 14 } }); }
    await sleep(700); bots.push({ b, cls, home: { x: b.predicted.x, z: b.predicted.z }, next: 0, down: 0 });
  }
  let falls = 0, blows = 0;
  setInterval(() => { const now = performance.now(); for (const [i, o] of bots.entries()) {
    const { b, home } = o, p = b.predicted; if (b.closed) continue;
    if (b.me.st === 'dead') { b.stop(); if (!o.down) { o.down = now; falls++; } else if (now - o.down > 5000) { b.send({ t: 'respawn' }); b.send({ t: 'dev', cmd: { k: 'teleport', ...home } }); o.down = 0; } continue; }
    let foe = null, near = 45; for (const e of b.entities.values()) { const d = Math.hypot(e.x - p.x, e.z - p.z); if (e.k === 'enemy' && e.st !== 'dead' && e.st !== 'evade' && d < near) { foe = e; near = d; } }
    if (!foe) { const a = now / 9000 + i, to = { x: home.x + Math.sin(a) * 40, z: home.z + Math.cos(a) * 40 }; b.moveToward(to.x, to.z); continue; }
    b.input.yaw = Math.atan2(foe.x - p.x, foe.z - p.z); if (near > (o.cls === 'warrior' ? 2.4 : 20)) b.moveToward(foe.x, foe.z); else b.stop();
    if (now < o.next) continue; o.next = now + 1300; blows++; b.send({ t: 'target', id: foe.id }); b.send({ t: 'auto', on: true }); b.cast(KIT[o.cls][Math.floor(now / 1300 + i) % 2]!, foe.id);
  } }, 100);
  process.on('message', () => { process.send!({ there: bots.filter((o) => !o.b.closed).length, falls, blows, kb: Math.round(bots.reduce((n, o) => n + o.b.bytes.in, 0) / 1000) }); }); process.on('disconnect', () => process.exit(0));
  process.send!('there');
}

async function main(): Promise<void> {
  const numbers = args.filter((a) => !a.includes('=')).map(Number), [first = 10, second = 40, minutes = 6, heap = 700] = numbers, env = Object.fromEntries(args.filter((a) => a.includes('=')).map((a) => [a.slice(0, a.indexOf('=')), a.slice(a.indexOf('=') + 1)]));
  const db = await newDatabase('both');
  try {
    const began = Date.now(), c = container(db.url, PORT, { node: ['--trace-gc', `--max-old-space-size=${heap}`], env: { NODE_ENV: 'production', SECOND_WORLD: '1', DEV_COMMANDS: '1', MAX_SOCKETS_PER_ADDRESS: '400', RATE_LIMIT_SCALE: '1000', ...env } }), [most, cpus] = (process.env.LIMIT ?? '').split(',').map(Number);
    if (most) limit(c, most, cpus ?? 1);
    await answers(c, false); console.log(`it answers after ${seconds(began)}`);
    await until('the second world', () => fetch(`${http}/frontline/api/config`).then((r) => r.ok, () => false)); console.log(`the second world after ${seconds(began)}`);
    const pids = (): number[] => [c.pid, ...offspring(c.pid)], mb = (p: number, k: string): number => Math.round(Number(new RegExp(`^${k}:\\s+(\\d+)`, 'm').exec(readFileSync(`/proc/${p}/status`, 'utf8'))?.[1] ?? 0) / 1024);
    /** What a full sweep has left the last time, and the most it ever has. */
    const held = (p: number): string => { const all = [...c.output().matchAll(new RegExp(`\\[${p}:0x[0-9a-f]+\\][^\\n]*Mark-Compact[^\\n]*?-> ([\\d.]+)`, 'g'))].map((m) => Number(m[1])); return all.length ? `${Math.round(all.at(-1)!)} (most ${Math.round(Math.max(...all))})` : '?'; };
    const say = async (what: string): Promise<void> => {
      const steps = await Promise.all(['', '/frontline'].map(async (d) => { const h = await (await fetch(`${http}${d}/api/health`)).json() as { players: number; tickMs: Record<string, number> }; return `${h.players} on, step ${h.tickMs.mean!.toFixed(1)} mean ${h.tickMs.p95!.toFixed(0)} p95 ${h.tickMs.p99!.toFixed(0)} p99 ${h.tickMs.max!.toFixed(0)} max`; })), ps = pids();
      console.log(`${what.padEnd(16)} memory ${ps.reduce((n, p) => n + mb(p, 'VmRSS'), 0)} MB = ${ps.map((p) => `${mb(p, 'VmRSS')} (heap after a sweep ${held(p)}, most in all ${mb(p, 'VmHWM')})`).join(' + ')}\n${' '.repeat(17)}first: ${steps[0]}; second: ${steps[1]}${most ? `\n${' '.repeat(17)}${strain(c)}` : ''}`);
    };
    await sleep(60_000); await say('at rest, 1 min');
    const parts = [...(first ? [['aldermark', 0, first] as const] : []), ...[0, 1, 2].map((k) => ['frontline', Math.floor((k * second) / 3), Math.floor(((k + 1) * second) / 3) - Math.floor((k * second) / 3)] as const).filter((p) => p[2] > 0)];
    const kids = parts.map(([w, from, many]) => fork(fileURLToPath(import.meta.url), ['--people', String(from), String(many)], { execArgv: ['--import', 'tsx'], env: { ...process.env, WORLD: w, FRONT: env.FRONT ?? '', DATABASE_URL: '' } }));
    await Promise.all(kids.map((k) => new Promise<void>((ok, no) => { k.once('message', () => ok()); k.once('exit', (code) => no(new Error(`the people have ended with ${code}`))); }))); console.log(`${first} and ${second} are there after ${seconds(began)}`);
    for (let m = 1; m <= minutes; m++) { await sleep(60_000); await say(`${m} min`); }
    for (const [i, k] of kids.entries()) { const a = await new Promise((ok) => { k.once('message', ok); k.send('how'); }); console.log(`  ${parts[i]![0]} ${JSON.stringify(a)}`); k.removeAllListeners('exit'); k.disconnect(); }
    await sleep(30_000); await say('all gone');
    const asked = Date.now(), code = await c.stop(); console.log(`ended with ${code} after ${seconds(asked)}, started again ${c.restarts} times`);
    console.log(c.output().split('\n').filter((l) => /\[slow\]|failed|heap out|NOT SAVED|ended \(/.test(l)).slice(0, 12).map((l) => `  ${l.slice(0, 300)}`).join('\n'));
  } finally { await removeAll(); await db.drop(); }
}
(args[0] === '--people' ? people(Number(args[1]), Number(args[2])) : main().then(() => process.exit(0))).catch((err: unknown) => { console.error(err); process.exit(1); });
