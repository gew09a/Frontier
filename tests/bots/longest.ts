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
