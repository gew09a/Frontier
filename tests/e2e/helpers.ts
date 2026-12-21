import { expect, type Page } from '@playwright/test';
import { PLAYER_SPEED } from '@frontier/shared';
import type { GameDebug } from '../../packages/client/src/debug/types.ts';

export interface JoinOptions { name?: string; classId?: 'warrior' | 'mage' | 'ranger'; /** Default low. */ quality?: 'low' | 'high'; lag?: boolean; scene?: string }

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

export interface PathPoint { t: number; x: number; z: number }
export interface RecordedPath { def: string; p: PathPoint[] }

/** Record where every other entity of one kind is drawn, frame by frame. */
export function recordPaths(page: Page, kind: 'enemy' | 'player', ms: number): Promise<RecordedPath[]> {
  return page.evaluate(async ({ kind, duration }) => {
    const d = window.__GAME_DEBUG__!;
    const paths = new Map<number, RecordedPath>();
    const t0 = performance.now();
    await new Promise<void>((done) => {
      const tick = (t: number) => {
        for (const e of d.entities) {
          if (e.kind !== kind || e.id === d.player!.id) continue;
          const path = paths.get(e.id) ?? { def: e.def, p: [] };
          path.p.push({ t, x: e.x, z: e.z });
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
      const a = v(i - 2), b = v(i - 1), c = v(i);
      if (Math.hypot(b.x, b.z) > 0.03 && a.x * b.x + a.z * b.z < 0 && b.x * c.x + b.z * c.z < 0) r.reversals++;
      if (Math.hypot(c.x, c.z) > ((TOP_SPEED[def] ?? 5) * 1.35 * (p[i]!.t - p[i - 1]!.t)) / 1000 + 0.12) r.tooFast++;
    }
  }
  return r;
}
