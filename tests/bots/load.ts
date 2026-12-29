import { spawn, type ChildProcess } from 'node:child_process';
import { cpus, loadavg } from 'node:os';
import { fileURLToPath } from 'node:url';
import { AOI_ENTER, AOI_LEAVE, mulberry32, type ClassId, type EntityFull } from '@frontier/shared';
import { SPEED_UNSAID, accountApi, createBot, type Bot } from './client.ts';
import { compareWithDb, createLoadDb } from './loadDb.ts';
import type { Answer, Ask, Held, Truth, Vitals } from './loadServer.ts';
import { Player, type Calling, type Tally } from './player.ts';

/**
 * The load test: many bots with accounts, characters and different connections play the real game on
 * a real server with a real database, and everything they see is held against what is true.
 *
 *   npm run bots -- [--bots=30] [--minutes=4] [--latency=200] [--url=http://host:port] [--keep]
 *
 * With --url they play on a server that is already running (it needs dev commands); what can only be
 * known from inside the server is then skipped. Exit code 0: everything within limits.
 */
const arg = (name: string, or: string): string => process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=').slice(1).join('=') ?? or;
const BOTS = Number(arg('bots', '30')), MINUTES = Number(arg('minutes', '4')), LATENCY = Number(arg('latency', '200')), URL_GIVEN = arg('url', ''), KEEP = process.argv.includes('--keep');
if (![BOTS, MINUTES, LATENCY].every(Number.isFinite) || BOTS < 1 || MINUTES <= 0 || LATENCY < 0) { console.error('Usage: npm run bots -- [--bots=30] [--minutes=4] [--latency=200] [--url=http://host:port] [--keep]'); process.exit(1); }

const SAMPLE_EVERY_MS = 6000, VITALS_EVERY_MS = 30_000, THINK_EVERY_MS = 100, DROP_EVERY_MS = 7000;
const LIMIT = { correction: 0.05, tickP95: 50, interval: 1, heapGrowthMb: 40 };
/** How long this very process last stood still, and when. A bot that is frozen sends nothing, and that is not the server's doing. */
const stall = { ms: 0, at: -Infinity, seen: performance.now(), thawedAt: -Infinity, all: [] as number[] };
setInterval(() => { const now = performance.now(), ms = now - stall.seen - 10; if (ms > 60) { stall.ms = ms; stall.at = now; } if (ms > FROZEN_MS) { stall.all.push(ms); stall.thawedAt = now + THAW_MS; } stall.seen = now; }, 10).unref();
/**
 * Longer than any allowance for a bad connection. It uses that allowance up, and it takes a few seconds
 * to come back (SOFT_BANK in sim/control.ts), so until then a correction says nothing about the server.
 * They are not hidden: the report counts them on a line of their own.
 */
const FROZEN_MS = 250, THAW_MS = 3000;
/** Also in the very moment of waking up, before the clock above has noticed. */
const frozen = (): boolean => { const now = performance.now(); return now < stall.thawedAt || now - stall.seen - 10 > FROZEN_MS; };
const sleep = (ms: number): Promise<void> => new Promise((resolve) => { setTimeout(resolve, ms); });
const rng = mulberry32(20_260_101);
const letters = (n: number): string => String.fromCharCode(97 + Math.floor(n / 26), 97 + (n % 26));

// ── The server ──────────────────────────────────────────────────────────────────

interface Server { http: string; ask(m: Ask): void; on(f: (a: Answer) => void): void; log: string[]; exited: { code: number | null } | null; process: ChildProcess | null }

