/**
 * How late the land comes while somebody runs, rides or flies through it: without a browser and without a graphics card, on the real land. The
 * helper thread is played by a clock of its own: every order takes as long as the processor really needed for it, one after the other.
 *
 *   node --import tsx scripts/late.ts [--level=3] [--speed=10.6] [--metres=700] [--helpers=1] [--quick=1] [--up=0] [route ...]
 *
 * --waste: who has thrown away how much memory on the way; every collection of it stops the picture.
 * `up`: so many metres over the ground, on the back of a wyvern (30 m/s, in a hurry 120).
 * `quick`: so many times faster than this machine is his. Late is what is not there although it ought to be seen already.
 */
import { Session } from 'node:inspector';
import { registerHooks } from 'node:module';
import { PerformanceObserver } from 'node:perf_hooks';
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

interface Node { callFrame: { functionName: string; url: string }; selfSize: number; children: Node[] }
const args = process.argv.slice(2), opt = (k: string, d: number): number => Number(args.find((a) => a.startsWith(`--${k}=`))?.split('=')[1] ?? d);
const level = opt('level', 3) as 0 | 1 | 2 | 3, speed = opt('speed', 10.6), metres = opt('metres', 700), helpers = opt('helpers', 1), quick = opt('quick', 1), up = opt('up', 0), FPS = 60;
const ROUTES: Readonly<Record<string, readonly [x: number, z: number, x1: number, z1: number]>> = { hollowdown: [-2560, 1640, -2900, 2300], wood: [-1500, -2300, -900, -2000], steppe: [3350, 1368, 3700, 760], flight: [-3000, 1900, 600, 900], town: [-1950, 900, -2090, 390] };
const cpu = (): number => { const u = process.cpuUsage(); return (u.user + u.system) / 1000; };
// The land gives itself so many milliseconds of a picture; here they are the processor's, whoever else is using it.
/** How long the picture just now has stood still for collecting rubbish. Here that is the rubbish of everybody, helpers and all, in one heap; in a browser each has his own. */
const bin = new PerformanceObserver(() => { /* asked by swept() */ }); bin.observe({ entryTypes: ['gc'] });
const swept = (): number => bin.takeRecords().reduce((n, e) => n + e.duration, 0);
/** What the helpers have worked in the middle of our pictures, for here they live in the same thread. It is not ours. */
let lent = 0;
const own = (): number => cpu() - lent;
const CLOCK = performance;
/** The land looks at the clock after every fence it has put up, and the processor's clock takes longer to read than that: so it is read anew ten times in a millisecond at most. */
let read = -1, then = 0; const glance = (): number => { const w = CLOCK.now(); if (read < 0 || w - then > 0.1 || w < then) { read = own(); then = w; } return read + (w - then); };
 Object.defineProperty(globalThis, 'performance', { value: Object.assign(Object.create(CLOCK) as object, { now: () => glance() / quick }), configurable: true });

