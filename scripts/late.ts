/**
 * How late the land comes while somebody runs, rides or flies through it: without a browser and without a graphics card, on the real land. The
 * helper thread is played by a clock of its own: every order takes as long as the processor really needed for it, one after the other.
 *
 *   node --import tsx scripts/late.ts [--level=3] [--speed=10.6] [--metres=700] [--helpers=1] [--quick=1] [route ...]
 *
 * `quick`: so many times faster than this machine is his. Late is what is not there although it ought to be seen already.
 */
import { registerHooks } from 'node:module';
import type * as Foundry from '../packages/client/src/render/env/continent/foundry.ts';
import type * as Labour from '../packages/client/src/render/env/continent/labour.ts';

// What the client has handed to it as an address by the bundler is only an address here, too.
registerHooks({
  resolve: (what, at, next) => (/\?(url|worker|raw)$|\.(bin|png|jpg|webp|ktx2|glsl)$/.test(what) || (what.endsWith('.json') && what.includes('assets/')) ? { url: `address:${what}`, shortCircuit: true } : next(what, at)),
  // The plans come from the files, not over the wire.
  load: (url, at, next) => (url.endsWith('/client/src/net/realm.ts') ? { format: 'module', source: 'export const fetchPlans = async () => [];', shortCircuit: true } : url.startsWith('address:') ? { format: 'module', source: `export default ${JSON.stringify(url.slice(8))};`, shortCircuit: true } : next(url, at)),
});
const THREE = await import('three'), { ZONES, cellGround, contHeight, theLand } = await import('@frontier/shared'), { installRealLand } = await import('../packages/server/src/world/land.ts'), { continentSteps } = await import('../packages/client/src/render/env/continent/index.ts');
const { createLabour, doTask } = await import('../packages/client/src/render/env/continent/labour.ts'), { createWorkshop } = await import('../packages/client/src/render/env/continent/workshop.ts'), { probe } = await import('../packages/client/src/render/env/probe.ts'), { expected } = await import('../packages/client/src/render/env/continent/detail.ts');
const { createFoundry, pack, shape } = await import('../packages/client/src/render/env/continent/foundry.ts'), { finish } = await import('../packages/client/src/steps.ts');

const args = process.argv.slice(2), opt = (k: string, d: number): number => Number(args.find((a) => a.startsWith(`--${k}=`))?.split('=')[1] ?? d);
const level = opt('level', 3) as 0 | 1 | 2 | 3, speed = opt('speed', 10.6), metres = opt('metres', 700), helpers = opt('helpers', 1), quick = opt('quick', 1), FPS = 60;
const ROUTES: Readonly<Record<string, readonly [x: number, z: number, x1: number, z1: number]>> = { hollowdown: [-2560, 1640, -2900, 2300], wood: [-1500, -2300, -900, -2000], steppe: [3350, 1368, 3700, 760], town: [-1950, 900, -2090, 390] };
const cpu = (): number => { const u = process.cpuUsage(); return (u.user + u.system) / 1000; };
// The land gives itself so many milliseconds of a picture; here they are the processor's, whoever else is using it.
const CLOCK = performance; Object.defineProperty(globalThis, 'performance', { value: Object.assign(Object.create(CLOCK) as object, { now: () => cpu() / quick }), configurable: true });

