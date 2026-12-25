import { expect, test, type Page } from '@playwright/test';
import { AFAR_SMALL_M, AOI_ENTER } from '@frontier/shared';
import type { DebugBody } from '../../packages/client/src/debug/types.ts';
import { gather, STAGES, type CrowdPlace } from '../bots/crowd.ts';
import { join, read, snap, wsUrl } from './helpers.ts';

/**
 * The living, many of them and far away. Times are those of this machine's processor (the picture itself is not drawn, see
 * eyesShut.js): what our own code needs for a picture, which is the same work with any graphics card.
 *
 *   npx playwright test crowd                                   the limits: 60 players
 *   CROWD=25,60,100 CROWD_PLACES=square,road,fight npx ...      all of it, printed (CROWD_PROFILE=1: and where the time goes)
 */
const COUNTS = (process.env.CROWD ?? '60').split(',').map(Number), PLACES = (process.env.CROWD_PLACES ?? 'square,fight').split(',') as CrowdPlace[], PROFILE = process.env.CROWD_PROFILE === '1';
const SPOT: Readonly<Partial<Record<CrowdPlace, { dx: number; dz: number; yaw: number; pitch: number }>>> = { square: { dx: 0, dz: 21, yaw: Math.PI, pitch: 0.24 }, road: { dx: 5, dz: 49, yaw: Math.PI, pitch: 0.2 }, fight: { dx: 0, dz: 21, yaw: Math.PI, pitch: 0.3 } };

/**
 * Ms of our own code for a picture that 60 in sight cost more than the same place without them, on a machine that has to be the
 * graphics card as well (a machine with one needs about a third); calls and triangles are the same everywhere.
 */
const LIMIT = { more: 12, calls: 500, triangles: 2_800_000 };

const dev = (page: Page, cmd: object): Promise<void> => page.evaluate((c) => window.__GAME_DEBUG__!.dev(c as never), cmd);
async function inBriarvale(page: Page): Promise<void> {
  if (await read(page, (d) => d.zone) !== 'briarvale') await dev(page, { k: 'scene', id: 'briarvale' });
  await page.waitForFunction(() => window.__GAME_DEBUG__!.zone === 'briarvale' && window.__GAME_DEBUG__!.entities.length > 5 && !document.querySelector('.cover:not([hidden])'), null, { timeout: 180_000 });
  await dev(page, { k: 'god', on: true });
}

