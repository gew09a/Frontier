# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: m4-places.spec.ts >> every tier of a town has its own silhouette
- Location: tests/e2e/m4-places.spec.ts:26:1

# Error details

```
Error: pairs that look alike from afar

expect(received).toEqual(expected) // deep equality

- Expected  - 1
+ Received  + 8

- Array []
+ Array [
+   "tier 0/tier 1 0% x 0.0%",
+   "tier 0/tier 2 0% x 0.0%",
+   "tier 0/tier 3 4% x 6.1%",
+   "tier 1/tier 2 0% x 0.0%",
+   "tier 1/tier 3 4% x 6.1%",
+   "tier 2/tier 3 4% x 6.1%",
+ ]
```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - generic:
    - generic:
      - generic:
        - generic:
          - generic: Cinder Cultist
          - generic: Ashfang Skirmisher
          - generic: Slagback Brute
          - generic: Cinder Cultist
          - generic: Ashfang Skirmisher
          - generic: Ashfang Skirmisher
          - generic: Ashfang Skirmisher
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
            - generic: 100 m
          - generic:
            - generic:
              - generic:
                - generic:
                  - generic: Millbrook
                  - generic: Ruins
        - button "Map" [ref=e3] [cursor=pointer]:
          - generic [ref=e13]: "N"
        - generic:
          - log:
            - generic: "Scene: Dawnhold, Town"
            - generic: God mode on.
            - generic: "Millbrook: player, Wilderness"
            - generic: "Millbrook: player, Village"
            - generic: "Millbrook: player, Town"
            - generic: "Millbrook: player, City"
            - generic: "Millbrook: player, Metropolis"
            - generic: "Millbrook: player, Ruins"
          - button "Enter Chat" [ref=e14] [cursor=pointer]:
            - generic [ref=e15]: Enter
            - text: Chat
        - generic:
          - generic:
            - generic: Viewer
            - generic:
              - generic: "112"
              - generic: "112"
            - generic:
              - generic: "100"
              - generic: Focus
          - generic:
            - generic: "1"
            - generic "In combat"
        - generic:
          - toolbar "Action bar":
            - button "Auto-attack" [ref=e16] [cursor=pointer]:
              - generic [ref=e21]: T
            - button "Quick Shot" [ref=e22] [cursor=pointer]:
              - generic [ref=e27]: "1"
            - button "Aimed Shot" [ref=e28] [cursor=pointer]:
              - generic [ref=e33]: "2"
            - button "Poison Arrow" [ref=e34] [cursor=pointer]:
              - generic [ref=e39]: "3"
            - button "Place 4, empty" [ref=e40] [cursor=pointer]:
              - generic [ref=e45]: "4"
            - button "Disengage" [ref=e46] [cursor=pointer]:
              - generic [ref=e51]: "5"
            - button "Place 6, empty" [ref=e52] [cursor=pointer]:
              - generic [ref=e57]: "6"
            - button "No healing draught" [ref=e58] [cursor=pointer]:
              - generic [ref=e63]: "7"
            - button "Nothing to eat" [ref=e64] [cursor=pointer]:
              - generic [ref=e69]: "8"
            - button "Place 9, empty" [ref=e70] [cursor=pointer]:
              - generic [ref=e75]: "9"
            - button "Place 10, empty" [ref=e76] [cursor=pointer]:
              - generic [ref=e81]: "0"
            - button "Place 11, empty" [ref=e82] [cursor=pointer]:
              - generic [ref=e87]: "-"
            - button "Place 12, empty" [ref=e88] [cursor=pointer]:
              - generic [ref=e93]: =
        - generic:
          - status:
            - button "No more hints" [ref=e98] [cursor=pointer]: ×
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
          - generic: 7 ms
          - generic: 36 fps
        - generic:
          - button "Map" [ref=e99] [cursor=pointer]:
            - generic [ref=e101]: M
          - button "Quests" [ref=e102] [cursor=pointer]:
            - generic [ref=e104]: L
          - button "Character" [ref=e105] [cursor=pointer]:
            - generic [ref=e107]: C
          - button "Bag" [ref=e108] [cursor=pointer]:
            - generic [ref=e110]: B
          - button "Abilities" [ref=e111] [cursor=pointer]:
            - generic [ref=e113]: P
          - button "Talents" [ref=e114] [cursor=pointer]:
            - generic [ref=e116]: "N"
          - button "Settings" [ref=e117] [cursor=pointer]:
            - generic [ref=e119]: Esc