async function startServer(databaseUrl: string): Promise<Server> {
  const child = spawn(process.execPath, ['--expose-gc', '--import', 'tsx', fileURLToPath(new URL('./loadServer.ts', import.meta.url))], {
    // Explicitly empty: neither this shell nor a .env file may slip in a key that costs money.
    env: { ...process.env, NODE_ENV: '', DATABASE_URL: databaseUrl, OPENAI_API_KEY: '', DM_EVERY_DAYS: '', START_ZONE: 'frontier', PORT: '0', HOST: '127.0.0.1', RATE_LIMIT_SCALE: '1000', MAX_SOCKETS_PER_ADDRESS: '400', SIM_LATENCY_MS: '', SIM_JITTER_MS: '', LOAD_DEBUG: process.argv.includes('--debug') ? '1' : '' }, stdio: ['ignore', 'pipe', 'pipe', 'ipc'],
  });
  const listeners: ((a: Answer) => void)[] = [], s: Server = { http: '', log: [], exited: null, process: child, ask: (m) => { if (child.connected) child.send(m); }, on: (f) => { listeners.push(f); } };
  for (const stream of [child.stdout!, child.stderr!]) stream.on('data', (d: Buffer) => { s.log.push(...d.toString().split(/\r?\n/).filter(Boolean)); });
  child.on('message', (m: Answer) => { for (const f of listeners) f(m); });
  child.on('exit', (code) => { s.exited = { code }; });
  const port = await new Promise<number>((resolve, reject) => { s.on((a) => { if (a.a === 'up') resolve(a.port); }); child.on('exit', () => reject(new Error(`the server did not start:\n${s.log.join('\n')}`))); });
  s.http = `http://127.0.0.1:${port}`;
  return s;
}

// ── The people ──────────────────────────────────────────────────────────────────

interface Seat { name: string; login: { token: string; characterId: string } | { name: string; classId: ClassId }; latencyMs: number; player: Player; bot: Bot | null; /** Bytes and corrections of earlier connections. */ past: { in: number; out: number; onlineMs: number }; since: number; busy: boolean; mirror: Map<number, EntityFull> | null; mirrorTick: number }

const problems = { protocol: [] as string[], disconnects: [] as string[], desync: [] as string[], corrections: [] as { name: string; metres: number }[], forced: new Map<string, { n: number; max: number }>(), notices: new Map<string, number>() };
let worst = 0, corrected = 0, felt = 0, compared = 0, samples = 0, reconnects = 0, wanted = -1;

async function connect(s: Seat, ws: string): Promise<void> {
  const bot = await createBot({ url: ws, latencyMs: s.latencyMs, jitterMs: s.latencyMs > 0 ? 6 : 0, keep: 400, frozen, ...s.login });
  s.bot = bot;
  s.since = performance.now();
  s.player.connect(bot);
  bot.onMessage = (m) => {
    s.player.onMessage(m);
    if (m.t === 'error' && m.code !== 'replaced') problems.protocol.push(`${s.name}: ${m.code} ${m.message}`);
    if (m.t === 'notice' && m.kind === 'error') problems.notices.set(m.text, (problems.notices.get(m.text) ?? 0) + 1);
  };
  bot.onCorrection = (metres, context) => { felt++; if (process.argv.includes('--debug')) console.log(`    ${(metres * 100).toFixed(1)} cm, ${s.name} ${s.player.classId} (${s.latencyMs} ms) ${s.player.doing}, tick ${bot.lastSnap?.tick}, bots stood still for ${stall.ms.toFixed(0)} ms ${(performance.now() - stall.at).toFixed(0)} ms ago: ${context}`); };
  bot.onSnap = (snap) => {
    for (const e of snap.ev ?? []) s.player.onEvent(e);
    if (snap.tick === wanted) { s.mirror = structuredClone(new Map(bot.entities)); s.mirrorTick = wanted; }
  };
}

/** Add up what a connection has been through, before it is forgotten. */
function settle(s: Seat): void {
  const { bot } = s;
  if (!bot) return;
  s.past.in += bot.bytes.in; s.past.out += bot.bytes.out; s.past.onlineMs += performance.now() - s.since;
  const r = bot.reconcileStats();
  corrected += r.count;
  worst = Math.max(worst, r.max);
  if (r.max > LIMIT.correction) problems.corrections.push({ name: `${s.name} (${s.latencyMs} ms)`, metres: r.max });
  for (const f of bot.forced) { const x = problems.forced.get(f.why) ?? { n: 0, max: 0 }; problems.forced.set(f.why, { n: x.n + 1, max: Math.max(x.max, f.metres) }); }
  problems.protocol.push(...bot.violations.map((v) => `${s.name}: ${v}`));
  s.bot = null;
}

// ── Is what they see true? ──────────────────────────────────────────────────────

