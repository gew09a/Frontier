# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: m2-world.spec.ts >> M2 world rules >> a kill gives experience and frees the target; loot, wear, and the numbers change
- Location: tests/e2e/m2-world.spec.ts:120:3

# Error details

```
Error: expect(received).toBe(expected) // Object.is equality

Expected: true
Received: false

Call Log:
- Timeout 30000ms exceeded while waiting on the predicate
```

# Page snapshot

```yaml
- generic [ref=e1]:
  - generic:
    - generic:
      - generic:
        - generic:
          - generic: Cinder Cultist
          - generic: Cinder Cultist
          - generic: Ashfang Skirmisher
          - generic: Slagback Brute
          - generic: Vargoth
          - generic: Ashfang Skirmisher
          - generic: Ashfang Skirmisher
      - generic:
        - generic:
          - log:
            - generic: Enemies reset.
            - generic: God mode off.
            - generic: Restored.
            - generic: Enemies reset.
            - generic: God mode off.
            - generic: Restored.
            - generic: Enemies reset.
            - generic: God mode on.
            - generic: Restored.
            - generic: Enemies reset.
          - button "Enter Chat" [ref=e3] [cursor=pointer]:
            - generic [ref=e4]: Enter
            - text: Chat
        - generic:
          - generic:
            - generic: Brakka
            - generic:
              - generic: "324"
              - generic: "324"
            - generic:
              - generic: "0"
              - generic: Rage
          - generic:
            - generic: "8"
            - generic "In combat"
        - generic:
          - toolbar "Action bar":
            - button "Auto-attack" [ref=e5] [cursor=pointer]:
              - generic [ref=e10]: T
            - button "Savage Strike" [ref=e11] [cursor=pointer]:
              - generic [ref=e16]: "1"
            - button "Cleave" [ref=e17] [cursor=pointer]:
              - generic [ref=e22]: "2"
            - button "Shield Bash" [ref=e23] [cursor=pointer]:
              - generic [ref=e28]: "3"
            - button "Shield Slam" [ref=e29] [cursor=pointer]:
              - generic [ref=e34]: "4"
            - button "Taunt" [ref=e35] [cursor=pointer]:
              - generic [ref=e40]: "5"
            - button "Defensive Stance" [ref=e41] [cursor=pointer]:
              - generic [ref=e46]: "6"
            - button "No healing draught" [ref=e47] [cursor=pointer]:
              - generic [ref=e52]: "7"
            - button "Nothing to eat" [ref=e53] [cursor=pointer]:
              - generic [ref=e58]: "8"
            - button "Place 9, empty" [ref=e59]:
              - generic [ref=e64]: "9"
            - button "Place 10, empty" [ref=e65]:
              - generic [ref=e70]: "0"
            - button "Place 11, empty" [ref=e71] [cursor=pointer]:
              - generic [ref=e76]: "-"
            - button "Place 12, empty" [ref=e77] [cursor=pointer]:
              - generic [ref=e82]: =
        - generic [ref=e83]: +275 experience
        - generic:
          - generic: 10 ms
          - generic: 55 fps
        - generic:
          - button "Quests" [ref=e87] [cursor=pointer]:
            - generic [ref=e89]: L
          - button "Character" [ref=e90] [cursor=pointer]:
            - generic [ref=e92]: C
          - button "Bag" [ref=e93] [cursor=pointer]:
            - generic [ref=e95]: B
          - button "Abilities" [ref=e96] [cursor=pointer]:
            - generic [ref=e98]: P
          - button "Talents" [ref=e99] [cursor=pointer]:
            - generic [ref=e101]: "N"
            - generic [ref=e102]: "4"
          - button "Settings" [ref=e103] [cursor=pointer]:
            - generic [ref=e105]: Esc
```

# Test source

