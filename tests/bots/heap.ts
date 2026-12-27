// What does the server keep in memory? A sampled profile of what is alive at the end, by where it was made.
import { spawn } from 'node:child_process';
import { readFileSync, readdirSync, rmSync } from 'node:fs';
import { createBot } from './client.ts';
const root = process.cwd(), PORT = 8972, DIR = '/tmp/heapprof';
rmSync(DIR, { recursive: true, force: true });
const srv = spawn(process.execPath, ['--heap-prof', '--heap-prof-interval=32768', `--heap-prof-dir=${DIR}`, '--expose-gc', '--max-old-space-size=3000', '--import', 'tsx', '--import', './tests/bots/heapTell.mjs', 'packages/server/src/main.ts', '--ephemeral'], { cwd: root, env: { ...process.env, PORT: String(PORT), START_ZONE: 'briarvale', NODE_ENV: '', DATABASE_URL: '', GAME_DAYS_PER_REAL_HOUR: '0.04' }, stdio: ['ignore', 'pipe', 'pipe'] });
let out = ''; for (const s of [srv.stdout!, srv.stderr!]) s.on('data', (d) => { out += d; });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
for (let i = 0; i < 300; i++) { try { if ((await fetch(`http://127.0.0.1:${PORT}/api/health`)).ok) break; } catch {} await sleep(300); }
const tell = async (what: string): Promise<void> => { out = ''; srv.kill('SIGUSR2'); await sleep(2500); console.log(what.padEnd(46), out.trim().split('\n').filter((l) => l.startsWith('HEAP')).join(' ')); };
await tell('just up');
const b = await createBot({ url: `ws://127.0.0.1:${PORT}/ws`, name: 'Heapa', classId: 'mage', keep: 200, joinTimeoutMs: 60000 });
b.send({ t: 'dev', cmd: { k: 'ready', level: 20, stay: true } }); b.send({ t: 'dev', cmd: { k: 'god', on: true } });
await sleep(30000); await tell('one in Larkwell, 30 s'); await sleep(40000); await tell('70 s');
for (const to of (process.env.TO ?? 'hollowdown,dawnreach,elderwood,sallowfen,cinderlands').split(',')) { b.send({ t: 'dev', cmd: { k: 'goto', to } }); await sleep(9000); await tell(`after ${to}`); }
b.send({ t: 'dev', cmd: { k: 'dungeon', id: 'drowned_abbey' } }); await sleep(6000); await tell('after the abbey');
srv.kill('SIGTERM'); await new Promise((r) => srv.once('exit', r)); await sleep(500);
const files = readdirSync(DIR).map((f) => `${DIR}/${f}`);
for (const f of files) {
  const p = JSON.parse(readFileSync(f, 'utf8')), own = new Map<string, number>(), incl = new Map<string, number>(), byFile = new Map<string, number>(); let total = 0;
  const walk = (n: any, up: string[]): number => {
    const file = n.callFrame.url.split('/').slice(-3).join('/'), name = `${n.callFrame.functionName || '(anon)'} ${file}`; const first = !up.includes(name); let all = n.selfSize;
    total += n.selfSize; own.set(name, (own.get(name) ?? 0) + n.selfSize); byFile.set(file, (byFile.get(file) ?? 0) + n.selfSize);
    for (const c of n.children) all += walk(c, [...up, name]);
    if (first) incl.set(name, (incl.get(name) ?? 0) + all); return all;
  };
  walk(p.head, []);
  const top = (m: Map<string, number>, k: number) => [...m].sort((a, c) => c[1] - a[1]).slice(0, k).map(([f2, v]) => `  ${(v / 1e6).toFixed(1).padStart(7)} MB  ${f2}`).join('\n');
  if (total < 20e6) continue;
  console.log(`\n${f}: ${(total / 1e6).toFixed(0)} MB sampled\nOWN\n${top(own, 40)}\nBY FILE\n${top(byFile, 25)}\nWITH ALL BELOW\n${top(incl, 70)}`);
}
process.exit(0);
