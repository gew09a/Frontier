// Started by .github/workflows/windows.yml: does what a player does, on a real Windows.
//   node check/windows.mjs <folder of the build> <folder for pictures>
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright-core';

const [build, out] = process.argv.slice(2), t0 = Date.now(), seconds = () => ((Date.now() - t0) / 1000).toFixed(1);
const home = join(process.env.LOCALAPPDATA, 'Frontier'), read = (f) => (existsSync(f) ? readFileSync(f, 'utf8') : '(none)');
const line = (s) => s.replaceAll('%', '%25').replaceAll('\r', '%0D').replaceAll('\n', '%0A');
const good = (s) => console.log(`::notice title=${seconds()} s::${line(s)}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(out, { recursive: true });

let text = '', game = null, ended = null;
function start() {
  text = ''; ended = null;
  // The way a double click does it, except that no browser opens by itself.
  game = spawn('cmd.exe', ['/c', 'Play Frontier.bat'], { cwd: build, env: { ...process.env, FRONTIER_NO_BROWSER: '1' }, stdio: ['pipe', 'pipe', 'pipe'] });
  for (const s of [game.stdout, game.stderr]) s.on('data', (d) => { text += d; process.stdout.write(d); });
  game.on('exit', (code) => { ended = code; });
}
async function up() {
  for (let i = 0; i < 480; i++) { const url = /http:\/\/127\.0\.0\.1:\d+\//.exec(text)?.[0]; if (url && /is running/.test(text)) return url; if (ended !== null || /could not start|does not let|missing beside/.test(text)) break; await sleep(500); }
  throw new Error(`The game did not come up.\n${text}`);
}
/** Like the red X of the window: the launcher is gone from one moment to the next, and the rest has to look after itself. */
async function slam() {
  spawnSync('powershell', ['-NoProfile', '-Command', "Get-CimInstance Win32_Process -Filter \"Name='node.exe'\" | Where-Object { $_.CommandLine -match 'launch.mjs' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }"], { stdio: 'inherit' });
  game.stdin.write('\r\n'); await sleep(8000);
}

/** Clicked once more because nothing seems to happen: the second window has to say so and leave the first one alone. */
async function again2(says) {
  let heard = '', gone = false;
  const other = spawn('cmd.exe', ['/c', 'Play Frontier.bat'], { cwd: build, env: { ...process.env, FRONTIER_NO_BROWSER: '1' }, stdio: ['pipe', 'pipe', 'pipe'] });
  for (const s of [other.stdout, other.stderr]) s.on('data', (d) => { heard += d; }); other.on('exit', () => { gone = true; });
  for (let i = 0; i < 90 && !gone; i++) { await sleep(1000); if (says.test(heard)) other.stdin.write('\r\n'); }
  if (!says.test(heard)) throw new Error(`The second window did not say that there is one already:\n${heard}`);
  if (!gone) throw new Error(`The second window stayed open:\n${heard}`);
}

let browser = null;
try {
  start();
  await sleep(4000); await again2(/already starting/);
  const url = await up();
  good('Clicked twice while it was starting: the second window left the first one alone');
  await again2(/already running/);
  good(`The game is up at ${url} (first start)`);
  browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  // This machine has no graphics card, so the browser paints with the processor and would leave nothing of it to anybody else. A player's does not.
  const modest = () => spawnSync('powershell', ['-NoProfile', '-Command', "Get-Process chrome -ErrorAction SilentlyContinue | ForEach-Object { try { $_.PriorityClass = 'BelowNormal' } catch {} }"], { stdio: 'inherit' });
  const visit = async (address, fresh) => {
    const page = await browser.newPage({ viewport: { width: 640, height: 400 } }), wrong = [];
    page.on('pageerror', (e) => wrong.push(e.message)); page.on('response', (r) => { if (r.status() >= 400) wrong.push(`${r.status()} ${r.url()}`); });
    await page.goto(`${address}?q=low`);
    await sleep(3000); modest();
    // So here the login has to say that it does.
    await page.getByText('not using your graphics card').waitFor({ timeout: 60_000 });
    if (fresh) await page.getByRole('button', { name: 'Create an account' }).click();
    await page.getByLabel('Username').fill('windows.check'); await page.getByLabel('Password', { exact: true }).fill('correct horse 12'); await page.keyboard.press('Enter');
    if (fresh) { await page.getByText('Mage', { exact: false }).first().click({ timeout: 90_000 }); await page.getByLabel('Name').fill('Wilmot'); await page.keyboard.press('Enter'); }
    await page.getByRole('heading', { name: 'Your characters' }).waitFor({ timeout: 90_000 }); await page.screenshot({ path: join(out, `${fresh ? 1 : 3}-characters.png`), timeout: 120_000 });
    await page.keyboard.press('Enter');
    await page.waitForFunction("window.__GAME_DEBUG__?.player && !document.querySelector('.cover:not([hidden])')", null, { timeout: 300_000 });
    const who = await page.evaluate('({ name: __GAME_DEBUG__.player.name, zone: __GAME_DEBUG__.zone, people: __GAME_DEBUG__.entities.length })');
    await page.screenshot({ path: join(out, `${fresh ? 2 : 4}-world.png`), timeout: 240_000 }).catch((e) => console.log(e.message));
    await page.close();
    if (wrong.length > 0) throw new Error(`In the browser: ${wrong.slice(0, 5).join(' | ')}`);
    return who;
  };
  const who = await visit(url, true);
  good(`In the world: ${JSON.stringify(who)}`);
  await slam();
  start();
  const again = await visit(await up(), false);
  if (again.name !== who.name) throw new Error('Another character came back.');
  good(`Closed the hard way, started again, and ${again.name} is still there`);
  await slam();
} catch (err) {
  console.log(`::error title=${seconds()} s::${line(String(err.message ?? err).slice(0, 3500))}`);
  for (const [name, f] of [['problem.txt', join(build, 'problem.txt')], ['game.log', join(home, 'game.log')], ['postgres.log', join(home, 'postgres.log')]]) console.log(`::error title=${name}::${line(read(f).slice(-3500))}`);
  process.exitCode = 1;
} finally {
  await browser?.close().catch(() => {});
  process.exit();
}
