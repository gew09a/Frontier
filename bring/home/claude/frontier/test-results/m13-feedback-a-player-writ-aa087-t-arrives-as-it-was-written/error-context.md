# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: m13-feedback.spec.ts >> a player writes to the developer, and it arrives as it was written
- Location: tests/e2e/m13-feedback.spec.ts:25:1

# Error details

```
Error: expect(received).toEqual(expected) // deep equality

- Expected  - 1
+ Received  + 3

- Array []
+ Array [
+   "Failed to load resource: the server responded with a status of 503 (Service Unavailable)",
+ ]
```

# Test source

```ts
  29  |   await page.getByLabel('Username').fill('voice.e2e');
  30  |   await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  31  |   await page.keyboard.press('Enter');
  32  |   await page.locator('.class-card', { hasText: 'Ranger' }).click();
  33  |   await page.getByLabel('Name').fill('Isolde');
  34  |   await page.keyboard.press('Enter');
  35  |   await page.locator('.pick', { hasText: 'Isolde' }).waitFor();
  36  |   await page.keyboard.press('Enter');
  37  |   await page.waitForFunction(() => window.__GAME_DEBUG__?.ready && window.__GAME_DEBUG__.net.connected, null, { timeout: 90_000 });
  38  |   await settle(page);
  39  | 
  40  |   await test.step('the keys go to the text and not to the game', async () => {
  41  |     const from = await at(page), text = 'we want wolves, 1 bug: <img src=x onerror=alert(1)>';
  42  |     await page.keyboard.press('o');
  43  |     await expect(sheet(page)).toBeVisible();
  44  |     await page.keyboard.type(text, { delay: 25 });
  45  |     await page.keyboard.down('w'); await page.waitForTimeout(500); await page.keyboard.up('w');
  46  |     await expect(words(page)).toHaveValue(`${text}w`);
  47  |     // Also with the cursor on the tick or on a button of the window.
  48  |     for (const el of [sheet(page).getByRole('checkbox'), sheet(page).getByRole('button', { name: 'Send' })]) { await el.focus(); await page.keyboard.press('c'); await page.keyboard.down('w'); await page.waitForTimeout(300); await page.keyboard.up('w'); }
  49  |     expect(await at(page)).toEqual(from);
  50  |     await expect(page.locator('.win:visible')).toHaveCount(1);
  51  |     // Esc closes it, from wherever; what was written is still there, and no letter of the key that opens it.
  52  |     await words(page).focus(); await page.keyboard.press('Escape'); await expect(sheet(page)).toBeHidden();
  53  |     await page.getByRole('button', { name: 'Feedback' }).click();
  54  |     await expect(words(page)).toHaveValue(`${text}w`); await expect(words(page)).toBeFocused();
  55  |     await page.keyboard.press('Backspace');
  56  |   });
  57  | 
  58  |   await test.step('without a connection the text stays, and a sentence says why', async () => {
  59  |     await page.route('**/api/feedback', (r) => r.abort());
  60  |     await sheet(page).getByRole('button', { name: 'Send' }).click();
  61  |     await expect(sheet(page).getByRole('alert')).toHaveText('The server is not answering. Try again in a moment.');
  62  |     await expect(words(page)).toHaveValue(/^we want wolves/);
  63  |     await snap(page, 'm13-feedback');
  64  |     await page.unroute('**/api/feedback');
  65  |   });
  66  | 
  67  |   await test.step('sent, it lies in the database with who, where and how', async () => {
  68  |     await sheet(page).getByRole('button', { name: 'Send' }).click();
  69  |     await expect(sheet(page)).toContainText('The developer will read it.');
  70  |     await expect(sheet(page)).toBeHidden();
  71  |     const [row, ...more] = await rows();
  72  |     expect(more).toEqual([]);
  73  |     expect(row).toMatchObject({ kind: 'broken', text: 'we want wolves, 1 bug: <img src=x onerror=alert(1)>', name: 'Isolde', whose: 'Isolde', level: 1, class_id: 'ranger', state: 'new' });
  74  |     expect(row!.place).toMatch(/^The Frontier, .+, at -?\d+ \/ -?\d+$/);
  75  |     expect(row!.context).toMatchObject({ zone: 'frontier', width: 1280, height: 720, quality: 'low', style: 'classic', browser: expect.stringMatching(/^Chrome \d+$/), version: expect.stringMatching(/^([0-9a-f]{9,}|built .+)$/), frame: { mean: expect.any(Number), worst: expect.any(Number) }, ping: expect.any(Number) });
  76  |     await expect.poll(() => game.said().split('\n').filter((l) => l.startsWith('[feedback] ')).length).toBe(1);
  77  |     // The keys are the game's again, and the next sheet is empty.
  78  |     const from = await at(page);
  79  |     await page.keyboard.down('w'); await page.waitForTimeout(700); await page.keyboard.up('w');
  80  |     const to = await at(page);
  81  |     expect(Math.hypot(to.x - from.x, to.z - from.z)).toBeGreaterThan(1);
  82  |   });
  83  | 
  84  |   await test.step('from the settings, over an open map, and with nothing but the words', async () => {
  85  |     await page.keyboard.press('Escape');
  86  |     await page.locator('.win--settings').getByRole('button', { name: 'Feedback' }).click();
  87  |     await expect(page.locator('.win--settings')).toBeHidden(); await expect(words(page)).toHaveValue('');
  88  |     await page.keyboard.press('Escape'); await page.keyboard.press('m'); await expect(page.locator('.win--map')).toBeVisible();
  89  |     await page.keyboard.press('o'); await expect(words(page)).toBeFocused();
  90  |     await sheet(page).getByText('I like this').click();
  91  |     await sheet(page).getByText('Send along').click();
  92  |     await page.keyboard.type('The view from the hill');
  93  |     await page.keyboard.press('Control+Enter');
  94  |     await expect(sheet(page)).toContainText('Thank you');
  95  |     expect((await rows())[1]).toMatchObject({ kind: 'like', text: 'The view from the hill', name: null, whose: null, level: null, class_id: null, place: null, context: null });
  96  |   });
  97  | 
  98  |   await test.step('the dead can write as well', async () => {
  99  |     // At level 1 among those who hold the Spire, nobody stands for long.
  100 |     await page.evaluate(({ x, z }) => window.__GAME_DEBUG__!.dev({ k: 'teleport', x, z }), { x: NODES.broken_spire.x, z: NODES.broken_spire.z });
  101 |     await expect.poll(async () => {
  102 |       await page.evaluate(() => { const d = window.__GAME_DEBUG__!, e = d.entities.filter((x) => x.hostile && x.state !== 'dead').sort((a, b) => a.distance - b.distance)[0]; if (e && e.distance > 6 && d.player!.state !== 'dead') d.dev({ k: 'teleport', x: e.x + 2, z: e.z }); });
  103 |       return read(page, (d) => d.player!.state);
  104 |     }, { timeout: 90_000, intervals: [2500] }).toBe('dead');
  105 |     await page.getByRole('button', { name: /Tell the developer/ }).click({ timeout: 20_000 });
  106 |     await expect(words(page)).toBeFocused();
  107 |     // R would raise them.
  108 |     await page.keyboard.type('Rrr');
  109 |     await expect(words(page)).toHaveValue('Rrr'); expect(await read(page, (d) => d.player!.state)).toBe('dead');
  110 |     await page.waitForTimeout(400);
  111 |     await snap(page, 'm13-feedback-dead');
  112 |     // A click proves that nothing lies over it.
  113 |     await sheet(page).getByRole('button', { name: 'Send' }).click();
  114 |     await expect(sheet(page)).toContainText('Thank you'); expect(await rows()).toHaveLength(3);
  115 |   });
  116 | 
  117 |   await test.step('the desk shows it as text, and keeps the state', async () => {
  118 |     const desk = await context.newPage(), wrong = watchErrors(desk);
  119 |     await desk.goto(`/admin.html#token=${encodeURIComponent(TOKEN)}`);
  120 |     await desk.getByRole('button', { name: 'Feedback' }).click();
  121 |     const list = desk.locator('.pane--feedback .rec > li');
  122 |     await expect(list).toHaveCount(3);
  123 |     await expect(list.nth(2).locator('.fbk__t')).toHaveText('we want wolves, 1 bug: <img src=x onerror=alert(1)>');
  124 |     await expect(list.locator('img')).toHaveCount(0);
  125 |     await expect(list.first()).toContainText('Rrr');
  126 |     await list.nth(2).getByLabel('State').selectOption('planned');
  127 |     await expect.poll(async () => (await rows())[0]!.state).toBe('planned');
  128 |     await desk.screenshot({ path: 'tests/e2e/screenshots/m13-desk.png' });
> 129 |     expect(wrong).toEqual([]);
      |                   ^ Error: expect(received).toEqual(expected) // deep equality
  130 |     await desk.close();
  131 |   });
  132 |   expect(errors.filter((e) => !/Failed to load resource/.test(e))).toEqual([]);
  133 | });
  134 | 
```