const FIELDS = ['k', 'd', 'n', 'lvl', 'hp', 'mhp', 'st', 'tgt', 'cast', 'auras'] as const, MOTION = ['x', 'z', 'h', 'yaw', 'spd'] as const;
function hold(truth: Truth, seats: readonly Seat[]): void {
  for (const s of seats) {
    const { mirror, bot } = s;
    if (!mirror || !bot || s.mirrorTick !== truth.tick) continue;
    s.mirror = null;
    const me = truth.players.find((p) => p.id === bot.id);
    if (!me) { problems.desync.push(`${s.name}: plays, but the server does not know them`); continue; }
    samples++;
    const real = new Map(truth.zones[me.zone]!.map((e) => [e.id, e])), wrong = (what: string): void => { problems.desync.push(`tick ${truth.tick}, ${s.name}: ${what}`); };
    for (const e of real.values()) {
      const d = Math.hypot(e.x - me.x, e.z - me.z), shown = mirror.get(e.id);
      if (!shown) { if (d < AOI_ENTER - 0.05) wrong(`${e.n} (${e.id}) is missing at ${d.toFixed(1)} m`); continue; }
      compared++;
      if (d > AOI_LEAVE + 0.05) wrong(`${e.n} (${e.id}) is still shown at ${d.toFixed(1)} m`);
      // Exactly, not roughly: the mirror is of the same tick. One's own motion comes in another way and is judged by the corrections.
      // Of one of many one hears where he is a little later, and never how fast.
      for (const f of e.id === bot.id || shown.spd === SPEED_UNSAID ? FIELDS : [...FIELDS, ...MOTION]) if (JSON.stringify(shown[f]) !== JSON.stringify(e[f])) wrong(`${e.n} (${e.id}) has ${f} ${JSON.stringify(shown[f])}, really ${JSON.stringify(e[f])}`);
    }
    for (const id of mirror.keys()) if (!real.has(id)) wrong(`${mirror.get(id)!.n} (${id}) no longer exists`);
  }
}

// ── One run ─────────────────────────────────────────────────────────────────────

