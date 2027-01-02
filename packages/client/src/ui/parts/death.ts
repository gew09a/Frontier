import { div, h, keepFocusOut, shownOf, textOf } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import { blowName, riseHint } from '../logic/blows.ts';
import { amount } from '../logic/format.ts';
import type { Part, Ui } from '../ui.ts';

export interface DeathOverlay extends Part { readonly open: boolean; respawn(): void }

/** A beat to see yourself fall before the screen closes in. */
const DELAY_MS = 900, /** What he has lost is told in the moment he falls. */ LOST_MS = 1500;

export function createDeath(ui: Ui): DeathOverlay {
  const { state, intents } = ui.g;
  const el = div('dead', ui.layers.over);
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', 'You died');
  const shown = shownOf(el);
  shown(false);
  const box = div('dead__box', el);
  div(`dead__skull ${iconClass('gl', 'skull')}`, box);
  div('dead__title', box, 'You have fallen');
  const cause = textOf(div('dead__cause', box));
  const btn = h('button', 'btn btn--big', box, { type: 'button' });
  btn.append('Rise again');
  const riseKey = textOf(div('keycap', btn));
  const hint = textOf(div('dead__hint', box));
  keepFocusOut(btn);
  // The buttons in the corner are under the veil.
  const tell = h('button', 'dead__tell', box, { type: 'button', text: 'Something wrong? Tell the developer' });
  const tellKey = textOf(div('keycap', tell));
  // Enter always does it, whatever became of the other key.
  ui.onKeys(() => { riseKey(ui.key('respawn') || 'Enter'); tellKey(ui.key('feedback')); });
  keepFocusOut(tell);
  tell.addEventListener('click', () => ui.windows.toggle('feedback', true));

  let killer = '', since = 0, asked = 0, open = false;
  let last: { src: number; abil: string | null; amt: number } | null = null;
  ui.on('dmg', (ev) => { if (ev.dst === state.me?.id && ev.amt > 0) last = { src: ev.src, abil: ev.abil, amt: ev.amt }; });
  ui.on('death', (ev) => {
    if (ev.id !== state.me?.id) return;
    const by = ev.by === null ? undefined : state.entities.get(ev.by);
    const abil = last?.abil ? blowName(last.abil, state.dungeon) : null;
    killer = by && by.id !== ev.id ? `${by.name} landed the last blow${last ? `: ${abil ?? 'a strike'} for ${amount(last.amt)}` : ''}.` : last && abil ? `It was ${abil}, for ${amount(last.amt)}.` : '';
  });

  const respawn = () => {
    const now = performance.now();
    if (!open || now - asked < 600) return;
    asked = now;
    intents.respawn();
  };
  btn.addEventListener('click', respawn);

  return {
    get open() { return open; },
    respawn,
    update(_dt, now) {
      const dead = state.me?.state === 'dead' && /* On the Proving Ground one lies until the round is over, and sees how it goes on. */ state.proving === null;
      if (!dead) { since = 0; if (open) { open = false; shown(false); last = null; killer = ''; } return; }
      if (since === 0) since = now;
      if (!open && now - since > DELAY_MS) { open = true; cause(killer); hint(riseHint(state.dungeon, state.lost && state.lost.at > since - LOST_MS ? state.lost.text : '')); shown(true); }
    },
  };
}
