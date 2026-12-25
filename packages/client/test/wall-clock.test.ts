import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { SKY_DAY_MS, dayShare } from '@frontier/shared';
import { dayClock } from '../src/render/env/continent/day.ts';
import { wallNow } from '../src/wallClock.ts';
import { join, startServer, type TestServer } from './headless.ts';

/** Two clocks that are five hours apart, which is a quarter of a day here: morning on one of them is noon on the other. */
const APART = 5 * 3600_000;
let server: TestServer, onServer: { now: () => number };
beforeAll(async () => {
  const url = new URL('../../server/src/world/vale/night.ts', import.meta.url).href;
  onServer = (await import(/* @vite-ignore */ url) as { wallClock: typeof onServer }).wallClock;
  onServer.now = () => Date.now() + APART;
  server = await startServer(0);
}, 90_000);
afterAll(async () => { onServer.now = () => Date.now(); await server.close(); });

describe('a player whose own clock is wrong', () => {
  it('sees the hour and the weather the server goes by', async () => {
    const p = await join(server, 'warrior');
    try {
      const between = Math.abs(dayClock.now() - dayShare(onServer.now()));
      expect(Math.min(between, 1 - between) * SKY_DAY_MS).toBeLessThan(1000);
      expect(Math.abs(wallNow() - onServer.now())).toBeLessThan(1000);
    } finally { p.close(); }
  }, 30_000);
});
