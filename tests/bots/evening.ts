/**
 * An evening as on the public server: scripts/start.mjs, a database, accounts, five people who fight, die, loot, log off and on. Per minute: processor, steps, memory, and what
 * the server says about its machine. Phases: nobody, vale, land, abbey, idle (one of them stays and does nothing); with ! before it somebody robs them of the processor (thief.mjs,
 * needs Linux and sudo).  DATABASE_URL=... PRE='taskset -c 0' npx tsx tests/bots/evening.ts nobody:3,vale:5,!vale:5,idle:3,nobody:3 [seed]
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { WebSocket } from 'ws';
const root = process.cwd(), PORT = 8787, PLAN = (process.argv[2] ?? 'nobody:4,vale:14,land:12,abbey:5,idle:6,nobody:5').split(',').map((p) => p.split(':')), SEED = Number(process.argv[3] ?? 1), SLOW = Number(process.env.SLOW_MS ?? 8), OLD = process.env.OLD_SPACE ?? '700', PRE = (process.env.PRE ?? '').split(' ').filter(Boolean);
const { createBot, accountApi } = await import(`${root}/tests/bots/client.ts`);
const shared = await import(`${root}/packages/shared/src/index.ts`);
if (!existsSync('packages/client/dist/index.html')) { mkdirSync('packages/client/dist/assets', { recursive: true }); writeFileSync('packages/client/dist/index.html', '<html></html>'); }
const env = { ...process.env, NODE_ENV: '', NODE_OPTIONS: `--max-old-space-size=${OLD}`, AUTO_MIGRATE: '1', TRUST_PROXY: '0', PORT: String(PORT), HOST: '127.0.0.1', DEV_COMMANDS: '1', RATE_LIMIT_SCALE: '1000', MAX_SOCKETS_PER_ADDRESS: '60' };
const cmd = [...PRE, process.execPath, 'scripts/start.mjs'], srv = spawn(cmd[0]!, cmd.slice(1), { cwd: root, env, stdio: ['ignore', 'pipe', 'pipe'] });
const t0 = Date.now(), at = (): string => ((Date.now() - t0) / 60000).toFixed(1).padStart(5);
for (const s of [srv.stdout, srv.stderr]) s!.on('data', (d) => { for (const l of String(d).split('\n')) if (l.trim() && !/joined as|Debugger|For help/.test(l)) console.log(`${at()}   log: ${l.slice(0, 1500)}`); });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms)), http = `http://127.0.0.1:${PORT}`;
const health = async (): Promise<any> => { try { return await (await fetch(`${http}/api/health`)).json(); } catch { return null; } };
for (let i = 0; i < 400; i++) { const h = await health(); if (h?.ok && !h.waiting) break; await sleep(300); }
// ── What the processor does ──
const kids = (): number[] => { const all = new Map<number, number>(); for (const p of readdirSync('/proc')) if (/^\d+$/.test(p)) try { const s = readFileSync(`/proc/${p}/stat`, 'utf8'); all.set(Number(p), Number(s.slice(s.lastIndexOf(')') + 2).split(' ')[1])); } catch {} const out = [srv.pid!]; for (let i = 0; i < out.length; i++) for (const [p, up] of all) if (up === out[i]) out.push(p); return out; };
const ticksOf = (f: string): number => { try { const s = readFileSync(f, 'utf8'), a = s.slice(s.lastIndexOf(')') + 2).split(' '); return Number(a[11]) + Number(a[12]); } catch { return 0; } };
const game = (): number => { const k = kids(); let best = k[0]!, m = 0; for (const p of k) { const r = rss(p); if (r > m) { m = r; best = p; } } return best; };
const rss = (p: number): number => { try { return Number(/VmRSS:\s+(\d+)/.exec(readFileSync(`/proc/${p}/status`, 'utf8'))![1]) / 1000; } catch { return 0; } };
let was = { t: Date.now(), main: 0, all: 0 };
const used = (): string => { const g = game(), now = { t: Date.now(), main: ticksOf(`/proc/${g}/task/${g}/stat`), all: ticksOf(`/proc/${g}/stat`) }, s = (now.t - was.t) / 1000, out = `cpu ${((now.all - was.all) / 100 / s).toFixed(3)} main ${((now.main - was.main) / 100 / s).toFixed(3)} rss ${rss(g).toFixed(0)}`; was = now; return out; };
// ── The profiler, when it gets slow ──
let looked = 0;
async function look(ms = 8000): Promise<void> {
  if (looked >= 4) return; looked++;
  process.kill(game(), 'SIGUSR1'); await sleep(1500);
  const [t] = await (await fetch('http://127.0.0.1:9229/json')).json() as any[], ws = new WebSocket(t.webSocketDebuggerUrl, { maxPayload: 1e9 }); await new Promise((r) => ws.once('open', r));
  let n = 0; const wait = new Map<number, (v: any) => void>(); ws.on('message', (d) => { const m = JSON.parse(String(d)); if (m.id) wait.get(m.id)?.(m.result); });
  const cdp = (method: string, params = {}): Promise<any> => new Promise((r) => { wait.set(++n, r); ws.send(JSON.stringify({ id: n, method, params })); });
  await cdp('Profiler.enable'); await cdp('Profiler.setSamplingInterval', { interval: 1000 }); await cdp('Profiler.start'); await sleep(ms); const { profile: p } = await cdp('Profiler.stop'); ws.close();
  const byId = new Map<number, any>(p.nodes.map((x: any) => [x.id, x])), up = new Map<number, number>(), own = new Map<string, number>(), all = new Map<string, number>(), total = p.endTime - p.startTime; for (const x of p.nodes) for (const c of x.children ?? []) up.set(c, x.id);
  const name = (x: any): string => `${x.callFrame.functionName || '(nameless)'} ${x.callFrame.url.split('/').slice(-2).join('/')}`;
  p.samples.forEach((id: number, i: number) => { const us = p.timeDeltas[i] ?? 0, x = byId.get(id); if (/^\((idle|root)\)/.test(x.callFrame.functionName)) return; own.set(name(x), (own.get(name(x)) ?? 0) + us); const seen = new Set<string>(); for (let a: number | undefined = id; a !== undefined; a = up.get(a)) { const k = name(byId.get(a)); if (!seen.has(k)) { seen.add(k); all.set(k, (all.get(k) ?? 0) + us); } } });
  const top = (m: Map<string, number>, k: number): string => [...m].sort((a, b) => b[1] - a[1]).slice(0, k).map(([f, us]) => `${(us / total * 100).toFixed(1)}% ${f}`).join(' | ');
  console.log(`${at()}   PROFILE own: ${top(own, 16)}\n${at()}   PROFILE all: ${top(all, 40)}`);
}
// ── The people ──
const rng = shared.mulberry32(SEED * 7919 + 1), api = accountApi(http), CLASSES = ['warrior', 'mage', 'ranger', 'mage', 'warrior'], pick = <T,>(l: readonly T[]): T => l[Math.floor(rng() * l.length)]!;
const spells = Object.values(shared.ABILITIES) as { id: string; classId?: string; levelReq: number }[];
interface One { bot: any; name: string; cls: string; token: string; id: string; mode: string; to: { x: number; z: number } | null; until: number; best: number; bestAt: number; side: number }
const people: One[] = [], letters = 'abcde';
for (const [i, cls] of CLASSES.entries()) { const u = `eve${SEED}${letters[i]}${Date.now().toString(36).slice(-4)}`, { token } = await api.register(u), name = `Eve${letters[(SEED * 3 + i) % 5]}${letters[i]}${letters[SEED % 5]}${letters[Math.floor(SEED / 5) % 5]}`; const c = await api.create(token, name, cls); people.push({ bot: null, name, cls, token, id: c.id, mode: 'stand', to: null, until: 0, best: Infinity, bestAt: 0, side: 1 }); }
const join = async (o: One): Promise<void> => { if (!o.bot || o.bot.closed) o.bot = await createBot({ url: `ws://127.0.0.1:${PORT}/ws`, token: o.token, characterId: o.id, keep: 200, joinTimeoutMs: 60000 }); };
const leave = async (o: One): Promise<void> => { if (o.bot && !o.bot.closed) { await o.bot.close(); } o.bot = null; };
const dev = (o: One, c: any): void => { o.bot?.send({ t: 'dev', cmd: c }); };
let phase = 'nobody', gather: { x: number; z: number } | null = null;
function think(o: One): void {
  const b = o.bot; if (!b || b.closed || !b.me) return; const p = b.predicted, now = Date.now();
  if (b.me.st === 'dead') { b.stop(); if (rng() < 0.03) b.send({ t: 'respawn' }); return; }
  if (o.mode === 'idle') { b.stop(); return; }
  if (now > o.until) { const k = rng(); o.mode = k < 0.62 ? 'hunt' : k < 0.75 ? 'roam' : k < 0.85 ? 'flee' : k < 0.93 ? 'talk' : 'stand'; o.until = now + 5000 + rng() * 20000; const a = rng() * 6.28, d = 20 + rng() * 70; o.to = o.mode === 'roam' || o.mode === 'flee' ? { x: p.x + Math.sin(a) * d, z: p.z + Math.cos(a) * d } : null; if (gather && rng() < 0.4) o.to = gather; o.best = Infinity; o.bestAt = now; }
  let foe: any = null;
  if (o.mode === 'hunt') { let d = 55; for (const e of b.entities.values()) if (e.k === 'enemy' && e.st !== 'dead' && e.st !== 'evade') { const q = Math.hypot(e.x - p.x, e.z - p.z); if (q < d) { d = q; foe = e; } } if (foe) { o.to = { x: foe.x, z: foe.z }; if (b.me.tgt !== foe.id) { b.send({ t: 'target', id: foe.id }); b.send({ t: 'auto', on: true }); } } else if (!o.to) { const a = rng() * 6.28; o.to = { x: p.x + Math.sin(a) * 70, z: p.z + Math.cos(a) * 70 }; } }
  if (rng() < 0.25 && o.mode !== 'stand') { const s = pick(spells.filter((q) => (!q.classId || q.classId === o.cls) && q.levelReq <= b.me.lvl)); b.cast(s.id, foe?.id ?? b.id); }
  if (rng() < 0.15) for (const e of b.entities.values()) if (e.k === 'enemy' && e.st === 'dead' && Math.hypot(e.x - p.x, e.z - p.z) < 4) { b.send({ t: 'loot', id: e.id }); if (rng() < 0.3) b.send({ t: 'skin', id: e.id }); }
  if (o.mode === 'talk' && rng() < 0.05) { const who = [...b.entities.values()].filter((e: any) => e.k === 'npc' && Math.hypot(e.x - p.x, e.z - p.z) < 40) as any[]; if (who.length) { const w = pick(who); o.to = { x: w.x + 1.2, z: w.z }; b.send({ t: 'interact', id: w.id }); for (const q of b.offers ?? []) b.send({ t: 'quest', action: q.status === 'ready' ? 'turnin' : 'accept', questId: q.def.id }); } }
  if (rng() < 0.004) b.send({ t: 'sellJunk' });
  const far = o.to ? Math.hypot(o.to.x - p.x, o.to.z - p.z) : 0, stop = foe ? (o.cls === 'warrior' ? 2 : 15) : 1.5;
  if (!o.to || far <= stop || o.mode === 'stand') { b.stop(); if (foe) b.input.yaw = Math.atan2(foe.x - p.x, foe.z - p.z); return; }
  if (far < o.best - 0.5) { o.best = far; o.bestAt = now; } let yaw = Math.atan2(o.to.x - p.x, o.to.z - p.z);
  if (now - o.bestAt > 1500) { yaw += o.side * 1.3; if (now - o.bestAt > 3500) { o.side = -o.side; o.bestAt = now; o.best = Infinity; if (rng() < 0.4) o.until = 0; } }
  b.input.yaw = yaw; b.input.mx = Math.sin(yaw); b.input.mz = Math.cos(yaw); b.input.jump = rng() < 0.03;
}
setInterval(() => { for (const o of people) try { think(o); } catch (e) { console.log(`${at()}   bot: ${String(e).slice(0, 200)}`); } }, 100);
const VALE = [[270, 98], [240, 110], [-150, -120], [60, 220], [200, -80], [-60, -120], [120, 60], [-184, 6], [40, 245], [150, 102], [-86, 106], [16, 260]] as const, LANDS = ['hollowdown', 'dawnreach', 'elderwood', 'sallowfen'];
async function scene(n: number): Promise<void> {
  const on = people.filter((o) => o.bot && !o.bot.closed); if (!on.length) return;
  if (phase === 'vale') { const [x, z] = pick(VALE), lvl = 6 + Math.floor(rng() * 3), all = rng() < 0.6; for (const o of on) { if (n === 0) { dev(o, { k: 'ready', level: lvl, stay: true }); await sleep(100); } const [a, b] = all ? [x, z] : pick(VALE); dev(o, { k: 'teleport', x: a + rng() * 6, z: b + rng() * 6 }); o.until = 0; } gather = null; }
  if (phase === 'land') { const to = pick(LANDS), all = rng() < 0.5; for (const o of on) { if (n === 0) { dev(o, { k: 'ready', level: 13, stay: true }); await sleep(100); } dev(o, { k: 'goto', to: all ? to : pick(LANDS) }); o.until = 0; } await sleep(9000); for (const o of on) { const p = o.bot.predicted, a = rng() * 6.28; dev(o, { k: 'teleport', x: p.x + Math.sin(a) * (60 + rng() * 240), z: p.z + Math.cos(a) * (60 + rng() * 240) }); } }
  if (phase === 'abbey' && n === 0) for (const o of on) { dev(o, { k: 'ready', level: 14, stay: true }); await sleep(100); dev(o, { k: 'dungeon', id: 'drowned_abbey' }); o.until = 0; }
}
let minute = 0;
let thief: ReturnType<typeof spawn> | null = null;
for (const [what, long] of PLAN) {
  phase = what!.replace('!', '');
  // `!`: somebody else on the same processor, who takes most of it in bursts (THIEF=share of it, how long at a time).
  if (what!.startsWith('!')) { if (!thief) { thief = spawn('sudo', ['chrt', '-f', '50', 'taskset', '-c', '0', process.execPath, 'tests/bots/thief.mjs', ...(process.env.THIEF ?? '0.8 40').split(' ')], { stdio: 'ignore' }); console.log(`${at()}   from now on somebody takes ${process.env.THIEF ?? '0.8 40'}`); } } else if (thief) { spawn('sudo', ['pkill', '-f', 'thief.mjs']); thief = null; console.log(`${at()}   he is gone`); } const want = phase === 'nobody' ? 0 : phase === 'idle' ? 1 : 5;
  for (const [i, o] of people.entries()) { if (i >= want) await leave(o); else { try { await join(o); } catch (e) { console.log(`${at()}   join: ${String(e).slice(0, 200)}`); } o.mode = phase === 'idle' ? 'idle' : 'stand'; } }
  if (want === 5) { await sleep(500); for (const o of people.slice(1)) { people[0]!.bot?.send({ t: 'party', cmd: { k: 'invite', name: o.name } }); await sleep(300); o.bot?.send({ t: 'party', cmd: { k: 'accept' } }); await sleep(200); } }
  if (phase === 'idle' && process.env.IDLE_AT) dev(people[0]!, { k: 'goto', to: process.env.IDLE_AT });
  used();
  for (let m = 0; m < Number(long); m++) {
    if (m % 3 === 0) await scene(m);
    // Somebody goes and comes back, as they did.
    if (want === 5 && m % 4 === 2) { const o = pick(people); await leave(o); await sleep(4000); try { await join(o); } catch {} }
    await sleep(60000 - ((Date.now() - t0) % 1000));
    const h = await health(), where = people.filter((o) => o.bot && !o.bot.closed).map((o) => `${o.bot.me?.st} ${o.bot.predicted.x.toFixed(0)}/${o.bot.predicted.z.toFixed(0)}`).join(' ');
    console.log(`${at()} ${phase.padEnd(7)} ${used()} | mean ${h?.tickMs.mean.toFixed(2)} p95 ${h?.tickMs.p95.toFixed(2)} max ${h?.tickMs.max.toFixed(0)}${h?.machine ? ` machine ${JSON.stringify(h.machine)}` : ''} | ${h?.players} on | day ${(((Date.now()) % (48 * 60000)) / (48 * 60000)).toFixed(2)} | ${where}`);
    if (h && h.tickMs.mean > SLOW && !process.env.NO_LOOK) await look();
    minute++;
  }
}
for (const o of people) await leave(o);
spawn('sudo', ['pkill', '-f', 'thief.mjs']);
srv.kill('SIGTERM'); await sleep(4000); process.exit(0);
