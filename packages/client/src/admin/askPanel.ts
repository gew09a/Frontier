import type { DirectiveRecord } from '@frontier/shared/admin';
import { span } from '../ui/logic/siege.ts';
import { failure } from './api.ts';
import type { Desk } from './desk.ts';
import { button, div, h, p, segments, tell } from './kit.ts';
import { ago } from './words.ts';

const NAMES = { mock: 'Scripted', openai: 'AI model' } as const;

/** "Ask the DM now", who would answer, and when it speaks up by itself. */
export function createAskPanel(desk: Desk, mount: HTMLElement, got: (r: DirectiveRecord) => void): { update(): void } {
  const el = h('section', 'askp', mount, { 'aria-label': 'Ask the DM' });
  h('h2', 'rail__h', el, { text: 'Ask for a proposal' });
  const who = div('', el), why = div('askp__why', el);
  const go = button('Ask the DM now', 'b--brass', el, () => void run());
  const next = p('askp__p', el, ''), last = p('askp__e', el, '');
  let chosen: 'mock' | 'openai' | null = null, drawn = '', since = 0, timer = 0;

  const run = async () => {
    if (since || !chosen) return;
    since = Date.now();
    timer = window.setInterval(update, 1000);
    update();
    try { const r = await desk.api.run(chosen); tell('The DM has made a proposal.'); await desk.refresh(); got(r); } catch (err) {
      const f = failure(err);
      tell(f.code === 'busy' ? 'The DM is already working on a proposal.' : f.message, 'bad');
      void desk.refresh();
    }
    since = 0;
    window.clearInterval(timer);
    update();
  };

  const update = () => {
    const s = desk.status;
    el.hidden = !s;
    if (!s) return;
    chosen ??= s.defaultProvider;
    if (!s.providers.find((x) => x.id === chosen)?.available) chosen = s.providers.find((x) => x.available)?.id ?? null;
    const key = JSON.stringify([s.providers, chosen]);
    if (key !== drawn) {
      drawn = key;
      who.replaceChildren(segments('Who should answer', s.providers.map((x) => ({ id: x.id, label: NAMES[x.id], off: !x.available })), chosen ?? '', (v) => { chosen = v as 'mock' | 'openai'; drawn = ''; update(); }));
      const mine = s.providers.find((x) => x.id === chosen);
      why.replaceChildren();
      if (mine?.model) p('', why, `Uses ${mine.model}. This can take a minute or two.`);
      for (const x of s.providers) if (!x.available) p('', why, `${NAMES[x.id]} is not available: ${x.reason ?? 'no reason given'}`);
    }
    const busy = since > 0 || s.running;
    go.disabled = busy || !chosen;
    go.textContent = busy ? `The DM is thinking${since ? ` (${Math.round((Date.now() - since) / 1000)} s)` : '…'}` : 'Ask the DM now';
    const o = desk.overview, day = s.schedule.nextAtDay;
    next.textContent = !s.schedule.enabled ? 'It does not propose anything by itself.' : day !== null && o ? `By itself every ${s.schedule.everyDays} game days, next in ${span(Math.max(0, ((day - o.day) / o.daysPerRealHour) * 3_600_000))}.` : `By itself every ${s.schedule.everyDays} game days.`;
    last.textContent = s.lastError ? `Last attempt failed ${ago(s.lastError.at, Date.now())}: ${s.lastError.message}` : '';
  };
  return { update };
}
