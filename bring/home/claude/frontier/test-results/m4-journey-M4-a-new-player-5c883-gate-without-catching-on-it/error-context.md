# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: m4-journey.spec.ts >> M4 a new player in the living world >> walks out through a town gate without catching on it
- Location: tests/e2e/m4-journey.spec.ts:72:3

# Error details

```
Error: through the gate, -2.3 m off centre

expect(received).toBeGreaterThan(expected)

Expected: > 11
Received:   10.997883730525361
```

# Test source

```ts
  18  | const TOWN = NODES.dawnhold;
  19  | 
  20  | /** Fight like a player until `done`: walk up, face it, press what is ready. Distance is covered by teleport. */
  21  | async function fightUntil(done: () => Promise<boolean>, timeout = 150_000): Promise<void> {
  22  |   const end = Date.now() + timeout;
  23  |   while (!(await done())) {
  24  |     if (Date.now() > end) throw new Error(`gave up fighting: ${JSON.stringify(await read(page, (d) => ({ quests: d.quests, player: d.player, near: d.entities.slice(1, 5) })))}`);
  25  |     const far = await page.evaluate(({ x, z, influence }) => {
  26  |       const d = window.__GAME_DEBUG__!, p = d.player!;
  27  |       if (p.state === 'dead') { d.respawn(); return null; }
  28  |       const foes = d.entities.filter((e) => e.hostile && e.state !== 'dead' && e.state !== 'evade' && Math.hypot(e.x - x, e.z - z) < influence - 2);
  29  |       const e = foes.find((f) => f.target === p.id) ?? foes[0];
  30  |       if (!e) return { x, z: z + 40 };
  31  |       if (e.distance > 14) return { x: e.x + (p.x - e.x) * (7 / e.distance), z: e.z + (p.z - e.z) * (7 / e.distance) };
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
> 118 |       expect(end, `through the gate, ${aside} m off centre`).toBeGreaterThan(11);
      |                                                              ^ Error: through the gate, -2.3 m off centre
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
  130 |     // Whoever is after me closes every conversation, and the cultists at the gate notice more than they used to.
  131 |     await expect.poll(() => read(page, (d) => d.player!.combat), { timeout: 30_000 }).toBe(false);
  132 |     await expect(page.locator('.prompt')).toContainText('Elder Maren');
  133 |     await page.keyboard.press('KeyF');
  134 |     await expect(page.locator('.offers__name')).toBeVisible();
  135 |     await page.locator('.offer', { hasText: 'Raiders near Dawnhold' }).click();
  136 |     await page.waitForTimeout(400);
  137 |     await snap(page, 'm4-quest-dialog');
  138 |     await page.keyboard.press('Enter');
  139 |     await expect.poll(() => read(page, (d) => d.quests.log.map((q) => q.def.id))).toContain('cull:dawnhold');
  140 |     await closeWindows(page);
  141 | 
  142 |     const cull = () => read(page, (d) => d.quests.log.find((q) => q.def.id === 'cull:dawnhold')?.status);
  143 |     await fightUntil(async () => (await cull()) === 'ready');
  144 |     await snap(page, 'm4-quest-ready');
  145 | 
  146 |     await onMyFeet();
  147 |     const back = nodePoints('dawnhold').respawn;
  148 |     await travel(page, back.x, back.z);
  149 |     // Nobody hands in a quest in the middle of a fight.
  150 |     await expect.poll(() => read(page, (d) => d.player!.combat), { timeout: 30_000 }).toBe(false);
  151 |     const before = await node(page, 'dawnhold'), xp = await read(page, (d) => d.player!.xp);
  152 |     const t = await mark(page);
  153 |     await approach(page, 'elder');
  154 |     await page.keyboard.press('KeyF');
  155 |     await expect(page.locator('.offers__name')).toContainText('Raiders near Dawnhold');
  156 |     await page.keyboard.press('Enter');
  157 |     await waitEvent(page, t, 'quest experience', (e) => e.e === 'xp' && e.reason === 'quest');
  158 |     await expect.poll(async () => (await node(page, 'dawnhold')).xp).toBeGreaterThanOrEqual(before.xp + 55);
  159 |     await expect.poll(() => read(page, (d) => d.player!.xp)).not.toBe(xp);
  160 |     expect(await cull()).toBeUndefined();
  161 |     await closeWindows(page);
  162 |   });
  163 | 
  164 |   test('carries a crate to the next town', async () => {
  165 |     const home = nodePoints('dawnhold').respawn;
  166 |     await travel(page, home.x, home.z);
  167 |     await approach(page, 'elder');
  168 |     await page.keyboard.press('KeyF');
  169 |     await page.locator('.offer', { hasText: 'Supplies for Millbrook' }).click();
  170 |     await page.keyboard.press('Enter');
  171 |     await expect.poll(() => read(page, (d) => d.quests.log.map((q) => q.def.id))).toContain('supply:dawnhold');
  172 |     await closeWindows(page);
  173 | 
  174 |     await approach(page, 'supply_crate');
  175 |     const pressed = await page.evaluate(() => {
  176 |       window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyF', bubbles: true, cancelable: true }));
  177 |       return window.__GAME_DEBUG__!.cast?.abil ?? null;
  178 |     });
  179 |     // The bar is there before the server could possibly have answered.
  180 |     expect(pressed).toBe('use_crate');
  181 |     await page.waitForTimeout(200);
  182 |     await snap(page, 'm4-crate-lift');
  183 |     await expect.poll(() => read(page, (d) => d.quests.carrying)).toBe('supply:dawnhold');
  184 |     await page.waitForTimeout(500);
  185 |     await snap(page, 'm4-crate-carry');
  186 | 
  187 |     // Slower with a crate, and still without a single correction.
  188 |     await page.evaluate(() => window.__GAME_DEBUG__!.resetNetStats());
  189 |     const from = await read(page, (d) => ({ x: d.player!.x, z: d.player!.z }));
  190 |     await walkTo(page, from.x + 1, from.z + 9, 0.6);
  191 |     expect((await read(page, (d) => d.net.reconError)).max).toBeLessThan(0.03);
  192 | 
  193 |     const mill = nodePoints('millbrook'), before = await node(page, 'millbrook');
  194 |     await travel(page, mill.respawn.x, mill.respawn.z);
  195 |     expect(await read(page, (d) => d.quests.carrying)).toBe('supply:dawnhold');
  196 |     await approach(page, 'storehouse_chest');
  197 |     await expect(page.locator('.prompt')).toBeVisible();
  198 |     const t = await mark(page);
  199 |     await page.keyboard.press('KeyF');
  200 |     await waitEvent(page, t, 'quest experience', (e) => e.e === 'xp' && e.reason === 'quest');
  201 |     await expect.poll(async () => (await node(page, 'millbrook')).xp).toBeGreaterThan(before.xp);
  202 |     expect(await read(page, (d) => d.quests.carrying)).toBeNull();
  203 |   });
  204 | 
  205 |   test('takes the waystone to the Proving Field and back', async () => {
  206 |     const home = nodePoints('dawnhold').respawn;
  207 |     await travel(page, home.x, home.z);
  208 |     await expect.poll(() => read(page, (d) => d.player!.combat), { timeout: 30_000 }).toBe(false);
  209 |     await approach(page, 'waystone', 'Proving Field');
  210 |     await page.keyboard.press('KeyF');
  211 |     await expect.poll(() => read(page, (d) => d.zone)).toBe('sandbox');
  212 |     expect(await read(page, (d) => d.world)).toBeNull();
  213 |     await expect.poll(() => read(page, (d) => d.entities.some((e) => e.def === 'waystone' && e.hasView))).toBe(true);
  214 |     await page.waitForTimeout(500);
  215 |     await snap(page, 'm4-waystone-sandbox');
  216 |     await approach(page, 'waystone', 'Dawnhold');
  217 |     await page.keyboard.press('KeyF');
  218 |     await inFrontier(page);
```