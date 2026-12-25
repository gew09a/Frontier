# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: m4-journey.spec.ts >> M4 a new player in the living world >> takes a quest from the elder, fights for it and hands it in; the town grows
- Location: tests/e2e/m4-journey.spec.ts:126:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator:  locator('.offers__name')
Expected: visible
Received: hidden
Timeout:  30000ms

Call log:
  - Expect "toBeVisible" locator('.offers__name') with timeout 30000ms
  - waiting for locator('.offers__name')
    61 × locator resolved to <div class="offers__name">Raiders near Dawnhold</div>
       - unexpected value "hidden"

```

```yaml
- text: Cinder Cultist Cinder Cultist Elder Maren Carter Odile Waystone to the Proving Field N NE E SE S SW W NW N NE E SE S SW W NW N NE E SE S SW W NW Dawnhold Village
- button "Map": "N"
- log: "Dawnhold: player, Town Dawnhold: player, Village"
- button "Enter Chat"
- text: Juno 246 246 0 Rage 5
- toolbar "Action bar":
  - button "Auto-attack": T
  - button "Savage Strike": "1"
  - button "Cleave": "2"
  - button "Shield Bash": "3"
  - button "Shield Slam": "4"
  - button "Taunt": "5"
  - button "Defensive Stance": "6"
  - button "No healing draught": "7"
  - button "Nothing to eat": "8"
  - button "Place 9, empty": "9"
  - button "Place 10, empty": "0"
  - button "Place 11, empty": "-"
  - button "Place 12, empty": =
