// play.mjs <port> <WxH> <user> <name> steps... : the real game with a real account. A step is JSON:
//  {"dev":{…}} {"civic":{…}} {"key":"KeyU"} {"click":"selector"} {"clickText":"Build it"} {"wait":2} {"shot":"name"} {"look":[yaw,pitch]} {"walk":[yaw,seconds]} {"type":["selector","text"]} {"face":"Title"} {"zoom":n} {"say":"/town …"} {"state":1}
import { chromium } from '@playwright/test';
const [port, size, user, name, ...steps] = process.argv.slice(2), [width, height] = size.split('x').map(Number), dir = '/tmp/w-logs/cities/pics', PASS = 'hollow-lantern-17';
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--renderer-process-limit=1', '--js-flags=--max-old-space-size=900'] });
const page = await browser.newPage({ viewport: { width, height } });
page.setDefaultTimeout(240_000);
await page.routeWebSocket(/token=/, () => {});
page.on('console', (m) => { if (m.type() === 'error' || (m.type() === 'warning' && !/GPU stall|swiftshader/i.test(m.text()))) console.log(`[${m.type()}] ${m.text().slice(0, 700)}`); });
page.on('pageerror', (e) => console.log('[pageerror]', e.message, e.stack?.split('\n').slice(1, 3).join(' ') ?? ''));
const t0 = Date.now(), sec = () => ((Date.now() - t0) / 1000).toFixed(0);
await page.goto(`http://127.0.0.1:${port}/?q=low`);
const api = (p, body, token) => page.evaluate(async ([p, body, token]) => { const r = await fetch(`/api${p}`, { method: body ? 'POST' : 'GET', headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }); return [r.status, await r.json()]; }, [p, body, token]);
let [st, a] = await api('/auth/register', { username: user, password: PASS });
if (st !== 201) [st, a] = await api('/auth/login', { username: user, password: PASS });
const [, l] = await api('/characters', null, a.token);
if (!l.characters.some((c) => c.name === name)) console.log('made', JSON.stringify(await api('/characters', { name, classId: 'warrior' }, a.token)).slice(0, 160));
await page.reload();
await page.getByLabel('Username').fill(user); await page.locator('input[type=password]').first().fill(PASS); await page.keyboard.press('Enter');
await page.getByText(name).first().click();
await page.getByRole('button', { name: /^Play/ }).click();
const inside = await page.waitForFunction('window.__GAME_DEBUG__?.net?.connected && window.__GAME_DEBUG__?.triangles > 30000', null, { timeout: 420_000 }).then(() => true, () => false);
console.log('inside', inside, `${sec()} s`);
if (!inside) { await page.screenshot({ path: `${dir}/play-failed.png` }); await browser.close(); process.exit(1); }
const g = (f, x) => page.evaluate(f, x), settled = () => page.waitForFunction('!document.querySelector(".cover:not([hidden])")', null, { timeout: 200_000 }).catch(() => console.log('still covered'));
for (const raw of steps) {
  const s = JSON.parse(raw);
  if (s.dev) { await g((c) => window.__GAME_DEBUG__.dev(c), s.dev); await page.waitForTimeout(1200); await settled(); }
  if (s.civic) { await g((c) => window.__GAME_DEBUG__.civic(c), s.civic); await page.waitForTimeout(700); }
  if (s.key) { await page.keyboard.press(s.key); await page.waitForTimeout(600); }
  if (s.say) { await page.keyboard.press('Enter'); await page.waitForTimeout(300); await page.keyboard.type(s.say); await page.keyboard.press('Enter'); await page.waitForTimeout(1200); await settled(); }
  if (s.click) { console.log('click', s.click, await g((q) => { const b = [...document.querySelectorAll(q)].find((e) => e.offsetParent !== null); b?.click(); return !!b; }, s.click)); await page.waitForTimeout(1500); }
  if (s.clickText) { console.log('click', s.clickText, await g((q) => { const b = [...document.querySelectorAll('.hud button')].find((e) => e.offsetParent !== null && !e.disabled && e.textContent.startsWith(q)); b?.click(); return !!b; }, s.clickText)); await page.waitForTimeout(1500); }
  if (s.day !== undefined) await g(async (t) => { const m = await import('/src/render/env/continent/day.ts'); m.dayClock.fixed = t; }, s.day);
  if (s.type) { await page.locator(s.type[0]).first().fill(s.type[1]); await page.waitForTimeout(300); }
  if (s.look) await g(([y, p]) => window.__GAME_DEBUG__.look(y, p), s.look);
  if (s.walk) { await g((y) => window.__GAME_DEBUG__.setMove(Math.sin(y), Math.cos(y), 0, false), s.walk[0]); await page.waitForTimeout(s.walk[1] * 1000); await g(() => window.__GAME_DEBUG__.setMove(0, 0, 0, false)); }
  if (s.face) { const ok = await g((t) => { const G = window.__GAME_DEBUG__, e = G.entities.find((q) => q.meta?.title === t || q.name === t); if (!e) return null; G.dev({ k: 'teleport', x: e.x + 1.5, z: e.z + 1.5 }); return e.name; }, s.face); console.log('beside', ok); await page.waitForTimeout(900); }
  if (s.zoom) { await page.mouse.move(width / 2, height / 3); await page.mouse.wheel(0, s.zoom * 100); await page.waitForTimeout(400); }
  if (s.wait) await page.waitForTimeout(s.wait * 1000);
  if (s.state) console.log('state', JSON.stringify(await g(() => { const G = window.__GAME_DEBUG__, t = G.towns; return { here: t.here, towns: [...t.all.values()].map((q) => `${q.name}/${q.stage}/${q.steward}/${q.have}`), work: t.work.map((w) => `${w.task.title} ${w.have}/${w.task.need} ${w.state}`), fps: Math.round(G.fps * 10) / 10, cpu: G.cpu, corr: G.net.corrections }; })));
  if (s.shot) { await page.screenshot({ path: `${dir}/${s.shot}.png` }); console.log('shot', s.shot, `${sec()} s`); }
}
await browser.close();
