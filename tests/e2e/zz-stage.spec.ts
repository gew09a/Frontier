import { test } from '@playwright/test';
import { join } from './helpers.ts';
test('where does it hang', async ({ page }) => {
  test.setTimeout(150_000);
  await join(page, { classId: 'warrior', name: 'Hale', lag: true });
  const cdp = await page.context().newCDPSession(page), url = new Map<string, string>(); cdp.on('Debugger.scriptParsed', (e) => url.set(e.scriptId, e.url)); await cdp.send('Debugger.enable');
  let got: ((x: unknown) => void) | null = null; cdp.on('Debugger.paused', (e) => got?.(e));
  void page.evaluate(() => { const d = window.__GAME_DEBUG__!; d.setMove(0, 0); d.dev({ k: 'level', level: 10 }); d.dev({ k: 'resetZone' }); d.dev({ k: 'god', on: false }); d.dev({ k: 'heal' }); d.dev({ k: 'teleport', x: 0, z: 7 }); }).catch(() => {});
  for (let i = 0; i < 4; i++) {
    await new Promise((r) => setTimeout(r, 12_000)); const p = new Promise((r) => { got = r; }); await cdp.send('Debugger.pause'); const e = await Promise.race([p, new Promise((r) => setTimeout(() => r(null), 8000))]) as { callFrames: { functionName: string; location: { scriptId: string; lineNumber: number; columnNumber: number } }[] } | null;
    if (!e) { console.log('NOT PAUSED'); continue; }
    for (const f of e.callFrames.slice(0, 14)) { const src = (await cdp.send('Debugger.getScriptSource', { scriptId: f.location.scriptId })).scriptSource.split('\n')[f.location.lineNumber] ?? '', c = f.location.columnNumber; console.log('AT', i, f.functionName || '-', url.get(f.location.scriptId)?.split('/').pop(), c, '::', src.slice(Math.max(0, c - 150), c + 130).replace(/\s+/g, ' ')); }
    await cdp.send('Debugger.resume');
  }
});
