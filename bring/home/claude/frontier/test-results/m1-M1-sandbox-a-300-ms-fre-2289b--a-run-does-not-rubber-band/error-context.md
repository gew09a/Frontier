# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: m1.spec.ts >> M1 sandbox >> a 300 ms freeze in the middle of a run does not rubber-band
- Location: tests/e2e/m1.spec.ts:147:5

# Error details

```
Error: expect(received).toBeLessThan(expected)

Expected: < 0.05
Received:   0.10999618635996987
```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - generic:
    - generic:
      - generic:
        - generic:
          - generic: Ashfang Skirmisher
          - generic:
            - generic: Ashfang Skirmisher
            - generic: "1"
          - generic: Ashfang Skirmisher
          - generic: Cinder Cultist
          - generic: Cinder Cultist
          - generic: Slagback Brute
          - generic: Vargoth
        - generic:
          - generic: − 8
          - generic: − 9
      - generic:
        - generic:
          - log
          - button "Enter Chat" [ref=e3] [cursor=pointer]:
            - generic [ref=e4]: Enter
            - text: Chat
        - generic:
          - generic:
            - generic: Tester E
            - generic:
              - generic: "95"
              - generic: "112"
            - generic:
              - generic: "100"
              - generic: Focus
          - generic:
            - generic: "1"
            - generic "In combat"
        - generic:
          - toolbar "Action bar":
            - button "Auto-attack" [ref=e5] [cursor=pointer]:
              - generic [ref=e10]: T
            - button "Quick Shot" [ref=e11] [cursor=pointer]:
              - generic [ref=e16]: "1"
            - button "Aimed Shot" [ref=e17] [cursor=pointer]:
              - generic [ref=e22]: "2"
            - button "Poison Arrow" [ref=e23] [cursor=pointer]:
              - generic [ref=e28]: "3"
            - button "Place 4, empty" [ref=e29] [cursor=pointer]:
              - generic [ref=e34]: "4"
            - button "Disengage" [ref=e35] [cursor=pointer]:
              - generic [ref=e40]: "5"
            - button "Place 6, empty" [ref=e41] [cursor=pointer]:
              - generic [ref=e46]: "6"
            - button "No healing draught" [ref=e47] [cursor=pointer]:
              - generic [ref=e52]: "7"
            - button "Nothing to eat" [ref=e53] [cursor=pointer]:
              - generic [ref=e58]: "8"
            - button "Place 9, empty" [ref=e59] [cursor=pointer]:
              - generic [ref=e64]: "9"
            - button "Place 10, empty" [ref=e65] [cursor=pointer]:
              - generic [ref=e70]: "0"
            - button "Place 11, empty" [ref=e71] [cursor=pointer]:
              - generic [ref=e76]: "-"
            - button "Place 12, empty" [ref=e77] [cursor=pointer]:
              - generic [ref=e82]: =
        - generic:
          - generic: 58 ms
          - generic: 31 fps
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
          - button "Settings" [ref=e102] [cursor=pointer]:
            - generic [ref=e104]: Esc