const land = installRealLand();
for (const route of args.filter((a) => !a.startsWith('--')).length ? args.filter((a) => !a.startsWith('--')) : Object.keys(ROUTES)) {
  const [x0, z0, x1, z1] = ROUTES[route]!, shop = createWorkshop(land, (cx, cz) => cellGround(cx, cz).scatter), box: { at: number; h: number; first: boolean; m: Labour.FromWorker }[] = [], free = new Array<number>(helpers).fill(0), soon = new Array<number>(helpers).fill(0), took = new Map<string, { n: number; ms: number }>();
  let now = 0, busy = 0;
  const worker = { onmessage: null as ((e: { data: Labour.FromWorker }) => void) | null, onerror: null, terminate() { box.length = 0; }, postMessage(m: Labour.ToWorker) {
    const t = cpu(), steps = doTask(shop, m.t); let s = steps.next(); while (!s.done) s = steps.next();
    const real = cpu() - t, ms = real / quick, k = took.get(m.t.k) ?? { n: 0, ms: 0 }; k.n++; k.ms += ms; took.set(m.t.k, k); busy += ms; lent += real;
    // Ground and trees go before whatever it has begun of other work, as in worker.ts.
    const h = free.indexOf(Math.min(...free)), first = m.t.k === 'chunk' || m.t.k === 'cell'; if (first) { soon[h] = Math.max(soon[h]!, now) + ms; free[h] = Math.max(free[h]!, now) + ms; for (const q of box) if (q.h === h && !q.first) q.at += ms; } else free[h] = Math.max(free[h]!, now) + ms;
    box.push({ at: first ? soon[h]! : free[h]!, h, first, m: { n: m.n, a: s.value } });
  } };
  // And the one that casts models, on a clock of its own.
  const casts: { at: number; m: Foundry.FromFoundry }[] = []; let castFree = 0, castBusy = 0;
  const caster = { onmessage: null as ((e: { data: Foundry.FromFoundry }) => void) | null, onerror: null, terminate() { casts.length = 0; }, postMessage(o: Foundry.ToFoundry) { const t = cpu(), c = pack(finish(shape(o.kind, o.v, o.d))), real = cpu() - t, ms = real / quick; castBusy += ms; lent += real; castFree = Math.max(castFree, now) + ms; casts.push({ at: castFree, m: { n: o.n, c } }); } };
  const foundry = createFoundry(() => caster as unknown as Worker);
  const labour = createLabour(shop, () => worker as unknown as Worker); worker.onmessage!({ data: { ready: true } });
  const answer = (to: number): void => { for (;;) { let b: (typeof box)[number] | null = null; for (const q of box) if (q.at <= to && (!b || q.at < b.at)) b = q; if (!b) break; box.splice(box.indexOf(b), 1); worker.onmessage!({ data: b.m }); } while (casts.length && casts[0]!.at <= to) caster.onmessage!({ data: casts.shift()!.m }); };
  expected.level = opt('arrive', level) as typeof level;
  const c0 = cpu(), steps = continentSteps({ ...ZONES.continent, spawn: { x: x0, z: z0, yaw: 0 } }, { land: theLand(), trees: (cx, cz) => cellGround(cx, cz).scatter, labour, foundry });
  let s = steps.next(); while (!s.done) { now += 0.1; answer(now); const t = own(); s = steps.next(); now += (own() - t) / quick; }
  const env = s.value, camera = new THREE.PerspectiveCamera(58, 1.95, 0.2, 14000), focus = new THREE.Vector3(), way = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / way, uz = (z1 - z0) / way;
  let mark = 0, high = NaN;
  const smoothly = (y: number): number => (high = Number.isNaN(high) ? y : high + (y - high) * 0.02);
  const frame = (d: number): number => {
    const x = x0 + ux * d, z = z0 + uz * d, y = up ? smoothly(Math.max(0, contHeight(x, z)) + up) : Math.max(-0.8, contHeight(x, z)); focus.set(x, y, z);
    camera.position.set(x - ux * 9, Math.max(y + 3.8, contHeight(x - ux * 9, z - uz * 9) + 0.6), z - uz * 9); camera.lookAt(x + ux, y + (up ? 1.2 : 1.9), z + uz); camera.updateMatrixWorld();
    now += 1000 / FPS; answer(now); const t = own(); mark = t; env.update(1 / FPS, now / 1000, focus, camera); return (own() - t) / quick;
  };
  const ready = now, loaded = cpu() - c0; env.setDetail!(level);
  // The cover is gone and he looks round; half of the land is still on its way.
  const first: number[] = [], whose: string[] = []; let worst = 0, who = '-';
  probe.after = (layer) => { const t = own(), ms = (t - mark) / quick; if (ms > worst) { worst = ms; who = layer; } mark = t; };
  // What comes up in front of him, how near, and when the last of it.
  const seen = new Map<string, { n: number; least: number; last: number; before: number[] }>(); let at = 0;
  probe.late = (what, m, _to, x, z) => {
    const l = seen.get(what) ?? { n: 0, least: Infinity, last: 0, before: [] }; l.n++; l.least = Math.min(l.least, m); l.last = at; seen.set(what, l);
    // Before his eyes: he sees 48 degrees to either side.
    const dx = x - camera.position.x, dz = z - camera.position.z; if (dx * ux + dz * uz > Math.hypot(dx, dz) * 0.67) l.before.push(at);
  };
  for (let i = 0; i < 60 * 25; i++) { at = i / FPS; worst = 0; swept(); first.push(frame(0)); const rubbish = swept(); whose.push(`${who} after ${(i / FPS).toFixed(1)} s${rubbish > 5 ? `, rubbish ${rubbish.toFixed(0)}` : ''}`); }
  probe.after = null;
  const over = (ms: number): number => first.filter((f) => f > ms).length, lastLong = first.findLastIndex((f) => f > 8);
  const late = new Map<string, { n: number; least: number; share: number }>(); busy = castBusy = 0; took.clear();
  probe.late = (what, m, seen) => { const l = late.get(what) ?? { n: 0, least: Infinity, share: 1 }; l.n++; if (m < l.least) l.least = m; l.share = Math.min(l.share, m / seen); late.set(what, l); };
  /** Which part of our own side it was, and in its slowest pictures. */
  const parts = new Map<string, { all: number; most: number; slow: number }>();
  probe.after = (layer) => { const t = own(), ms = (t - mark) / quick, p = parts.get(layer) ?? { all: 0, most: 0, slow: 0 }; p.all += ms; p.most = Math.max(p.most, ms); if (ms > 8) p.slow++; parts.set(layer, p); mark = t; };
  const spent: number[] = [], going = Math.min(metres, way), n = Math.round((going / speed) * FPS), heap = process.memoryUsage();
  const wasteful = args.includes('--waste') ? new Session() : null; wasteful?.connect();
  if (wasteful) await new Promise<void>((ok) => { wasteful.post('HeapProfiler.startSampling', { samplingInterval: 8192, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true }, () => { ok(); }); });
  for (let i = 0; i <= n; i++) { spent.push(frame((i / n) * going)); }
  if (wasteful) await new Promise<void>((ok) => { wasteful.post('HeapProfiler.stopSampling', (_e, { profile }) => {
    const by = new Map<string, number>(); let all = 0;
    const walk = (q: Node, path: string[]): void => { const f = q.callFrame, name = `${f.functionName || '-'}@${f.url.split('/').at(-1)!.split('?')[0]}`, here = [...path, name], own = q.selfSize; all += own; if (own) { const i = here.findIndex((x) => x === 'update@index.ts'), what = i < 0 ? `outside a picture: ${here.slice(-3).join(' > ')}` : here.slice(i + 1).filter((x) => !x.startsWith('-@')).slice(0, 5).join(' > ') || 'update'; by.set(what, (by.get(what) ?? 0) + own); } for (const c of q.children) walk(c, here); };
    walk(profile.head as Node, []); console.log(`  thrown away or kept: ${(all / 1e6).toFixed(0)} MB in all, ${(all / 1024 / n).toFixed(0)} KB a picture`);
    for (const [k, v] of [...by].sort((a, b) => b[1] - a[1]).slice(0, 26)) console.log(`   ${(v / 1024 / n).toFixed(1).padStart(8)} KB a picture  ${k}`); ok();
  }); });
  probe.late = probe.after = null; spent.sort((a, b) => a - b); const st = env.models.stats, sel = env.terrain.selection;
  console.log(`\n${route}, step ${level}, ${speed} m/s over ${Math.round(going)} m, ${helpers} helper${helpers > 1 ? 's' : ''}: the foundry ${Math.round((castBusy / ((n / FPS) * 1000)) * 100)} %, the helpers at work ${Math.round((busy / helpers / ((n / FPS) * 1000)) * 100)} % of the time; this side ${(spent.reduce((a, b) => a + b, 0) / spent.length).toFixed(2)} ms a picture, 99 of 100 under ${spent[Math.floor(spent.length * 0.99)]!.toFixed(1)}, longest ${spent.at(-1)!.toFixed(1)}; ready to look round after ${(ready / 1000).toFixed(1)} s, ${(loaded / 1000).toFixed(1)} s of processor time in all`);
  console.log(`  the first 25 s after the cover, standing: ${(first.reduce((a, b) => a + b, 0) / first.length).toFixed(1)} ms a picture, ${over(16)} over 16 ms, ${over(50)} over 50, ${over(200)} over 200, the longest ${first.map((f, i) => ({ f, i })).sort((a, b) => b.f - a.f).slice(0, 6).map(({ f, i }) => `${f.toFixed(0)} (${whose[i]})`).join(', ')}; the last over 8 ms after ${(lastLong / FPS).toFixed(0)} s`);
  console.log(`  what came up in those 25 s: ${[...seen].map(([k, l]) => `${k} ${l.n} (nearest ${Math.round(l.least)} m, the last after ${l.last.toFixed(1)} s; ${l.before.length} of them before his eyes${l.before.length ? `, half after ${l.before[l.before.length >> 1]!.toFixed(1)}, nine in ten after ${l.before[Math.floor(l.before.length * 0.9)]!.toFixed(1)}, the last after ${l.before.at(-1)!.toFixed(1)} s` : ''})`).join(', ') || 'nothing'}`);
  console.log(`  there: ${st.items} things of ${st.kinds} kinds (${(st.vertices / 1e6).toFixed(2)} M vertices), ${env.woods.stats.cards} cards in ${env.woods.stats.near}+${env.woods.stats.far} squares, ${env.terrain.stats.slots} chunks (${sel.count} drawn, ${sel.wantedCount} still wanted); ${Math.round(heap.heapUsed / 1e6)} MB heap, ${Math.round(heap.arrayBuffers / 1e6)} MB arrays`);
  // How often the card is spoken to: for the picture, and for the shadow of the sun. Four ways round.
  env.object.updateMatrixWorld(true); env.sun.shadow.updateMatrices(env.sun); const lit = env.sun.shadow.getFrustum(), sees = new THREE.Frustum(), from = camera.quaternion.clone(), turn = new THREE.Quaternion();
  const shows = (m: InstanceType<typeof THREE.Mesh>, f: InstanceType<typeof THREE.Frustum>): boolean => { if (!m.frustumCulled) return true; const q = m as unknown as { intersectsFrustum?(f: unknown): boolean; asked?: { n: number } }; if (!q.intersectsFrustum) return f.intersectsObject(m); const yes = q.intersectsFrustum(f); return q.asked ? q.asked.n > 0 : yes; };
  for (let round = 0; round < 4; round++) {
    camera.quaternion.copy(from).premultiply(turn.setFromAxisAngle(new THREE.Vector3(0, 1, 0), (round * Math.PI) / 2)); camera.updateMatrixWorld(); sees.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); const calls = new Map<string, [number, number]>();
    env.object.traverseVisible((o) => { const m = o as InstanceType<typeof THREE.Mesh>; if (!m.isMesh) return; const k = m.name.replace(/-.*/, '') || m.parent?.name || '?', c = calls.get(k) ?? [0, 0]; if (shows(m, sees)) c[0]++; if (m.castShadow && shows(m, lit)) c[1]++; calls.set(k, c); });
    console.log(`  calls (picture + shadow), ${round * 90} degrees round: ${[...calls].reduce((n, [, c]) => n + c[0] + c[1], 0)}: ${[...calls].sort((a, b) => b[1][0] + b[1][1] - a[1][0] - a[1][1]).slice(0, 9).map(([k, c]) => `${k} ${c[0]}+${c[1]}`).join(', ')}`);
  }
  console.log(`  this side, by part (mean, longest, how often over 8 ms): ${[...parts].sort((a, b) => b[1].all - a[1].all).map(([k, p]) => `${k} ${(p.all / n).toFixed(2)}, ${p.most.toFixed(0)}, ${p.slow}`).join(' | ')}`);
  console.log(`  an order takes: ${[...took].map(([k, v]) => `${k} ${(v.ms / v.n).toFixed(1)} ms (${v.n})`).join(', ')}`);
  console.log(late.size ? [...late].map(([k, l]) => `  late: ${k.padEnd(7)} ${String(l.n).padStart(5)} times, nearest ${Math.round(l.least)} m off, that is at ${Math.round(l.share * 100)} % of where it ought to be seen`).join('\n') : '  nothing came late');
  env.dispose();
}
process.exit(0);
