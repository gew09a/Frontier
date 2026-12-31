import { AT_HOME, type DevCommand, type OwnSwitch } from '@frontier/shared';
import type { Ui } from '../../ui.ts';
import { button, group, note, steps, tick } from './kit.ts';

/** What I can switch on for myself, until I leave. */
export function myselfPage(ui: Ui, page: HTMLElement): { draw(): void } {
  const { state, intents } = ui.g, send = (cmd: DevCommand): void => intents.dev(cmd);
  const a = group(page, 'Until I leave'), own = (what: OwnSwitch, text: string) => ({ what, box: tick(a, text, false, (on) => send({ k: 'self', what, on })) });
  a.classList.add('dev__row--ticks');
  const god = tick(a, 'Nothing hurts me', false, (on) => send({ k: 'god', on }));
  // These three are the desk's (server, dev/own.ts).
  const mine = state.desk === null ? [] : [own('oneBlow', 'One blow kills'), own('unnoticed', 'Enemies do not notice me'), own('unseen', 'Players do not see me')];
  const fly = tick(a, 'Fly', false, () => intents.fly());
  note(a, `Flying: forward goes where you look, ${ui.key('jump', true) || 'Space'} up, ${ui.key('descend', true) || 'X'} down, Shift faster. Friends still see your name on their list.`);
  const b = group(page, 'How fast'), speed = steps(b, 'Walking and flying', [1, 2, 4, 8], (factor) => { send({ k: 'speed', factor }); if (!state.desk) speed.show(factor); }), xp = AT_HOME ? steps(b, 'Experience', [1, 2, 5, 10, 50], (factor) => send({ k: 'xp', factor })) : null;
  const c = group(page, 'Now');
  button(c, 'Heal me', () => send({ k: 'heal' }), true);
  button(c, 'Teach me everything', () => send(AT_HOME ? { k: 'learnAll', rank: 10 } : { k: 'front', do: 'learn' }), true);
  // Over there: so much of what one tells of has been done, or none of it, and nothing learned.
  if (!AT_HOME) { button(c, 'Fifteen points', () => send({ k: 'front', do: 'firsts', n: 15 }), true); button(c, 'As on the first day', () => { send({ k: 'front', do: 'learn', n: 0 }); send({ k: 'front', do: 'firsts', n: 0 }); }, true); }
  button(c, 'Talent points back', () => send({ k: 'respec' }), true);
  return {
    draw() {
      fly.el.checked = (state.me?.mount ?? null) !== null;
      const s = state.desk?.self;
      if (!s) return;
      god.el.checked = s.god;
      for (const m of mine) m.box.el.checked = s[m.what];
      speed.show(s.speed); xp?.show(s.xp);
    },
  };
}