```

# Test source

```ts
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
  121 |     const running = await look();
  122 |     const aside = await drag('left');
  123 |     expect(Math.abs(aside.cam - running.cam)).toBeGreaterThan(0.2);
  124 |     expect(Math.abs(Math.atan2(Math.sin(aside.body - running.body), Math.cos(aside.body - running.body)))).toBeLessThan(0.02);
  125 |     // Let go, and the camera comes back behind.
  126 |     await expect.poll(async () => { const l = await look(); return Math.abs(Math.atan2(Math.sin(l.cam - l.body), Math.cos(l.cam - l.body))); }).toBeLessThan(0.05);
  127 |     await page.keyboard.up('KeyW');
  128 |     // Without Shift the same key walks, like A.
  129 |     const at = await read(page, (d) => ({ x: d.player!.x, z: d.player!.z }));
  130 |     await page.keyboard.down('ArrowUp');
  131 |     await page.waitForTimeout(600);
  132 |     await page.keyboard.up('ArrowUp');
  133 |     const now = await read(page, (d) => ({ x: d.player!.x, z: d.player!.z }));
  134 |     expect(Math.hypot(now.x - at.x, now.z - at.z)).toBeGreaterThan(1);
  135 |   });
  136 | 
  137 |   test('losing focus releases every key', async ({ page }) => {
  138 |     await join(page);
  139 |     await page.keyboard.down('KeyW');
  140 |     await page.waitForTimeout(300);
  141 |     await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  142 |     await settle(page);
  143 |     await page.keyboard.up('KeyW');
  144 |   });
  145 | 
  146 |   for (const ms of [300, 700, 1300]) {
  147 |     test(`a ${ms} ms freeze in the middle of a run does not rubber-band`, async ({ page }) => {
  148 |       await join(page);
  149 |       await page.evaluate(() => {
  150 |         let a = 0;
  151 |         setInterval(() => { a += 0.35; window.__GAME_DEBUG__!.setMove(Math.sin(a), Math.cos(a)); }, 100);
  152 |       });
  153 |       await page.waitForTimeout(800);
  154 |       await page.evaluate((freeze) => {
  155 |         window.__GAME_DEBUG__!.resetNetStats();
  156 |         const t = performance.now();
  157 |         while (performance.now() - t < freeze) { /* hold the main thread */ }
  158 |       }, ms);
  159 |       await page.waitForTimeout(2500);
  160 |       const net = await read(page, (d) => d.net);
  161 |       console.log(`    freeze ${ms} ms: recon max ${(net.reconError.max * 100).toFixed(2)} cm, corrections ${net.corrections}`);
> 162 |       expect(net.reconError.max).toBeLessThan(0.05);
      |                                  ^ Error: expect(received).toBeLessThan(expected)
  163 |     });
  164 |   }
  165 | 
  166 |   test('Space jumps and lands', async ({ page }) => {
  167 |     await join(page);
  168 |     await page.keyboard.press('Space');
  169 |     await expect.poll(() => read(page, (d) => d.events.map((e) => e.ev.e).filter((e) => e === 'local:jump' || e === 'local:land'))).toEqual(['local:jump', 'local:land']);
  170 |     await settle(page);
  171 |     expect((await read(page, (d) => d.net.reconError)).max).toBeLessThan(0.05);
  172 |   });
  173 | 
  174 |   test('enemies roam and never step backwards', async ({ page }) => {
  175 |     await join(page);
  176 |     const paths = await recordPaths(page, 'enemy', 14_000);
  177 |     const report = analysePaths(paths);
  178 |     console.log('    roaming:', JSON.stringify(report));
  179 |     expect(report.moved).toBeGreaterThanOrEqual(3);
  180 |     expect(report.reversals).toBe(0);
  181 |     expect(report.tooFast).toBe(0);
  182 | 
  183 |     // Would we have noticed? A walker with one 15 cm snap-back and one 1 m skip.
  184 |     const along = [0, 0.1, 0.2, 0.05, 0.3, 1.3].map((x, i) => ({ t: i * 33, x, z: 0, delay: 0 }));
  185 |     const marked = analysePaths([{ def: 'skirmisher', p: along }]);
  186 |     expect(marked.reversals).toBe(1);
  187 |     expect(marked.tooFast).toBe(1);
  188 |   });
  189 | 
  190 |   test('another player at full sprint is drawn smoothly, and leaves cleanly', async ({ page, baseURL }) => {
  191 |     await join(page);
  192 |     const bot = await createBot({ url: `${baseURL!.replace('http', 'ws')}/ws`, name: 'Sprinter', classId: 'warrior' });
  193 |     try {
  194 |       await expect.poll(() => read(page, (d) => d.entities.some((e) => e.name === 'Sprinter' && e.hasView))).toBe(true);
  195 |       let a = 0;
  196 |       const TURN = 0.12;
  197 |       const steer = setInterval(() => { a += TURN; bot.input.mx = Math.sin(a); bot.input.mz = Math.cos(a); bot.input.yaw = a; }, 50);
  198 |       await page.waitForTimeout(800);
  199 |       const paths = await recordPaths(page, 'player', 6000);
  200 |       clearInterval(steer);
  201 |       const report = analysePaths(paths);
  202 |       const { p } = paths[0]!;
  203 |       let metres = 0;
  204 |       for (let i = 1; i < p.length; i++) {
  205 |         // They run in a circle, and few pictures a second cut its corners.
  206 |         const half = (TURN * (p[i]!.t - p[i - 1]!.t)) / 50 / 2;
  207 |         metres += Math.hypot(p[i]!.x - p[i - 1]!.x, p[i]!.z - p[i - 1]!.z) * (half < 1 ? half / Math.sin(half) : 1);
  208 |       }
  209 |       // Against the clock they are drawn by: how far that one is behind changes with the line and the machine.
  210 |       const first = p[0]!, last = p[p.length - 1]!;
  211 |       const speed = (metres * 1000) / (last.t - last.delay - (first.t - first.delay));
  212 |       console.log(`    remote sprint: ${JSON.stringify(report)}, drawn at ${speed.toFixed(2)} m/s`);
  213 |       expect(report).toMatchObject({ moved: 1, reversals: 0, tooFast: 0 });
  214 |       expect(speed).toBeGreaterThan(PLAYER_SPEED * 0.92);
  215 |       expect(speed).toBeLessThan(PLAYER_SPEED * 1.08);
  216 |     } finally { await bot.close(); }
  217 |     await expect.poll(() => read(page, (d) => d.entities.some((e) => e.name === 'Sprinter'))).toBe(false);
  218 |   });
  219 | 
  220 |   test('Tab, click and Escape control the target', async ({ page }) => {
  221 |     await join(page);
  222 |     await page.keyboard.press('Tab');
  223 |     await expect.poll(() => read(page, (d) => d.target?.hostile ?? false)).toBe(true);
  224 |     const first = await read(page, (d) => d.target!.id);
  225 |     await page.keyboard.press('Tab');
  226 |     await expect.poll(() => read(page, (d) => d.target!.id)).not.toBe(first);
  227 |     await page.keyboard.press('Shift+Tab');
  228 |     await expect.poll(() => read(page, (d) => d.target!.id)).toBe(first);
  229 |     await page.keyboard.press('Escape');
  230 |     await expect.poll(() => read(page, (d) => d.target)).toBeNull();
  231 | 
  232 |     // The champion hardly wanders, so it is still there when the click arrives.
  233 |     const id = await read(page, (d) => d.entities.find((e) => e.def === 'champion')!.id);
  234 |     const at = (await page.evaluate((i) => window.__GAME_DEBUG__!.screenPos(i), id))!;
  235 |     await page.mouse.click(at.x, at.y);
  236 |     await expect.poll(() => read(page, (d) => d.target?.id ?? null)).toBe(id);
  237 |     await page.keyboard.press('F1');
  238 |     await expect.poll(() => read(page, (d) => d.target?.id === d.player!.id)).toBe(true);
  239 |   });
  240 | 
  241 |   test('an ability answers inside the key event, not after the server', async ({ page }) => {
  242 |     await join(page, { classId: 'ranger' });
  243 |     const r = await page.evaluate(() => {
  244 |       const d = window.__GAME_DEBUG__!;
  245 |       window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Digit1', bubbles: true }));
  246 |       return { events: d.events.map((e) => e.ev.e), gcd: d.gcdRemaining };
  247 |     });
  248 |     expect(r.events).toContain('local:cast');
  249 |     expect(r.gcd).toBeGreaterThan(900);
  250 |   });
  251 | });
  252 | 
```