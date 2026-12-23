// The real game, really played, for a picture and for what a frame costs. One browser, many places:
//   heavy flock /tmp/pw.lock node src/preview/play.mjs <port> <WxH> name '{"goto":"sunscar","fly":true,"yaw":1,"pitch":0.1,"up":2,"go":3,"wait":4}' ...
// `prof` on the first one: seconds to watch the main thread right after getting in, and what it was busy with.
// `up` and `go`: seconds of climbing and of flying or walking ahead before the picture; `q` on the first one: quality.
import { chromium } from '@playwright/test';

const [port, size, ...rest] = process.argv.slice(2);
const [width, height] = size.split('x').map(Number), dir = process.env.OUT ?? '/tmp/frontier-art';
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width, height } });
page.on('console', (m) => { if (m.type() === 'error' || (m.type() === 'warning' && !/GPU stall/.test(m.text()))) console.log(`[${m.type()}] ${m.text().slice(0, 900)}`); });
page.on('pageerror', (e) => console.log('[pageerror]', e.message, e.stack?.split('\n')[1] ?? ''));
const first = JSON.parse(rest[1] ?? '{}'), t0 = Date.now(), wait = (ms) => page.waitForTimeout(ms);
await page.goto(`http://127.0.0.1:${port}/?name=Lookout&class=${first.class ?? 'ranger'}&autojoin=1&q=${first.q ?? 'high'}`);
const inside = await page.waitForFunction('window.__GAME_DEBUG__?.net?.connected && window.__GAME_DEBUG__?.triangles > 30000', null, { timeout: 240_000 }).then(() => true, () => false);
console.log('inside', inside, `${((Date.now() - t0) / 1000).toFixed(1)} s`);
if (!inside) { await page.screenshot({ path: `${dir}/play-failed.png` }); await browser.close(); process.exit(1); }
if (first.prof) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 2000 }); await cdp.send('Profiler.start');
  await wait(first.prof * 1000);
  const { profile } = await cdp.send('Profiler.stop'), took = new Map(), name = new Map(profile.nodes.map((n) => [n.id, `${n.callFrame.functionName || '(anonymous)'} ${n.callFrame.url.split('/').pop().split('?')[0]}:${n.callFrame.lineNumber + 1}`]));
  profile.samples.forEach((id, k) => { const n = name.get(id); took.set(n, (took.get(n) ?? 0) + profile.timeDeltas[k] / 1000); });
  console.log('main thread, ms:', [...took].sort((a, b) => b[1] - a[1]).slice(0, 14).map(([n, ms]) => `${n} ${Math.round(ms)}`).join(' | '));
}
for (let i = 0; i < rest.length; i += 2) {
  const s = JSON.parse(rest[i + 1]), ask = (f, a) => page.evaluate(f, a);
  if (s.goto) { await ask((to) => window.__GAME_DEBUG__.dev({ k: 'goto', to }), s.goto); await wait(1500); await page.waitForFunction('!document.querySelector(".cover:not([hidden])")', null, { timeout: 120_000 }).catch(() => console.log('the cover stayed')); }
  if (s.fly !== undefined) { await ask((on) => window.__GAME_DEBUG__.fly(on), s.fly); await wait(1200); }
  if (s.yaw !== undefined) await ask(([y, p]) => window.__GAME_DEBUG__.look(y, p), [s.yaw, s.pitch ?? 0.2]);
  if (s.up) { await ask(() => window.__GAME_DEBUG__.setMove(0, 0, 1, true)); await wait(s.up * 1000); }
  if (s.go) { await ask((y) => window.__GAME_DEBUG__.setMove(Math.sin(y), Math.cos(y), 0, true), s.yaw ?? 0); await wait(s.go * 1000); }
  await ask(() => window.__GAME_DEBUG__.setMove(0, 0, 0, false));
  await wait((s.wait ?? 3) * 1000);
  await page.screenshot({ path: `${dir}/${rest[i]}.png`, timeout: 240_000 });
  console.log(rest[i], JSON.stringify(await ask(() => { const g = window.__GAME_DEBUG__, r = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Math.round(v * 100) / 100])); return { calls: g.drawCalls, triangles: g.triangles, frameMs: Math.round(g.frameMs), cpu: r(g.cpu), self: g.self && { x: g.self.x, y: g.self.y, z: g.self.z }, near: g.entities.length, heap: Math.round((performance.memory?.usedJSHeapSize ?? 0) / 1e6) }; })));
}
await browser.close();