```ts
  49  |     }), { id: brute, from: t, dodge });
  50  |     // Judgement travels: a round trip, a tick, and the server's own allowance for lag.
  51  |     await page.waitForTimeout(700);
  52  |     const self = await read(page, (d) => d.player!.id);
  53  |     const hurt = (await since(page, r.at)).some((x) => x.ev.e === 'dmg' && x.ev.abil === 'e_ground_slam' && x.ev.dst === self);
  54  |     return { hurt, inside: r.inside, after: r.after, radius: r.radius };
  55  |   }
  56  | 
  57  |   test('standing in the circle hurts', async () => {
  58  |     const r = await slam(false);
  59  |     expect(r.hurt).toBe(true);
  60  |   });
  61  |   test('walking out of it 300 ms after the warning saves you', async () => {
  62  |     const r = await slam(true);
  63  |     expect(r.inside).toBeLessThan(3.6);
  64  |     expect(r.after).toBeGreaterThan(r.radius);
  65  |     expect(r.hurt).toBe(false);
  66  |   });
  67  | });
  68  | 
  69  | test.describe.serial('M2 world rules', () => {
  70  |   let page: Page;
  71  |   let errors: string[];
  72  |   test.beforeAll(async ({ browser }) => {
  73  |     page = await browser.newPage();
  74  |     errors = watchErrors(page);
  75  |     await join(page, { classId: 'warrior', name: 'Brakka' });
  76  |   });
  77  |   test.afterAll(async () => { expect(errors).toEqual([]); await page.close(); });
  78  |   const me = () => read(page, (d) => d.player!.id);
  79  | 
  80  |   test('picture: a telegraph on the ground', async () => {
  81  |     await stage(page, 2, 6, { level: 10 });
  82  |     await pick(page, 'brute');
  83  |     // Two thirds in: the fill is well under way and the body is wound up.
  84  |     await photograph(page, 'm2-telegraph', 'tele', () => page.keyboard.press('Digit5'), 'e_ground_slam', 1100);
  85  |   });
  86  | 
  87  |   test('a right click starts the fight, and after the kill Tab finds the one still on me', async () => {
  88  |     await stage(page, 2, 6, { level: 10 });
  89  |     const first = await pick(page, 'skirmisher');
  90  |     await page.evaluate(() => window.__GAME_DEBUG__!.setTarget(null));
  91  |     await page.waitForTimeout(300);
  92  |     const t = await mark(page);
  93  |     await expect(async () => {
  94  |       const at = await page.evaluate((id) => window.__GAME_DEBUG__!.screenPos(id), first);
  95  |       expect(at).not.toBeNull();
  96  |       await page.mouse.click(at!.x, at!.y, { button: 'right' });
  97  |       await page.waitForTimeout(250);
  98  |       expect(await read(page, (d) => d.target?.id ?? null)).toBe(first);
  99  |     }).toPass({ timeout: 8000, intervals: [100] });
  100 |     const self = await me();
  101 |     await waitEvent(page, t, 'an auto-attack', (e) => e.e === 'dmg' && e.kind === 'auto' && e.src === self && e.dst === first);
  102 |     expect(await read(page, (d) => d.player!.auto)).toBe(true);
  103 | 
  104 |     // The Brute joins from far away; when the first one dies it must be next, ahead of closer idlers.
  105 |     const brute = await read(page, (d) => d.entities.find((e) => e.def === 'brute')!.id);
  106 |     await expect(async () => {
  107 |       await page.evaluate((id) => { const d = window.__GAME_DEBUG__!; d.setTarget(id); d.castAbility('taunt'); d.setTarget(null); }, brute);
  108 |       expect(await read(page, (d) => d.entities.find((e) => e.def === 'brute')!.target)).toBe(self);
  109 |     }).toPass({ timeout: 12_000, intervals: [500] });
  110 |     await expect.poll(() => read(page, (d) => d.entities.find((e) => e.def === 'brute')!.distance), { timeout: 10_000 }).toBeLessThan(5);
  111 |     await page.evaluate((id) => { const d = window.__GAME_DEBUG__!; if (d.entities.some((e) => e.id === id && e.state !== 'dead')) d.dev({ k: 'kill', id }); }, first);
  112 |     await page.evaluate((id) => { const d = window.__GAME_DEBUG__!, b = d.entities.find((e) => e.id === id)!; d.look(Math.atan2(b.x - d.player!.x, b.z - d.player!.z)); }, brute);
  113 |     await page.waitForTimeout(300);
  114 |     await page.keyboard.press('Tab');
  115 |     await expect.poll(() => read(page, (d) => d.target?.id ?? null)).toBe(brute);
  116 |   });
  117 | 
  118 |   // Letting go beyond the leash: server/test/enemyCombat.test.ts. The leash is longer than this field is wide by now.
  119 | 
  120 |   test('a kill gives experience and frees the target; loot, wear, and the numbers change', async () => {
  121 |     await stage(page, 0, -8, { level: 8, god: true });
  122 |     const champion = await pick(page, 'champion');
  123 |     const t = await mark(page);
  124 |     await page.evaluate((id) => window.__GAME_DEBUG__!.dev({ k: 'kill', id }), champion);
  125 |     await waitEvent(page, t, 'the death', (e) => e.e === 'death' && e.id === champion);
  126 |     await waitEvent(page, t, 'experience', (e) => e.e === 'xp' && Number(e.amt) > 0);
  127 |     // The corpse stops being the target by itself, so the next Tab finds a living enemy.
  128 |     await expect.poll(() => read(page, (d) => d.target?.id ?? null), { timeout: 5000 }).not.toBe(champion);
  129 |     await expect.poll(() => read(page, (d) => d.entities.find((e) => e.def === 'champion')?.lootable ?? false)).toBe(true);
  130 |     await page.evaluate((id) => { const d = window.__GAME_DEBUG__!, e = d.entities.find((x) => x.id === id)!; d.dev({ k: 'teleport', x: e.x, z: e.z + 2.2 }); }, champion);
  131 |     await page.waitForTimeout(900);
  132 |     await page.keyboard.press('KeyF');
  133 |     const loot = await waitEvent(page, t, 'loot', (e) => e.e === 'loot');
  134 |     expect((loot.ev.items as unknown[]).length).toBeGreaterThan(0);
  135 |     await expect.poll(() => read(page, (d) => d.inventory!.bag.length)).toBeGreaterThan(0);
  136 |     await page.waitForTimeout(400);
  137 |     await snap(page, 'm2-loot');
  138 | 
  139 |     const before = await read(page, (d) => ({ hp: d.player!.maxHp, ...d.player!.stats! }));
  140 |     // Nobody changes armour in a fight, and not everything that drops is for a warrior.
  141 |     await page.evaluate(() => { const d = window.__GAME_DEBUG__!; d.dev({ k: 'resetZone' }); d.dev({ k: 'giveItem', base: 'mail_head', ilvl: 8, rarity: 'rare' }); d.dev({ k: 'teleport', x: 0, z: 30 }); });
  142 |     await expect.poll(() => page.evaluate(() => window.__GAME_DEBUG__!.inventory!.bag.some((i) => i.base === 'mail_head'))).toBe(true);
  143 |     const slot = await page.evaluate(() => {
  144 |       const d = window.__GAME_DEBUG__!;
  145 |       const item = d.inventory!.bag.find((i) => i.base === 'mail_head')!;
  146 |       d.equip(item.uid);
  147 |       return item.uid;
  148 |     });
> 149 |     await expect.poll(() => page.evaluate((s) => Object.values(window.__GAME_DEBUG__!.inventory!.gear).some((i) => i?.uid === s), slot)).toBe(true);
      |                                                                                                                                          ^ Error: expect(received).toBe(expected) // Object.is equality
  150 |     await expect.poll(async () => JSON.stringify(await read(page, (d) => ({ hp: d.player!.maxHp, ...d.player!.stats! })))).not.toBe(JSON.stringify(before));
  151 |     await page.keyboard.press('KeyB');
  152 |     await page.keyboard.press('KeyC');
  153 |     await page.waitForTimeout(500);
  154 |     await snap(page, 'm2-bags');
  155 |     await closeWindows(page);
  156 |   });
  157 | 
  158 |   test('the character still walks while Settings is open and a slider has the focus', async () => {
  159 |     await stage(page, 0, 10, { level: 8, god: true });
  160 |     await page.evaluate(() => window.__GAME_DEBUG__!.setTarget(null));
  161 |     await page.keyboard.press('Escape');
  162 |     const volume = page.getByRole('slider').first();
  163 |     await expect(volume).toBeVisible({ timeout: 5000 });
  164 |     await volume.focus();
  165 |     const z = await read(page, (d) => d.player!.z);
  166 |     await page.keyboard.down('KeyS');
  167 |     await expect.poll(() => read(page, (d) => d.player!.z), { timeout: 3000 }).toBeGreaterThan(z + 0.8);
  168 |     await page.keyboard.up('KeyS');
  169 |     await closeWindows(page);
  170 |   });
  171 | 
  172 |   test('dying pulls the camera back; rising again puts me at the safe spot with full health', async () => {
  173 |     await stage(page, 9.2, -4.6, { level: 1 });
  174 |     await pick(page, 'brute');
  175 |     const zoom = await read(page, (d) => d.camera.distance);
  176 |     const self = await me();
  177 |     const t = await mark(page);
  178 |     await waitEvent(page, t, 'my death', (e) => e.e === 'death' && e.id === self, 40_000);
  179 |     await expect(page.getByRole('dialog', { name: 'You died' })).toBeVisible();
  180 |     await expect.poll(() => read(page, (d) => d.camera.distance), { timeout: 8000 }).toBeGreaterThan(zoom + 1.5);
  181 |     await snap(page, 'm2-death');
  182 |     await page.keyboard.press('KeyR');
  183 |     await expect.poll(() => read(page, (d) => d.player!.state !== 'dead' && d.player!.hp === d.player!.maxHp)).toBe(true);
  184 |     const p = await read(page, (d) => d.player!);
  185 |     expect(Math.hypot(p.x, p.z - 13.2)).toBeLessThan(4);
  186 |     // And the controls are mine again.
  187 |     await page.keyboard.down('KeyS');
  188 |     await expect.poll(() => read(page, (d) => d.player!.z), { timeout: 3000 }).toBeGreaterThan(p.z + 0.8);
  189 |     await page.keyboard.up('KeyS');
  190 |   });
  191 | 
  192 |   test('three players bring down the champion', async ({ baseURL }) => {
  193 |     await stage(page, 0, -4, { level: 9 });
  194 |     const bots: Bot[] = [];
  195 |     const stops: (() => void)[] = [];
  196 |     try {
  197 |       const champion = await read(page, (d) => d.entities.find((e) => e.def === 'champion')!.id);
  198 |       for (const [name, classId, x] of [['Isolde', 'mage', -2.5], ['Tess', 'ranger', 2.5]] as const) {
  199 |         const bot = await createBot({ url: wsUrl(baseURL), name, classId });
  200 |         bots.push(bot);
  201 |         bot.send({ t: 'dev', cmd: { k: 'level', level: 9 } });
  202 |         bot.send({ t: 'dev', cmd: { k: 'teleport', x, z: 4 } });
  203 |       }
  204 |       const t = await mark(page);
  205 |       // I tank: stay on it, use everything, and step out of what glows.
  206 |       await page.evaluate((id) => {
  207 |         const d = window.__GAME_DEBUG__!;
  208 |         d.setTarget(id);
  209 |         const w = window as unknown as { tank: number };
  210 |         w.tank = window.setInterval(() => {
  211 |           const e = d.entities.find((x) => x.id === id);
  212 |           if (d.frozen || !e || e.state === 'dead' || !d.player || d.player.state === 'dead') { d.setMove(0, 0); return; }
  213 |           d.setTarget(id);
  214 |           d.look(Math.atan2(e.x - d.player.x, e.z - d.player.z));
  215 |           const l = e.distance;
  216 |           d.setMove(l > 3 ? (e.x - d.player.x) / l : 0, l > 3 ? (e.z - d.player.z) / l : 0);
  217 |           if (d.gcdRemaining > 250) return;
  218 |           if (e.target !== d.player.id && !d.cooldowns.taunt) d.castAbility('taunt');
  219 |           if (e.cast?.interruptible) d.castAbility('shield_bash');
  220 |           d.castAbility(!d.cooldowns.savage_strike ? 'savage_strike' : !d.cooldowns.shield_slam ? 'shield_slam' : 'cleave');
  221 |         }, 80);
  222 |       }, champion);
  223 |       await page.waitForTimeout(1200);
  224 |       const join = () => bots.forEach((b, i) => stops.push(partner(b, i === 0 ? 'mage' : 'ranger', () => champion)));
  225 |       join();
  226 | 
  227 |       const self = await me();
  228 |       await waitEvent(page, t, 'a champion telegraph', (e) => e.e === 'tele' && String(e.abil).startsWith('e_'), 40_000);
  229 |       // The picture holds this page still, for half a minute without a graphics card: nobody dies of that, on either side.
  230 |       const rest = async (on: boolean) => {
  231 |         if (on) for (const stop of stops.splice(0)) { stop(); }
  232 |         await page.evaluate((v) => window.__GAME_DEBUG__!.dev({ k: 'god', on: v }), on);
  233 |         for (const b of bots) { b.stop(); b.send({ t: 'dev', cmd: { k: 'god', on } }); }
  234 |         if (!on) join();
  235 |       };
  236 |       await rest(true);
  237 |       await photograph(page, 'm2-champion', 'dmg', async () => {}, 'savage_strike');
  238 |       await rest(false);
  239 |       await waitEvent(page, t, "the champion's death", (e) => e.e === 'death' && e.id === champion, 90_000);
  240 |       const all = await since(page, t);
  241 |       const hitters = new Set(all.filter((x) => x.ev.e === 'dmg' && x.ev.dst === champion).map((x) => x.ev.src));
  242 |       expect(hitters.has(self)).toBe(true);
  243 |       for (const b of bots) expect(b.events.some((e) => e.e === 'dmg' && e.src === b.id && e.dst === champion)).toBe(true);
  244 |       // At half health it calls for help.
  245 |       expect(bots[0]!.events.some((e) => e.e === 'fire' && e.abil === 'e_call_cinders')).toBe(true);
  246 |       const refused = (await read(page, (d) => d.refusals.filter((r) => r.rolledBack).map((r) => ({ at: r.at, abil: r.rolledBack, why: r.reason })))).filter((r) => r.at >= t);
  247 |       const casts = all.filter((x) => x.ev.e === 'local:cast').length;
  248 |       console.log(`    champion down; I cast ${casts}, rolled back: ${refused.map((r) => `${r.abil}:${r.why}`).join(', ') || 'none'}`);
  249 |       // A target dying under the blow is nobody's fault.
```