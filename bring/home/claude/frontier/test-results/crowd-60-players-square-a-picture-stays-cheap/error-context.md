# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: crowd.spec.ts >> 60 players, square: a picture stays cheap
- Location: tests/e2e/crowd.spec.ts:44:57

# Error details

```
Error: expect(received).toBeLessThan(expected)

Expected: < 9
Received:   10.84
```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - generic:
    - generic:
      - generic:
        - generic:
          - generic:
            - generic: Reeve Alda Marrin
            - generic: Reeve of Larkwell
          - generic:
            - generic: Pip
            - generic: Nobody's Apprentice
          - generic: Lovely weather for something else.
          - generic: I lay there. Does that count?
          - generic: Did you sleep?
      - generic:
        - generic:
          - generic:
            - generic:
              - generic:
                - generic: "N"
                - generic: NE
                - generic: E
                - generic: SE
                - generic: S
                - generic: SW
                - generic: W
                - generic: NW
                - generic: "N"
                - generic: NE
                - generic: E
                - generic: SE
                - generic: S
                - generic: SW
                - generic: W
                - generic: NW
                - generic: "N"
                - generic: NE
                - generic: E
                - generic: SE
                - generic: S
                - generic: SW
                - generic: W
                - generic: NW
            - generic: 7 m
          - generic:
            - generic:
              - generic:
                - generic:
                  - generic:
                    - generic: Larkwell
                    - generic: Safe ground
        - generic:
          - button "Map" [ref=e3] [cursor=pointer]:
            - generic [ref=e21]: "N"
          - generic:
            - generic:
              - button "A New Name in the Ledger See Reeve Alda Marrin 7 m":
                - generic:
                  - generic: A New Name in the Ledger
                  - generic: See Reeve Alda Marrin
                  - generic: 7 m
        - generic:
          - log:
            - generic: "Scene: Larkwell"
            - generic: God mode on.
          - button "Enter Chat" [ref=e23] [cursor=pointer]:
            - generic [ref=e24]: Enter
            - text: Chat
        - generic:
          - generic:
            - generic: Watcher
            - generic:
              - generic: "142"
              - generic: "142"
            - generic:
              - generic: "0"
              - generic: Rage
          - generic:
            - generic: "1"
            - generic "In combat"
        - generic:
          - toolbar "Action bar":
            - button "Auto-attack" [ref=e25] [cursor=pointer]:
              - generic [ref=e30]: T
            - button "Savage Strike" [ref=e31] [cursor=pointer]:
              - generic [ref=e36]: "1"
            - button "Cleave" [ref=e37] [cursor=pointer]:
              - generic [ref=e42]: "2"
            - button "Shield Bash" [ref=e43] [cursor=pointer]:
              - generic [ref=e48]: "3"
            - button "Shield Slam" [ref=e49] [cursor=pointer]:
              - generic [ref=e54]: "4"
            - button "Taunt" [ref=e55] [cursor=pointer]:
              - generic [ref=e60]: "5"
            - button "Place 6, empty" [ref=e61] [cursor=pointer]:
              - generic [ref=e66]: "6"
            - button "No healing draught" [ref=e67] [cursor=pointer]:
              - generic [ref=e72]: "7"
            - button "Nothing to eat" [ref=e73] [cursor=pointer]:
              - generic [ref=e78]: "8"
            - button "Place 9, empty" [ref=e79] [cursor=pointer]:
              - generic [ref=e84]: "9"
            - button "Place 10, empty" [ref=e85] [cursor=pointer]:
              - generic [ref=e90]: "0"
            - button "Place 11, empty" [ref=e91] [cursor=pointer]:
              - generic [ref=e96]: "-"
            - button "Place 12, empty" [ref=e97] [cursor=pointer]:
              - generic [ref=e102]: =
        - generic [ref=e103]: +20 experience
        - generic:
          - status:
            - button "No more hints" [ref=e107] [cursor=pointer]: ×
            - generic: Look around
            - generic:
              - text: Walk with
              - generic:
                - generic: W
                - generic: A
                - generic: S
                - generic: D
              - text: or the arrow keys. Hold the right mouse button and move the mouse to turn.
        - generic:
          - generic: 24 ms
          - generic: 18 fps
        - generic:
          - button "Map" [ref=e108] [cursor=pointer]:
            - generic [ref=e110]: M
          - button "Quests" [ref=e111] [cursor=pointer]:
            - generic [ref=e113]: L
          - button "Character" [ref=e114] [cursor=pointer]:
            - generic [ref=e116]: C
          - button "Bag" [ref=e117] [cursor=pointer]:
            - generic [ref=e119]: B
          - button "Abilities" [ref=e120] [cursor=pointer]:
            - generic [ref=e122]: P
          - button "Talents" [ref=e123] [cursor=pointer]:
            - generic [ref=e125]: "N"
          - button "Settings" [ref=e126] [cursor=pointer]:
            - generic [ref=e128]: Esc
