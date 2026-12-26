# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: m7-resilience.spec.ts >> M7 the server is restarted >> an update in the middle of the evening: the player waits, and is back where they were
- Location: tests/e2e/m7-resilience.spec.ts:133:3

# Error details

```
Error: expect(received).toEqual(expected) // deep equality

- Expected  - 3
+ Received  + 1

  Object {
    "gear": undefined,
    "level": 1,
-   "quests": Array [
-     "cull:dawnhold",
-   ],
+   "quests": Array [],
    "x": 0,
    "z": 0,
  }
```

# Test source

```ts
  60  |     await page.evaluate(() => (window as unknown as { __back: () => void }).__back());
  61  |     await expect(cover(page)).toHaveCount(0);
  62  |     await page.waitForTimeout(1500);
  63  |     const after = await pictureStats(page, await withEyesOpen(page, () => page.screenshot({ path: 'tests/e2e/screenshots/m7-context-back.png' })));
  64  |     expect(after.colours).toBeGreaterThan(before.colours * 0.5);
  65  |     expect(after.spread).toBeGreaterThan(before.spread * 0.6);
  66  |     expect(errors.filter((e) => !/context lost/i.test(e))).toEqual([]);
  67  |   });
  68  | 
  69  |   test('half a minute in another tab: no backlog, no jump, keys still work', async ({ page }) => {
  70  |     const errors = watchErrors(page);
  71  |     // What a browser does to a hidden tab: no frames at all, and timers once a second.
  72  |     await page.addInitScript(() => {
  73  |       const w = window as unknown as { __away: (on: boolean) => void };
  74  |       const frame = window.requestAnimationFrame.bind(window), timer = window.setTimeout.bind(window);
  75  |       let away = false, waiting: FrameRequestCallback[] = [];
  76  |       window.requestAnimationFrame = (f) => frame((t) => { if (away) waiting.push(f); else f(t); });
  77  |       window.setTimeout = ((f: TimerHandler, ms = 0, ...a: unknown[]) => timer(f, away ? Math.max(1000, ms) : ms, ...a)) as typeof window.setTimeout;
  78  |       w.__away = (on) => {
  79  |         away = on;
  80  |         if (on) window.dispatchEvent(new Event('blur'));
  81  |         else { const list = waiting; waiting = []; for (const f of list) window.requestAnimationFrame(f); }
  82  |       };
  83  |     });
  84  |     await join(page, { classId: 'ranger' });
  85  |     // The world does not wait, and whoever is away may well be found by a raider. Not the point here.
  86  |     await page.evaluate(() => window.__GAME_DEBUG__!.dev({ k: 'god', on: true }));
  87  |     await page.keyboard.down('KeyW');
  88  |     await page.waitForTimeout(400);
  89  |     await page.evaluate(() => (window as unknown as { __away: (on: boolean) => void }).__away(true));
  90  |     await page.keyboard.up('KeyW');
  91  |     await page.waitForTimeout(1000);
  92  |     const left = await read(page, (d) => ({ x: d.player!.server.x, z: d.player!.server.z }));
  93  |     await page.waitForTimeout(30_000);
  94  |     const t = await mark(page);
  95  |     await page.evaluate(() => (window as unknown as { __away: (on: boolean) => void }).__away(false));
  96  |     await page.waitForTimeout(1500);
  97  |     const back = await read(page, (d) => ({ x: d.player!.x, z: d.player!.z, connected: d.net.connected, pending: d.net.pendingCommands }));
  98  |     expect(back.connected).toBe(true);
  99  |     // The key was let go of when the tab went away, so I am where I was.
  100 |     expect(Math.hypot(back.x - left.x, back.z - left.z)).toBeLessThan(1);
  101 |     expect(back.pending).toBeLessThan(90);
  102 |     // Half a minute of swings and hits must not all play at once.
  103 |     expect((await since(page, t)).filter((e) => !e.ev.e.startsWith('local:')).length).toBeLessThan(60);
  104 |     await page.evaluate(() => window.__GAME_DEBUG__!.resetNetStats());
  105 |     expect(await step(page, 'KeyS')).toBeGreaterThan(1);
  106 |     expect((await read(page, (d) => d.net.reconError)).max).toBeLessThan(0.05);
  107 |     expect(errors).toEqual([]);
  108 |   });
  109 | 
  110 |   test('the window changes size', async ({ page }) => {
  111 |     await join(page, { classId: 'mage' });
  112 |     for (const size of [{ width: 900, height: 600 }, { width: 1900, height: 960 }, { width: 1280, height: 720 }]) {
  113 |       await page.setViewportSize(size);
  114 |       await expect.poll(() => page.evaluate(() => {
  115 |         const c = document.querySelector<HTMLCanvasElement>('#view')!, r = window.__GAME_DEBUG__!.pixelRatio;
  116 |         return Math.abs(c.clientWidth - innerWidth) + Math.abs(c.clientHeight - innerHeight) < 1 && Math.abs(c.width - innerWidth * r) <= 1 && Math.abs(c.height - innerHeight * r) <= 1;
  117 |       }), { message: `the picture fills ${size.width}x${size.height}` }).toBe(true);
  118 |       const outside = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.hb__slot, .hud button')].filter((e) => {
  119 |         const b = e.getBoundingClientRect();
  120 |         return b.width > 0 && getComputedStyle(e).visibility !== 'hidden' && (b.left < -1 || b.top < -1 || b.right > innerWidth + 1 || b.bottom > innerHeight + 1);
  121 |       }).map((e) => e.className));
  122 |       expect(outside, `controls outside ${size.width}x${size.height}`).toEqual([]);
  123 |     }
  124 |   });
  125 | });
  126 | 
  127 | test.describe('M7 the server is restarted', () => {
  128 |   let game: PersistentGame;
  129 |   test.beforeAll(async () => { game = await startPersistentGame(); });
  130 |   test.afterAll(async () => { await game?.close(); });
  131 |   test.use({ baseURL: BASE_URL });
  132 | 
  133 |   test('an update in the middle of the evening: the player waits, and is back where they were', { tag: '@smoke' }, async ({ page }) => {
  134 |     await newPlayer(page, 'hester.e2e', 'Hester', 'Mage');
  135 |     await approach(page, 'elder');
  136 |     await page.keyboard.press('KeyF');
  137 |     await page.locator('.offer').first().click();
  138 |     await page.keyboard.press('Enter');
  139 |     await expect.poll(() => read(page, (d) => d.quests.log.length)).toBe(1);
  140 |     await page.keyboard.press('Escape');
  141 |     const keep = () => read(page, (d) => ({ x: d.player!.x, z: d.player!.z, level: d.player!.level, quests: d.quests.log.map((q) => q.def.id), gear: d.inventory!.gear.mainhand?.uid }));
  142 |     expect(await step(page, 'KeyA')).toBeGreaterThan(1);
  143 |     const before = await keep();
  144 | 
  145 |     await game.stopServer();
  146 |     await expect(cover(page)).toContainText('Connection lost');
  147 |     expect(await onTop(page)).toBe(true);
  148 |     // Keys pressed now are not saved up for later.
  149 |     await page.keyboard.press('KeyW');
  150 |     await page.keyboard.press('Digit1');
  151 |     await page.waitForTimeout(6000);
  152 |     await expect(cover(page)).toContainText('Still trying');
  153 |     await page.screenshot({ path: 'tests/e2e/screenshots/m7-restart.png' });
  154 |     await game.startServer();
  155 |     await expect(cover(page)).toHaveCount(0);
  156 |     await inFrontier(page);
  157 | 
  158 |     const after = await keep();
  159 |     expect(Math.hypot(after.x - before.x, after.z - before.z), 'metres from where I was').toBeLessThan(1);
> 160 |     expect({ ...after, x: 0, z: 0 }).toEqual({ ...before, x: 0, z: 0 });
      |                                      ^ Error: expect(received).toEqual(expected) // deep equality
  161 |     expect(Math.hypot(after.x - NODES.dawnhold.x, after.z - NODES.dawnhold.z)).toBeLessThan(NODES.dawnhold.influence);
  162 |     expect(await step(page, 'KeyD')).toBeGreaterThan(1);
  163 |     await expect(page.locator('.hud')).toHaveCount(1);
  164 |   });
  165 | });
  166 | 
```