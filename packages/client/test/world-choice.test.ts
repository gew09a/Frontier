import { afterEach, describe, expect, it, vi } from 'vitest';

/** The choice between the two worlds on the start screen: it must not depend on the server having been up when the page was, and nobody may be locked into a world that is not there. */
interface El { hidden: boolean; children: El[]; dataset: Record<string, string>; [k: string]: unknown }
const el = (): El => { const e: El = { hidden: false, children: [], dataset: {}, classList: { add() {}, remove() {}, toggle() {} }, style: {}, setAttribute() {}, addEventListener() {}, append(...c: El[]) { e.children.push(...c); }, appendChild(c: El) { e.children.push(c); return c; } }; return e; };
/** A page of this world, whose server gives these answers one after the other. */
async function page(world: string | undefined, answers: (() => Response)[]): Promise<{ choice: El; asked: () => number }> {
  vi.resetModules(); vi.useFakeTimers();
  let n = 0;
  vi.stubGlobal('frontierWorld', world); vi.stubGlobal('document', { createElement: el, createElementNS: el, documentElement: el() });
  vi.stubGlobal('fetch', async () => answers[Math.min(n++, answers.length - 1)]!());
  const { createWorldChoice } = await import('../src/game/worlds.ts'), choice = createWorldChoice(el() as never) as unknown as El;
  return { choice, asked: () => n };
}
const both = (): Response => Response.json({ worlds: ['aldermark', 'frontline'] }), one = (): Response => Response.json({}), down = (): Response => new Response('', { status: 502 }), gone = (): Response => { throw new TypeError('no line'); };
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('which world', () => {
  it('is offered as soon as the server answers, however long that takes', async () => {
    const { choice, asked } = await page(undefined, [gone, down, down, both]);
    await vi.advanceTimersByTimeAsync(3000); expect(choice.hidden).toBe(true);
    await vi.advanceTimersByTimeAsync(6000); expect(choice.hidden).toBe(false);
    const n = asked(); await vi.advanceTimersByTimeAsync(20_000); expect(asked()).toBe(n);
  });
  it('is not mentioned where there is only one', async () => { const { choice } = await page(undefined, [one]); await vi.advanceTimersByTimeAsync(5000); expect(choice.hidden).toBe(true); });
  it('can always be left for the first one, also where the second is not there any more', async () => {
    for (const answer of [one, down, gone]) { const { choice } = await page('frontline', [answer]); expect(choice.hidden).toBe(false); await vi.advanceTimersByTimeAsync(5000); expect(choice.hidden).toBe(false); vi.useRealTimers(); }
  });
});
