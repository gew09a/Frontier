# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: m8-briarvale.spec.ts >> M8 Briarvale >> a trainer teaches, and the lesson is on the bar
- Location: tests/e2e/m8-briarvale.spec.ts:95:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator:  locator('.win--talk')
Expected: visible
Received: hidden
Timeout:  30000ms

Call log:
  - Expect "toBeVisible" locator('.win--talk') with timeout 30000ms
  - waiting for locator('.win--talk')
    62 × locator resolved to <section hidden="" aria-label="Somebody" class="win win--talk is-waiting">…</section>
       - unexpected value "hidden"

```

```yaml
- text: Dame Ysolde Kerr Warrior Trainer Straw Man 1 Straw Man Straw Man N NE E SE S SW W NW N NE E SE S SW W NW N NE E SE S SW W NW 35 m Larkwell Safe ground
- button "Map": "N"
- 'button "Once Round: Goldmeadow See Reeve Alda Marrin 35 m"'
- log: "Scene: Larkwell Everything learned up to rank 0. Reeve Alda Marrin: Up by the fountain! He needs somebody with both boots! Reeve Alda Marrin: When you've learnt something, come back to me!"
- button "Enter Chat"
- text: Osric 220 220 0 Rage 4
- toolbar "Action bar":
  - button "Auto-attack": T
  - button "Savage Strike": "1"
  - button "Cleave": "2"
  - button "Shield Bash": "3"
  - button "Place 4, empty": "4"
  - button "Place 5, empty": "5"
  - button "Place 6, empty": "6"
  - button "No healing draught": "7"
  - button "Nothing to eat": "8"
  - button "Place 9, empty": "9"
  - button "Place 10, empty": "0"
  - button "Place 11, empty": "-"
  - button "Place 12, empty": =
