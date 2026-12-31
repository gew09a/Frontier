import { execFileSync, spawn, type ChildProcess } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { createServer, request, type IncomingMessage } from 'node:http';
import { connect as dial } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

/**
 * A stand-in for the platform the game is online on. It runs each build in a container of its own (`npm start`), starts that again
 * when it ends with another code than 0, sends everybody new to the newest one, and lets connections be that are there already.
 */
export const root = fileURLToPath(new URL('../..', import.meta.url));

let checks = 0;
export const checked = (): number => checks;
export function check(what: string, ok: boolean, saw: unknown = ''): void {
  if (!ok) throw new Error(`${what}: no. Saw: ${typeof saw === 'string' ? saw : JSON.stringify(saw)}`);
  checks++;
  console.log(`  ok  ${what}`);
}
export const sleep = (ms: number): Promise<void> => new Promise((resolve) => { setTimeout(resolve, ms); });
export async function until<T>(what: string, ask: () => T | Promise<T>, ms = 120_000): Promise<NonNullable<T>> {
  for (const limit = Date.now() + ms; Date.now() < limit; await sleep(50)) { const v = await ask(); if (v) return v; }
  throw new Error(`timed out waiting for ${what}`);
}
export const seconds = (since: number): string => `${((Date.now() - since) / 1000).toFixed(1)} s`;

// ── The database ────────────────────────────────────────────────────────────────

const CANDIDATES = [process.env.TEST_DATABASE_URL, `postgres://frontier:frontier@127.0.0.1:${process.env.POSTGRES_PORT || 5432}/postgres`, `postgres://frontier:frontier@127.0.0.1:${process.env.EMBEDDED_PG_PORT || 54329}/postgres`].filter((u): u is string => Boolean(u));
export interface TestDatabase { url: string; client: pg.Client; drop(): Promise<void> }
/** A new one, and a connection to look into it. */
export async function newDatabase(name: string): Promise<TestDatabase> {
  for (const connectionString of CANDIDATES) {
    const admin = new pg.Client({ connectionString, connectionTimeoutMillis: 5000 });
    admin.on('error', () => {});
    try { await admin.connect(); } catch { continue; }
    const db = `frontier_${name}_${process.pid}`, url = new URL(connectionString);
    await admin.query(`create database ${db}`);
    url.pathname = `/${db}`;
    const client = new pg.Client({ connectionString: url.href });
    client.on('error', () => {});
    await client.connect();
    return { url: url.href, client, async drop() { await client.end().catch(() => {}); await admin.query(`drop database if exists ${db} with (force)`).catch(() => {}); await admin.end(); } };
  }
  throw new Error('this needs PostgreSQL: npm run db:up');
}

// ── The versions ────────────────────────────────────────────────────────────────

const copies: string[] = [];
/** The next version of ours: the same build, with migrations nobody has seen yet. */
export function versionWith(migrations: Record<string, string>, of = root): string {
  const tree = mkdtempSync(join(tmpdir(), 'frontier-next-'));
  copies.push(tree);
  for (const d of ['package.json', 'scripts', 'packages/client/dist', 'packages/client/package.json', 'packages/server', 'packages/shared']) {
    mkdirSync(join(tree, d, '..'), { recursive: true });
    // With their times: the server looks whether it is older than its sources.
    cpSync(join(of, d), join(tree, d), { recursive: true, preserveTimestamps: true, filter: (f) => !/node_modules$|\/test$/.test(f) });
  }
  symlinkSync(join(root, 'node_modules'), join(tree, 'node_modules'));
  for (const [file, text] of Object.entries(migrations)) writeFileSync(join(tree, 'packages/server/migrations', file), text);
  return tree;
}
/** What an ordinary one does: something new beside what is there, and something more on a table everybody writes to. */
export const NEXT = { '900_next.sql': 'create table next_things (id uuid primary key, of uuid references characters (id));\nalter table characters add column next_thing integer not null default 7;\n' };
export const BROKEN = { '901_broken.sql': 'create table broken_things (id integer);\nalter table characters add column broken integer check (broken > 0) default 0;\nselect 1 / 0;\n' };

// ── The containers ──────────────────────────────────────────────────────────────

