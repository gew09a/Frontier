// Which places and doings cost the server so much? One server under the inspector, a few bots, a profile for each scene.
import { spawn } from 'node:child_process';
import { WebSocket } from 'ws';
const root = process.cwd();
const { createBot } = await import("./client.ts");
const PORT = 8971, INS = 9331;
const srv = spawn(process.execPath, [`--inspect=127.0.0.1:${INS}`, '--max-old-space-size=2000', '--import', 'tsx', 'packages/server/src/main.ts', '--ephemeral'], { cwd: root, env: { ...process.env, PORT: String(PORT), START_ZONE: 'briarvale', NODE_ENV: '', DATABASE_URL: '', GAME_DAYS_PER_REAL_HOUR: '0.04' }, stdio: ['ignore', 'pipe', 'pipe'] });
let out = ''; for (const s of [srv.stdout, srv.stderr]) s.on('data', (d) => { out += d; });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
for (let i = 0; i < 300; i++) { try { if ((await fetch(`http://127.0.0.1:${PORT}/api/health`)).ok) break; } catch {} await sleep(300); }
const targets = await (await fetch(`http://127.0.0.1:${INS}/json`)).json() as any[];
const ws = new WebSocket(targets[0].webSocketDebuggerUrl, { maxPayload: 1e9 }); await new Promise((r) => ws.once('open', r));
let n = 0; const waiting = new Map<number, (v: any) => void>();
ws.on('message', (d) => { const m = JSON.parse(String(d)); if (m.id) { waiting.get(m.id)?.(m.result); waiting.delete(m.id); } });
const cdp = (method: string, params = {}) => new Promise<any>((r) => { const id = ++n; waiting.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
await cdp('Profiler.enable'); await cdp('Profiler.setSamplingInterval', { interval: 1000 });
const classes = ['warrior', 'mage', 'ranger', 'mage', 'warrior'] as const;
const bots = [] as any[];
for (const [i, c] of classes.entries()) { bots.push(await createBot({ url: `ws://127.0.0.1:${PORT}/ws`, name: `Lag${'abcde'[i]}`, classId: c, keep: 200, joinTimeoutMs: 60000 })); }
const dev = (b: any, cmd: any) => b.send({ t: 'dev', cmd });
const all = (cmd: any) => bots.forEach((b) => dev(b, cmd));
async function measure(name: string, ms = 20000): Promise<void> {
  await cdp('Profiler.start'); const t0 = Date.now(); await sleep(ms); const { profile } = await cdp('Profiler.stop');
  const self = new Map<number, number>(), total = profile.endTime - profile.startTime;
  profile.samples.forEach((s: number, i: number) => self.set(s, (self.get(s) ?? 0) + (profile.timeDeltas[i] ?? 0)));
  const byId = new Map(profile.nodes.map((x: any) => [x.id, x])), parent = new Map<number, number>(); for (const x of profile.nodes) for (const c of x.children ?? []) parent.set(c, x.id);
  const own = new Map<string, number>(), incl = new Map<string, number>(); let busy = 0;
  for (const [id, us] of self) {
    const f = (x: any) => `${x.callFrame.functionName || '(anon)'} ${x.callFrame.url.split('/').slice(-2).join('/')}:${x.callFrame.lineNumber + 1}`;
    const node: any = byId.get(id); if (['(idle)', '(program)'].includes(node.callFrame.functionName)) continue;
    busy += us; own.set(f(node), (own.get(f(node)) ?? 0) + us);
    const seen = new Set<string>(); for (let p: number | undefined = id; p !== undefined; p = parent.get(p)) { const k = f(byId.get(p)); if (!seen.has(k)) { seen.add(k); incl.set(k, (incl.get(k) ?? 0) + us); } }
  }
  const h: any = await (await fetch(`http://127.0.0.1:${PORT}/api/health`)).json(), top = (m: Map<string, number>, k: number) => [...m].sort((a, b) => b[1] - a[1]).slice(0, k).map(([f, us]) => `    ${(us / total * 100).toFixed(1).padStart(5)} %  ${f}`).join('\n');
  console.log(`\n### ${name}: busy ${(busy / total * 100).toFixed(0)} % | tick mean ${h.tickMs.mean} p95 ${h.tickMs.p95} max ${h.tickMs.max}\n  own\n${top(own, 12)}\n  with all below\n${top(incl, 34)}`);
}
const scenes = (process.env.SCENES ?? 'idle,shore,camp,spread,abbey').split(',');
all({ k: 'ready', level: 9, stay: true }); await sleep(1500); all({ k: 'god', on: true });
if (scenes.includes('idle')) { await sleep(3000); await measure('five standing in Larkwell'); }
if (scenes.includes('shore')) { bots.forEach((b, i) => dev(b, { k: 'teleport', x: 270 + i * 3, z: 98 })); await sleep(6000); await measure('five at the Far Shore'); }
if (scenes.includes('camp')) { bots.forEach((b, i) => dev(b, { k: 'teleport', x: [270, -150, 60, 200, -60][i]!, z: [98, -180, 220, -200, -120][i]! })); await sleep(6000); await measure('five spread over Briarvale, chased'); }
if (scenes.includes('spread')) { for (const [i, to] of ['hollowdown', 'dawnreach', 'elderwood', 'sallowfen', 'cinderlands'].entries()) dev(bots[i], { k: 'goto', to }); await sleep(25000); await measure('five in five countries of the continent'); await sleep(20000); await measure('the same, 40 s later'); }
if (scenes.includes('abbey')) {
  bots[0].send({ t: 'party', cmd: { k: 'invite', name: 'Lagb' } }); await sleep(400); bots[1].send({ t: 'party', cmd: { k: 'accept' } }); await sleep(400);
  for (let i = 2; i < 5; i++) { bots[0].send({ t: 'party', cmd: { k: 'invite', name: `Lag${'abcde'[i]}` } }); await sleep(400); bots[i].send({ t: 'party', cmd: { k: 'accept' } }); await sleep(400); }
  all({ k: 'level', level: 14 }); all({ k: 'dungeon', id: 'drowned_abbey' }); await sleep(12000); await measure('a party of five in the porch of the abbey');
  all({ k: 'dungeonAt', room: 'cloister' }); await sleep(4000); await measure('in the cloister, everything after them'); all({ k: 'dungeonAt', room: 'nave' }); await sleep(3000); await measure('in the nave');
}
console.log(out.split('\n').filter((l) => !/^\s*#|^$/.test(l)).slice(-12).join('\n'));
srv.kill(); process.exit(0);
