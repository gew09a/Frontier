import { expect, type Page } from '@playwright/test';
import { PLAYER_SPEED } from '@frontier/shared';
import type { GameDebug } from '../../packages/client/src/debug/types.ts';

export interface JoinOptions { name?: string; classId?: 'warrior' | 'mage' | 'ranger'; /** Default low. */ quality?: 'low' | 'high'; lag?: boolean; scene?: string; /** Everything is sent to the card behind the cover, as with a real one. */ prime?: boolean }

/** Collects everything the page complains about; assert it is empty at the end of a test. */
export function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.stack ?? e.message));
  return errors;
}

let joins = 0;

/** Load the client and wait until the character stands in the world. */
export async function join(page: Page, o: JoinOptions = {}): Promise<void> {
  const q = new URLSearchParams({ autojoin: '1', name: o.name ?? `Tester ${'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[joins++ % 26]}`, class: o.classId ?? 'ranger', q: o.quality ?? 'low' });
  if (o.lag) q.set('lag', '1');
  if (o.prime) q.set('prime', '1');
  if (o.scene) q.set('scene', o.scene);
  await page.goto(`/?${q}`);
  await page.waitForFunction(() => window.__GAME_DEBUG__?.ready && window.__GAME_DEBUG__.entities.length > 1, null, { timeout: 90_000 });
  // Everyone on screen has a body, and the clock has had its warm-up pings.
  await page.waitForFunction(() => window.__GAME_DEBUG__!.entities.every((e) => e.hasView) && window.__GAME_DEBUG__!.net.ping > 0);
}

export const read = <T>(page: Page, fn: (d: GameDebug) => T): Promise<T> =>
  page.evaluate(`(${fn.toString()})(window.__GAME_DEBUG__)`) as Promise<T>;

/** Wait until the server has confirmed everything we did and nothing is moving. */
export async function settle(page: Page): Promise<void> {
  await expect.poll(async () => {
    const a = await read(page, (d) => ({ x: d.player!.x, z: d.player!.z }));
    await page.waitForTimeout(250);
    const b = await read(page, (d) => ({ x: d.player!.x, z: d.player!.z }));
    return Math.hypot(a.x - b.x, a.z - b.z);
  }).toBeLessThan(1e-4);
}

/** Share of distinct colours in a screenshot: a blank or single-colour canvas scores near zero. */
export async function pictureStats(page: Page, png: Buffer): Promise<{ colours: number; spread: number }> {
  return page.evaluate(async (b64) => {
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const bmp = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
    const c = new OffscreenCanvas(160, 90);
    const g = c.getContext('2d')!;
    g.drawImage(bmp, 0, 0, 160, 90);
    const px = g.getImageData(0, 0, 160, 90).data;
    const seen = new Set<number>();
    let min = 255, max = 0;
    for (let i = 0; i < px.length; i += 4) {
      seen.add(((px[i]! >> 3) << 10) | ((px[i + 1]! >> 3) << 5) | (px[i + 2]! >> 3));
      const l = (px[i]! * 3 + px[i + 1]! * 6 + px[i + 2]!) / 10;
      min = Math.min(min, l); max = Math.max(max, l);
    }
    return { colours: seen.size, spread: max - min };
  }, png.toString('base64'));
}

/** `delay`: how far behind the server everybody else was drawn at that moment, in ms. */
export interface PathPoint { t: number; x: number; z: number; delay: number }
export interface RecordedPath { def: string; p: PathPoint[] }

/** Record where every other entity of one kind is drawn, frame by frame. */
export function recordPaths(page: Page, kind: 'enemy' | 'player', ms: number): Promise<RecordedPath[]> {
  return page.evaluate(async ({ kind, duration }) => {
    const d = window.__GAME_DEBUG__!;
    const paths = new Map<number, RecordedPath>();
    const t0 = performance.now();
    await new Promise<void>((done) => {
      const tick = (t: number) => {
        const delay = d.net.interpDelay;
        for (const e of d.entities) {
          if (e.kind !== kind || e.id === d.player!.id) continue;
          const path = paths.get(e.id) ?? { def: e.def, p: [] };
          path.p.push({ t, x: e.x, z: e.z, delay });
          paths.set(e.id, path);
        }
        if (performance.now() - t0 < duration) requestAnimationFrame(tick); else done();
      };
      requestAnimationFrame(tick);
    });
    return [...paths.values()];
  }, { kind, duration: ms });
}

const TOP_SPEED: Record<string, number> = { warrior: PLAYER_SPEED, mage: PLAYER_SPEED, ranger: PLAYER_SPEED, skirmisher: 5.4, cultist: 4.4, brute: 3.9, champion: 4.6 };

/**
 * `reversals`: one step against the direction both before and after it. A walker that turns round
 * keeps going the new way; only a correction goes back for a single frame.
 */