export interface Container {
  readonly port: number;
  /** Of the process that was started last. */
  readonly pid: number;
  /** How often it has been started again. */
  readonly restarts: number;
  /** Everything it has written, over all its lives. */
  output(): string;
  /** The code it has ended with for good; null while it lives or when it was killed. */
  readonly code: number | null;
  /** Asked to go (SIGTERM). Resolves to its code. */
  stop(): Promise<number | null>;
  /** The server in it dies in the middle of something. What the platform does then, it does. */
  crash(): void;
  /** Taken away, whatever it was doing. */
  remove(): Promise<void>;
  /** Resolves when it has ended for good. */
  readonly gone: Promise<number | null>;
}

const all = new Set<Container>();
export const removeAll = async (): Promise<void> => { for (const c of all) await c.remove(); for (const t of copies.splice(0)) rmSync(t, { recursive: true, force: true }); };

/** Whom a process has started, and whom those have. */
export function offspring(pid: number): number[] {
  const parents = readdirSync('/proc').filter((p) => /^\d+$/.test(p)).flatMap((p) => { try { return [[Number(p), Number(/^\d+ \(.*\) \S (\d+)/s.exec(readFileSync(`/proc/${p}/stat`, 'utf8'))![1])] as const]; } catch { return []; } });
  const of = (id: number): number[] => parents.filter(([, up]) => up === id).flatMap(([p]) => [p, ...of(p)]);
  return of(pid);
}

