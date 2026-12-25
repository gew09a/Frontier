# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: m1.spec.ts >> M1 sandbox >> entry screen leads into the world
- Location: tests/e2e/m1.spec.ts:9:3

# Error details

```
Error: expect(locator).toContainText(expected) failed

Locator: getByRole('status')
Expected substring: "2 to 16 letters"
Error: strict mode violation: getByRole('status') resolved to 2 elements:
    1) <div role="status" class="advice">…</div> aka getByText('Your browser is not using your graphics cardThe game will load slowly and')
    2) <p role="status" aria-live="polite" class="entry__message is-error">Names are 2 to 16 letters. Spaces, hyphens and ap…</p> aka getByText('Names are 2 to 16 letters.')

Call log:
  - Expect "toContainText" getByRole('status') with timeout 30000ms
  - waiting for getByRole('status')

```

# Page snapshot

```yaml
- generic [ref=e1]:
  - generic:
    - status:
      - strong: Your browser is not using your graphics card
      - generic: The game will load slowly and barely move. In Chrome or Edge open Settings, then System, turn on "Use graphics acceleration when available", and restart the browser. If it is on already, update the graphics driver.
    - generic [ref=e3]:
      - heading "Frontier" [level=1] [ref=e4]
      - group "Choose a class" [ref=e5]:
        - generic [ref=e7] [cursor=pointer]:
          - radio "Warrior Melee / Tank Open them up and wade through the rest. Later, if you care to, stand between them and your friends."
          - generic [ref=e11]: Warrior
          - generic [ref=e12]: Melee / Tank
          - generic [ref=e13]: Open them up and wade through the rest. Later, if you care to, stand between them and your friends.
        - generic [ref=e14] [cursor=pointer]:
          - radio "Mage Magic DPS Fire from afar, frost up close, and a step through nothing when neither was enough." [checked]
          - generic [ref=e18]: Mage
          - generic [ref=e19]: Magic DPS
          - generic [ref=e20]: Fire from afar, frost up close, and a step through nothing when neither was enough.
        - generic [ref=e21] [cursor=pointer]:
          - radio "Ranger Ranged Physical DPS Build focus on the move, then plant your feet for the shot that matters."
          - generic [ref=e25]: Ranger
          - generic [ref=e26]: Ranged Physical DPS
          - generic [ref=e27]: Build focus on the move, then plant your feet for the shot that matters.
      - generic [ref=e28]:
        - generic [ref=e29]:
          - text: Name
          - textbox "Name" [active] [ref=e30]:
            - /placeholder: 2 to 16 letters
            - text: "7"
        - button "Play Enter" [ref=e31] [cursor=pointer]
      - status [ref=e32]: Names are 2 to 16 letters. Spaces, hyphens and apostrophes are fine after the first letter.
      - paragraph [ref=e33]: "Sandbox: nothing is saved"
```

# Test source