export function analysePaths(paths: readonly RecordedPath[]): { moved: number; frames: number; reversals: number; tooFast: number } {
  const r = { moved: 0, frames: 0, reversals: 0, tooFast: 0 };
  for (const { def, p } of paths) {
    r.frames = Math.max(r.frames, p.length);
    if (Math.max(...p.map((q) => Math.hypot(q.x - p[0]!.x, q.z - p[0]!.z))) > 0.5) r.moved++;
    const v = (k: number) => ({ x: p[k]!.x - p[k - 1]!.x, z: p[k]!.z - p[k - 1]!.z });
    for (let i = 3; i < p.length; i++) {
      // Three steps in more than a second and a half: whoever turns round meanwhile looks like stepping back.
      if (p[i]!.t - p[i - 3]!.t > 1500) continue;
      const a = v(i - 2), b = v(i - 1), c = v(i);
      if (Math.hypot(b.x, b.z) > 0.03 && a.x * b.x + a.z * b.z < 0 && b.x * c.x + b.z * c.z < 0) r.reversals++;
      if (Math.hypot(c.x, c.z) > ((TOP_SPEED[def] ?? 5) * 1.35 * (p[i]!.t - p[i - 1]!.t)) / 1000 + 0.12) r.tooFast++;
    }
  }
  return r;
}

/** The game socket behind the page's own origin, for bots that join the same world. */
export const wsUrl = (baseURL: string | undefined, lag = false): string => `${baseURL!.replace('http', 'ws')}${lag ? '/ws-lag' : '/ws'}`;

// ── Combat ──────────────────────────────────────────────────────────────────────

export interface LoggedEvent { at: number; ev: { e: string } & Record<string, unknown> }

/** Page time, to ask for everything that happened after it. */
export const mark = (page: Page): Promise<number> => page.evaluate(() => performance.now());

export const since = (page: Page, t: number): Promise<LoggedEvent[]> =>
  page.evaluate((from) => window.__GAME_DEBUG__!.events.filter((x) => x.at >= from), t) as unknown as Promise<LoggedEvent[]>;

/** Wait for a server event after `t`; fails with a readable list of what came instead. */
export async function waitEvent(page: Page, t: number, what: string, match: (ev: LoggedEvent['ev']) => boolean, timeout = 15_000): Promise<LoggedEvent> {
  const end = Date.now() + timeout;
  for (;;) {
    const list = await since(page, t);
    const hit = list.find((x) => match(x.ev));
    if (hit) return hit;
    if (Date.now() > end) throw new Error(`no ${what} within ${timeout} ms. Events: ${list.filter((x) => x.ev.e !== 'local:footstep').map((x) => `${x.ev.e}${x.ev.abil ? `:${String(x.ev.abil)}` : ''}${x.ev.reason ? `(${String(x.ev.reason)})` : ''}`).slice(-40).join(' ')}`);
    await page.waitForTimeout(60);
  }
}

/** Stand at (x, z) with fresh enemies and full bars, looking north. */
export async function stage(page: Page, x: number, z: number, o: { level?: number; reset?: boolean; god?: boolean } = {}): Promise<void> {
  await page.evaluate(({ x, z, o }) => {
    const d = window.__GAME_DEBUG__!;
    d.setMove(0, 0);
    if (o.level && d.player!.level !== o.level) d.dev({ k: 'level', level: o.level });
    if (o.reset ?? true) d.dev({ k: 'resetZone' });
    d.dev({ k: 'god', on: o.god ?? false });
    d.dev({ k: 'heal' });
    d.dev({ k: 'teleport', x, z });
  }, { x, z, o });
  await page.waitForFunction(({ x, z }) => {
    const d = window.__GAME_DEBUG__!;
    return d.player && Math.hypot(d.player.x - x, d.player.z - z) < 1.5 && d.entities.filter((e) => e.hostile && e.state !== 'dead').length >= 7 && d.entities.every((e) => e.hasView);
  }, { x, z });
  await page.waitForTimeout(250);
}

/** Esc closes windows one by one and then opens Settings, so stop as soon as none is left. */
export async function closeWindows(page: Page): Promise<void> {
  for (let i = 0; i < 6 && (await page.locator('.hud__windows .win:visible').count()) > 0; i++) {
    await page.keyboard.press('Escape');
    await page.waitForTimeout(250);
  }
  await expect(page.locator('.hud__windows .win:visible')).toHaveCount(0);
}

/** Select the nearest living enemy of a kind, face it, and return its id. */
export async function pick(page: Page, def: string): Promise<number> {
  const id = await page.evaluate((want) => {
    const d = window.__GAME_DEBUG__!;
    const e = d.entities.find((x) => x.def === want && x.state !== 'dead' && x.state !== 'evade');
    if (!e) return -1;
    d.setTarget(e.id);
    d.look(Math.atan2(e.x - d.player!.x, e.z - d.player!.z));
    return e.id;
  }, def);
  expect(id, `a living ${def}`).toBeGreaterThanOrEqual(0);
  return id;
}

