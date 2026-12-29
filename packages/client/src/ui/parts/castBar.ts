import { ABILITIES, SLIDE_CAST_MS, WORLD_ABILITIES, type AbilityDef } from '@frontier/shared';
import { animate, div, oneOf, shownOf, textOf } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import { ENDLESS_MS, castText } from '../logic/format.ts';
import type { Part, Ui } from '../ui.ts';

type Phase = 'off' | 'casting' | 'done' | 'cancelled' | 'interrupted';
const LINGER: Readonly<Record<Phase, number>> = { off: 0, casting: 0, done: 260, cancelled: 320, interrupted: 750 };

/** My own cast. Driven by the local prediction, so it starts on key-down and always reaches the end. */
export function createCastBar(ui: Ui): Part {
  const { state } = ui.g;
  const el = div('cb', ui.layers.dock);
  el.hidden = true;
  const art = div('cb__icon ic', el);
  const track = div('cb__track', el);
  const slide = div('cb__slide', track);
  const fill = div('cb__fill', track);
  const name = textOf(div('cb__name', track)), time = textOf(div('cb__time', track));
  const white = div('cb__flash', track);
  const shown = shownOf(el), look = oneOf(el, 'is-');
  let phase: Phase = 'off';
  let abil = '', start = 0, until = 0, progress = 0, last = -1;

  const write = (p: number) => {
    const q = Math.round(p * 600);
    if (q !== last) { last = q; fill.style.transform = `translateX(${q / 6 - 100}%)`; }
  };
  const enter = (p: Phase, now: number) => {
    phase = p;
    until = now + LINGER[p];
    look(p === 'casting' ? '' : p);
    if (p === 'done') {
      write(1); time('');
      animate(white, [{ opacity: ui.g.settings.reduceFlashing ? 0.35 : 1 }, { opacity: 0 }], 260);
      if (!ui.calm) animate(el, [{ scale: 1 }, { scale: 1.05 }, { scale: 1 }], 180);
    } else if (p === 'interrupted') {
      write(1); name('Interrupted'); time('');
      if (!ui.calm) animate(el, [0, -9, 8, -6, 5, -3, 0].map((x) => ({ translate: `${x}px 0` })), 340);
    } else if (p === 'cancelled') time('');
  };

  ui.on('local:castEnd', (ev) => { if (phase === 'casting' && ev.abil === abil) enter(ev.completed ? 'done' : 'cancelled', performance.now()); });
  // Arrives right after the local end of the same cast: now we know somebody else ended it.
  ui.on('castStop', (ev) => {
    if (ev.src === state.me?.id && (ev.reason === 'interrupted' || ev.reason === 'stunned') && phase !== 'done') { shown(true); enter('interrupted', performance.now()); }
  });

  return {
    update(_dt, now, srv) {
      const c = state.cast;
      if (c && (phase !== 'casting' || c.abil !== abil || c.start !== start)) {
        abil = c.abil; start = c.start; progress = 0; last = -1;
        const work = (WORLD_ABILITIES as Readonly<Record<string, AbilityDef>>)[abil], def = work ?? ABILITIES[abil];
        name(`${def?.name ?? 'Working'}${c.end - c.start > ENDLESS_MS ? ', alone' : ''}`);
        art.className = `cb__icon ${work ? iconClass('mk', abil === 'use_crate' ? 'crate' : abil === 'use_engine' || abil === 'use_standard' ? 'fire' : 'hand') : iconClass('ab', abil)}`;
        el.dataset.school = def?.school ?? 'physical';
        // Work with your hands ends with the first step, up to the last moment.
        slide.hidden = !!work;
        slide.style.width = `${(SLIDE_CAST_MS / Math.max(1, c.end - c.start)) * 100}%`;
        enter('casting', now);
      } else if (!c && phase === 'casting') enter('cancelled', now);
      if (phase === 'off') return;
      shown(true);
      if (c && phase === 'casting') {
        // Clock corrections may step back a few ms; the bar never does.
        progress = Math.max(progress, Math.min(1, (srv - c.start) / Math.max(1, c.end - c.start)));
        write(progress);
        time(castText(c.end - srv));
      } else if (now >= until) { phase = 'off'; shown(false); look(''); }
    },
  };
}