```ts
  1   | import { expect, test } from '@playwright/test';
  2   | import { PLAYER_SPEED } from '@frontier/shared';
  3   | import { createBot } from '../bots/client.ts';
  4   | import { analysePaths, join, pictureStats, read, recordPaths, settle, watchErrors, withEyesOpen } from './helpers.ts';
  5   | 
  6   | const SHOTS = 'tests/e2e/screenshots';
  7   | 
  8   | test.describe('M1 sandbox', () => {
  9   |   test('entry screen leads into the world', async ({ page }) => {
  10  |     const errors = watchErrors(page);
  11  |     await page.goto('/?q=high');
  12  |     await expect(page.getByRole('heading', { name: 'Frontier' })).toBeVisible();
  13  |     await expect(page.getByRole('radio')).toHaveCount(3);
  14  |     await page.getByText('Mage', { exact: true }).click();
  15  |     await page.waitForTimeout(1500);
  16  |     await withEyesOpen(page, () => page.screenshot({ path: `${SHOTS}/m1-entry.png` }));
  17  | 
  18  |     await page.getByLabel('Name').fill('7');
  19  |     await page.keyboard.press('Enter');
> 20  |     await expect(page.getByRole('status')).toContainText('2 to 16 letters');
      |                                            ^ Error: expect(locator).toContainText(expected) failed
  21  |     await page.getByLabel('Name').fill('Isolde');
  22  |     await page.keyboard.press('Enter');
  23  |     await page.waitForFunction(() => window.__GAME_DEBUG__?.ready, null, { timeout: 60_000 });
  24  |     expect(await read(page, (d) => [d.player!.name, d.player!.classId])).toEqual(['Isolde', 'mage']);
  25  |     await expect(page.getByRole('heading', { name: 'Frontier' })).toHaveCount(0);
  26  |     expect(errors).toEqual([]);
  27  |   });
  28  | 
  29  |   test('the field renders with all four archetypes', async ({ page }) => {
  30  |     const errors = watchErrors(page);
  31  |     await join(page, { quality: 'high', name: 'Rowan', classId: 'warrior' });
  32  |     await page.waitForTimeout(2500);
  33  |     const png = await withEyesOpen(page, () => page.screenshot({ path: `${SHOTS}/m1-world.png` }));
  34  |     const pic = await pictureStats(page, png);
  35  |     expect(pic.colours).toBeGreaterThan(60);
  36  |     expect(pic.spread).toBeGreaterThan(80);
  37  |     const d = await read(page, (g) => ({ draws: g.drawCalls, tris: g.triangles, defs: [...new Set(g.entities.filter((e) => e.hostile).map((e) => e.def))].sort(), node: g.node, siege: g.siege, fps: g.fps }));
  38  |     expect(d.draws).toBeGreaterThan(0);
  39  |     expect(d.tris).toBeGreaterThan(1000);
  40  |     expect(d.defs).toEqual(['brute', 'champion', 'cultist', 'skirmisher']);
  41  |     expect(d).toMatchObject({ node: null, siege: null });
  42  |     expect(d.fps).toBeGreaterThan(0);
  43  | 
  44  |     await page.keyboard.press('Tab');
  45  |     await expect.poll(() => read(page, (g) => g.target?.hostile ?? false)).toBe(true);
  46  |     await page.keyboard.down('KeyW');
  47  |     await page.waitForTimeout(700);
  48  |     await withEyesOpen(page, () => page.screenshot({ path: `${SHOTS}/m1-target.png` }));
  49  |     await page.keyboard.up('KeyW');
  50  |     expect(errors).toEqual([]);
  51  |   });
  52  | 
  53  |   test('W moves the character within two frames of the key press', async ({ page }) => {
  54  |     await join(page);
  55  |     await page.evaluate(() => {
  56  |       const w = window as unknown as { probe: { z0: number; frames: number; moved: number } };
  57  |       const d = window.__GAME_DEBUG__!;
  58  |       addEventListener('keydown', (e) => {
  59  |         if (e.code !== 'KeyW' || w.probe) return;
  60  |         w.probe = { z0: d.player!.z, frames: 0, moved: -1 };
  61  |         const watch = () => {
  62  |           w.probe.frames++;
  63  |           if (d.player!.z !== w.probe.z0) w.probe.moved = w.probe.frames; else requestAnimationFrame(watch);
  64  |         };
  65  |         requestAnimationFrame(watch);
  66  |       }, true);
  67  |     });
  68  |     await page.keyboard.down('KeyW');
  69  |     await expect.poll(() => page.evaluate(() => (window as unknown as { probe?: { moved: number } }).probe?.moved ?? -1)).toBeGreaterThan(0);
  70  |     const frames = await page.evaluate(() => (window as unknown as { probe: { moved: number } }).probe.moved);
  71  |     expect(frames).toBeLessThanOrEqual(2);
  72  |     await page.keyboard.up('KeyW');
  73  |   });
  74  | 
  75  |   test('runs where the camera looks and ends up exactly where the server says', async ({ page }) => {
  76  |     await join(page);
  77  |     const from = await read(page, (d) => ({ x: d.player!.x, z: d.player!.z }));
  78  |     await page.keyboard.down('KeyW');
  79  |     await page.waitForTimeout(900);
  80  |     await page.keyboard.up('KeyW');
  81  |     await page.keyboard.down('KeyD');
  82  |     await page.waitForTimeout(500);
  83  |     await page.keyboard.up('KeyD');
  84  |     await settle(page);
  85  |     const at = await read(page, (d) => ({ x: d.player!.x, z: d.player!.z, server: d.player!.server, recon: d.net.reconError }));
  86  |     // The spawn looks north (-z): W goes north, D goes east (+x).
  87  |     expect(at.z).toBeLessThan(from.z - 2);
  88  |     expect(at.x).toBeGreaterThan(from.x + 0.8);
  89  |     expect(Math.hypot(at.x - at.server.x, at.z - at.server.z)).toBeLessThan(0.005);
  90  |   });
  91  | 
  92  |   test('left-drag orbits, right-drag steers, arrow keys turn', async ({ page }) => {
  93  |     await join(page);
  94  |     const look = () => read(page, (d) => ({ cam: d.camera.yaw, body: d.player!.yaw }));
  95  |     const drag = async (button: 'left' | 'right') => {
  96  |       await page.mouse.move(640, 300);
  97  |       await page.mouse.down({ button });
  98  |       await page.mouse.move(760, 320, { steps: 6 });
  99  |       await page.waitForTimeout(600);
  100 |       const seen = await look();
  101 |       await page.mouse.up({ button });
  102 |       return seen;
  103 |     };
  104 |     const a = await look();
  105 |     const left = await drag('left');
  106 |     expect(Math.abs(left.cam - a.cam)).toBeGreaterThan(0.2);
  107 |     expect(left.body).toBeCloseTo(a.body, 3);
  108 |     const right = await drag('right');
  109 |     expect(Math.abs(right.cam - left.cam)).toBeGreaterThan(0.2);
  110 |     expect(Math.abs(Math.atan2(Math.sin(right.body - right.cam), Math.cos(right.body - right.cam)))).toBeLessThan(0.05);
  111 |     const before = await look();
  112 |     await page.keyboard.down('Shift');
  113 |     await page.keyboard.down('ArrowLeft');
  114 |     await page.waitForTimeout(500);
  115 |     await page.keyboard.up('ArrowLeft');
  116 |     await page.keyboard.up('Shift');
  117 |     expect((await look()).cam).toBeGreaterThan(before.cam + 0.3);
  118 |     // On the run, the left button looks around and nothing else: same heading, straight on.
  119 |     await page.keyboard.down('KeyW');
  120 |     await page.waitForTimeout(400);
```