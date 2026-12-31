import { afterEach, describe, expect, it, vi } from 'vitest';

/** What the server of a world says of it has to be known before the page is laid out: it is remembered, and the page comes once more, once. */
const shelf = (): Storage & { m: Map<string, string> } => { const m = new Map<string, string>(); return { m, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, removeItem: (k: string) => { m.delete(k); } } as never; };
const kept = shelf(), tab = shelf(); let reloads = 0, address = 'https://game.test/';
/** As index.html does it. */
async function page(world?: string): Promise<typeof import('../src/game/worlds.ts') & typeof import('../src/game/said.ts')> {
  vi.resetModules();
  const said = JSON.parse(kept.getItem('frontier.said') ?? '{}');
  vi.stubGlobal('localStorage', kept); vi.stubGlobal('sessionStorage', tab); vi.stubGlobal('frontierWorld', world); vi.stubGlobal('frontierSaid', said);
  vi.stubGlobal('frontierFront', new URL(address).searchParams.get('front') || said[world ?? '']?.front || undefined);
  vi.stubGlobal('location', { get href() { return address; }, get search() { return new URL(address).search; }, reload: () => { reloads++; } });
  vi.stubGlobal('history', { state: null, replaceState: (_: unknown, __: string, u: URL) => { address = String(u); } });
  return { ...(await import('../src/game/worlds.ts')), ...(await import('../src/game/said.ts')) };
}
afterEach(() => { vi.unstubAllGlobals(); kept.m.clear(); tab.m.clear(); reloads = 0; address = 'https://game.test/'; });

describe('what a server has said of its world', () => {
  it('nothing: the page stays as it is', async () => { expect((await page('frontline')).asTold({})).toBe(true); expect((await page()).asTold({ old: false })).toBe(true); expect(reloads).toBe(0); });
  it('something: the page comes once more, and then it is laid out for it', async () => {
    expect((await page('frontline')).asTold({ front: true, land: true })).toBe(false); expect(reloads).toBe(1);
    const p = await page('frontline'), { FRONT_ON } = await import('@frontier/shared');
    expect(FRONT_ON).toBe(true); expect(p.said().land).toBe(true); expect(p.asTold({ front: true, land: true })).toBe(true); expect(reloads).toBe(1);
    // Switched off again on the server.
    expect((await page('frontline')).asTold({})).toBe(false); expect((await page('frontline')).asTold({})).toBe(true); expect(reloads).toBe(2);
  });
  it('our own bodies are kept where the server says so, and nothing is asked for', async () => {
    let asked = 0; vi.stubGlobal('__ART__', '/assets/art/index-0.json'); vi.stubGlobal('fetch', async () => { asked++; return new Response('', { status: 404 }); });
    kept.setItem('frontier.said', JSON.stringify({ aldermark: { old: true } }));
    await page(); await (await import('../src/render/models/store.ts')).loadArt(); expect(asked).toBe(0);
    await page('frontline'); await (await import('../src/render/models/store.ts')).loadArt(); expect(asked).toBe(1);
  });
  it('is kept for each world by itself', async () => {
    (await page('frontline')).asTold({ front: true }); (await page()).asTold({ old: true });
    expect((await page()).said()).toMatchObject({ old: true, front: false }); expect((await page('frontline')).said()).toMatchObject({ old: false, front: true });
  });
  it('wins over the front in the address, and never goes round in circles', async () => {
    address = 'https://game.test/?front=1&x=2';
    expect((await page('frontline')).asTold({})).toBe(false); expect(address).toBe('https://game.test/?x=2'); expect((await page('frontline')).asTold({})).toBe(true);
    // A browser that takes everything and keeps nothing.
    const lost = { ...shelf(), getItem: () => null }; reloads = 0;
    for (let i = 0; i < 3; i++) { const p = await page('frontline'); vi.stubGlobal('localStorage', lost); p.asTold({ land: true }); }
    expect(reloads).toBe(1);
  });
});
