# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: m7-resilience.spec.ts >> M7 when things go wrong >> a graphics driver reset: says so, and the picture comes back by itself
- Location: tests/e2e/m7-resilience.spec.ts:45:3

# Error details

```
Error: expect(received).toBeGreaterThan(expected)

Expected: > 338.5
Received:   66
```

# Page snapshot

```yaml
- generic [active] [ref=f1e1]:
  - generic:
    - generic:
      - generic:
        - generic:
          - generic: Ashfang Skirmisher
          - generic: Ashfang Skirmisher
          - generic: Ashfang Skirmisher
          - generic: Cinder Cultist
          - generic: Cinder Cultist
          - generic: Slagback Brute
          - generic: Vargoth
      - generic:
        - generic: Proving Field
        - generic:
          - log
          - button "Enter Chat" [ref=f1e3] [cursor=pointer]:
            - generic [ref=f1e4]: Enter
            - text: Chat
        - generic:
          - generic:
            - generic:
              - generic: Tester A
              - generic: F1
            - generic:
              - generic: "142"
              - generic: "142"
          - generic:
            - generic: "1"
            - generic "In combat"
          - button "Target yourself" [ref=f1e5] [cursor=pointer]
        - generic:
          - toolbar "Action bar":
            - button "Auto-attack" [ref=f1e6] [cursor=pointer]:
              - generic [ref=f1e11]: T
            - button "Savage Strike" [ref=f1e12] [cursor=pointer]:
              - generic [ref=f1e17]: "1"
            - button "Cleave" [ref=f1e18] [cursor=pointer]:
              - generic [ref=f1e23]: "2"
            - button "Shield Bash" [ref=f1e24] [cursor=pointer]:
              - generic [ref=f1e29]: "3"
            - button "Shield Slam" [ref=f1e30] [cursor=pointer]:
              - generic [ref=f1e35]: "4"
            - button "Taunt" [ref=f1e36] [cursor=pointer]:
              - generic [ref=f1e41]: "5"
            - button "Place 6, empty" [ref=f1e42] [cursor=pointer]:
              - generic [ref=f1e47]: "6"
            - button "No healing draught" [ref=f1e48] [cursor=pointer]:
              - generic [ref=f1e53]: "7"
            - button "Nothing to eat" [ref=f1e54] [cursor=pointer]:
              - generic [ref=f1e59]: "8"
            - button "Place 9, empty" [ref=f1e60] [cursor=pointer]:
              - generic [ref=f1e65]: "9"
            - button "Place 10, empty" [ref=f1e66] [cursor=pointer]:
              - generic [ref=f1e71]: "0"
            - button "Place 11, empty" [ref=f1e72] [cursor=pointer]:
              - generic [ref=f1e77]: "-"
            - button "Place 12, empty" [ref=f1e78] [cursor=pointer]:
              - generic [ref=f1e83]: =
        - generic:
          - generic: 114 ms
          - generic: 19 fps
        - generic:
          - button "Quests" [ref=f1e88] [cursor=pointer]:
            - generic [ref=f1e90]: L
          - button "Character" [ref=f1e91] [cursor=pointer]:
            - generic [ref=f1e93]: C
          - button "Bag" [ref=f1e94] [cursor=pointer]:
            - generic [ref=f1e96]: B
          - button "Crafting" [ref=f1e97] [cursor=pointer]:
            - generic [ref=f1e99]: K
          - button "Abilities" [ref=f1e100] [cursor=pointer]:
            - generic [ref=f1e102]: P
          - button "Talents" [ref=f1e103] [cursor=pointer]:
            - generic [ref=f1e105]: "N"
          - button "Friends" [ref=f1e106] [cursor=pointer]:
            - generic [ref=f1e108]: "Y"
          - button "Feedback" [ref=f1e109] [cursor=pointer]:
            - generic [ref=f1e111]: O
          - button "Settings" [ref=f1e112] [cursor=pointer]:
            - generic [ref=f1e114]: Esc
```

# Test source