export function container(databaseUrl: string, port: number, o: { tree?: string; env?: Record<string, string>; /** For Node itself, before the script. */ node?: string[] } = {}): Container {
  const env = { ...process.env, NODE_ENV: '', OPENAI_API_KEY: '', DM_EVERY_DAYS: '', START_ZONE: 'briarvale', AUTO_MIGRATE: '1', RATE_LIMIT_SCALE: '100', ADMIN_TOKEN: '', HOST: '127.0.0.1', PORT: String(port), DATABASE_URL: databaseUrl, ...o.env };
  let text = '', restarts = 0, code: number | null = null, child: ChildProcess, leaving = false, end = (_c: number | null): void => {};
  const gone = new Promise<number | null>((resolve) => { end = resolve; });
  const live = (): void => {
    // A group of its own, so that it can be killed whole.
    child = spawn(process.execPath, [...(o.node ?? []), 'scripts/start.mjs'], { cwd: o.tree ?? root, env, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
    for (const s of [child.stdout!, child.stderr!]) s.on('data', (d) => { text += d; });
    child.once('exit', (c) => setTimeout(() => {
      // ON_FAILURE, and only for one that is wanted.
      if (!leaving && c !== 0) { restarts++; console.log(`      port ${port} has ended with ${c}, so the platform starts it again`); return live(); }
      code = c;
      end(c);
    }, 100));
  };
  const c: Container = {
    port, gone,
    get pid() { return child.pid!; },
    get restarts() { return restarts; },
    get code() { return code; },
    output: () => text,
    stop() { leaving = true; child.kill('SIGTERM'); return gone; },
    crash() { const under = offspring(child.pid!); if (under.length > 0) for (const p of under) try { process.kill(p, 'SIGKILL'); } catch { /* gone already */ } else child.kill('SIGKILL'); },
    async remove() { leaving = true; try { process.kill(-child.pid!, 'SIGKILL'); } catch { /* gone already */ } if (child.exitCode === null && child.signalCode === null) await gone; all.delete(c); },
  };
  live();
  all.add(c);
  return c;
}

/** As much of the machine as the platform gives: memory in megabytes, and processors. Linux only, and it asks for sudo. */
export function limit(c: Container, mb: number, cpus: number): void {
  const at = `/sys/fs/cgroup/frontier_${c.port}`;
  execFileSync('sudo', ['sh', '-c', `echo '+cpu +memory' > /sys/fs/cgroup/cgroup.subtree_control; mkdir -p ${at} && echo ${mb * 1024 * 1024} > ${at}/memory.max && echo 0 > ${at}/memory.swap.max; echo '${Math.round(cpus * 100_000)} 100000' > ${at}/cpu.max && for p in ${[c.pid, ...offspring(c.pid)].join(' ')}; do echo $p > ${at}/cgroup.procs; done`]);
}
/** What such a container has run into since it was limited. */
export const strain = (c: Container): string => ['memory.current', 'cpu.stat', 'memory.events', 'memory.stat'].map((f) => { const t = readFileSync(`/sys/fs/cgroup/frontier_${c.port}/${f}`, 'utf8'); return f === 'memory.current' ? `${Math.round(Number(t) / 1048576)} MB` : (t.match(/^(usage_usec|nr_periods|nr_throttled|throttled_usec|max|oom_kill|pgmajfault|workingset_refault_file) \d+/gm) ?? []).join(', '); }).join(' | ');

export const health = (c: Container): Promise<{ ok: boolean; waiting?: boolean; players?: number } | null> => fetch(`http://127.0.0.1:${c.port}/api/health`).then(async (x) => (x.status === 200 ? await x.json() as { ok: boolean; waiting?: boolean } : null), () => null);
/** Resolves when it answers the way that is meant. */
export const answers = (c: Container, waiting: boolean, ms = 180_000): Promise<unknown> => until(`port ${c.port} to be ${waiting ? 'waiting' : 'up'}`, async () => {
  if (c.code !== null) throw new Error(`port ${c.port} has ended:\n${c.output().slice(-1500)}`);
  const h = await health(c);
  return h && (h.waiting === true) === waiting;
}, ms);

// ── What stands before them on the internet ─────────────────────────────────────

export interface Edge {
  /** Where new requests go. What is connected stays where it is. */
  target: number;
  /** Pretends that the build of the server behind it has another client: its main script under another name. */
  renamed: { from: string; to: string } | null;
  /** Whoever asks which client there is hears of a newer one, and whoever loads it gets the old one: a cache somewhere in between. */
  stale: string | null;
  /** How often the page itself was loaded. */
  pages: number;
  close(): void;
}

export async function openEdge(port: number): Promise<Edge> {
  const server = createServer((req, res) => {
    const path = req.url ?? '/', page = path === '/' || path.startsWith('/?'), loads = req.headers['sec-fetch-dest'] === 'document';
    const as = edge.stale && page && !loads ? { from: edge.renamed?.from ?? '', to: edge.stale } : edge.renamed;
    if (page && loads) edge.pages++;
    const headers = { ...req.headers, connection: 'close' };
    // Scripts have to be read as text, to be renamed.
    if (as) delete headers['accept-encoding'];
    const up = request({ host: '127.0.0.1', port: edge.target, method: req.method, path: as ? path.replace(as.to, as.from) : path, headers }, (from: IncomingMessage) => {
      const type = from.headers['content-type'] ?? '';
      // A real build gives a new name to whatever has changed. Here only one name does, so nothing with the old one in it may be kept.
      from.headers['cache-control'] = 'no-store';
      if (!as || !/html|javascript|json/.test(type)) { res.writeHead(from.statusCode!, from.headers); from.pipe(res); return; }
      const parts: Buffer[] = [];
      from.on('data', (d: Buffer) => parts.push(d)).on('end', () => {
        const body = Buffer.from(Buffer.concat(parts).toString('utf8').replaceAll(as.from, as.to));
        res.writeHead(from.statusCode!, { ...from.headers, 'content-length': body.length });
        res.end(body);
      });
    });
    up.on('error', () => { if (!res.headersSent) res.writeHead(502); res.end(); });
    req.pipe(up);
  });
  server.on('upgrade', (req, socket, head) => {
    const to = dial(edge.target, '127.0.0.1', () => {
      to.write(`${req.method} ${req.url} HTTP/1.1\r\n${req.rawHeaders.map((v, i) => (i % 2 ? `${v}\r\n` : `${v}: `)).join('')}\r\n`);
      if (head.length > 0) to.write(head);
      to.pipe(socket); socket.pipe(to);
    });
    // What one side has said last still has to reach the other.
    for (const [a, b] of [[to, socket], [socket, to]] as const) { a.on('error', () => b.destroy()); a.on('close', () => { if (!b.destroyed) b.end(); }); }
  });
  const edge: Edge = { target: 0, renamed: null, stale: null, pages: 0, close() { server.close(); server.closeAllConnections(); } };
  await new Promise<void>((resolve) => { server.listen(port, '127.0.0.1', resolve); });
  return edge;
}
