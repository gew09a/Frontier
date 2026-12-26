import { describe, expect, it } from 'vitest';
import { createRenewal, scriptOf } from '../src/game/renewal.ts';

const page = (name: string): string => `<!doctype html><html><head><script>window.x = 1</script>\n<script type="module" crossorigin src="/assets/${name}.js"></script><link rel="stylesheet" href="/assets/a.css"></head></html>`;

function tab(o: { own?: string | null; busy?: () => boolean; kept?: string | null; keeps?: boolean } = {}) {
  let html = page('one'), kept = o.kept ?? null, renewed = 0, clock = 0;
  const jobs: { at: number; fn: () => void }[] = [];
  const r = createRenewal({
    own: o.own === undefined ? '/assets/one.js' : o.own, page: async () => { if (html === '') throw new Error('away'); return html; }, busy: o.busy ?? (() => false), renew: () => { renewed++; },
    memory: { get: () => kept, set: (s) => { if (o.keeps === false) return false; kept = s; return true; } }, later: (fn, ms) => { jobs.push({ at: clock + ms, fn }); },
  });
  return {
    r, serve: (h: string) => { html = h; }, get renewed() { return renewed; }, get kept() { return kept; },
    async pass(ms: number) {
      const end = clock + ms;
      for (;;) {
        jobs.sort((a, b) => a.at - b.at);
        if (!jobs[0] || jobs[0].at > end) break;
        const j = jobs.shift()!; clock = j.at; j.fn(); await new Promise((f) => setTimeout(f, 0));
      }
      clock = end;
    },
  };
}

describe('a page that was open during an update', () => {
  it('knows the script of a page, of ours and of a built one', () => {
    expect(scriptOf(page('x9'))).toBe('/assets/x9.js');
    expect(scriptOf('<script type="module" src="/src/main.ts"></script>')).toBe('/src/main.ts');
    expect(scriptOf('<h1>Bad gateway</h1>')).toBeNull();
  });
  it('stays as it is after an ordinary break of the line', async () => {
    const t = tab(); t.r.look(); await t.pass(120_000);
    expect(t.renewed).toBe(0);
  });
  it('loads itself anew once', async () => {
    const t = tab(); t.serve(page('two')); t.r.look(); await t.pass(120_000); t.r.look(); await t.pass(120_000);
    expect(t.renewed).toBe(1); expect(t.kept).toBe('/assets/two.js');
  });
  it('asks again while the old server still answers beside the new one', async () => {
    const t = tab(); t.r.look(); await t.pass(5000); t.serve(page('two')); await t.pass(20_000);
    expect(t.renewed).toBe(1);
  });
  it('waits for the end of a fight or a sentence', async () => {
    let busy = true;
    const t = tab({ busy: () => busy }); t.serve(page('two')); t.r.look(); await t.pass(90_000);
    expect(t.renewed).toBe(0);
    busy = false; await t.pass(3000);
    expect(t.renewed).toBe(1);
  });
  it('never loads for ever: not for a page it has loaded for already, not where nothing can be kept, not at an error page', async () => {
    const stale = tab({ kept: '/assets/two.js' }); stale.serve(page('two')); stale.r.look(); await stale.pass(120_000);
    const bare = tab({ keeps: false }); bare.serve(page('two')); bare.r.look(); await bare.pass(120_000);
    const broken = tab(); broken.serve('<h1>Application failed to respond</h1>'); broken.r.look(); await broken.pass(120_000); broken.serve(''); broken.r.look(); await broken.pass(120_000);
    const unknown = tab({ own: null }); unknown.serve(page('two')); unknown.r.look(); await unknown.pass(120_000);
    expect([stale.renewed, bare.renewed, broken.renewed, unknown.renewed]).toEqual([0, 0, 0, 0]);
  });
});
