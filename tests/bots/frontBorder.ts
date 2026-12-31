import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { PLAYER_SPEED, theLand } from '@frontier/shared';
import { EXITS, NEAR_LANDS, nearArrives, nearAt } from '@frontier/shared/frontline';
import { fetchNeighbor, installRealLand } from '../../packages/server/src/world/land.ts';
import { createBot } from './client.ts';

/**
 * Over the border of the coast on foot and back, against a server in a process of its own: how often is somebody put right who walks through the gate, and by how much?
 *   WORLD=frontline NEAR=1 npx tsx tests/bots/frontBorder.ts [neighbor eastwood] [metres 500] [round trips in ms: 0,100,200]
 * The server has the neighbor's ground only once he comes near, as in the game; this side has it from its own files, as the page has.
 */
const n = NEAR_LANDS.find((l) => l.id === (process.argv[2] ?? 'eastwood')); if (!n) throw new Error('WORLD=frontline NEAR=1 has to be set'); const far = Number(process.argv[3] ?? 500), trips = (process.argv[4] ?? '0,100,200').split(',').map(Number);
installRealLand();
type P = { x: number; z: number }; const d = (a: P, b: P): number => Math.hypot(a.x - b.x, a.z - b.z), exit = EXITS.find((e) => e.id === n.exit)!, by = theLand().roads.filter((r) => r.points.some((p) => d(p, exit) < 8)), theirs = by.find((r) => d(r.points[0]!, exit) < 20 && nearAt(r.points.at(-1)!.x, r.points.at(-1)!.z) !== null)!.points, ours = by.find((r) => r.points !== theirs)!.points;
const end = theirs[0]!, coast = d(ours[0]!, end) > d(ours.at(-1)!, end) ? ours : [...ours].reverse(), take = (l: readonly P[], most: number): P[] => { const out: P[] = []; let m = 0; for (let i = 0; i < l.length && m < most; i++) { if (i) m += d(l[i - 1]!, l[i]!); out.push(l[i]!); } return out; };
const way = [...take([...coast].reverse().slice(5), 260).reverse(), ...take(theirs.slice(6), far)], server = spawn(process.execPath, ['--import', 'tsx', 'packages/server/src/main.ts', '--ephemeral'], { cwd: fileURLToPath(new URL('../..', import.meta.url)), stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, WORLD: 'frontline', NEAR: '1', DEV_COMMANDS: '1', DATABASE_URL: '', OPENAI_API_KEY: '', REQUIRE_PERSISTENCE: '0', START_ZONE: 'continent', PORT: '0' } });
const at = await new Promise<{ url: string }>((done, no) => { let said = ''; for (const o of [server.stdout, server.stderr]) o.on('data', (b: Buffer) => { said += String(b); const m = /listening on http(:\/\/[\d.:]+)/.exec(said); if (m) done({ url: `ws${m[1]}/ws` }); }); server.once('exit', () => { no(new Error(said.slice(-2000))); }); }); nearArrives(n.id, await fetchNeighbor(n.id)); let bad = 0;
for (const ms of trips) {
  const bot = await createBot({ url: at.url, name: `Border${'abc'[trips.indexOf(ms) % 3]}`, latencyMs: ms, jitterMs: ms / 10, joinTimeoutMs: 20_000 }), wait = (t: number): Promise<void> => new Promise((r) => { setTimeout(r, t); }), seen: string[] = [];
  bot.send({ t: 'dev', cmd: { k: 'god', on: true } }); bot.send({ t: 'dev', cmd: { k: 'self', what: 'unnoticed', on: true } }); bot.send({ t: 'dev', cmd: { k: 'teleport', x: way[0]!.x, z: way[0]!.z } }); await wait(4000);
  bot.onCorrection = (m, what) => { if (m > 0.02) seen.push(`${m.toFixed(2)} m at ${bot.predicted.x.toFixed(0)},${bot.predicted.z.toFixed(0)} ${what}`.slice(0, 120)); }; bot.resetStats();
  let deepest = 0, stuck = 0, over = 0, was = nearAt(bot.predicted.x, bot.predicted.z) !== null; const t0 = Date.now();
  for (const leg of [way, [...way].reverse()]) for (const p of leg) for (let t = 0; bot.moveToward(p.x, p.z) > 0.9; t++) {
    const m = bot.predicted, here = nearAt(m.x, m.z) !== null; if (here !== was) { over++; was = here; } deepest = Math.max(deepest, d(m, end)); await wait(16); if (t > 900) { stuck++; console.log(`stuck at ${m.x.toFixed(0)},${m.z.toFixed(0)} on the way to ${p.x.toFixed(0)},${p.z.toFixed(0)}`); break; }
    if (stuck > 3) throw new Error('does not get through');
  }
  bot.stop(); await wait(400); const s = bot.reconcileStats(), off = bot.server ? d(bot.server, bot.predicted) : NaN; if (seen.length || stuck || over !== 2) bad++;
  console.log(`${String(ms).padStart(3)} ms: ${((Date.now() - t0) / 1000).toFixed(0)} s, over the border ${over} times, ${deepest.toFixed(0)} m from the gate; corrections ${s.count}, worst ${(s.max * 100).toFixed(1)} cm, over 2 cm ${seen.length}; at the end ${(off * 100).toFixed(1)} cm apart, ${stuck} times stuck, ${bot.violations.length} contradictions, speed ${PLAYER_SPEED}`);
  for (const l of seen.slice(0, 5)) console.log('   ', l); await bot.close();
}
server.kill(); process.exit(bad ? 1 : 0);