- text: F Talk to Elder Maren 14 ms 50 fps
- button "Map": M
- button "Quests": L
- button "Character": C
- button "Bag": B
- button "Abilities": P
- button "Talents": N 1
- button "Settings": Esc
```

# Test source

```ts
  32  |       const dx = e.x - p.x, dz = e.z - p.z;
  33  |       if (d.target?.id !== e.id) d.setTarget(e.id);
  34  |       d.look(Math.atan2(dx, dz));
  35  |       if (e.distance > 2.4) d.setMove(dx / e.distance, dz / e.distance); else d.setMove(0, 0);
  36  |       if (!p.auto) window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyT', bubbles: true }));
  37  |       for (const a of ['savage_strike', 'shield_slam', 'cleave']) if (!d.cooldowns[a] && d.gcdRemaining === 0) d.castAbility(a);
  38  |       return null;
  39  |     }, { x: TOWN.x, z: TOWN.z, influence: TOWN.influence });
  40  |     if (far) await travel(page, far.x, far.z);
  41  |     await page.waitForTimeout(120);
  42  |   }
  43  |   await page.evaluate(() => window.__GAME_DEBUG__!.setMove(0, 0));
  44  | }
  45  | 
  46  | /** Whoever falls together with the last raider, or while the photographer is at work, has done it all the same and gets up first. */
  47  | const onMyFeet = () => expect(async () => {
  48  |   await page.evaluate(() => { const d = window.__GAME_DEBUG__!; if (d.player!.state === 'dead') d.respawn(); });
  49  |   expect(await read(page, (d) => d.player!.state)).not.toBe('dead');
  50  | }).toPass({ timeout: 20_000, intervals: [500] });
  51  | 
  52  | test.describe.serial('M4 a new player in the living world', () => {
  53  |   test('wakes up in Dawnhold and finds it on the map', { tag: '@smoke' }, async () => {
  54  |     await newPlayer(page, 'juno.e2e', 'Juno', 'Warrior');
  55  |     const d = await read(page, (g) => ({ zone: g.zone, node: g.node, nodes: Object.keys(g.world!.nodes).length, p: g.player!, folk: g.entities.filter((e) => e.kind === 'npc').map((e) => e.def) }));
  56  |     expect(d.zone).toBe('frontier');
  57  |     expect(d.nodes).toBe(9);
  58  |     expect(d.node).toMatchObject({ id: 'dawnhold', name: 'Dawnhold', owner: 'player', tier: 1 });
  59  |     expect(d.p.node).toBe('dawnhold');
  60  |     expect(Math.hypot(d.p.x - TOWN.x, d.p.z - TOWN.z)).toBeLessThan(10);
  61  |     expect(d.folk).toContain('elder');
  62  |     await page.waitForTimeout(1500);
  63  |     await snap(page, 'm4-arrival');
  64  |     await page.keyboard.press('KeyM');
  65  |     await expect(page.locator('.win--map .map')).toBeVisible();
  66  |     await page.waitForTimeout(500);
  67  |     await snap(page, 'm4-map');
  68  |     await page.keyboard.press('KeyM');
  69  |     await expect(page.locator('.win--map .map')).toBeHidden();
  70  |   });
  71  | 
  72  |   test('walks out through a town gate without catching on it', async () => {
  73  |     await setNode(page, 'dawnhold', { tier: 2 });
  74  |     const gates = nodeLayout('dawnhold', { owner: 'player', tier: 2, stronghold: 0, ruined: false }).filter((s) => s.kind === 'palisade_gate');
  75  |     expect(gates.length).toBe(roadExits.dawnhold.length);
  76  |     const slowest: string[] = [];
  77  |     for (const g of gates) for (const aside of [0, 1.4, -2.3]) {
  78  |       const a = Math.atan2(g.x - TOWN.x, g.z - TOWN.z);
  79  |       const line = (d: number, s: number) => ({ x: g.x + Math.sin(a) * d + Math.cos(a) * s, z: g.z + Math.cos(a) * d - Math.sin(a) * s });
  80  |       if (aside === 0 && g === gates[0]) {
  81  |         const inside = line(-11, 0);
  82  |         await photographFrom(page, { from: inside, at: g, pitch: 0.18 }, 'm4-gate');
  83  |       }
  84  |       const from = line(-6, aside);
  85  |       await travel(page, from.x, from.z);
  86  |       // On foot, with the key a player would hold, and a little off centre like a player would be.
  87  |       const start = await read(page, (d) => ({ x: d.player!.x, z: d.player!.z }));
  88  |       await page.evaluate((yaw) => window.__GAME_DEBUG__!.look(yaw, 0.35), a);
  89  |       const run = page.evaluate(async () => {
  90  |         const d = window.__GAME_DEBUG__!, out: { t: number; x: number; z: number }[] = [];
  91  |         const first = d.net.commands, t0 = performance.now();
  92  |         await new Promise<void>((done) => {
  93  |           // Time in simulated steps, not on the wall: a browser that drops frames on a busy machine also
  94  |           // drops the walking that belongs to them, and that is not the gate's fault.
  95  |           const tick = () => {
  96  |             const t = ((d.net.commands - first) * 1000) / 60;
  97  |             out.push({ t, x: d.player!.x, z: d.player!.z });
  98  |             if (t < 2600 && performance.now() - t0 < 20_000) requestAnimationFrame(tick); else done();
  99  |           };
  100 |           requestAnimationFrame(tick);
  101 |         });
  102 |         return out;
  103 |       });
  104 |       await page.keyboard.down('KeyW');
  105 |       const path = await run;
  106 |       await page.keyboard.up('KeyW');
  107 |       const along = (p: { x: number; z: number }) => (p.x - start.x) * Math.sin(a) + (p.z - start.z) * Math.cos(a);
  108 |       const end = along(path.at(-1)!);
  109 |       // Speed over half-second windows once up to speed: catching on a post would show as a dent.
  110 |       let slow = Infinity;
  111 |       const moving = path.findIndex((p) => along(p) > 0.5);
  112 |       for (let i = moving, j = i; i < path.length; i++) {
  113 |         while (j < path.length && path[j]!.t - path[i]!.t < 500) j++;
  114 |         if (j >= path.length) break;
  115 |         slow = Math.min(slow, (along(path[j]!) - along(path[i]!)) / ((path[j]!.t - path[i]!.t) / 1000));
  116 |       }
  117 |       slowest.push(slow.toFixed(1));
  118 |       expect(end, `through the gate, ${aside} m off centre`).toBeGreaterThan(11);
  119 |       expect(slow, `${aside} m off centre: slowest half second`).toBeGreaterThan(PLAYER_SPEED * (Math.abs(aside) > 2 ? 0.4 : 0.8));
  120 |     }
  121 |     console.log(`gate run: slowest half seconds ${slowest.join(', ')} m/s`);
  122 |     expect((await read(page, (d) => d.net.reconError)).max).toBeLessThan(0.05);
  123 |     await setNode(page, 'dawnhold', { tier: 1 });
  124 |   });
  125 | 
  126 |   test('takes a quest from the elder, fights for it and hands it in; the town grows', async () => {
  127 |     await dev(page, { k: 'level', level: 5 });
  128 |     await travel(page, nodePoints('dawnhold').respawn.x, nodePoints('dawnhold').respawn.z);
  129 |     await approach(page, 'elder');
  130 |     await expect(page.locator('.prompt')).toContainText('Elder Maren');
  131 |     await page.keyboard.press('KeyF');
> 132 |     await expect(page.locator('.offers__name')).toBeVisible();
      |                                                 ^ Error: expect(locator).toBeVisible() failed
  133 |     await page.locator('.offer', { hasText: 'Raiders near Dawnhold' }).click();
  134 |     await page.waitForTimeout(400);
  135 |     await snap(page, 'm4-quest-dialog');
  136 |     await page.keyboard.press('Enter');
  137 |     await expect.poll(() => read(page, (d) => d.quests.log.map((q) => q.def.id))).toContain('cull:dawnhold');
  138 |     await closeWindows(page);
  139 | 
  140 |     const cull = () => read(page, (d) => d.quests.log.find((q) => q.def.id === 'cull:dawnhold')?.status);
  141 |     await fightUntil(async () => (await cull()) === 'ready');
  142 |     await snap(page, 'm4-quest-ready');
  143 | 
  144 |     await onMyFeet();
  145 |     const back = nodePoints('dawnhold').respawn;
  146 |     await travel(page, back.x, back.z);
  147 |     // Nobody hands in a quest in the middle of a fight.
  148 |     await expect.poll(() => read(page, (d) => d.player!.combat), { timeout: 30_000 }).toBe(false);
  149 |     const before = await node(page, 'dawnhold'), xp = await read(page, (d) => d.player!.xp);
  150 |     const t = await mark(page);
  151 |     await approach(page, 'elder');
  152 |     await page.keyboard.press('KeyF');
  153 |     await expect(page.locator('.offers__name')).toContainText('Raiders near Dawnhold');
  154 |     await page.keyboard.press('Enter');
  155 |     await waitEvent(page, t, 'quest experience', (e) => e.e === 'xp' && e.reason === 'quest');
  156 |     await expect.poll(async () => (await node(page, 'dawnhold')).xp).toBeGreaterThanOrEqual(before.xp + 55);
  157 |     await expect.poll(() => read(page, (d) => d.player!.xp)).not.toBe(xp);
  158 |     expect(await cull()).toBeUndefined();
  159 |     await closeWindows(page);
  160 |   });
  161 | 
  162 |   test('carries a crate to the next town', async () => {
  163 |     const home = nodePoints('dawnhold').respawn;
  164 |     await travel(page, home.x, home.z);
  165 |     await approach(page, 'elder');
  166 |     await page.keyboard.press('KeyF');
  167 |     await page.locator('.offer', { hasText: 'Supplies for Millbrook' }).click();
  168 |     await page.keyboard.press('Enter');
  169 |     await expect.poll(() => read(page, (d) => d.quests.log.map((q) => q.def.id))).toContain('supply:dawnhold');
  170 |     await closeWindows(page);
  171 | 
  172 |     await approach(page, 'supply_crate');
  173 |     const pressed = await page.evaluate(() => {
  174 |       window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyF', bubbles: true, cancelable: true }));
  175 |       return window.__GAME_DEBUG__!.cast?.abil ?? null;
  176 |     });
  177 |     // The bar is there before the server could possibly have answered.
  178 |     expect(pressed).toBe('use_crate');
  179 |     await page.waitForTimeout(200);
  180 |     await snap(page, 'm4-crate-lift');
  181 |     await expect.poll(() => read(page, (d) => d.quests.carrying)).toBe('supply:dawnhold');
  182 |     await page.waitForTimeout(500);
  183 |     await snap(page, 'm4-crate-carry');
  184 | 
  185 |     // Slower with a crate, and still without a single correction.
  186 |     await page.evaluate(() => window.__GAME_DEBUG__!.resetNetStats());
  187 |     const from = await read(page, (d) => ({ x: d.player!.x, z: d.player!.z }));
  188 |     await walkTo(page, from.x + 1, from.z + 9, 0.6);
  189 |     expect((await read(page, (d) => d.net.reconError)).max).toBeLessThan(0.03);
  190 | 
  191 |     const mill = nodePoints('millbrook'), before = await node(page, 'millbrook');
  192 |     await travel(page, mill.respawn.x, mill.respawn.z);
  193 |     expect(await read(page, (d) => d.quests.carrying)).toBe('supply:dawnhold');
  194 |     await approach(page, 'storehouse_chest');
  195 |     await expect(page.locator('.prompt')).toBeVisible();
  196 |     const t = await mark(page);
  197 |     await page.keyboard.press('KeyF');
  198 |     await waitEvent(page, t, 'quest experience', (e) => e.e === 'xp' && e.reason === 'quest');
  199 |     await expect.poll(async () => (await node(page, 'millbrook')).xp).toBeGreaterThan(before.xp);
  200 |     expect(await read(page, (d) => d.quests.carrying)).toBeNull();
  201 |   });
  202 | 
  203 |   test('takes the waystone to the Proving Field and back', async () => {
  204 |     const home = nodePoints('dawnhold').respawn;
  205 |     await travel(page, home.x, home.z);
  206 |     await expect.poll(() => read(page, (d) => d.player!.combat), { timeout: 30_000 }).toBe(false);
  207 |     await approach(page, 'waystone', 'Proving Field');
  208 |     await page.keyboard.press('KeyF');
  209 |     await expect.poll(() => read(page, (d) => d.zone)).toBe('sandbox');
  210 |     expect(await read(page, (d) => d.world)).toBeNull();
  211 |     await expect.poll(() => read(page, (d) => d.entities.some((e) => e.def === 'waystone' && e.hasView))).toBe(true);
  212 |     await page.waitForTimeout(500);
  213 |     await snap(page, 'm4-waystone-sandbox');
  214 |     await approach(page, 'waystone', 'Dawnhold');
  215 |     await page.keyboard.press('KeyF');
  216 |     await inFrontier(page);
  217 |     await expect.poll(() => read(page, (d) => d.node?.id)).toBe('dawnhold');
  218 |   });
  219 | 
  220 |   test('sees Millbrook held down by a bigger neighbour, and released when it falls', async () => {
  221 |     await setNode(page, 'dawnhold', { tier: 4 });
  222 |     await setNode(page, 'millbrook', { tier: 2 });
  223 |     const held = await node(page, 'millbrook');
  224 |     expect(held).toMatchObject({ cap: 2, capBy: 'dawnhold' });
  225 |     expect(held.rate).toBeLessThan(1);
  226 |     await dev(page, { k: 'addNodeXp', node: 'millbrook', amount: 50_000 });
  227 |     await expect.poll(async () => (await node(page, 'millbrook')).xp).toBe(TIER_XP[2]);
  228 |     expect((await node(page, 'millbrook')).tier).toBe(2);
  229 |     await page.keyboard.press('KeyM');
  230 |     await expect(page.locator('.win--map .map')).toBeVisible();
  231 |     await page.locator('[data-node=millbrook]').click();
  232 |     await page.waitForTimeout(400);
```