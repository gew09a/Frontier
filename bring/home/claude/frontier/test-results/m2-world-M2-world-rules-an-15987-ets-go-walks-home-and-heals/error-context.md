# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: m2-world.spec.ts >> M2 world rules >> an enemy dragged too far lets go, walks home and heals
- Location: tests/e2e/m2-world.spec.ts:118:3

# Error details

```
Error: no an evade within 15000 ms. Events: local:work dmg local:work fire dmg fire dmg fire local:work local:work dmg local:work fire dmg fire dmg fire dmg local:work fire dmg fire local:work dmg fire dmg local:work fire dmg local:work fire dmg fire dmg fire dmg fire dmg local:work fire
```

# Page snapshot

```yaml
- generic [ref=e1]:
  - generic:
    - generic:
      - generic:
        - generic:
          - generic: Vargoth
          - generic: Slagback Brute
          - generic:
            - generic: Ashfang Skirmisher
            - generic: "1"
          - generic: Ashfang Skirmisher
          - generic: Cinder Cultist
          - generic:
            - generic: Ashfang Skirmisher
            - generic: "1"
        - generic: − 6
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
            - generic: God mode off.
            - generic: Restored.
          - button "Enter Chat" [ref=e3] [cursor=pointer]:
            - generic [ref=e4]: Enter
            - text: Chat
        - generic:
          - generic:
            - generic: Brakka
            - generic:
              - generic: "70"
              - generic: "220"
            - generic:
              - generic: "100"
              - generic: Rage
          - generic:
            - generic: "4"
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
        - generic:
          - generic: 9 ms
          - generic: 49 fps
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
  31  | /** Wait until the server has confirmed everything we did and nothing is moving. */
  32  | export async function settle(page: Page): Promise<void> {
  33  |   await expect.poll(async () => {
  34  |     const a = await read(page, (d) => ({ x: d.player!.x, z: d.player!.z }));
  35  |     await page.waitForTimeout(250);
  36  |     const b = await read(page, (d) => ({ x: d.player!.x, z: d.player!.z }));
  37  |     return Math.hypot(a.x - b.x, a.z - b.z);
  38  |   }).toBeLessThan(1e-4);
  39  | }
  40  | 
  41  | /** Share of distinct colours in a screenshot: a blank or single-colour canvas scores near zero. */
  42  | export async function pictureStats(page: Page, png: Buffer): Promise<{ colours: number; spread: number }> {
  43  |   return page.evaluate(async (b64) => {
  44  |     const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  45  |     const bmp = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
  46  |     const c = new OffscreenCanvas(160, 90);
  47  |     const g = c.getContext('2d')!;
  48  |     g.drawImage(bmp, 0, 0, 160, 90);
  49  |     const px = g.getImageData(0, 0, 160, 90).data;
  50  |     const seen = new Set<number>();
  51  |     let min = 255, max = 0;
  52  |     for (let i = 0; i < px.length; i += 4) {
  53  |       seen.add(((px[i]! >> 3) << 10) | ((px[i + 1]! >> 3) << 5) | (px[i + 2]! >> 3));
  54  |       const l = (px[i]! * 3 + px[i + 1]! * 6 + px[i + 2]!) / 10;
  55  |       min = Math.min(min, l); max = Math.max(max, l);
  56  |     }
  57  |     return { colours: seen.size, spread: max - min };
  58  |   }, png.toString('base64'));
  59  | }
  60  | 
  61  | /** `delay`: how far behind the server everybody else was drawn at that moment, in ms. */
  62  | export interface PathPoint { t: number; x: number; z: number; delay: number }
  63  | export interface RecordedPath { def: string; p: PathPoint[] }
  64  | 
  65  | /** Record where every other entity of one kind is drawn, frame by frame. */
  66  | export function recordPaths(page: Page, kind: 'enemy' | 'player', ms: number): Promise<RecordedPath[]> {
  67  |   return page.evaluate(async ({ kind, duration }) => {
  68  |     const d = window.__GAME_DEBUG__!;
  69  |     const paths = new Map<number, RecordedPath>();
  70  |     const t0 = performance.now();
  71  |     await new Promise<void>((done) => {
  72  |       const tick = (t: number) => {
  73  |         const delay = d.net.interpDelay;
  74  |         for (const e of d.entities) {
  75  |           if (e.kind !== kind || e.id === d.player!.id) continue;
  76  |           const path = paths.get(e.id) ?? { def: e.def, p: [] };
  77  |           path.p.push({ t, x: e.x, z: e.z, delay });
  78  |           paths.set(e.id, path);
  79  |         }
  80  |         if (performance.now() - t0 < duration) requestAnimationFrame(tick); else done();
  81  |       };
  82  |       requestAnimationFrame(tick);
  83  |     });
  84  |     return [...paths.values()];
  85  |   }, { kind, duration: ms });
  86  | }
  87  | 
  88  | const TOP_SPEED: Record<string, number> = { warrior: PLAYER_SPEED, mage: PLAYER_SPEED, ranger: PLAYER_SPEED, skirmisher: 5.4, cultist: 4.4, brute: 3.9, champion: 4.6 };
  89  | 
  90  | /**
  91  |  * `reversals`: one step against the direction both before and after it. A walker that turns round
  92  |  * keeps going the new way; only a correction goes back for a single frame.
  93  |  */
  94  | export function analysePaths(paths: readonly RecordedPath[]): { moved: number; frames: number; reversals: number; tooFast: number } {
  95  |   const r = { moved: 0, frames: 0, reversals: 0, tooFast: 0 };
  96  |   for (const { def, p } of paths) {
  97  |     r.frames = Math.max(r.frames, p.length);
  98  |     if (Math.max(...p.map((q) => Math.hypot(q.x - p[0]!.x, q.z - p[0]!.z))) > 0.5) r.moved++;
  99  |     const v = (k: number) => ({ x: p[k]!.x - p[k - 1]!.x, z: p[k]!.z - p[k - 1]!.z });
  100 |     for (let i = 3; i < p.length; i++) {
  101 |       // Three steps in more than a second and a half: whoever turns round meanwhile looks like stepping back.
  102 |       if (p[i]!.t - p[i - 3]!.t > 1500) continue;
  103 |       const a = v(i - 2), b = v(i - 1), c = v(i);
  104 |       if (Math.hypot(b.x, b.z) > 0.03 && a.x * b.x + a.z * b.z < 0 && b.x * c.x + b.z * c.z < 0) r.reversals++;
  105 |       if (Math.hypot(c.x, c.z) > ((TOP_SPEED[def] ?? 5) * 1.35 * (p[i]!.t - p[i - 1]!.t)) / 1000 + 0.12) r.tooFast++;
  106 |     }
  107 |   }
  108 |   return r;
  109 | }
  110 | 
  111 | /** The game socket behind the page's own origin, for bots that join the same world. */
  112 | export const wsUrl = (baseURL: string | undefined, lag = false): string => `${baseURL!.replace('http', 'ws')}${lag ? '/ws-lag' : '/ws'}`;
  113 | 
  114 | // ── Combat ──────────────────────────────────────────────────────────────────────
  115 | 
  116 | export interface LoggedEvent { at: number; ev: { e: string } & Record<string, unknown> }
  117 | 
  118 | /** Page time, to ask for everything that happened after it. */
  119 | export const mark = (page: Page): Promise<number> => page.evaluate(() => performance.now());
  120 | 
  121 | export const since = (page: Page, t: number): Promise<LoggedEvent[]> =>
  122 |   page.evaluate((from) => window.__GAME_DEBUG__!.events.filter((x) => x.at >= from), t) as unknown as Promise<LoggedEvent[]>;
  123 | 
  124 | /** Wait for a server event after `t`; fails with a readable list of what came instead. */
  125 | export async function waitEvent(page: Page, t: number, what: string, match: (ev: LoggedEvent['ev']) => boolean, timeout = 15_000): Promise<LoggedEvent> {
  126 |   const end = Date.now() + timeout;
  127 |   for (;;) {
  128 |     const list = await since(page, t);
  129 |     const hit = list.find((x) => match(x.ev));
  130 |     if (hit) return hit;
> 131 |     if (Date.now() > end) throw new Error(`no ${what} within ${timeout} ms. Events: ${list.filter((x) => x.ev.e !== 'local:footstep').map((x) => `${x.ev.e}${x.ev.abil ? `:${String(x.ev.abil)}` : ''}${x.ev.reason ? `(${String(x.ev.reason)})` : ''}`).slice(-40).join(' ')}`);
      |                                 ^ Error: no an evade within 15000 ms. Events: local:work dmg local:work fire dmg fire dmg fire local:work local:work dmg local:work fire dmg fire dmg fire dmg local:work fire dmg fire local:work dmg fire dmg local:work fire dmg local:work fire dmg fire dmg fire dmg fire dmg local:work fire
  132 |     await page.waitForTimeout(60);
  133 |   }
  134 | }
  135 | 
  136 | /** Stand at (x, z) with fresh enemies and full bars, looking north. */
  137 | export async function stage(page: Page, x: number, z: number, o: { level?: number; reset?: boolean; god?: boolean } = {}): Promise<void> {
  138 |   await page.evaluate(({ x, z, o }) => {
  139 |     const d = window.__GAME_DEBUG__!;
  140 |     d.setMove(0, 0);
  141 |     if (o.level && d.player!.level !== o.level) d.dev({ k: 'level', level: o.level });
  142 |     if (o.reset ?? true) d.dev({ k: 'resetZone' });
  143 |     d.dev({ k: 'god', on: o.god ?? false });
  144 |     d.dev({ k: 'heal' });
  145 |     d.dev({ k: 'teleport', x, z });
  146 |   }, { x, z, o });
  147 |   await page.waitForFunction(({ x, z }) => {
  148 |     const d = window.__GAME_DEBUG__!;
  149 |     return d.player && Math.hypot(d.player.x - x, d.player.z - z) < 1.5 && d.entities.filter((e) => e.hostile && e.state !== 'dead').length >= 7 && d.entities.every((e) => e.hasView);
  150 |   }, { x, z });
  151 |   await page.waitForTimeout(250);
  152 | }
  153 | 
  154 | /** Esc closes windows one by one and then opens Settings, so stop as soon as none is left. */
  155 | export async function closeWindows(page: Page): Promise<void> {
  156 |   for (let i = 0; i < 6 && (await page.locator('.hud__windows .win:visible').count()) > 0; i++) {
  157 |     await page.keyboard.press('Escape');
  158 |     await page.waitForTimeout(250);
  159 |   }
  160 |   await expect(page.locator('.hud__windows .win:visible')).toHaveCount(0);
  161 | }
  162 | 
  163 | /** Select the nearest living enemy of a kind, face it, and return its id. */
  164 | export async function pick(page: Page, def: string): Promise<number> {
  165 |   const id = await page.evaluate((want) => {
  166 |     const d = window.__GAME_DEBUG__!;
  167 |     const e = d.entities.find((x) => x.def === want && x.state !== 'dead' && x.state !== 'evade');
  168 |     if (!e) return -1;
  169 |     d.setTarget(e.id);
  170 |     d.look(Math.atan2(e.x - d.player!.x, e.z - d.player!.z));
  171 |     return e.id;
  172 |   }, def);
  173 |   expect(id, `a living ${def}`).toBeGreaterThanOrEqual(0);
  174 |   return id;
  175 | }
  176 | 
  177 | /** Tag the nearest `n` enemies of a kind with the first ability and wait until they are all on top of me. */
  178 | export async function pull(page: Page, def: string, n: number, within = 5): Promise<void> {
  179 |   await expect(async () => {
  180 |     const left = await page.evaluate(({ def, n, within }) => {
  181 |       const d = window.__GAME_DEBUG__!;
  182 |       const pack = d.entities.filter((e) => e.def === def && e.state !== 'dead').slice(0, n);
  183 |       const idle = pack.find((e) => e.state !== 'combat');
  184 |       if (idle) { d.setTarget(idle.id); d.look(Math.atan2(idle.x - d.player!.x, idle.z - d.player!.z)); d.castAbility(d.player!.classId === 'ranger' ? 'quick_shot' : d.player!.classId === 'mage' ? 'arcane_blast' : 'taunt'); }
  185 |       return pack.filter((e) => e.state !== 'combat' || e.distance > within).length;
  186 |     }, { def, n, within });
  187 |     expect(left).toBe(0);
  188 |   }).toPass({ timeout: 30_000, intervals: [400] });
  189 | }
  190 | 
  191 | /** Wait for an effect to show on somebody. Start it before the blow: a short one may be over before a slow machine gets to ask. */
  192 | export function auraOn(page: Page, id: number, aura: string): Promise<unknown> {
  193 |   const seen = page.waitForFunction(({ id, aura }) => window.__GAME_DEBUG__!.entities.some((e) => e.id === id && e.auras.includes(aura)), { id, aura }, { polling: 40, timeout: 30_000 });
  194 |   // Whoever awaits it still gets the error; nobody else should trip over it when the test ends early.
  195 |   seen.catch(() => {});
  196 |   return seen;
  197 | }
  198 | 
  199 | export const KEY = (slot: number): string => `Digit${slot}`;
  200 | 
  201 | /**
  202 |  * Press an ability key and look at the very same call stack: what did the player get before any
  203 |  * network or frame could have helped? Then look at the hotbar after one frame.
  204 |  */
  205 | export async function pressAndLook(page: Page, slot: number): Promise<{ events: string[]; gcd: number; casting: string | null; hotbar: string[] }> {
  206 |   return page.evaluate(async (code) => {
  207 |     const d = window.__GAME_DEBUG__!;
  208 |     const n = d.events.length ? d.events[d.events.length - 1]!.at : 0;
  209 |     const t = performance.now();
  210 |     window.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true, cancelable: true }));
  211 |     window.dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true }));
  212 |     const events = d.events.filter((x) => x.at >= t && x.at >= n).map((x) => x.ev.e);
  213 |     const now = { events, gcd: d.gcdRemaining, casting: d.cast?.abil ?? null };
  214 |     await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  215 |     const hotbar = [...document.querySelectorAll<HTMLElement>('.hb__slot')].map((e) => e.className);
  216 |     return { ...now, hotbar };
  217 |   }, KEY(slot));
  218 | }
  219 | 
  220 | /** Freeze on the next matching event, photograph that exact frame at full quality, carry on. */
  221 | export async function photograph(page: Page, name: string, event: string, act: () => Promise<unknown>, abil?: string, afterMs = 0): Promise<void> {
  222 |   await page.evaluate(([e, a, ms]) => window.__GAME_DEBUG__!.freezeOn(e as never, a ?? undefined, ms), [event, abil ?? null, afterMs] as const);
  223 |   await act();
  224 |   try {
  225 |     await page.waitForFunction(() => window.__GAME_DEBUG__!.frozen, null, { timeout: 30_000 });
  226 |     await snap(page, name);
  227 |   } finally { await page.evaluate(() => window.__GAME_DEBUG__!.freezeOn(null)); }
  228 | }
  229 | 
  230 | /** Let the page draw while `act` runs: without a graphics card it saves itself the trouble (see eyesShut.js). */
  231 | export async function withEyesOpen<T>(page: Page, act: () => Promise<T>): Promise<T> {
```