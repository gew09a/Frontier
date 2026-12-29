import type { Browser, Page } from '@playwright/test';

/** The browser's own record of who had the processor: what lay between two pictures when they were furthest apart. */
interface Event { name: string; ph: string; ts: number; dur?: number; tdur?: number; pid: number; tid: number; args?: { name?: string } }

const CATEGORIES = ['-*', 'devtools.timeline', 'disabled-by-default-devtools.timeline', 'v8', 'devtools.timeline,v8', 'disabled-by-default-v8.gc', 'toplevel', 'gpu', '__metadata'];

export const listen = (browser: Browser, page: Page): Promise<void> => browser.startTracing(page, { categories: CATEGORIES });

/** For each of the n longest waits: how long, and on every thread of the page and the painter what took the most of it (ms on the clock / ms on the processor). */
export async function longest(browser: Browser, n: number): Promise<string[]> {
  const { traceEvents } = JSON.parse((await browser.stopTracing()).toString('utf8')) as { traceEvents: Event[] };
  const threads = new Map<string, string>(), key = (e: Event): string => `${e.pid}:${e.tid}`;
  for (const e of traceEvents) if (e.name === 'thread_name' && e.args?.name) threads.set(key(e), e.args.name);
  const pictures = traceEvents.filter((e) => e.name === 'FireAnimationFrame'), main = pictures[0] ? key(pictures[0]) : '', at = pictures.filter((e) => key(e) === main).map((e) => e.ts).sort((a, b) => a - b);
  const waits = at.slice(1).map((t, i) => ({ from: at[i]!, to: t })).sort((a, b) => b.to - b.from - (a.to - a.from)).slice(0, n);
  const began = at[0] ?? 0, whole = traceEvents.filter((e) => e.ph === 'X' && (e.dur ?? 0) > 1500);
  return waits.map((w) => {
    const by = new Map<string, Map<string, { ms: number; cpu: number }>>();
    for (const e of whole) {
      const ms = (Math.min(w.to, e.ts + e.dur!) - Math.max(w.from, e.ts)) / 1000;
      if (ms < 1.5) continue;
      const who = key(e) === main ? 'page' : threads.get(key(e)) ?? key(e), its = by.get(who) ?? new Map<string, { ms: number; cpu: number }>(), x = its.get(e.name) ?? { ms: 0, cpu: 0 };
      x.ms += ms; x.cpu += Math.min(ms, (e.tdur ?? 0) / 1000); its.set(e.name, x); by.set(who, its);
    }
    const said = [...by].map(([who, its]) => `${who}: ${[...its].sort((a, b) => b[1].ms - a[1].ms).slice(0, 7).map(([k, x]) => `${k} ${x.ms.toFixed(0)}/${x.cpu.toFixed(0)}`).join(', ')}`);
    return `${((w.to - w.from) / 1000).toFixed(0)} ms, ${((w.from - began) / 1e6).toFixed(1)} s in  | ${said.join(' | ') || 'nobody at work'}`;
  });
}

interface Layer { layerId: string; backendNodeId?: number; width: number; height: number; drawsContent: boolean; invisible?: boolean }

/** What the browser puts over the picture, in whole windows of it: a small graphics chip pays for every one of them again and again. The greatest first, by what they belong to. */
export async function layers(page: Page, seconds: number, n: number): Promise<string[]> {
  const cdp = await page.context().newCDPSession(page), size = page.viewportSize() ?? { width: 1, height: 1 }, whole = size.width * size.height, sum = new Map<number, { area: number; most: number; n: number }>();
  let now: Layer[] = [], looks = 0;
  cdp.on('LayerTree.layerTreeDidChange', (e: { layers?: Layer[] }) => { if (e.layers) now = e.layers; });
  await cdp.send('DOM.enable'); await cdp.send('DOM.getDocument', { depth: 0 }); await cdp.send('LayerTree.enable');
  for (let i = 0; i < seconds * 4; i++) {
    await page.waitForTimeout(250); looks++;
    const here = new Map<number, { area: number; n: number }>();
    for (const l of now) if (l.drawsContent && !l.invisible) { const x = here.get(l.backendNodeId ?? 0) ?? { area: 0, n: 0 }; x.area += (l.width * l.height) / whole; x.n++; here.set(l.backendNodeId ?? 0, x); }
    for (const [k, x] of here) { const s = sum.get(k) ?? { area: 0, most: 0, n: 0 }; s.area += x.area; s.most = Math.max(s.most, x.area); s.n++; sum.set(k, s); }
  }
  const names = new Map<string, { area: number; most: number; n: number }>();
  for (const [id, s] of sum) {
    const name = id === 0 ? 'nobody' : await cdp.send('DOM.describeNode', { backendNodeId: id }).then(({ node }) => { const at = node.attributes ?? [], c = at.indexOf('class'); return `${node.localName}.${c >= 0 ? at[c + 1] : ''}`; }, () => 'gone'), x = names.get(name) ?? { area: 0, most: 0, n: 0 };
    x.area += s.area; x.most = Math.max(x.most, s.most); x.n += s.n; names.set(name, x);
  }
  await cdp.detach();
  const all = [...names].sort((a, b) => b[1].area - a[1].area), total = all.reduce((a, [, s]) => a + s.area, 0) / looks;
  return [`layers over each other: ${total.toFixed(1)} windows`, ...all.slice(0, n).map(([k, s]) => `${(s.area / looks).toFixed(2)} windows (one at most ${s.most.toFixed(2)}), ${(s.n / looks).toFixed(1)} at a time  ${k}`)];
}
