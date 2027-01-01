import type { ProvingState } from '@frontier/shared';
import { modeOf, type Side } from '@frontier/shared/proving';
import { mayBegin, mySide, personOf } from '../../game/proving.ts';
import { animate, div, flagOf, h, keepFocusOut, oneOf, shownOf, textOf } from '../dom.ts';
import type { Part, Ui } from '../ui.ts';
import { SIDE_NAMES, clock, fieldWords, isField, roundWords } from './words.ts';

/** The last seconds before the gates open are counted in the middle of the screen. */
const BIG_MS = 5000, GO_MS = 900;

/**
 * How the match stands: score, round and clock at the top, and in the middle whatever has to be read at once: the seconds before
 * the gates open, who has won, and what somebody who has fallen can do. Next to it the two buttons one always needs.
 */
export function createBoard(ui: Ui): Part {
  const { state, intents } = ui.g, el = div('pvb', ui.layers.dock), shown = shownOf(el);
  const score = div('pvb__score', el), west = div('pvb__side is-west', score), mid = div('pvb__mid', score), east = div('pvb__side is-east', score);
  const sides = ([west, east] as const).map((s) => ({ name: textOf(div('pvb__name', s)), won: textOf(div('pvb__won', s)), pips: div('pvb__pips', s), me: flagOf(s, 'is-mine') }));
  const onField = flagOf(el, 'is-field'), time = textOf(div('pvb__time', mid)), round = textOf(div('pvb__round', mid));
  const row = div('pvb__row', el);
  const button = (text: string, key: 'respawn' | 'town', go: () => void): { text(v: string): void; shown(on: boolean): void } => { const b = h('button', 'btn btn--plain pvb__btn', row, { type: 'button', tabindex: '-1' }), t = textOf(h('span', '', b)), k = textOf(div('keycap', b)); t(text); ui.onKeys(() => k(ui.key(key))); keepFocusOut(b); b.addEventListener('click', go); return { text: t, shown: shownOf(b) }; };
  const start = button('Start', 'respawn', () => intents.proving({ t: 'proving', do: 'start' }));
  button('Choose', 'town', () => ui.windows.toggle('proving'));
  const centre = div('pvb__centre', ui.layers.dock), big = div('pvb__big', centre), bigText = textOf(big), sub = textOf(div('pvb__sub', centre)), tone = oneOf(centre, 'is-'), centreShown = shownOf(centre);

  let pipsOf = '', lastSecond = -1, went = 0;
  /** One mark for everybody who takes part, out as long as he lies there. */
  const pips = (s: ProvingState): void => {
    const size = modeOf(s.mode).people, now = ([0, 1] as const).map((side) => { const l = s.people.filter((p) => p.in && p.side === side); return Array.from({ length: size }, (_, i) => (l[i] ? (state.entities.get(l[i]!.id)?.state === 'dead' ? 'x' : 'o') : '.')).join(''); }), key = now.join('|');
    if (key === pipsOf) return;
    pipsOf = key; now.forEach((t, i) => { sides[i]!.pips.replaceChildren(...[...t].map((c) => { const p = document.createElement('i'); if (c !== 'o') p.className = c === 'x' ? 'is-down' : 'is-none'; return p; })); });
  };
  const middle = (head: string, under: string, t: string): void => { centreShown(head !== '' || under !== ''); bigText(head); sub(under); tone(t); };

  return {
    update(_dt, now, srv) {
      const v = state.proving, me = state.me; shown(v !== null);
      if (!v || !me) { middle('', '', ''); return; }
      const { s } = v, mine: Side | null = mySide(v, me.id), left = s.until === null ? 0 : s.until - srv, mode = modeOf(s.mode), field = isField(s);
      onField(field);
      for (const i of [0, 1] as const) { sides[i]!.name(SIDE_NAMES[i]); sides[i]!.won(String(s.won[i])); sides[i]!.me(mine === i); }
      // Whoever has come in the middle of it, or lost his line, has a side already.
      const waits = !field && mine === null && personOf(v, me.id)?.side != null, looksOn = waits ? 'You fight from the next round' : 'You are watching';
      pips(s);
      time(s.phase === 'fighting' ? clock(left) : s.phase === 'countdown' ? 'Get ready' : s.phase === 'pause' ? 'Round over' : s.phase === 'over' ? (field ? 'Fight over' : 'Match over') : field ? 'Ready' : mode.name);
      round(field ? `${fieldWords(s)}${s.wave ? `, wave ${s.wave.n} of ${s.wave.of}` : ''}` : s.phase === 'waiting' ? 'Nobody is fighting' : `Round ${Math.min(s.round, mode.rounds)} of ${mode.rounds}`);
      start.text(s.phase === 'waiting' ? 'Start' : 'Start again'); start.shown(mayBegin(s, me.id));

      if (s.phase === 'countdown') {
        const n = Math.ceil(left / 1000);
        if (n !== lastSecond) { lastSecond = n; if (n > 0 && left <= BIG_MS && !ui.calm) animate(big, [{ scale: 1.35, opacity: 0.3 }, { scale: 1, opacity: 1 }], 240); }
        went = now; middle(n > 0 ? String(n) : '', mine === null ? looksOn : field ? (mode.against === 'boss' ? 'Walk up to him and strike, or he comes to you' : 'Strike first, or they come to you') : `You are ${SIDE_NAMES[mine]}. The gate opens at 0`, 'count');
      } else if (s.phase === 'fighting') {
        lastSecond = -1;
        if (now - went < GO_MS) middle('Fight!', '', 'go');
        else if (mine !== null && me.state === 'dead') middle('', s.people.filter((p) => p.in && p.side === mine).length > 1 ? field ? 'You have fallen. The others fight on' : 'You have fallen. The round goes on without you' : 'You have fallen', 'down');
        else if (mine === null && !field) middle('', looksOn, 'down');
        else middle('', '', '');
      } else if (s.phase === 'pause' || s.phase === 'over') {
        const w = roundWords(s, mine); middle(w.head, s.phase === 'pause' ? `The next round begins in ${Math.max(1, Math.ceil(left / 1000))}` : `${field ? '' : `${s.won[0]} to ${s.won[1]}. `}Press ${ui.key('respawn')} to fight again, or ${ui.key('town')} to change something`, w.tone || 'draw');
      } else middle('', `Press ${ui.key('respawn')} to start, or ${ui.key('town')} to choose what you fight as`, 'wait');
    },
  };
}