```

# Test source

```ts
  1   | import { expect, test, type Page } from '@playwright/test';
  2   | import { AFAR_SMALL_M, AOI_ENTER } from '@frontier/shared';
  3   | import type { DebugBody } from '../../packages/client/src/debug/types.ts';
  4   | import { gather, type CrowdPlace } from '../bots/crowd.ts';
  5   | import { join, read, snap, wsUrl } from './helpers.ts';
  6   | 
  7   | /**
  8   |  * The living, many of them and far away. Times are those of this machine's processor (the picture itself is not drawn, see
  9   |  * eyesShut.js): what our own code needs for a picture, which is the same work with any graphics card.
  10  |  *
  11  |  *   npx playwright test crowd                                   the limits: 60 players
  12  |  *   CROWD=25,60,100 CROWD_PLACES=square,road,fight npx ...      all of it, printed (CROWD_PROFILE=1: and where the time goes)
  13  |  */
  14  | const COUNTS = (process.env.CROWD ?? '60').split(',').map(Number), PLACES = (process.env.CROWD_PLACES ?? 'square,fight').split(',') as CrowdPlace[], PROFILE = process.env.CROWD_PROFILE === '1';
  15  | const SPOT: Readonly<Partial<Record<CrowdPlace, { dx: number; dz: number; yaw: number; pitch: number }>>> = { square: { dx: 0, dz: 21, yaw: Math.PI, pitch: 0.24 }, road: { dx: 5, dz: 49, yaw: Math.PI, pitch: 0.2 }, fight: { dx: 0, dz: 21, yaw: Math.PI, pitch: 0.3 } };
  16  | 
  17  | /** Ms of our own code for a picture; with 60 in sight on a machine of the kind the tests run on. The picture has 16.6. */
  18  | const LIMIT = { own: 9, calls: 700, triangles: 3_000_000 };
  19  | 
  20  | const dev = (page: Page, cmd: object): Promise<void> => page.evaluate((c) => window.__GAME_DEBUG__!.dev(c as never), cmd);
  21  | async function inBriarvale(page: Page): Promise<void> {
  22  |   if (await read(page, (d) => d.zone) !== 'briarvale') await dev(page, { k: 'scene', id: 'briarvale' });
  23  |   await page.waitForFunction(() => window.__GAME_DEBUG__!.zone === 'briarvale' && window.__GAME_DEBUG__!.entities.length > 5 && !document.querySelector('.cover:not([hidden])'), null, { timeout: 180_000 });
  24  |   await dev(page, { k: 'god', on: true });
  25  | }
  26  | 
  27  | interface Row { kind: string; self: number; total: number }
  28  | /** Which of our functions the time went into, the dearest first. */
  29  | function dearest(profile: { nodes: { id: number; callFrame: { functionName: string; url: string; lineNumber: number }; children?: number[] }[]; samples?: number[] }): Row[] {
  30  |   const by = new Map(profile.nodes.map((n) => [n.id, n])), parent = new Map<number, number>(), self = new Map<string, number>(), total = new Map<string, number>(), name = (id: number): string => { const f = by.get(id)!.callFrame; return `${f.functionName || '(anonymous)'}:${f.lineNumber + 1}`; };
  31  |   for (const n of profile.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
  32  |   let busy = 0;
  33  |   for (const id of profile.samples ?? []) {
  34  |     const top = name(id);
  35  |     if (/^\((idle|program)/.test(top)) continue;
  36  |     busy++; self.set(top, (self.get(top) ?? 0) + 1);
  37  |     const seen = new Set<string>();
  38  |     for (let k: number | undefined = id; k !== undefined; k = parent.get(k)) seen.add(name(k));
  39  |     for (const s of seen) total.set(s, (total.get(s) ?? 0) + 1);
  40  |   }
  41  |   return [...total].map(([kind, n]) => ({ kind, total: (100 * n) / busy, self: (100 * (self.get(kind) ?? 0)) / busy })).sort((a, b) => b.total - a.total);
  42  | }
  43  | 
  44  | for (const place of PLACES) for (const count of COUNTS) test(`${count} players, ${place}: a picture stays cheap`, async ({ page, baseURL }) => {
  45  |   test.setTimeout(400_000);
  46  |   await join(page, { classId: 'warrior', name: 'Watcher', quality: 'high' });
  47  |   await inBriarvale(page);
  48  |   const crowd = await gather(wsUrl(baseURL), place, count), spot = SPOT[place]!;
  49  |   try {
  50  |     await dev(page, { k: 'teleport', x: crowd.x + spot.dx, z: crowd.z + spot.dz });
  51  |     await page.waitForFunction((n) => window.__GAME_DEBUG__!.entities.filter((e) => e.kind === 'player' && e.hasView).length >= n, Math.min(count, 40), { timeout: 120_000 });
  52  |     await page.evaluate((s) => window.__GAME_DEBUG__!.look(s.yaw, s.pitch), spot);
  53  |     // Everybody dressed, and nothing painted from here on: the processor of this machine would be painting the shadows.
  54  |     await page.evaluate(() => (window as unknown as { __blind?: (on: boolean) => void }).__blind?.(true));
  55  |     await page.waitForFunction(() => window.__GAME_DEBUG__!.bodies.every((b) => b.there === 1), null, { timeout: 90_000 });
  56  |     await page.waitForTimeout(4000);
  57  |     const cdp = await page.context().newCDPSession(page);
  58  |     const heap = async (): Promise<number> => ((await cdp.send('Performance.getMetrics')).metrics.find((m) => m.name === 'JSHeapUsedSize')?.value ?? 0) / 2 ** 20;
  59  |     await cdp.send('Performance.enable');
  60  |     if (PROFILE) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 400 }); await cdp.send('Profiler.start'); }
  61  |     await read(page, (d) => d.frames());
  62  |     let garbage = 0, last = await heap();
  63  |     const bytes = await read(page, (d) => d.net.bytesIn), t0 = Date.now();
  64  |     while (Date.now() - t0 < 10_000) { await page.waitForTimeout(400); const h = await heap(); if (h > last) garbage += h - last; last = h; }
  65  |     const f = (await read(page, (d) => d.frames()))!, seconds = (Date.now() - t0) / 1000, kb = (await read(page, (d) => d.net.bytesIn) - bytes) / 1024 / seconds;
  66  |     const s = await read(page, (d) => ({ calls: d.drawCalls, tris: d.triangles, near: d.entities.length, bodies: d.bodies.length, on: d.bodies.filter((b) => b.onScreen).length, players: d.entities.filter((e) => e.kind === 'player').length, fighting: d.entities.filter((e) => e.state === 'combat').length, plates: document.querySelectorAll('.np:not([hidden])').length }));
  67  |     const own = Object.values(f.own).reduce((a, b) => a + b, 0);
  68  |     console.log(`crowd ${place} ${count}: own ${own.toFixed(1)} ms a picture (${Object.entries(f.own).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', ')}), median ${f.median} worst ${f.worst} longest ${f.longest} ms (${f.hitchIn}), ${s.calls} calls, ${(s.tris / 1000).toFixed(0)}k triangles, ${(garbage / seconds).toFixed(1)} MB/s garbage, ${kb.toFixed(0)} kB/s; ${s.players} players, ${s.near} near, ${s.bodies} bodies, ${s.on} on screen, ${s.plates} names, ${s.fighting} fighting`);
  69  |     if (PROFILE) { const { profile } = await cdp.send('Profiler.stop'); for (const r of dearest(profile as never).slice(0, 60)) console.log(`   ${r.total.toFixed(1).padStart(5)} % ${r.self.toFixed(1).padStart(5)} % self  ${r.kind}`); }
  70  |     await page.evaluate(() => (window as unknown as { __blind?: (on: boolean) => void }).__blind?.(false));
  71  |     await snap(page, `crowd-${place}-${count}`);
  72  |     expect(s.players).toBeGreaterThan(Math.min(count, 40));
> 73  |     if (count === 60) { expect(own).toBeLessThan(LIMIT.own); expect(s.calls).toBeLessThan(LIMIT.calls); expect(s.tris).toBeLessThan(LIMIT.triangles); }
      |                                     ^ Error: expect(received).toBeLessThan(expected)
  74  |   } finally { await crowd.stop(); }
  75  | });
  76  | 
  77  | test('whoever stands in the meadow was there before one could see him', async ({ page }) => {
  78  |   test.setTimeout(300_000);
  79  |   await join(page, { classId: 'ranger', name: 'Wanderer' });
  80  |   await inBriarvale(page);
  81  |   await dev(page, { k: 'teleport', x: 2, z: 70 });
  82  |   await page.waitForTimeout(6000);
  83  |   // Along the north road at four times the pace, looking ahead.
  84  |   await dev(page, { k: 'speed', factor: 4 });
  85  |   await page.evaluate(() => { window.__GAME_DEBUG__!.look(Math.PI, 0.14); });
  86  |   const { seen, frames, gone } = await page.evaluate(async () => {
  87  |     const d = window.__GAME_DEBUG__!, first = new Map<number, { def: string; known: number; drawn: number; pixels: number; jump: number; was: number }>(), begun = performance.now(), from = d.player!.z;
  88  |     const known = new Set(d.bodies.map((b) => b.id));
  89  |     let frames = 0;
  90  |     d.setMove(0, -1);
  91  |     await new Promise<void>((done) => {
  92  |       const look = (): void => {
  93  |         frames++;
  94  |         for (const b of d.bodies as DebugBody[]) {
  95  |           if (known.has(b.id) || b.dead) continue;
  96  |           const f = first.get(b.id) ?? { def: b.def, known: b.distance, drawn: 0, pixels: 0, jump: 0, was: 0 };
  97  |           first.set(b.id, f);
  98  |           if (b.there > 0 && f.drawn === 0) { f.drawn = b.distance; f.pixels = b.pixels; }
  99  |           // The most of a body that came into the picture from one frame to the next, in pixels of its height.
  100 |           f.jump = Math.max(f.jump, (b.there - f.was) * b.pixels); f.was = b.there;
  101 |         }
  102 |         if (performance.now() - begun < 9000) requestAnimationFrame(look); else done();
  103 |       };
  104 |       requestAnimationFrame(look);
  105 |     });
  106 |     d.setMove(0, 0);
  107 |     return { seen: [...first.values()], frames, gone: from - d.player!.z };
  108 |   });
  109 |   console.log(`${gone.toFixed(0)} m in ${frames} pictures; came into sight on the way: ${seen.map((s) => `${s.def} ${s.known.toFixed(0)} m, drawn from ${s.drawn.toFixed(0)} m, ${s.pixels.toFixed(0)} pixels high, ${s.jump.toFixed(1)} at once`).join('; ')}`);
  110 |   expect(gone).toBeGreaterThan(60);
  111 |   expect(seen.length).toBeGreaterThan(3);
  112 |   const drawn = seen.filter((s) => s.drawn > 0);
  113 |   for (const s of drawn) {
  114 |     // Told of at the edge of sight, and drawn long before one has to do with it: also at four times the pace, 26 m in the second a body is built in.
  115 |     expect(s.known, s.def).toBeGreaterThan(AFAR_SMALL_M - 30); expect(s.drawn, s.def).toBeGreaterThan(AOI_ENTER + 5);
  116 |   }
  117 |   expect(drawn.length).toBeGreaterThan(3);
  118 | });
  119 | 
  120 | test('nobody waits in front of the first picture of a country', async ({ page }) => {
  121 |   test.setTimeout(400_000);
  122 |   // Without this the painter of this machine is spared the work, and there is nothing to see.
  123 |   await join(page, { classId: 'mage', name: 'Newcomer', quality: 'high', prime: true, scene: 'briarvale' });
  124 |   const look = async (where: string): Promise<{ longest: number; render: number }> => {
  125 |     await read(page, (d) => { d.frames(); });
  126 |     // Once round, and a few steps: whatever is behind one has to be there as well.
  127 |     for (let i = 0; i < 12; i++) { await page.evaluate((a) => { window.__GAME_DEBUG__!.look(a, 0.15); window.__GAME_DEBUG__!.setMove(Math.sin(a), Math.cos(a)); }, (i / 12) * Math.PI * 2); await page.waitForTimeout(700); }
  128 |     await page.evaluate(() => window.__GAME_DEBUG__!.setMove(0, 0));
  129 |     const f = (await read(page, (d) => d.frames()))!;
  130 |     console.log(`arrived in ${where}: ${f.frames} pictures, longest ${f.longest} ms (${f.hitchIn} ${f.hitchPart}), worst hundredth ${f.worst} ms; longest of each: ${Object.entries(f.peak).map(([k, v]) => `${k} ${v}`).join(', ')}`);
  131 |     return { longest: f.longest, render: f.peak.render };
  132 |   };
  133 |   await page.waitForFunction(() => window.__GAME_DEBUG__!.zone === 'briarvale' && !document.querySelector('.cover:not([hidden])'), null, { timeout: 240_000 });
  134 |   const home = await look('Larkwell');
  135 |   await dev(page, { k: 'goto', to: 'wethercross' });
  136 |   await page.waitForFunction(() => window.__GAME_DEBUG__!.zone === 'continent' && !document.querySelector('.cover:not([hidden])'), null, { timeout: 240_000 });
  137 |   const abroad = await look('Wethercross');
  138 |   // A fifth of a second on a painter without a card; on the owner's first evening it was 1.2 and 1.7 s on a real one.
  139 |   expect(home.render).toBeLessThan(200); expect(abroad.render).toBeLessThan(200);
  140 | });
  141 | 
```