async function main(): Promise<number> {
  const started = performance.now(), db = URL_GIVEN ? null : await createLoadDb();
  const server: Server = db ? await startServer(db.url) : { http: URL_GIVEN.replace(/\/$/, ''), log: [], exited: null, process: null, ask: () => {}, on: () => {} };
  const ws = `${server.http.replace('http', 'ws')}/ws`, vitals: Vitals[] = [];
  let held: Held[] = [], unsaved: string[] | null = null;
  const seats: Seat[] = [];
  server.on((a) => {
    if (a.a === 'soon') wanted = a.tick;
    // The slowest connection hears of that tick a little later.
    else if (a.a === 'truth') setTimeout(() => hold(a.truth, seats), LATENCY + 400);
    else if (a.a === 'vitals') vitals.push(a.vitals);
    else if (a.a === 'held') held = a.held;
    else if (a.a === 'stopped') unsaved = a.unsaved;
  });

  const api = accountApi(server.http), classes: ClassId[] = ['warrior', 'mage', 'ranger'], run = Date.now().toString(36);
  const { ephemeral } = (await api.call('GET', '/api/config')).body as { ephemeral: boolean };
  for (let i = 0; i < BOTS; i++) {
    const name = `Bot ${letters(i)}${db ? '' : letters(Number.parseInt(run.slice(-3), 36) % 676)}`, classId = classes[i % 3]!, calling: Calling = i % 7 === 3 ? 'siege' : i % 7 === 5 ? 'raid' : 'errands';
    let login: Seat['login'] = { name, classId };
    if (!ephemeral) { const { token } = await api.register(`bot-${run}-${i}`); login = { token, characterId: (await api.create(token, name, classId)).id }; }
    seats.push({ name, login, latencyMs: BOTS > 1 ? Math.round((LATENCY * ((i * 7) % BOTS)) / (BOTS - 1)) : LATENCY, player: new Player(classId, calling, i, rng), bot: null, past: { in: 0, out: 0, onlineMs: 0 }, since: 0, busy: false, mirror: null, mirrorTick: -1 });
  }
  for (let i = 0; i < BOTS; i += 5) await Promise.all(seats.slice(i, i + 5).map((s) => connect(s, ws)));
  console.log(`${BOTS} players in the world after ${((performance.now() - started) / 1000).toFixed(0)} s, round trips 0 to ${LATENCY} ms, playing for ${MINUTES} min${db ? ` on database ${db.name}` : ` on ${server.http}`}`);

  // The stage: Amberfield is a town under siege, and those who go to war have seen a few fights.
  const [first] = seats;
  for (const cmd of [{ k: 'setNode', node: 'amberfield', tier: 2 }, { k: 'siegeDeclare', node: 'amberfield', intensity: 1 }, { k: 'siegeSet', node: 'amberfield', day: 3.1 }] as const) first!.bot!.send({ t: 'dev', cmd });
  for (const s of seats) if (s.player.calling !== 'errands') s.bot!.send({ t: 'dev', cmd: { k: 'level', level: s.player.calling === 'raid' ? 13 : 7 } });
  await sleep(1500);
  for (const s of seats) s.bot!.resetStats();
  felt = 0;
  server.ask({ q: 'vitals' });
  await sleep(50);
  vitals.length = 0;

  const end = performance.now() + MINUTES * 60_000;
  const brains = setInterval(() => {
    for (const s of seats) {
      if (!s.bot || s.busy) continue;
      if (s.bot.closed) { problems.disconnects.push(`${s.name}: ${s.bot.closed.code} ${s.bot.closed.reason}`); settle(s); void rejoin(s); continue; }
      s.player.think();
    }
  }, THINK_EVERY_MS);
  /** Away for a moment. Sometimes the new line is up before the server knows that the old one is dead. */
  const rejoin = async (s: Seat, awayMs = 500): Promise<void> => {
    s.busy = true;
    try { await sleep(awayMs); await connect(s, ws); } catch (err) { problems.disconnects.push(`${s.name} cannot come back: ${(err as Error).message}`); } finally { s.busy = false; }
  };
  const drops = setInterval(() => {
    const s = seats[Math.floor(rng() * seats.length)]!;
    // The last ones out have to be back before the end.
    if (s.busy || !s.bot || end - performance.now() < 12_000) return;
    reconnects++;
    const { bot } = s, how = rng();
    s.busy = true;
    settle(s);
    if (how < 0.4) bot.cut(); else if (how < 0.7) void bot.close();
    void rejoin(s, how < 0.7 ? 300 + rng() * 4000 : 0).then(() => { if (how >= 0.7) bot.cut(); });
  }, DROP_EVERY_MS);
  const sampler = setInterval(() => server.ask({ q: 'sample' }), SAMPLE_EVERY_MS), doctor = setInterval(() => server.ask({ q: 'vitals' }), VITALS_EVERY_MS);
  const talk = setInterval(() => {
    const t = sum(seats.map((s) => s.player.tally)), v = vitals.at(-1);
    console.log(`${((end - performance.now()) / 60_000).toFixed(1)} min left: ${seats.filter((s) => s.bot).length} online, ${t.quests} quests, ${t.kills} kills, ${t.deaths} deaths, ${reconnects} reconnects, ${problems.desync.length} desyncs${v ? `, tick p95 ${v.p95.toFixed(1)} ms, heap ${v.heapMb.toFixed(0)} MB` : ''}`);
  }, 30_000);

  while (performance.now() < end && !server.exited) await sleep(200);
  for (const t of [drops, sampler, talk, doctor]) clearInterval(t);
  if (process.argv.includes('--debug')) for (const l of server.log) if (l.startsWith('dropped')) console.log(`    ${l}`);
  if (process.argv.includes('--debug')) for (const s of seats) console.log(`${s.name} ${s.player.classId} ${s.player.calling} ${s.latencyMs} ms: ${s.player.doing}; ${JSON.stringify(s.player.tally, (_, v: unknown) => (typeof v === 'number' ? Math.round(v) : v))} at ${s.bot?.predicted.x.toFixed(0)}, ${s.bot?.predicted.z.toFixed(0)} L${s.bot?.me.lvl}`);
  server.ask({ q: 'vitals' });
  for (let i = 0; i < 50 && seats.some((s) => s.busy); i++) await sleep(100);
  await sleep(LATENCY + 600);
  clearInterval(brains);
  const online = seats.filter((s) => s.bot && !s.bot.closed).length;
  for (const s of seats) { const { bot } = s; if (bot?.closed) problems.disconnects.push(`${s.name}: ${bot.closed.code} ${bot.closed.reason}`); }
  const leftEarly = server.exited as { code: number | null } | null;
  const bots = seats.map((s) => s.bot);
  for (const s of seats) settle(s);
  // Everybody is still in the world when it ends.
  server.ask({ q: 'stop' });
  if (db) for (let i = 0; i < 300 && !server.exited; i++) await sleep(100);
  for (const b of bots) b?.cut();
  const stored = db && held.length > 0 ? await compareWithDb(db.url, held) : null;
  const ok = report({ seats, vitals, server, leftEarly, online, held, stored, unsaved });
  if (server.process && !server.exited) server.process.kill('SIGKILL');
  if (db && !KEEP) await db.drop();
  return ok ? 0 : 1;
}

