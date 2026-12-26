# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: m15-potato.spec.ts >> a very weak machine: Potato chosen before the world, a fight with every warning in it, and back again
- Location: tests/e2e/m15-potato.spec.ts:27:1

# Error details

```
TimeoutError: page.waitForFunction: Timeout 30000ms exceeded.
```

# Page snapshot

```yaml
- alert [ref=f1e112]:
  - strong [ref=f1e113]: Connection lost
  - generic [ref=f1e114]: Reconnecting…
```

# Test source

```ts
  126 | export async function waitEvent(page: Page, t: number, what: string, match: (ev: LoggedEvent['ev']) => boolean, timeout = 15_000): Promise<LoggedEvent> {
  127 |   const end = Date.now() + timeout;
  128 |   for (;;) {
  129 |     const list = await since(page, t);
  130 |     const hit = list.find((x) => match(x.ev));
  131 |     if (hit) return hit;
  132 |     if (Date.now() > end) throw new Error(`no ${what} within ${timeout} ms. Events: ${list.filter((x) => x.ev.e !== 'local:footstep').map((x) => `${x.ev.e}${x.ev.abil ? `:${String(x.ev.abil)}` : ''}${x.ev.reason ? `(${String(x.ev.reason)})` : ''}`).slice(-40).join(' ')}`);
  133 |     await page.waitForTimeout(60);
  134 |   }
  135 | }
  136 | 
  137 | /** Stand at (x, z) with fresh enemies and full bars, looking north. */
  138 | export async function stage(page: Page, x: number, z: number, o: { level?: number; reset?: boolean; god?: boolean } = {}): Promise<void> {
  139 |   await page.evaluate(({ x, z, o }) => {
  140 |     const d = window.__GAME_DEBUG__!;
  141 |     d.setMove(0, 0);
  142 |     if (o.level && d.player!.level !== o.level) d.dev({ k: 'level', level: o.level });
  143 |     if (o.reset ?? true) d.dev({ k: 'resetZone' });
  144 |     d.dev({ k: 'god', on: o.god ?? false });
  145 |     d.dev({ k: 'heal' });
  146 |     d.dev({ k: 'teleport', x, z });
  147 |   }, { x, z, o });
  148 |   await page.waitForFunction(({ x, z }) => {
  149 |     const d = window.__GAME_DEBUG__!;
  150 |     return d.player && Math.hypot(d.player.x - x, d.player.z - z) < 1.5 && d.entities.filter((e) => e.hostile && e.state !== 'dead').length >= 7 && d.entities.every((e) => e.hasView);
  151 |   }, { x, z });
  152 |   await page.waitForTimeout(250);
  153 | }
  154 | 
  155 | /** Esc closes windows one by one and then opens Settings, so stop as soon as none is left. */
  156 | export async function closeWindows(page: Page): Promise<void> {
  157 |   for (let i = 0; i < 6 && (await page.locator('.hud__windows .win:visible').count()) > 0; i++) {
  158 |     await page.keyboard.press('Escape');
  159 |     await page.waitForTimeout(250);
  160 |   }
  161 |   await expect(page.locator('.hud__windows .win:visible')).toHaveCount(0);
  162 | }
  163 | 
  164 | /** Select the nearest living enemy of a kind, face it, and return its id. */
  165 | export async function pick(page: Page, def: string): Promise<number> {
  166 |   const id = await page.evaluate((want) => {
  167 |     const d = window.__GAME_DEBUG__!;
  168 |     const e = d.entities.find((x) => x.def === want && x.state !== 'dead' && x.state !== 'evade');
  169 |     if (!e) return -1;
  170 |     d.setTarget(e.id);
  171 |     d.look(Math.atan2(e.x - d.player!.x, e.z - d.player!.z));
  172 |     return e.id;
  173 |   }, def);
  174 |   expect(id, `a living ${def}`).toBeGreaterThanOrEqual(0);
  175 |   return id;
  176 | }
  177 | 
  178 | /** Tag the nearest `n` enemies of a kind with the first ability and wait until they are all on top of me. */
  179 | export async function pull(page: Page, def: string, n: number, within = 5): Promise<void> {
  180 |   await expect(async () => {
  181 |     const left = await page.evaluate(({ def, n, within }) => {
  182 |       const d = window.__GAME_DEBUG__!;
  183 |       const pack = d.entities.filter((e) => e.def === def && e.state !== 'dead').slice(0, n);
  184 |       const idle = pack.find((e) => e.state !== 'combat');
  185 |       if (idle) { d.setTarget(idle.id); d.look(Math.atan2(idle.x - d.player!.x, idle.z - d.player!.z)); d.castAbility(d.player!.classId === 'ranger' ? 'quick_shot' : d.player!.classId === 'mage' ? 'arcane_blast' : 'taunt'); }
  186 |       return pack.filter((e) => e.state !== 'combat' || e.distance > within).length;
  187 |     }, { def, n, within });
  188 |     expect(left).toBe(0);
  189 |   }).toPass({ timeout: 30_000, intervals: [400] });
  190 | }
  191 | 
  192 | /** Wait for an effect to show on somebody. Start it before the blow: a short one may be over before a slow machine gets to ask. */
  193 | export function auraOn(page: Page, id: number, aura: string): Promise<unknown> {
  194 |   const seen = page.waitForFunction(({ id, aura }) => window.__GAME_DEBUG__!.entities.some((e) => e.id === id && e.auras.includes(aura)), { id, aura }, { polling: 40, timeout: 30_000 });
  195 |   // Whoever awaits it still gets the error; nobody else should trip over it when the test ends early.
  196 |   seen.catch(() => {});
  197 |   return seen;
  198 | }
  199 | 
  200 | export const KEY = (slot: number): string => `Digit${slot}`;
  201 | 
  202 | /**
  203 |  * Press an ability key and look at the very same call stack: what did the player get before any
  204 |  * network or frame could have helped? Then look at the hotbar after one frame.
  205 |  */
  206 | export async function pressAndLook(page: Page, slot: number): Promise<{ events: string[]; gcd: number; casting: string | null; hotbar: string[] }> {
  207 |   return page.evaluate(async (code) => {
  208 |     const d = window.__GAME_DEBUG__!;
  209 |     const n = d.events.length ? d.events[d.events.length - 1]!.at : 0;
  210 |     const t = performance.now();
  211 |     window.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true, cancelable: true }));
  212 |     window.dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true }));
  213 |     const events = d.events.filter((x) => x.at >= t && x.at >= n).map((x) => x.ev.e);
  214 |     const now = { events, gcd: d.gcdRemaining, casting: d.cast?.abil ?? null };
  215 |     await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  216 |     const hotbar = [...document.querySelectorAll<HTMLElement>('.hb__slot')].map((e) => e.className);
  217 |     return { ...now, hotbar };
  218 |   }, KEY(slot));
  219 | }
  220 | 
  221 | /** Freeze on the next matching event, photograph that exact frame at full quality, carry on. */
  222 | export async function photograph(page: Page, name: string, event: string, act: () => Promise<unknown>, abil?: string, afterMs = 0): Promise<void> {
  223 |   await page.evaluate(([e, a, ms]) => window.__GAME_DEBUG__!.freezeOn(e as never, a ?? undefined, ms), [event, abil ?? null, afterMs] as const);
  224 |   await act();
  225 |   try {
> 226 |     await page.waitForFunction(() => window.__GAME_DEBUG__!.frozen, null, { timeout: 30_000 });
      |                ^ TimeoutError: page.waitForFunction: Timeout 30000ms exceeded.
  227 |     await snap(page, name);
  228 |   } finally { await page.evaluate(() => window.__GAME_DEBUG__!.freezeOn(null)); }
  229 | }
  230 | 
  231 | /** Let the page draw while `act` runs: without a graphics card it saves itself the trouble (see eyesShut.js). */
  232 | export async function withEyesOpen<T>(page: Page, act: () => Promise<T>): Promise<T> {
  233 |   const eyes = (on: boolean) => page.evaluate((v) => (window as unknown as { __eyes?: (on: boolean) => void }).__eyes?.(v), on);
  234 |   await eyes(true);
  235 |   try {
  236 |     await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))));
  237 |     return await act();
  238 |   } finally { await eyes(false); }
  239 | }
  240 | 
  241 | /** Pictures that really reach the screen per second, and what draws them. */
  242 | export async function drawnFps(page: Page, ms: number): Promise<{ fps: number; card: string }> {
  243 |   return withEyesOpen(page, () => page.evaluate(async (ms) => {
  244 |     const gl = document.querySelector<HTMLCanvasElement>('#view')!.getContext('webgl2')!, info = gl.getExtension('WEBGL_debug_renderer_info');
  245 |     const card = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  246 |     const t0 = performance.now();
  247 |     let n = 0, t = t0;
  248 |     while (t - t0 < ms) { t = await new Promise<number>((r) => { requestAnimationFrame(() => r(performance.now())); }); n++; }
  249 |     return { fps: (n * 1000) / (t - t0), card };
  250 |   }, ms));
  251 | }
  252 | 
  253 | /** Full-quality picture of whatever is on screen now. */
  254 | export async function snap(page: Page, name: string): Promise<void> {
  255 |   await page.evaluate(() => window.__GAME_DEBUG__!.quality('high'));
  256 |   await withEyesOpen(page, () => page.screenshot({ path: `tests/e2e/screenshots/${name}.png` }));
  257 |   await page.evaluate(() => window.__GAME_DEBUG__!.quality('low'));
  258 | }
  259 | 
```