```

# Test source

```ts
  1   | import { expect, test } from '@playwright/test';
  2   | import { NODES, roadExits } from '@frontier/shared';
  3   | import { dev, inFrontier, outlineGap, photographFrom, setNode, skyline, travel, viewOf } from './frontier.ts';
  4   | import { join, read, snap, watchErrors } from './helpers.ts';
  5   | 
  6   | /** What the places look like, always from the same spot, plus the scenes used to get anywhere quickly. */
  7   | 
  8   | /**
  9   |  * Tell two stages of a place apart by nothing but the black shape against the sky, as one does from
  10  |  * far away: every pair must differ over an eighth of the picture's width, by a twentieth of its height.
  11  |  */
  12  | function expectOwnOutlines(shapes: ReadonlyMap<string, number[]>): void {
  13  |   // A picture that is all sky or all land would make every comparison meaningless.
  14  |   for (const [name, s] of shapes) { expect(Math.min(...s), name).toBeGreaterThan(0.1); expect(Math.max(...s) - Math.min(...s), name).toBeGreaterThan(0.1); }
  15  |   const lines: string[] = [], alike: string[] = [];
  16  |   const names = [...shapes.keys()];
  17  |   for (const [i, a] of names.entries()) for (const b of names.slice(i + 1)) {
  18  |     const g = outlineGap(shapes.get(a)!, shapes.get(b)!);
  19  |     lines.push(`${a}/${b} ${(g.width * 100).toFixed(0)}% x ${(g.height * 100).toFixed(1)}%`);
  20  |     if (g.width < 0.12 || g.height < 0.05) alike.push(lines.at(-1)!);
  21  |   }
  22  |   console.log(`    outlines (width x height of the difference): ${lines.join(', ')}`);
> 23  |   expect(alike, 'pairs that look alike from afar').toEqual([]);
      |                                                    ^ Error: pairs that look alike from afar
  24  | }
  25  | 
  26  | test('every tier of a town has its own silhouette', async ({ page }) => {
  27  |   const errors = watchErrors(page);
  28  |   await join(page, { classId: 'ranger', name: 'Viewer', scene: 'player_town' });
  29  |   await inFrontier(page);
  30  |   await dev(page, { k: 'god', on: true });
  31  |   const view = viewOf('millbrook', 58, roadExits.millbrook[0]! + 0.25, 0.1);
  32  |   const shapes = new Map<string, number[]>();
  33  |   for (const tier of [0, 1, 2, 3, 4] as const) {
  34  |     await setNode(page, 'millbrook', { tier });
  35  |     await photographFrom(page, view, `m4-tier${tier}`, true);
  36  |     shapes.set(`tier ${tier}`, await skyline(page));
  37  |   }
  38  |   await setNode(page, 'millbrook', { tier: 0, ruined: true });
  39  |   await photographFrom(page, view, 'm4-ruined', true);
  40  |   const ruined = await skyline(page);
  41  |   // The yardstick itself: looking twice at the same thing shows no difference.
  42  |   await page.waitForTimeout(600);
  43  |   expect(outlineGap(ruined, await skyline(page)).width).toBeLessThan(0.01);
  44  |   expectOwnOutlines(shapes);
  45  |   expect(errors).toEqual([]);
  46  | });
  47  | 
  48  | test('every stronghold level has its own silhouette', async ({ page }) => {
  49  |   const errors = watchErrors(page);
  50  |   await join(page, { classId: 'ranger', name: 'Spy', scene: 'ai_stronghold' });
  51  |   await inFrontier(page);
  52  |   await dev(page, { k: 'god', on: true });
  53  |   const view = viewOf('broken_spire', 62, roadExits.broken_spire[0]! + 0.15, 0.1);
  54  |   const shapes = new Map<string, number[]>();
  55  |   for (const stronghold of [1, 2, 3] as const) {
  56  |     await setNode(page, 'broken_spire', { owner: 'ai', stronghold });
  57  |     await photographFrom(page, view, `m4-stronghold${stronghold}`, true);
  58  |     shapes.set(`level ${stronghold}`, await skyline(page));
  59  |   }
  60  |   await setNode(page, 'broken_spire', { owner: 'neutral' });
  61  |   await photographFrom(page, view, 'm4-stronghold0', true);
  62  |   shapes.set('none', await skyline(page));
  63  |   expectOwnOutlines(shapes);
  64  |   await photographFrom(page, viewOf('cinder_throne', 78, 0.12, 0.06), 'm4-heartland', true);
  65  |   await dev(page, { k: 'resetZone' });
  66  |   expect(errors).toEqual([]);
  67  | });
  68  | 
  69  | test('the scenes put you where they say', async ({ page }) => {
  70  |   await join(page, { classId: 'warrior', name: 'Tourist', scene: 'player_town' });
  71  |   await inFrontier(page);
  72  |   expect(await read(page, (d) => d.node?.tier)).toBeGreaterThanOrEqual(2);
  73  |   await page.waitForTimeout(600);
  74  |   await snap(page, 'm4-scene-player-town');
  75  | 
  76  |   await page.evaluate(() => window.__GAME_DEBUG__!.scene('frontier_skirmish'));
  77  |   await expect.poll(() => read(page, (d) => d.entities.some((e) => e.hostile && e.distance < 26 && e.hasView))).toBe(true);
  78  |   await page.waitForTimeout(900);
  79  |   await snap(page, 'm4-scene-frontier-skirmish');
  80  | 
  81  |   await page.evaluate(() => window.__GAME_DEBUG__!.scene('ai_stronghold'));
  82  |   const spire = NODES.broken_spire;
  83  |   await expect.poll(() => read(page, (d) => ({ x: d.player!.x, z: d.player!.z })).then((p) => Math.hypot(p.x - spire.x, p.z - spire.z))).toBeLessThan(50);
  84  |   expect(await read(page, (d) => d.node?.owner)).toBe('ai');
  85  |   await page.waitForTimeout(900);
  86  |   await snap(page, 'm4-scene-ai-stronghold');
  87  | 
  88  |   await page.evaluate(() => window.__GAME_DEBUG__!.scene('combat_sandbox'));
  89  |   await expect.poll(() => read(page, (d) => d.zone)).toBe('sandbox');
  90  |   expect(await read(page, (d) => ({ node: d.node, world: d.world }))).toEqual({ node: null, world: null });
  91  |   await expect.poll(() => read(page, (d) => d.entities.some((e) => e.def === 'champion' && e.hasView))).toBe(true);
  92  | 
  93  |   // And back: the map must still be there, although the server never sent it a second time.
  94  |   await page.evaluate(() => window.__GAME_DEBUG__!.scene('player_town'));
  95  |   await inFrontier(page);
  96  |   await expect.poll(() => read(page, (d) => d.node?.id)).toBe('dawnhold');
  97  | });
  98  | 
  99  | test('walls open up instead of pushing the camera into my back', async ({ page }) => {
  100 |   await join(page, { classId: 'warrior', name: 'Lurker', scene: 'player_town' });
  101 |   await inFrontier(page);
  102 |   await setNode(page, 'dawnhold', { tier: 3 });
  103 |   const { x, z } = NODES.dawnhold;
  104 |   // Close to the inside of the wall, looking inward: the camera hangs outside, over the ditch.
  105 |   const a = roadExits.dawnhold[0]! + 0.45;
  106 |   await travel(page, x + Math.sin(a) * 27, z + Math.cos(a) * 27);
  107 |   await page.evaluate((yaw) => window.__GAME_DEBUG__!.look(yaw, 0.3), a + Math.PI);
  108 |   await page.waitForTimeout(900);
  109 |   const c = await read(page, (d) => d.camera);
  110 |   expect(c.distance).toBeGreaterThan(8);
  111 |   expect(c.blocked).toBeGreaterThan(0.9);
  112 |   await snap(page, 'm4-wall-open');
  113 | });
  114 | 
```