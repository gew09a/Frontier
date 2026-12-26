# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: m3-accounts.spec.ts >> M3 accounts and characters >> a login that has ended leads back to the login form
- Location: tests/e2e/m3-accounts.spec.ts:204:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByText('Your login has ended. Log in again.')
Expected: visible
Timeout: 30000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByText('Your login has ended. Log in again.') with timeout 30000ms
  - waiting for getByText('Your login has ended. Log in again.')

```

```yaml
- status:
  - strong: Your browser is not using your graphics card
  - text: The game will load slowly and barely move. In Chrome or Edge open Settings, then System, turn on "Use graphics acceleration when available", and restart the browser. If it is on already, update the graphics driver.
- heading "Frontier" [level=1]
- region "Your characters":
  - heading "Your characters" [level=2]
  - text: rowan.e2e
  - button "Log out"
  - group "Your characters":
    - radio "Rowan Level 4 Warrior Just now" [checked]
    - text: Rowan Level 4 Warrior Just now
  - button "New character"
  - button "Delete Rowan"
  - text: 1 of 6 places used
- text: Rowan Level 4 Warrior
- button "Play Enter"
```

# Test source

```ts
  109 |     await inWorld(page);
  110 |     expect(await progress(page)).toEqual(before);
  111 |     const at = await read(page, (d) => ({ x: d.player!.x, z: d.player!.z }));
  112 |     expect(Math.hypot(at.x - 4, at.z - 10)).toBeLessThan(1);
  113 |     expect(real(errors)).toEqual([]);
  114 |   });
  115 | 
  116 |   test('mistakes are answered next to the field they are in', async ({ page }) => {
  117 |     const errors = watchErrors(page);
  118 |     await login(page, USER, 'not the password');
  119 |     await expect(page.getByText('That username and password do not match.')).toBeVisible();
  120 |     await expect(password(page)).toHaveAttribute('aria-invalid', 'true');
  121 |     await expect(password(page)).toBeFocused();
  122 |     await snap(page, 'm3-wrong-password');
  123 | 
  124 |     await page.getByRole('button', { name: 'Create an account' }).click();
  125 |     // What was typed survives the switch.
  126 |     await expect(page.getByLabel('Username')).toHaveValue(USER);
  127 |     await expect(password(page)).toHaveAttribute('autocomplete', 'new-password');
  128 |     await password(page).fill('short');
  129 |     await page.getByRole('button', { name: 'Show password' }).click();
  130 |     await expect(password(page)).toHaveAttribute('type', 'text');
  131 |     await page.keyboard.press('Enter');
  132 |     await expect(page.getByText('Use at least 8 characters')).toBeVisible();
  133 |     await password(page).fill(PASSWORD);
  134 |     await page.keyboard.press('Enter');
  135 |     await expect(page.getByText(`"${USER}" is taken`)).toBeVisible();
  136 |     await expect(page.getByLabel('Username')).toBeFocused();
  137 | 
  138 |     await register(page, 'second.e2e');
  139 |     await createCharacter(page, 'rowan', 'Mage');
  140 |     await expect(page.getByText('Somebody is already called rowan')).toBeVisible();
  141 |     await createCharacter(page, 'Isolde', 'Mage');
  142 |     await expect(row(page, 'Isolde')).toContainText('Level 1 Mage');
  143 |     expect(real(errors)).toEqual([]);
  144 |   });
  145 | 
  146 |   test('caps lock is pointed out', async ({ page }) => {
  147 |     await page.goto('/?q=low');
  148 |     const press = (on: boolean) => password(page).evaluate((e, caps) => { e.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', modifierCapsLock: caps, bubbles: true })); }, on);
  149 |     await press(true);
  150 |     await expect(page.getByText('Caps Lock is on')).toBeVisible();
  151 |     await press(false);
  152 |     await expect(page.getByText('Caps Lock is on')).toBeHidden();
  153 |   });
  154 | 
  155 |   test('a reload keeps the login; a second window takes the character over', async ({ page, context }) => {
  156 |     await login(page);
  157 |     await row(page, 'Rowan').dblclick();
  158 |     await inWorld(page);
  159 |     await page.reload();
  160 |     await page.getByRole('button', { name: /^Play/ }).click();
  161 |     await inWorld(page);
  162 | 
  163 |     const other = await context.newPage();
  164 |     await other.goto('/?q=low');
  165 |     await other.getByRole('button', { name: /^Play/ }).click();
  166 |     await inWorld(other);
  167 |     await page.bringToFront();
  168 |     await expect(page.getByRole('alert').filter({ hasText: 'opened somewhere else' })).toBeVisible();
  169 |     await snap(page, 'm3-taken-over');
  170 |     // And it stays that way: the first window must not grab the character back.
  171 |     await page.waitForTimeout(2500);
  172 |     expect(await read(other, (d) => d.net.connected)).toBe(true);
  173 |     await other.close();
  174 |   });
  175 | 
  176 |   test('the server crashes in the middle of play: the same character comes back', { tag: '@smoke' }, async ({ page }) => {
  177 |     await login(page);
  178 |     await page.getByRole('button', { name: /^Play/ }).click();
  179 |     await inWorld(page);
  180 |     const before = await progress(page);
  181 |     await game.killServer();
  182 |     await expect(page.getByText('Connection lost')).toBeVisible();
  183 |     await game.startServer();
  184 |     await expect(page.getByText('Connection lost')).toBeHidden({ timeout: 30_000 });
  185 |     await inWorld(page);
  186 |     expect(await progress(page)).toEqual(before);
  187 |     await expect(page.locator('.hud')).toHaveCount(1);
  188 |   });
  189 | 
  190 |   test('no server: says so, keeps trying, carries on by itself', async ({ page }) => {
  191 |     await login(page);
  192 |     await expect(heading(page, 'Your characters')).toBeVisible();
  193 |     await game.killServer();
  194 |     await page.getByRole('button', { name: /^Play/ }).click();
  195 |     await expect(page.getByRole('alert').filter({ hasText: 'not answering' })).toBeVisible();
  196 |     await page.reload();
  197 |     await expect(heading(page, 'The server is not answering')).toBeVisible();
  198 |     await page.waitForTimeout(500);
  199 |     await snap(page, 'm3-offline');
  200 |     await game.startServer();
  201 |     await expect(heading(page, 'Your characters')).toBeVisible({ timeout: 30_000 });
  202 |   });
  203 | 
  204 |   test('a login that has ended leads back to the login form', async ({ page }) => {
  205 |     await login(page);
  206 |     await expect(heading(page, 'Your characters')).toBeVisible();
  207 |     await page.evaluate(() => localStorage.setItem('frontier.session', JSON.stringify({ token: 'expired', username: 'rowan.e2e' })));
  208 |     await page.reload();
> 209 |     await expect(page.getByText('Your login has ended. Log in again.')).toBeVisible();
      |                                                                         ^ Error: expect(locator).toBeVisible() failed
  210 |     await expect(page.getByLabel('Username')).toHaveValue(USER);
  211 |     await expect(password(page)).toBeFocused();
  212 |   });
  213 | 
  214 |   test('delete asks for the name, and only then deletes', async ({ page }) => {
  215 |     await login(page);
  216 |     await page.getByRole('button', { name: 'New character' }).click();
  217 |     await createCharacter(page, "Wren O'Dell", 'Ranger');
  218 |     await expect(row(page, "Wren O'Dell")).toBeVisible();
  219 |     await page.waitForTimeout(500);
  220 |     await snap(page, 'm3-characters');
  221 | 
  222 |     await page.getByRole('button', { name: "Delete Wren O'Dell" }).click();
  223 |     const confirm = page.getByRole('button', { name: "Delete Wren O'Dell" });
  224 |     await expect(confirm).toBeDisabled();
  225 |     await page.getByLabel(/to confirm/).fill('Wren');
  226 |     await page.keyboard.press('Enter');
  227 |     await expect(confirm).toBeDisabled();
  228 |     await snap(page, 'm3-delete');
  229 |     await page.keyboard.press('Escape');
  230 |     await expect(row(page, "Wren O'Dell")).toBeVisible();
  231 | 
  232 |     await page.getByRole('button', { name: "Delete Wren O'Dell" }).click();
  233 |     await page.getByLabel(/to confirm/).fill("wren o'dell");
  234 |     await page.keyboard.press('Enter');
  235 |     await expect(page.getByText("Wren O'Dell is gone.")).toBeVisible();
  236 |     await expect(row(page, 'Rowan')).toBeVisible();
  237 |     await page.reload();
  238 |     await expect(row(page, 'Rowan')).toBeVisible();
  239 |     await expect(page.locator('.pick')).toHaveCount(1);
  240 |   });
  241 | });
  242 | 
```