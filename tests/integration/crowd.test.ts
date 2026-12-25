import { describe, expect, it } from 'vitest';
import { measureCrowd } from '../bots/crowd.ts';

/**
 * Dozens of players in one place, everybody walking about and in sight of everybody, and all of the country round them in sight as
 * well. The time is what the processor worked for a tick, so a busy machine makes no difference; a tick has 50 ms.
 */
describe('a crowd', () => {
  it.each([[60, 25, 60], [100, 38, 90]])('of %i in the square of Larkwell leaves the server time to spare and the lines air', async (players, tickMs, kb) => {
    const c = await measureCrowd('square', players, 12);
    console.log(JSON.stringify(c));
    expect(c.lost).toBe(0); expect(c.known.most).toBeGreaterThan(players);
    expect(c.tick.p95, 'the slowest twentieth of the ticks, ms of processor').toBeLessThan(tickMs);
    // 5.8 Mbit a second at the most, for a hundred people in one square.
    expect(c.kbPerSec.most, 'kB a second to one of them').toBeLessThan(kb);
  }, 180_000);
});