/** Tag the nearest `n` enemies of a kind with the first ability and wait until they are all on top of me. */
export async function pull(page: Page, def: string, n: number, within = 5): Promise<void> {
  await expect(async () => {
    const left = await page.evaluate(({ def, n, within }) => {
      const d = window.__GAME_DEBUG__!;
      const pack = d.entities.filter((e) => e.def === def && e.state !== 'dead').slice(0, n);
      const idle = pack.find((e) => e.state !== 'combat');
      if (idle) { d.setTarget(idle.id); d.look(Math.atan2(idle.x - d.player!.x, idle.z - d.player!.z)); d.castAbility(d.player!.classId === 'ranger' ? 'quick_shot' : d.player!.classId === 'mage' ? 'arcane_blast' : 'taunt'); }
      return pack.filter((e) => e.state !== 'combat' || e.distance > within).length;
    }, { def, n, within });
    expect(left).toBe(0);
  }).toPass({ timeout: 30_000, intervals: [400] });
}

/** Wait for an effect to show on somebody. Start it before the blow: a short one may be over before a slow machine gets to ask. */
export function auraOn(page: Page, id: number, aura: string): Promise<unknown> {
  const seen = page.waitForFunction(({ id, aura }) => window.__GAME_DEBUG__!.entities.some((e) => e.id === id && e.auras.includes(aura)), { id, aura }, { polling: 40, timeout: 30_000 });
  // Whoever awaits it still gets the error; nobody else should trip over it when the test ends early.
  seen.catch(() => {});
  return seen;
}

export const KEY = (slot: number): string => `Digit${slot}`;

/**
 * Press an ability key and look at the very same call stack: what did the player get before any
 * network or frame could have helped? Then look at the hotbar after one frame.
 */
export async function pressAndLook(page: Page, slot: number): Promise<{ events: string[]; gcd: number; casting: string | null; hotbar: string[] }> {
  return page.evaluate(async (code) => {
    const d = window.__GAME_DEBUG__!;
    const n = d.events.length ? d.events[d.events.length - 1]!.at : 0;
    const t = performance.now();
    window.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true, cancelable: true }));
    window.dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true }));
    const events = d.events.filter((x) => x.at >= t && x.at >= n).map((x) => x.ev.e);
    const now = { events, gcd: d.gcdRemaining, casting: d.cast?.abil ?? null };
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const hotbar = [...document.querySelectorAll<HTMLElement>('.hb__slot')].map((e) => e.className);
    return { ...now, hotbar };
  }, KEY(slot));
}

/** Freeze on the next matching event, photograph that exact frame at full quality, carry on. */
export async function photograph(page: Page, name: string, event: string, act: () => Promise<unknown>, abil?: string, afterMs = 0): Promise<void> {
  await page.evaluate(([e, a, ms]) => window.__GAME_DEBUG__!.freezeOn(e as never, a ?? undefined, ms), [event, abil ?? null, afterMs] as const);
  await act();
  try {
    await page.waitForFunction(() => window.__GAME_DEBUG__!.frozen, null, { timeout: 30_000 });
    await snap(page, name);
  } finally { await page.evaluate(() => window.__GAME_DEBUG__!.freezeOn(null)); }
}

/** Let the page draw while `act` runs: without a graphics card it saves itself the trouble (see eyesShut.js). */
export async function withEyesOpen<T>(page: Page, act: () => Promise<T>): Promise<T> {
  const eyes = (on: boolean) => page.evaluate((v) => (window as unknown as { __eyes?: (on: boolean) => void }).__eyes?.(v), on);
  await eyes(true);
  try {
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))));
    return await act();
  } finally { await eyes(false); }
}

/** Pictures that really reach the screen per second, and what draws them. */
export async function drawnFps(page: Page, ms: number): Promise<{ fps: number; card: string }> {
  return withEyesOpen(page, () => page.evaluate(async (ms) => {
    const gl = document.querySelector<HTMLCanvasElement>('#view')!.getContext('webgl2')!, info = gl.getExtension('WEBGL_debug_renderer_info');
    const card = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    const t0 = performance.now();
    let n = 0, t = t0;
    while (t - t0 < ms) { t = await new Promise<number>((r) => { requestAnimationFrame(() => r(performance.now())); }); n++; }
    return { fps: (n * 1000) / (t - t0), card };
  }, ms));
}

/** Full-quality picture of whatever is on screen now. */
export async function snap(page: Page, name: string): Promise<void> {
  await page.evaluate(() => window.__GAME_DEBUG__!.quality('high'));
  await withEyesOpen(page, () => page.screenshot({ path: `tests/e2e/screenshots/${name}.png` }));
  await page.evaluate(() => window.__GAME_DEBUG__!.quality('low'));
}