interface Row { kind: string; self: number; total: number }
/** Which of our functions the time went into, the dearest first. */
function dearest(profile: { nodes: { id: number; callFrame: { functionName: string; url: string; lineNumber: number }; children?: number[] }[]; samples?: number[] }): Row[] {
  const by = new Map(profile.nodes.map((n) => [n.id, n])), parent = new Map<number, number>(), self = new Map<string, number>(), total = new Map<string, number>(), name = (id: number): string => { const f = by.get(id)!.callFrame; return `${f.functionName || '(anonymous)'}:${f.lineNumber + 1}`; };
  for (const n of profile.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
  let busy = 0;
  for (const id of profile.samples ?? []) {
    const top = name(id);
    if (/^\((idle|program)/.test(top)) continue;
    busy++; self.set(top, (self.get(top) ?? 0) + 1);
    const seen = new Set<string>();
    for (let k: number | undefined = id; k !== undefined; k = parent.get(k)) seen.add(name(k));
    for (const s of seen) total.set(s, (total.get(s) ?? 0) + 1);
  }
  return [...total].map(([kind, n]) => ({ kind, total: (100 * n) / busy, self: (100 * (self.get(kind) ?? 0)) / busy })).sort((a, b) => b.total - a.total);
}

for (const place of PLACES) for (const count of COUNTS) test(`${count} players, ${place}: a picture stays cheap`, async ({ page, baseURL }) => {
  test.setTimeout(400_000);
  await join(page, { classId: 'warrior', name: 'Watcher', quality: 'high' });
  await inBriarvale(page);
  const spot = SPOT[place]!, sum = (own: object): number => Object.values(own as Record<string, number>).reduce((a, b) => a + b, 0);
  const blind = (on: boolean): Promise<void> => page.evaluate((b) => (window as unknown as { __blind?: (on: boolean) => void }).__blind?.(b), on);
  // The same place before anybody comes.
  await dev(page, { k: 'teleport', x: STAGES[place].x + spot.dx, z: STAGES[place].z + spot.dz });
  await page.evaluate((s) => window.__GAME_DEBUG__!.look(s.yaw, s.pitch), spot);
  await page.waitForTimeout(6000); await blind(true); await page.waitForTimeout(3000);
  await read(page, (d) => { d.frames(); }); await page.waitForTimeout(6000);
  const alone = sum((await read(page, (d) => d.frames()))!.own);
  await blind(false);
  const crowd = await gather(wsUrl(baseURL), place, count);
  try {
    await dev(page, { k: 'teleport', x: crowd.x + spot.dx, z: crowd.z + spot.dz });
    await page.waitForFunction((n) => window.__GAME_DEBUG__!.entities.filter((e) => e.kind === 'player' && e.hasView).length >= n, Math.min(count, 40), { timeout: 120_000 });
    await page.evaluate((s) => window.__GAME_DEBUG__!.look(s.yaw, s.pitch), spot);
    // Everybody dressed, and nothing painted from here on: the processor of this machine would be painting the shadows.
    await blind(true);
    await page.waitForFunction(() => window.__GAME_DEBUG__!.bodies.every((b) => b.there === 1), null, { timeout: 90_000 });
    await page.waitForTimeout(4000);
    const cdp = await page.context().newCDPSession(page);
    const heap = async (): Promise<number> => ((await cdp.send('Performance.getMetrics')).metrics.find((m) => m.name === 'JSHeapUsedSize')?.value ?? 0) / 2 ** 20;
    await cdp.send('Performance.enable');
    if (PROFILE) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 400 }); await cdp.send('Profiler.start'); }
    await read(page, (d) => d.frames());
    let garbage = 0, last = await heap();
    const bytes = await read(page, (d) => d.net.bytesIn), t0 = Date.now();
    const watch = async (ms: number): Promise<void> => { for (const until = Date.now() + ms; Date.now() < until;) { await page.waitForTimeout(400); const h = await heap(); if (h > last) garbage += h - last; last = h; } };
    await watch(10_000);
    // This machine plays the other players as well: with a hundred of them it may take a while until there are pictures enough.
    let f = await read(page, (d) => d.frames());
    for (let i = 0; !f && i < 3; i++) { await watch(20_000); f = await read(page, (d) => d.frames()); }
    if (!f) throw new Error('hardly a picture in a minute');
    const seconds = (Date.now() - t0) / 1000, kb = (await read(page, (d) => d.net.bytesIn) - bytes) / 1024 / seconds;
    const s = await read(page, (d) => ({ calls: d.drawCalls, tris: d.triangles, near: d.entities.length, bodies: d.bodies.length, on: d.bodies.filter((b) => b.onScreen).length, players: d.entities.filter((e) => e.kind === 'player').length, fighting: d.entities.filter((e) => e.state === 'combat').length, plates: document.querySelectorAll('.np:not([hidden])').length }));
    const own = sum(f.own);
    console.log(`crowd ${place} ${count}: own ${own.toFixed(1)} ms a picture, ${alone.toFixed(1)} without them (${Object.entries(f.own).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', ')}), median ${f.median} worst ${f.worst} longest ${f.longest} ms (${f.hitchIn}), ${s.calls} calls, ${(s.tris / 1000).toFixed(0)}k triangles, ${(garbage / seconds).toFixed(1)} MB/s garbage, ${kb.toFixed(0)} kB/s; ${s.players} players, ${s.near} near, ${s.bodies} bodies, ${s.on} on screen, ${s.plates} names, ${s.fighting} fighting`);
    if (PROFILE) { const { profile } = await cdp.send('Profiler.stop'); for (const r of dearest(profile as never).slice(0, 60)) console.log(`   ${r.total.toFixed(1).padStart(5)} % ${r.self.toFixed(1).padStart(5)} % self  ${r.kind}`); }
    await blind(false);
    await snap(page, `crowd-${place}-${count}`);
    expect(s.players).toBeGreaterThan(Math.min(count, 40));
    if (count === 60) { expect(own - alone).toBeLessThan(LIMIT.more); expect(s.calls).toBeLessThan(LIMIT.calls); expect(s.tris).toBeLessThan(LIMIT.triangles); }
  } finally { await crowd.stop(); }
});

