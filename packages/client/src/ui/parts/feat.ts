import { ABILITIES, AT_HOME, RANK_NAMES, ranksOf } from '@frontier/shared';
import { KITS, KNACKS, lessonOf, plainOf } from '@frontier/shared/frontline';
import { animate, div, shownOf } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import { describe, myView } from '../logic/abilityText.ts';
import { keyOfEntry } from '../logic/barKeys.ts';
import type { Part, Ui } from '../ui.ts';

/** Read at a glance, and there as long as it is of use: at least so long, and at most so long. */
const LEAST_MS = 5000, MOST_MS = 26_000, RANK_MS = 6000, DONE_MS = 1100, FIGHT_MS = 5200, FRONT_MS = 9000;
/** Somebody to try it on is this close. */
const STRAW_M = 45;

/** Picture, what it is, its name, one sentence, and what to do with it: the one shape in which I am given something. */
export interface Plate { readonly el: HTMLElement; readonly art: HTMLElement; readonly tag: HTMLElement; readonly name: HTMLElement; readonly text: HTMLElement; readonly foot: HTMLElement }
export function createPlate(parent: HTMLElement, cls = ''): Plate {
  const el = div(`feat ${cls}`, parent), art = div('feat__art', el), body = div('feat__body', el);
  return { el, art, tag: div('feat__tag', body), name: div('feat__name', body), text: div('feat__text', body), foot: div('feat__foot', body) };
}
/** Words with keys among them: "Press {3}". */
export const withKeys = (into: HTMLElement, text: string): void => {
  into.replaceChildren(...text.split(/(\{[^}]+\})/).filter(Boolean).map((part): Node => { const key = /^\{(.+)\}$/.exec(part)?.[1]; if (!key) return document.createTextNode(part); const k = document.createElement('span'); k.className = 'keycap'; k.textContent = key; return k; }));
};

/** A new ability: what it does, where it lies, and somebody to try it on. Gone as soon as I have pressed it. */
export function createFeats(ui: Ui, top: HTMLElement, /** In the second world a rank comes in the middle of a war: the card waits for the big words, and does not stand there for half a minute. */ news: { readonly busyUntil: number } | null = null): Part {
  const { state } = ui.g, plate = createPlate(top, 'feat--ability'), shown = shownOf(plate.el);
  shown(false);
  const queue: { abil: string; rank: number }[] = [];
  let now_: { abil: string; rank: number; since: number; until: number; done: boolean } | null = null, foot = '';

  ui.on('learned', (ev) => { queue.push({ abil: ev.abil, rank: ev.rank }); });
  ui.on('local:zone', () => { queue.length = 0; });
  ui.on('local:cast', (ev) => {
    if (!now_ || now_.done || ev.abil !== now_.abil) return;
    now_.done = true; now_.until = performance.now() + DONE_MS;
    plate.el.classList.add('is-done');
    withKeys(plate.foot, 'That is the one.');
  });

  const show = (now: number): void => {
    // A whole book at once (a talent tree, the tools of whoever builds this) is one piece of news.
    const many = queue.length > 2 ? queue.splice(0) : null, next = many ? many.at(-1)! : queue.shift()!, knack = KNACKS[next.abil], def = ABILITIES[knack ? KITS[knack.kit].pair[1] : next.abil];
    if (!def) return;
    const better = !many && next.rank > 1;
    // The second world: what nobody has taught me I have come upon, and that is what it looks like.
    const found = AT_HOME || many || knack ? undefined : lessonOf(plainOf(def.classId, def.id))?.found?.text;
    now_ = { ...next, since: now, until: now + (better || many || knack ? RANK_MS : news ? FRONT_MS : MOST_MS), done: false };
    foot = '';
    plate.el.classList.remove('is-done');
    plate.art.className = `feat__art ${iconClass('ab', def.id)}`;
    plate.tag.textContent = many ? `${many.length} new abilities` : knack ? `You know it now: ${KITS[knack.kit].name}` : better ? 'You have got better at it' : found ? 'You have come upon something' : 'New ability';
    plate.name.textContent = many ? 'More than one can count' : knack ? knack.name : better && ranksOf(def) > 1 ? `${def.name} ${RANK_NAMES[next.rank]}` : def.name;
    plate.text.textContent = many ? 'They wait in your book of abilities.' : knack ? knack.text : found ?? describe(def, myView(state));
    shown(true);
    animate(plate.el, ui.calm ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, translate: '0 -26px', scale: 0.94 }, { opacity: 1, translate: '0 4px', scale: 1.01, offset: 0.7 }, { opacity: 1, translate: '0 0', scale: 1 }], 300, 'ease-out');
    if (!ui.calm) animate(plate.art, [{ filter: 'brightness(2.4)' }, { filter: 'none' }], 900);
  };
  /** What to do with it, as things stand. */
  const advice = (): string => {
    if (KNACKS[now_!.abil]) return 'It stays with you, whichever one you hold';
    const key = keyOfEntry(state.bar, now_!.abil, ui.key), me = state.me!;
    if (now_!.rank > 1) return key ? `Still on {${key}}` : `Press {${ui.key('spellbook')}} to find it`;
    if (!key) return `Press {${ui.key('spellbook')}} and drag it onto your bar`;
    const straw = [...state.entities.values()].some((e) => e.def === 'straw_man' && e.state !== 'dead' && Math.hypot(e.x - me.x, e.z - me.z) < STRAW_M);
    return straw ? `{${ui.key('targetNext')}} picks the Straw Man, {${key}} does the rest` : `It lies on {${key}}`;
  };

  let look = 0;
  return {
    update(_dt, now) {
      if (now_ && (now > now_.until || (queue.length > 0 && now > now_.since + LEAST_MS) || (state.self?.combat && !now_.done && now > now_.since + FIGHT_MS))) {
        now_ = null;
        shown(false);
        look = now + 260;
        return;
      }
      if (now < look || !state.me) return;
      look = now + 150;
      if (!now_ && queue.length > 0 && state.me.state !== 'dead' && !(news && now < news.busyUntil)) show(now);
      if (!now_ || now_.done) return;
      const words = advice();
      if (words !== foot) withKeys(plate.foot, foot = words);
    },
  };
}