```ts
  1   | import { expect, test, type Page } from '@playwright/test';
  2   | import { NODES } from '@frontier/shared';
  3   | import { approach, inFrontier, newPlayer } from './frontier.ts';
  4   | import { join, mark, pictureStats, read, settle, since, watchErrors, withEyesOpen } from './helpers.ts';
  5   | import { BASE_URL, startPersistentGame, type PersistentGame } from './persistent.ts';
  6   | 
  7   | /** What goes wrong on other people's machines. The game carries on, or says clearly why it cannot. */
  8   | 
  9   | const cover = (page: Page) => page.locator('.cover:visible');
  10  | /** Is the message really on top, or does a name plate or a window lie across it? */
  11  | const onTop = (page: Page): Promise<boolean> => page.evaluate(() => {
  12  |   const el = [...document.querySelectorAll<HTMLElement>('.cover')].find((e) => !e.hidden)!, b = el.querySelector('strong')!.getBoundingClientRect();
  13  |   return el.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)) && Number(getComputedStyle(el).zIndex) > 0;
  14  | });
  15  | 
  16  | /** Walk with the real key and report how far that went. */
  17  | async function step(page: Page, key: string, ms = 700): Promise<number> {
  18  |   const at = () => read(page, (d) => ({ x: d.player!.x, z: d.player!.z }));
  19  |   const a = await at();
  20  |   await page.keyboard.down(key);
  21  |   await page.waitForTimeout(ms);
  22  |   // Without a graphics card the first minute of a page can stand still for a second or two; the key stays down until it has gone on.
  23  |   for (let i = 0; i < 30; i++) { const c = await at(); if (Math.hypot(c.x - a.x, c.z - a.z) > 1.2) break; await page.waitForTimeout(200); }
  24  |   await page.keyboard.up(key);
  25  |   await settle(page);
  26  |   const b = await at();
  27  |   return Math.hypot(b.x - a.x, b.z - a.z);
  28  | }
  29  | 
  30  | test.describe('M7 when things go wrong', () => {
  31  |   test('a browser without WebGL 2 is told so', async ({ page }) => {
  32  |     await page.addInitScript(() => {
  33  |       const real = HTMLCanvasElement.prototype.getContext;
  34  |       HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) {
  35  |         return kind === 'webgl2' ? null : (real as (...a: unknown[]) => unknown).call(this, kind, ...rest);
  36  |       } as typeof real;
  37  |     });
  38  |     await page.goto('/');
  39  |     await expect(cover(page)).toContainText('cannot draw the game');
  40  |     await expect(cover(page)).toContainText('WebGL 2');
  41  |     await expect(cover(page).getByRole('button', { name: 'Reload the page' })).toBeVisible();
  42  |     await page.screenshot({ path: 'tests/e2e/screenshots/m7-no-webgl.png' });
  43  |   });
  44  | 
  45  |   test('a graphics driver reset: says so, and the picture comes back by itself', async ({ page }) => {
  46  |     const errors = watchErrors(page);
  47  |     await join(page, { classId: 'warrior' });
  48  |     const before = await pictureStats(page, await withEyesOpen(page, () => page.screenshot()));
  49  |     await page.evaluate(() => {
  50  |       const gl = document.querySelector<HTMLCanvasElement>('#view')!.getContext('webgl2')!;
  51  |       const x = gl.getExtension('WEBGL_lose_context')!;
  52  |       (window as unknown as { __back: () => void }).__back = () => x.restoreContext();
  53  |       x.loseContext();
  54  |     });
  55  |     await expect(cover(page)).toContainText('graphics driver was reset');
  56  |     expect(await onTop(page)).toBe(true);
  57  |     // The game goes on without a picture: keys still walk, the server still answers.
  58  |     expect(await step(page, 'KeyS')).toBeGreaterThan(1);
  59  |     // Nobody waits in front of a dead picture without a way out.
  60  |     await expect(cover(page).getByRole('button', { name: 'Reload the page' })).toBeVisible();
  61  |     await page.screenshot({ path: 'tests/e2e/screenshots/m7-context-lost.png' });
  62  |     await page.evaluate(() => (window as unknown as { __back: () => void }).__back());
  63  |     await expect(cover(page)).toHaveCount(0);
  64  |     await page.waitForTimeout(1500);
  65  |     const after = await pictureStats(page, await withEyesOpen(page, () => page.screenshot({ path: 'tests/e2e/screenshots/m7-context-back.png' })));
> 66  |     expect(after.colours).toBeGreaterThan(before.colours * 0.5);
      |                           ^ Error: expect(received).toBeGreaterThan(expected)
  67  |     expect(after.spread).toBeGreaterThan(before.spread * 0.6);
  68  |     expect(errors.filter((e) => !/context lost/i.test(e))).toEqual([]);
  69  |   });
  70  | 
  71  |   test('half a minute in another tab: no backlog, no jump, keys still work', async ({ page }) => {
  72  |     const errors = watchErrors(page);
  73  |     // What a browser does to a hidden tab: no frames at all, and timers once a second.
  74  |     await page.addInitScript(() => {
  75  |       const w = window as unknown as { __away: (on: boolean) => void };
  76  |       const frame = window.requestAnimationFrame.bind(window), timer = window.setTimeout.bind(window);
  77  |       let away = false, waiting: FrameRequestCallback[] = [];
  78  |       window.requestAnimationFrame = (f) => frame((t) => { if (away) waiting.push(f); else f(t); });
  79  |       window.setTimeout = ((f: TimerHandler, ms = 0, ...a: unknown[]) => timer(f, away ? Math.max(1000, ms) : ms, ...a)) as typeof window.setTimeout;
  80  |       w.__away = (on) => {
  81  |         away = on;
  82  |         if (on) window.dispatchEvent(new Event('blur'));
  83  |         else { const list = waiting; waiting = []; for (const f of list) window.requestAnimationFrame(f); }
  84  |       };
  85  |     });
  86  |     await join(page, { classId: 'ranger' });
  87  |     // The world does not wait, and whoever is away may well be found by a raider. Not the point here.
  88  |     await page.evaluate(() => window.__GAME_DEBUG__!.dev({ k: 'god', on: true }));
  89  |     await page.keyboard.down('KeyW');
  90  |     await page.waitForTimeout(400);
  91  |     await page.evaluate(() => (window as unknown as { __away: (on: boolean) => void }).__away(true));
  92  |     await page.keyboard.up('KeyW');
  93  |     await page.waitForTimeout(1000);
  94  |     const left = await read(page, (d) => ({ x: d.player!.server.x, z: d.player!.server.z }));
  95  |     await page.waitForTimeout(30_000);
  96  |     const t = await mark(page);
  97  |     await page.evaluate(() => (window as unknown as { __away: (on: boolean) => void }).__away(false));
  98  |     await page.waitForTimeout(1500);
  99  |     const back = await read(page, (d) => ({ x: d.player!.x, z: d.player!.z, connected: d.net.connected, pending: d.net.pendingCommands }));
  100 |     expect(back.connected).toBe(true);
  101 |     // The key was let go of when the tab went away, so I am where I was.
  102 |     expect(Math.hypot(back.x - left.x, back.z - left.z)).toBeLessThan(1);
  103 |     expect(back.pending).toBeLessThan(90);
  104 |     // Half a minute of swings and hits must not all play at once.
  105 |     expect((await since(page, t)).filter((e) => !e.ev.e.startsWith('local:')).length).toBeLessThan(60);
  106 |     await page.evaluate(() => window.__GAME_DEBUG__!.resetNetStats());
  107 |     expect(await step(page, 'KeyS')).toBeGreaterThan(1);
  108 |     expect((await read(page, (d) => d.net.reconError)).max).toBeLessThan(0.05);
  109 |     expect(errors).toEqual([]);
  110 |   });
  111 | 
  112 |   test('the window changes size', async ({ page }) => {
  113 |     await join(page, { classId: 'mage' });
  114 |     for (const size of [{ width: 900, height: 600 }, { width: 1900, height: 960 }, { width: 1280, height: 720 }]) {
  115 |       await page.setViewportSize(size);
  116 |       await expect.poll(() => page.evaluate(() => {
  117 |         const c = document.querySelector<HTMLCanvasElement>('#view')!, r = window.__GAME_DEBUG__!.pixelRatio;
  118 |         return Math.abs(c.clientWidth - innerWidth) + Math.abs(c.clientHeight - innerHeight) < 1 && Math.abs(c.width - innerWidth * r) <= 1 && Math.abs(c.height - innerHeight * r) <= 1;
  119 |       }), { message: `the picture fills ${size.width}x${size.height}` }).toBe(true);
  120 |       const outside = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.hb__slot, .hud button')].filter((e) => {
  121 |         const b = e.getBoundingClientRect();
  122 |         return b.width > 0 && getComputedStyle(e).visibility !== 'hidden' && (b.left < -1 || b.top < -1 || b.right > innerWidth + 1 || b.bottom > innerHeight + 1);
  123 |       }).map((e) => e.className));
  124 |       expect(outside, `controls outside ${size.width}x${size.height}`).toEqual([]);
  125 |     }
  126 |   });
  127 | });
  128 | 
  129 | test.describe('M7 the server is restarted', () => {
  130 |   let game: PersistentGame;
  131 |   test.beforeAll(async () => { game = await startPersistentGame(); });
  132 |   test.afterAll(async () => { await game?.close(); });
  133 |   test.use({ baseURL: BASE_URL });
  134 | 
  135 |   test('an update in the middle of the evening: the player waits, and is back where they were', { tag: '@smoke' }, async ({ page }) => {
  136 |     await newPlayer(page, 'hester.e2e', 'Hester', 'Mage');
  137 |     await approach(page, 'elder');
  138 |     await page.keyboard.press('KeyF');
  139 |     await page.locator('.offer').first().click();
  140 |     await page.keyboard.press('Enter');
  141 |     await expect.poll(() => read(page, (d) => d.quests.log.length)).toBe(1);
  142 |     await page.keyboard.press('Escape');
  143 |     const keep = () => read(page, (d) => ({ x: d.player!.x, z: d.player!.z, level: d.player!.level, quests: d.quests.log.map((q) => q.def.id), gear: d.inventory!.gear.mainhand?.uid }));
  144 |     // Backwards, the way he came: to the side the waystone can stand in the way.
  145 |     expect(await step(page, 'KeyS')).toBeGreaterThan(1);
  146 |     const before = await keep();
  147 | 
  148 |     await game.stopServer();
  149 |     await expect(cover(page)).toContainText('Connection lost');
  150 |     expect(await onTop(page)).toBe(true);
  151 |     // Keys pressed now are not saved up for later.
  152 |     await page.keyboard.press('KeyW');
  153 |     await page.keyboard.press('Digit1');
  154 |     await page.waitForTimeout(6000);
  155 |     await expect(cover(page)).toContainText('Still trying');
  156 |     await page.screenshot({ path: 'tests/e2e/screenshots/m7-restart.png' });
  157 |     await game.startServer();
  158 |     await expect(cover(page)).toHaveCount(0);
  159 |     await inFrontier(page);
  160 | 
  161 |     // The log comes with the first step after the welcome, not with it.
  162 |     await expect.poll(async () => (await keep()).quests, { timeout: 15_000 }).toEqual(before.quests);
  163 |     const after = await keep();
  164 |     expect(Math.hypot(after.x - before.x, after.z - before.z), 'metres from where I was').toBeLessThan(1);
  165 |     expect({ ...after, x: 0, z: 0 }).toEqual({ ...before, x: 0, z: 0 });
  166 |     expect(Math.hypot(after.x - NODES.dawnhold.x, after.z - NODES.dawnhold.z)).toBeLessThan(NODES.dawnhold.influence);
```