- text: +55 experience 10 ms 57 fps
- button "Map": M
- button "Quests": L
- button "Character": C
- button "Bag": B
- button "Abilities": P 2
- button "Talents": "N"
- button "Settings": Esc
```

# Test source

```ts
  1   | import { expect, test, type Page } from '@playwright/test';
  2   | import { AREAS, LESSONS, PEOPLE, STARTING_ABILITIES, TALES, THINGS, TOWN, vendorGear, type PersonId } from '@frontier/shared';
  3   | import { dev, photographFrom, travel, walkTo } from './frontier.ts';
  4   | import { join, read, snap, watchErrors } from './helpers.ts';
  5   | 
  6   | /** The first hour in the starting zone, with keys and clicks: a quest, a merchant, a trainer, the map. */
  7   | test.describe.serial('M8 Briarvale', () => {
  8   |   let page: Page, errors: string[];
  9   |   test.beforeAll(async ({ browser }) => {
  10  |     page = await browser.newPage();
  11  |     errors = watchErrors(page);
  12  |     await join(page, { classId: 'warrior', name: 'Osric', scene: 'briarvale' });
  13  |     await page.waitForFunction(() => window.__GAME_DEBUG__!.zone === 'briarvale' && window.__GAME_DEBUG__!.entities.some((e) => e.meta.who === 'alda'), null, { timeout: 90_000 });
  14  |     // As somebody who has just been made here, not as a visitor from the training ground.
  15  |     await dev(page, { k: 'learnAll', rank: 0 });
  16  |     await expect.poll(() => read(page, (d) => Object.keys(d.vale.known))).toEqual(STARTING_ABILITIES.warrior);
  17  |   });
  18  |   test.afterAll(async () => { expect(errors).toEqual([]); await page.close(); });
  19  | 
  20  |   const vale = () => read(page, (d) => d.vale);
  21  |   const purse = () => read(page, (d) => d.inventory!.coins);
  22  |   /** Up to somebody on foot, and speak to them. */
  23  |   const speak = async (who: PersonId): Promise<void> => {
  24  |     const p = PEOPLE[who];
  25  |     // On the side they are facing: walls and counters are behind them.
  26  |     const front = { x: p.x + Math.sin(p.yaw) * 5, z: p.z + Math.cos(p.yaw) * 5 };
  27  |     await travel(page, front.x, front.z);
  28  |     await walkTo(page, p.x, p.z, 2);
  29  |     await expect(page.locator('.prompt')).toContainText(p.name);
  30  |     await page.keyboard.press('KeyF');
> 31  |     await expect(page.locator('.win--talk')).toBeVisible();
      |                                              ^ Error: expect(locator).toBeVisible() failed
  32  |     await expect(page.locator('.win--talk')).toContainText(p.name);
  33  |   };
  34  | 
  35  |   /** Esc goes back a page, then closes. Once more would open the settings. */
  36  |   const goodbye = async (): Promise<void> => {
  37  |     await expect(async () => {
  38  |       if (await page.locator('.win--talk').isVisible()) await page.keyboard.press('Escape');
  39  |       await expect(page.locator('.win--talk')).toBeHidden({ timeout: 400 });
  40  |     }).toPass({ timeout: 10_000 });
  41  |     await expect(page.locator('.win--settings')).toBeHidden();
  42  |   };
  43  | 
  44  |   test('a town full of people, and somebody who wants something', { tag: '@smoke' }, async () => {
  45  |     const who = await read(page, (d) => d.entities.map((e) => e.meta.who).filter(Boolean));
  46  |     expect(who).toEqual(expect.arrayContaining(['alda', 'hobb', 'pip', 'posy']));
  47  |     await expect(page.locator('#ui')).toContainText('Larkwell');
  48  |     await page.waitForTimeout(500);
  49  |     await snap(page, 'm8-town');
  50  |     await speak('alda');
  51  |     await expect(page.locator('.win--talk')).toContainText(TALES['tale:welcome']!.name);
  52  |     await snap(page, 'm8-quest');
  53  |     await page.keyboard.press('Enter');
  54  |     await expect.poll(async () => (await vale()).log.map((t) => t.id)).toEqual(['tale:welcome']);
  55  |     await goodbye();
  56  |     await speak('hobb');
  57  |     const before = await purse();
  58  |     await page.keyboard.press('Enter');
  59  |     await expect.poll(async () => (await vale()).done).toEqual(['tale:welcome']);
  60  |     expect(await purse()).toBe(before + TALES['tale:welcome']!.rewards.coins);
  61  |     await goodbye();
  62  |   });
  63  | 
  64  |   test('a merchant: buy, wear, sell, change your mind', async () => {
  65  |     await dev(page, { k: 'level', level: 3 });
  66  |     await dev(page, { k: 'coins', amount: 900 });
  67  |     await dev(page, { k: 'giveGood', id: 'pelt', n: 4 });
  68  |     await speak('borin');
  69  |     await page.locator('.win--talk').getByRole('button', { name: /wares|goods|buy|sell/i }).first().click();
  70  |     const shop = page.locator('.win--shop');
  71  |     await expect(shop).toBeVisible();
  72  |     // A page of the wall at a time, so that the number keys reach all of it.
  73  |     await expect(shop.locator('.ware').first()).toBeVisible();
  74  |     expect(await shop.locator('.ware').count()).toBeLessThanOrEqual(Math.min(9, vendorGear('weapons', 'warrior').length));
  75  |     await snap(page, 'm8-merchant');
  76  |     const had = await read(page, (d) => d.inventory!.bag.length), coins = await purse();
  77  |     await shop.locator('.ware__buy').first().click();
  78  |     await expect.poll(() => read(page, (d) => d.inventory!.bag.length)).toBe(had + 1);
  79  |     expect(await purse()).toBeLessThan(coins);
  80  |     // Everything nobody needs, in one go.
  81  |     const poorer = await purse();
  82  |     await shop.locator('.wares__junk').click();
  83  |     await expect.poll(() => read(page, (d) => d.inventory!.goods.pelt ?? 0)).toBe(0);
  84  |     expect(await purse()).toBeGreaterThan(poorer);
  85  |     await page.locator('.win--bag .has-item').first().click();
  86  |     // Better than the nothing I am wearing: it asks first.
  87  |     await page.locator('.win--bag').getByRole('button', { name: /^Sell for/ }).click();
  88  |     await expect.poll(() => read(page, (d) => d.inventory!.bag.length)).toBe(had);
  89  |     await shop.locator('.regret .has-item').first().click();
  90  |     await expect.poll(() => read(page, (d) => d.inventory!.bag.length)).toBe(had + 1);
  91  |     await page.keyboard.press('Escape');
  92  |     await expect(shop).toBeHidden();
  93  |   });
  94  | 
  95  |   test('a trainer teaches, and the lesson is on the bar', async () => {
  96  |     const lesson = LESSONS.warrior.find((l) => l.rank === 1)!;
  97  |     await dev(page, { k: 'level', level: Math.max(4, lesson.level) });
  98  |     await speak('ysolde');
  99  |     await page.locator('.win--talk').getByRole('button', { name: /teach/i }).click();
  100 |     const win = page.locator('.win--trainer');
  101 |     await expect(win).toBeVisible();
  102 |     await snap(page, 'm8-trainer');
  103 |     await win.locator('.lesson button').first().click();
  104 |     await expect.poll(async () => Object.keys((await vale()).known).length).toBe(STARTING_ABILITIES.warrior.length + 1);
  105 |     await page.keyboard.press('Escape');
  106 |     await expect(win).toBeHidden();
  107 |     // Closed, but still at their side: asking again opens it again.
  108 |     await speak('ysolde');
  109 |     await page.locator('.win--talk').getByRole('button', { name: /teach/i }).click();
  110 |     await expect(win).toBeVisible();
  111 |     await page.keyboard.press('Escape');
  112 |     await expect(win).toBeHidden();
  113 |   });
  114 | 
  115 |   test('the farm: found, on the map, and work to do', async () => {
  116 |     for (const id of ['tale:boars', 'tale:seed']) await dev(page, { k: 'tale', id, state: 'active' });
  117 |     await travel(page, AREAS.goldmeadow.x + 3, AREAS.goldmeadow.z - 30);
  118 |     await expect.poll(async () => (await vale()).area).toBe('goldmeadow');
  119 |     await expect.poll(async () => (await vale()).seen).toContain('goldmeadow');
  120 |     await expect(page.locator('#ui')).toContainText('Goldmeadow Farms');
  121 |     await snap(page, 'm8-farm');
  122 |     await page.keyboard.press('KeyM');
  123 |     await expect(page.locator('.win--vale')).toBeVisible();
  124 |     await expect(page.locator('.win--vale')).toContainText(TALES['tale:boars']!.name);
  125 |     await snap(page, 'm8-map');
  126 |     await page.keyboard.press('KeyM');
  127 | 
  128 |     await dev(page, { k: 'god', on: true });
  129 |     const goal = (await vale()).log.find((t) => t.id === 'tale:seed')!.goals[0]!;
  130 |     await travel(page, goal.x + 1.2, goal.z + 1.2);
  131 |     await expect(page.locator('.prompt')).toContainText(THINGS.seed_sack.verb);
```