function sum(list: readonly Tally[]): Tally {
  const out = { ...list[0]! };
  for (const t of list.slice(1)) for (const k of Object.keys(out) as (keyof Tally)[]) out[k] += t[k];
  return out;
}

// ── The verdict ─────────────────────────────────────────────────────────────────

interface Outcome { seats: Seat[]; vitals: Vitals[]; server: Server; leftEarly: { code: number | null } | null; online: number; held: Held[]; stored: Awaited<ReturnType<typeof compareWithDb>> | null; unsaved: string[] | null }

function report({ seats, vitals, server, leftEarly, online, held, stored, unsaved }: Outcome): boolean {
  const inside = server.process !== null, t = sum(seats.map((s) => s.player.tally)), rows: { ok: boolean | null; what: string; found: string }[] = [];
  const check = (what: string, ok: boolean | null, found: string): void => { rows.push({ ok, what, found }); };
  const first = (list: readonly string[], n = 5): void => { for (const l of list.slice(0, n)) console.log(`    ${l}`); if (list.length > n) console.log(`    ... and ${list.length - n} more`); };
  const suspicious = server.log.filter((l) => /fail|error|refus|crash|exception|unhandled|NOT SAVED|too long|^\s+at /i.test(l));
  const ticks = vitals.reduce((n, v) => n + v.ticks, 0), interval = vitals.reduce((n, v) => n + v.spanMs, 0) / Math.max(1, ticks), p95 = Math.max(0, ...vitals.map((v) => v.p95)), mean = vitals.reduce((n, v) => n + v.mean, 0) / Math.max(1, vitals.length);
  const rate = (f: (s: Seat) => number): number[] => seats.map((s) => f(s) / 1024 / (s.past.onlineMs / 1000)).sort((a, b) => a - b), down = rate((s) => s.past.in), up = rate((s) => s.past.out), mid = (l: number[]): number => l[Math.floor(l.length / 2)]!;
  const early = vitals[0], late = vitals.at(-1), quests = seats.filter((s) => s.player.tally.quests > 0).length, enough = Math.min(25, Math.ceil(BOTS * 0.8));

  console.log(`\nplayed: ${(t.metres / 1000).toFixed(1)} km walked, ${t.casts} abilities, ${t.kills} kill credits, ${t.quests} quests, ${t.deaths} deaths, ${t.respawns} respawns, ${t.healsOnOthers} heals on others, ${t.interrupts} interrupts, ${t.dodges} dodges, ${t.loots} times loot, ${t.banked} things stored`);
  console.log(`traffic per client: down ${mid(down).toFixed(1)} KB/s (most ${down.at(-1)!.toFixed(1)}), up ${mid(up).toFixed(1)} KB/s`);
  if (problems.forced.size > 0) console.log(`corrections nobody can predict: ${[...problems.forced].map(([why, x]) => `${x.n} x ${why} (up to ${x.max.toFixed(2)} m)`).join(', ')}`);
  if (problems.notices.size > 0) console.log(`refusals bots were shown: ${[...problems.notices].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([text, n]) => `${n} x "${text}"`).join(', ')}`);
  if (inside) for (const v of vitals) console.log(`    ${(v.spanMs / 1000).toFixed(0)} s: mean ${v.mean.toFixed(1)}, p95 ${v.p95.toFixed(1)}, max ${v.max.toFixed(0)} ms, cpu ${v.cpuPerTick.toFixed(1)} ms, skipped ${v.skipped}, heap ${v.heapMb.toFixed(1)} MB, rss ${v.rssMb.toFixed(0)} MB`);

  console.log(`machine: load ${loadavg()[0]!.toFixed(1)} on ${cpus().length} cores at the end. Above one per core, times and corrections also measure whatever else is running here.`);
  if (stall.all.length > 0) console.log(`this machine froze the bots ${stall.all.length} times for more than ${FROZEN_MS} ms (${stall.all.slice(0, 8).map((ms) => ms.toFixed(0)).join(', ')} ms); corrections within ${THAW_MS / 1000} s of that are listed as "frozen"`);
  const hitches = vitals.flatMap((v) => v.hitches);
  if (hitches.length > 0) console.log(`pauses of the server above 150 ms: ${hitches.slice(0, 12).map((h) => `${h.ms.toFixed(0)} ms (computing ${h.cpuMs.toFixed(0)})`).join(', ')}${hitches.length > 12 ? ` and ${hitches.length - 12} more` : ''}`);

  check('server stayed up', leftEarly === null, leftEarly ? `exited with ${leftEarly.code}` : 'yes');
  check('server log without errors', inside ? suspicious.length === 0 : null, inside ? `${suspicious.length} of ${server.log.length} lines` : '');
  check('unexpected disconnects', problems.disconnects.length === 0 && online === BOTS, `${problems.disconnects.length}, ${online} of ${BOTS} players online at the end, ${reconnects} deliberate reconnects`);
  check('protocol errors', problems.protocol.length === 0, String(problems.protocol.length));
  check('prediction', worst < LIMIT.correction, `worst correction ${(worst * 100).toFixed(2)} cm, ${felt} of ${corrected} snapshots above ${LIMIT.correction * 100} cm`);
  check('mirror equals server', inside ? problems.desync.length === 0 && samples > 0 : null, inside ? `${problems.desync.length} differences in ${compared} entities, ${samples} views` : '');
  check('every bot moved', seats.every((s) => s.player.tally.metres > 50), `least ${Math.min(...seats.map((s) => s.player.tally.metres)).toFixed(0)} m`);
  check('every bot fought', seats.every((s) => s.player.tally.casts > 0), `least ${Math.min(...seats.map((s) => s.player.tally.casts))} abilities`);
  check('bots with a finished quest', quests >= enough, `${quests} of ${BOTS}, at least ${enough} wanted`);
  check('tick interval mean', inside ? Math.abs(interval - 50) <= LIMIT.interval : null, `${interval.toFixed(2)} ms over ${ticks} ticks`);
  check('tick p95', inside ? p95 < LIMIT.tickP95 : null, `worst minute ${p95.toFixed(1)} ms, mean ${mean.toFixed(1)} ms`);
  check('memory', inside && early && late ? late.heapMb - early.heapMb < LIMIT.heapGrowthMb : null, early && late ? `heap ${early.heapMb.toFixed(1)} -> ${late.heapMb.toFixed(1)} MB, rss ${early.rssMb.toFixed(0)} -> ${late.rssMb.toFixed(0)} MB` : '');
  check('graceful stop, everything saved', inside ? server.exited?.code === 0 && unsaved?.length === 0 : null, inside ? `exit code ${server.exited?.code ?? 'none'}, ${unsaved?.length ?? '?'} characters unsaved` : '');
  check('database equals memory', stored ? stored.differences.length === 0 && held.length === BOTS : inside ? false : null, stored ? `${stored.differences.length} differences in ${held.length} characters, ${stored.items} items, ${stored.quests} quests` : '');

  console.log();
  for (const r of rows) {
    console.log(`${r.ok === null ? 'SKIP' : r.ok ? 'PASS' : 'FAIL'}  ${r.what.padEnd(32)} ${r.found}`);
    if (r.ok !== false) continue;
    if (r.what === 'server log without errors') first(suspicious, 12);
    if (r.what === 'unexpected disconnects') first(problems.disconnects);
    if (r.what === 'protocol errors') first(problems.protocol);
    if (r.what === 'prediction') first(problems.corrections.map((c) => `${c.name}: ${(c.metres * 100).toFixed(1)} cm`));
    if (r.what === 'mirror equals server') first(problems.desync, 8);
    if (r.what === 'database equals memory' && stored) first(stored.differences);
  }
  const bad = rows.filter((r) => r.ok === false).length;
  console.log(`\n${bad === 0 ? 'passed' : 'failed'}: ${BOTS} players for ${MINUTES} min, ${rows.filter((r) => r.ok).length} checks PASS, ${bad} FAIL`);
  return bad === 0;
}

main().then((code) => process.exit(code), (err: unknown) => { console.error(err); process.exit(1); });