test('whoever stands in the meadow was there before one could see him', async ({ page }) => {
  test.setTimeout(300_000);
  await join(page, { classId: 'ranger', name: 'Wanderer' });
  await inBriarvale(page);
  await dev(page, { k: 'teleport', x: 2, z: 70 });
  await page.waitForTimeout(6000);
  // Along the north road at four times the pace, looking ahead.
  await dev(page, { k: 'speed', factor: 4 });
  await page.evaluate(() => { window.__GAME_DEBUG__!.look(Math.PI, 0.14); });
  const { seen, frames, gone } = await page.evaluate(async () => {
    const d = window.__GAME_DEBUG__!, first = new Map<number, { def: string; known: number; drawn: number; pixels: number; jump: number; was: number }>(), begun = performance.now(), from = d.player!.z;
    const known = new Set(d.bodies.map((b) => b.id));
    let frames = 0;
    d.setMove(0, -1);
    await new Promise<void>((done) => {
      const look = (): void => {
        frames++;
        for (const b of d.bodies as DebugBody[]) {
          if (known.has(b.id) || b.dead) continue;
          const f = first.get(b.id) ?? { def: b.def, known: b.distance, drawn: 0, pixels: 0, jump: 0, was: 0 };
          first.set(b.id, f);
          if (b.there > 0 && f.drawn === 0) { f.drawn = b.distance; f.pixels = b.pixels; }
          // The most of a body that came into the picture from one frame to the next, in pixels of its height. Beside the camera there is no such height.
          f.jump = Math.max(f.jump, b.onScreen ? (b.there - f.was) * b.pixels : 0); f.was = b.there;
        }
        if (performance.now() - begun < 9000) requestAnimationFrame(look); else done();
      };
      requestAnimationFrame(look);
    });
    d.setMove(0, 0);
    return { seen: [...first.values()], frames, gone: from - d.player!.z };
  });
  console.log(`${gone.toFixed(0)} m in ${frames} pictures; came into sight on the way: ${seen.map((s) => `${s.def} ${s.known.toFixed(0)} m, drawn from ${s.drawn.toFixed(0)} m, ${s.pixels.toFixed(0)} pixels high, ${s.jump.toFixed(1)} at once`).join('; ')}`);
  expect(gone).toBeGreaterThan(60);
  expect(seen.length).toBeGreaterThan(3);
  const drawn = seen.filter((s) => s.drawn > 0);
  for (const s of drawn) {
    // Told of at the edge of sight, and drawn long before one has to do with it: also at four times the pace, 26 m in the second a body is built in.
    expect(s.known, s.def).toBeGreaterThan(AFAR_SMALL_M - 30); expect(s.drawn, s.def).toBeGreaterThan(AOI_ENTER + 5);
    // Nobody is suddenly there: a sixth of a man's height at that distance is nothing one could point at.
    expect(s.jump, s.def).toBeLessThan(6);
  }
  expect(drawn.length).toBeGreaterThan(3);
});

test('nobody waits in front of the first picture of a country', async ({ page }) => {
  test.setTimeout(400_000);
  // Without this the painter of this machine is spared the work, and there is nothing to see.
  await join(page, { classId: 'mage', name: 'Newcomer', quality: 'high', prime: true, scene: 'briarvale' });
  const look = async (where: string): Promise<{ longest: number; render: number }> => {
    // Nothing is painted from here on, or `render` waits for the painter: a picture takes him a second.
    await page.evaluate(() => (window as unknown as { __blind?: (on: boolean) => void }).__blind?.(true));
    const had = await read(page, (d) => { d.frames(); return d.held; });
    // Once round, and a few steps: whatever is behind one has to be there as well.
    for (let i = 0; i < 12; i++) { await page.evaluate((a) => { window.__GAME_DEBUG__!.look(a, 0.15); window.__GAME_DEBUG__!.setMove(Math.sin(a), Math.cos(a)); }, (i / 12) * Math.PI * 2); await page.waitForTimeout(700); }
    await page.evaluate(() => window.__GAME_DEBUG__!.setMove(0, 0));
    const f = (await read(page, (d) => d.frames()))!, a = await read(page, (d) => d.arrival), has = await read(page, (d) => d.held);
    await page.evaluate(() => (window as unknown as { __blind?: (on: boolean) => void }).__blind?.(false));
    console.log(`arrived in ${where} after ${(a.ms / 1000).toFixed(1)} s, ${a.whole ? 'with everything' : 'NOT with everything'}: ${f.frames} pictures, longest ${f.longest} ms (${f.hitchIn} ${f.hitchPart}), worst hundredth ${f.worst} ms; longest of each: ${Object.entries(f.peak).map(([k, v]) => `${k} ${v}`).join(', ')}; new for the card since: ${has.programs - had.programs} programs of ${has.programs}, ${has.geometries - had.geometries} geometries of ${has.geometries}, ${has.textures - had.textures} textures of ${has.textures}`);
    return { longest: f.longest, render: f.peak.render };
  };
  await page.waitForFunction(() => window.__GAME_DEBUG__!.zone === 'briarvale' && !document.querySelector('.cover:not([hidden])'), null, { timeout: 240_000 });
  const home = await look('Larkwell');
  await dev(page, { k: 'goto', to: 'wethercross' });
  await page.waitForFunction(() => window.__GAME_DEBUG__!.zone === 'continent' && !document.querySelector('.cover:not([hidden])'), null, { timeout: 240_000 });
  const abroad = await look('Wethercross');
  // A fifth of a second on a painter without a card; on the owner's first evening it was 1.2 and 1.7 s on a real one.
  expect(home.render).toBeLessThan(200); expect(abroad.render).toBeLessThan(200);
});
