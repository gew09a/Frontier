import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium, type Browser, type Page } from '@playwright/test';

/** Somebody who plays in a real browser while the server is replaced. */
export interface Seat {
  page: Page;
  /** Resolves when the world is on the screen. */
  inWorld(): Promise<void>;
  where(): Promise<{ name: string; x: number; z: number }>;
  /** What covers the picture right now. */
  covered(): Promise<string | null>;
  /** Everything a cover has said since the last `forget`, however short it was there. */
  told(): Promise<string[]>;
  forget(): Promise<void>;
  /** Marks the page as it is now; `same` says whether it is still that one, and not loaded again. */
  mark(): Promise<void>;
  same(): Promise<boolean>;
  /** Errors nobody has caught. */
  said: string[];
  snap(name: string): Promise<void>;
  close(): Promise<void>;
}

export async function sitDown(http: string, username: string, character: string, pictures: string | null): Promise<Seat> {
  const browser: Browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } }), said: string[] = [];
  page.setDefaultTimeout(120_000);
  page.on('pageerror', (e) => said.push(e.message));
  // A machine without a graphics card may take longer for a picture than the world is away, so the page keeps the record itself.
  await page.addInitScript(() => {
    const told: string[] = (window as { told?: string[] }).told = [];
    new MutationObserver(() => { for (const c of document.querySelectorAll<HTMLElement>('.cover')) if (!c.hidden && c.textContent && told.at(-1) !== c.textContent) told.push(c.textContent); }).observe(document, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['hidden'] });
  });
  const seat: Seat = {
    page, said,
    async inWorld() {
      await page.waitForFunction(() => { const d = window.__GAME_DEBUG__; return d?.ready && d.zone === 'briarvale' && d.player && d.entities.some((e) => e.hasView) && ![...document.querySelectorAll<HTMLElement>('.cover')].some((c) => !c.hidden); }, null, { timeout: 240_000 }).catch(async (err: unknown) => {
        await seat.snap('not-there');
        throw new Error(`not in the world: ${await page.evaluate(() => `${document.querySelector('#ui')?.textContent?.slice(0, 300)} | ${JSON.stringify((window as { told?: string[] }).told)}`)}\n${String(err)}`);
      });
    },
    where: () => page.evaluate(() => { const p = window.__GAME_DEBUG__!.player!; return { name: p.name, x: p.x, z: p.z }; }),
    covered: () => page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.cover')].find((c) => !c.hidden)?.textContent ?? null),
    told: () => page.evaluate(() => (window as { told?: string[] }).told ?? []),
    forget: () => page.evaluate(() => { (window as { told?: string[] }).told!.length = 0; }),
    mark: () => page.evaluate(() => { (window as { kept?: boolean }).kept = true; }),
    same: () => page.evaluate(() => (window as { kept?: boolean }).kept === true),
    async snap(name) { if (!pictures) return; mkdirSync(pictures, { recursive: true }); await page.screenshot({ path: join(pictures, `${name}.jpg`), type: 'jpeg', quality: 80 }).catch(() => {}); },
    close: () => browser.close(),
  };
  await page.goto(`${http}/?q=low`);
  await page.getByRole('button', { name: 'Create an account' }).click();
  await page.getByLabel('Username').fill(username);
  await page.getByLabel('Password', { exact: true }).fill('a long enough password');
  await page.keyboard.press('Enter');
  await page.locator('.class-card', { hasText: 'Mage' }).click();
  await page.getByLabel('Name').fill(character);
  await page.keyboard.press('Enter');
  await page.locator('.pick', { hasText: character }).waitFor();
  await page.keyboard.press('Enter');
  await seat.inWorld();
  return seat;
}