const land = installRealLand();
for (const route of args.filter((a) => !a.startsWith('--')).length ? args.filter((a) => !a.startsWith('--')) : Object.keys(ROUTES)) {
  const [x0, z0, x1, z1] = ROUTES[route]!, shop = createWorkshop(land, (cx, cz) => cellGround(cx, cz).scatter), box: { at: number; m: Labour.FromWorker }[] = [], free = new Array<number>(helpers).fill(0), took = new Map<string, { n: number; ms: number }>();
  let now = 0, busy = 0;
  const worker = { onmessage: null as ((e: { data: Labour.FromWorker }) => void) | null, onerror: null, terminate() { box.length = 0; }, postMessage(m: Labour.ToWorker) {
    const t = cpu(), steps = doTask(shop, m.t); let s = steps.next(); while (!s.done) s = steps.next();
    const ms = (cpu() - t) / quick, k = took.get(m.t.k) ?? { n: 0, ms: 0 }; k.n++; k.ms += ms; took.set(m.t.k, k); busy += ms;
    const h = free.indexOf(Math.min(...free)); free[h] = Math.max(free[h]!, now) + ms; box.push({ at: free[h]!, m: { n: m.n, a: s.value } });
  } };
  // And the one that casts models, on a clock of its own.
  const casts: { at: number; m: Foundry.FromFoundry }[] = []; let castFree = 0, castBusy = 0;
  const caster = { onmessage: null as ((e: { data: Foundry.FromFoundry }) => void) | null, onerror: null, terminate() { casts.length = 0; }, postMessage(o: Foundry.ToFoundry) { const t = cpu(), c = pack(finish(shape(o.kind, o.v, o.d))), ms = (cpu() - t) / quick; castBusy += ms; castFree = Math.max(castFree, now) + ms; casts.push({ at: castFree, m: { n: o.n, c } }); } };
  const foundry = createFoundry(() => caster as unknown as Worker);
  const labour = createLabour(shop, () => worker as unknown as Worker); worker.onmessage!({ data: { ready: true } });
  const answer = (to: number): void => { for (;;) { let b: (typeof box)[number] | null = null; for (const q of box) if (q.at <= to && (!b || q.at < b.at)) b = q; if (!b) break; box.splice(box.indexOf(b), 1); worker.onmessage!({ data: b.m }); } while (casts.length && casts[0]!.at <= to) caster.onmessage!({ data: casts.shift()!.m }); };
  expected.level = opt('arrive', level) as typeof level;
  const c0 = cpu(), steps = continentSteps({ ...ZONES.continent, spawn: { x: x0, z: z0, yaw: 0 } }, { land: theLand(), trees: (cx, cz) => cellGround(cx, cz).scatter, labour, foundry });
  let s = steps.next(); while (!s.done) { now += 0.1; answer(now); const t = cpu(); s = steps.next(); now += (cpu() - t) / quick; }
  const env = s.value, camera = new THREE.PerspectiveCamera(58, 1.95, 0.2, 14000), focus = new THREE.Vector3(), way = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / way, uz = (z1 - z0) / way;
  let mark = 0;
  const frame = (d: number): number => {
    const x = x0 + ux * d, z = z0 + uz * d, y = Math.max(-0.8, contHeight(x, z)); focus.set(x, y, z);
    camera.position.set(x - ux * 9, Math.max(y + 3.8, contHeight(x - ux * 9, z - uz * 9) + 0.6), z - uz * 9); camera.lookAt(x + ux, y + 1.9, z + uz); camera.updateMatrixWorld();
    now += 1000 / FPS; answer(now); const t = cpu(); mark = t; env.update(1 / FPS, now / 1000, focus, camera); return (cpu() - t) / quick;
  };
  const ready = now, loaded = cpu() - c0; env.setDetail!(level); for (let i = 0; i < 60 * 25; i++) frame(0);
  const late = new Map<string, { n: number; least: number; share: number }>(); busy = castBusy = 0; took.clear();
  probe.late = (what, m, seen) => { const l = late.get(what) ?? { n: 0, least: Infinity, share: 1 }; l.n++; if (m < l.least) l.least = m; l.share = Math.min(l.share, m / seen); late.set(what, l); };
  /** Which part of our own side it was, and in its slowest pictures. */
  const parts = new Map<string, { all: number; most: number; slow: number }>();
  probe.after = (layer) => { const t = cpu(), ms = (t - mark) / quick, p = parts.get(layer) ?? { all: 0, most: 0, slow: 0 }; p.all += ms; p.most = Math.max(p.most, ms); if (ms > 8) p.slow++; parts.set(layer, p); mark = t; };
  const spent: number[] = [], going = Math.min(metres, way), n = Math.round((going / speed) * FPS), heap = process.memoryUsage();
  for (let i = 0; i <= n; i++) { spent.push(frame((i / n) * going)); }
  probe.late = probe.after = null; spent.sort((a, b) => a - b); const st = env.models.stats, sel = env.terrain.selection;
  console.log(`\n${route}, step ${level}, ${speed} m/s over ${Math.round(going)} m, ${helpers} helper${helpers > 1 ? 's' : ''}: the foundry ${Math.round((castBusy / ((n / FPS) * 1000)) * 100)} %, the helpers at work ${Math.round((busy / helpers / ((n / FPS) * 1000)) * 100)} % of the time; this side ${(spent.reduce((a, b) => a + b, 0) / spent.length).toFixed(2)} ms a picture, 99 of 100 under ${spent[Math.floor(spent.length * 0.99)]!.toFixed(1)}, longest ${spent.at(-1)!.toFixed(1)}; ready to look round after ${(ready / 1000).toFixed(1)} s, ${(loaded / 1000).toFixed(1)} s of processor time in all`);
  console.log(`  there: ${st.items} things of ${st.kinds} kinds (${(st.vertices / 1e6).toFixed(2)} M vertices), ${env.woods.stats.cards} cards in ${env.woods.stats.near}+${env.woods.stats.far} squares, ${env.terrain.stats.slots} chunks (${sel.count} drawn, ${sel.wantedCount} still wanted); ${Math.round(heap.heapUsed / 1e6)} MB heap, ${Math.round(heap.arrayBuffers / 1e6)} MB arrays`);
  console.log(`  this side, by part (mean, longest, how often over 8 ms): ${[...parts].sort((a, b) => b[1].all - a[1].all).map(([k, p]) => `${k} ${(p.all / n).toFixed(2)}, ${p.most.toFixed(0)}, ${p.slow}`).join(' | ')}`);
  console.log(`  an order takes: ${[...took].map(([k, v]) => `${k} ${(v.ms / v.n).toFixed(1)} ms (${v.n})`).join(', ')}`);
  console.log(late.size ? [...late].map(([k, l]) => `  late: ${k.padEnd(7)} ${String(l.n).padStart(5)} times, nearest ${Math.round(l.least)} m off, that is at ${Math.round(l.share * 100)} % of where it ought to be seen`).join('\n') : '  nothing came late');
  env.dispose();
}
process.exit(0);
