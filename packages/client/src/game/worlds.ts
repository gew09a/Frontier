import { AT_HOME, FRONT_ON, NEAR_ON, WORLD, WORLDS, isWorldId, type WorldId } from '@frontier/shared';
import { div, h } from '../ui/dom.ts';
import { reload } from './looks.ts';
import { remember, said, wordsOf, type Said } from './said.ts';

/**
 * The game's two worlds, as the page knows them. Which one this page is has been settled before its first module ran
 * (index.html): most of a world's data is laid out while modules are loaded, so the other one is a page loaded anew.
 * Remembered twice: by the tab, which comes back to where it was after a reload, and by the browser, for the next visit.
 */
const KEY = 'frontier.game';
/** Where the server of this world answers: the first one's own address, or behind it (server http/neighbour.ts). */
const DOOR = AT_HOME ? '' : `/${WORLD.id}`;
export const apiPath = (path: string): string => DOOR + path;
export const socketPath = (path = '/ws'): string => DOOR + path;
/** What belongs to one world only is remembered under a name of its own. The Aldermark's are what they always were. */
export const worldKey = (key: string): string => (AT_HOME ? key : `${key}.${WORLD.id}`);

export function goTo(id: WorldId): void {
  if (id === WORLD.id) return;
  for (const shelf of [() => localStorage, () => sessionStorage]) try { shelf().setItem(KEY, id); } catch { /* then the address says it */ }
  const url = new URL(location.href); url.searchParams.delete('world');
  // Where nothing can be kept, only the address is left to tell the next page.
  try { if (sessionStorage.getItem(KEY) !== id) url.searchParams.set('world', id); } catch { url.searchParams.set('world', id); }
  history.replaceState(null, '', url);
  reload();
}

/**
 * The server of this world says which front is fought here (shared frontline/outposts/switch.ts), whose trees stand in it and whose bodies are worn (said.ts). A page that was laid out for
 * something else is loaded anew, once: false, it is on its way. Where nothing can be kept it stays as it is.
 */
export function asTold(info: Said): boolean {
  const words = wordsOf(info), url = new URL(location.href), asked = !AT_HOME && (((info.front === true) !== FRONT_ON && url.searchParams.has('front')) || ((info.near === true) !== NEAR_ON && url.searchParams.has('near')));
  let anew = asked;
  if (remember(WORLD.id, info) && words !== wordsOf(said())) try { const key = 'frontier.told'; anew ||= sessionStorage.getItem(key) !== WORLD.id + words; sessionStorage.setItem(key, WORLD.id + words); } catch { /* then as it is */ }
  if (!anew) return true;
  url.searchParams.delete('front'); url.searchParams.delete('near'); history.replaceState(null, '', url); reload(); return false;
}
/** Asked ahead, while the choice is on the screen: then the page of the other world is laid out the right way at once. */
async function hear(id: WorldId): Promise<void> {
  try { const r = await fetch(`${id === 'aldermark' ? '' : `/${id}`}/api/config`, { cache: 'no-store', signal: AbortSignal.timeout(8000) }); if (r.ok) remember(id, (await r.json()) as Said); } catch { /* then it hears it when it gets there */ }
}

/** Whether there is a second world behind this server. Asked of the first one, also from a page of the second, and asked again until it answers: a page may be there before its server is. */
let there: Promise<Beside> | null = null;
const AGAIN_MS = 2000;
/** `arena`: the Proving Ground, a server of its own under another address (server config.ts, ARENA_URL). */
interface Beside { second: boolean; arena: string | null }
const beside = (): Promise<Beside> => (there ??= (async () => {
  for (;;) {
    try {
      const r = await fetch('/api/config', { cache: 'no-store', signal: AbortSignal.timeout(8000) });
      if (r.ok) { const info = (await r.json()) as { worlds?: unknown[]; arena?: unknown }; return { second: info.worlds?.some((w) => w !== 'aldermark' && isWorldId(w)) === true, arena: typeof info.arena === 'string' && /^https?:\/\//.test(info.arena) ? info.arena : null }; }
    } catch { /* not there yet */ }
    await new Promise((done) => { setTimeout(done, AGAIN_MS); });
  }
})());
export const hasSecond = async (): Promise<boolean> => (await beside()).second;

const LINE: Readonly<Record<WorldId, string>> = { aldermark: WORLDS.aldermark.blurb, frontline: WORLDS.frontline.blurb };
/** Two clear choices, for the top of the start screen. Nothing at all where there is only one world; but a page of the second one always shows them, or whoever comes back to a server without it would never find the way home. */
export function createWorldChoice(parent: Element): HTMLElement {
  document.documentElement.dataset.world = WORLD.id;
  const el = div('worlds', parent); el.setAttribute('role', 'radiogroup'); el.setAttribute('aria-label', 'Which world'); el.hidden = AT_HOME;
  for (const id of Object.keys(WORLDS) as WorldId[]) {
    const on = id === WORLD.id, b = h('button', `worlds__one worlds__one--${id} ${on ? 'is-on' : ''}`, el, { type: 'button', role: 'radio', 'aria-checked': String(on) });
    div('worlds__name', b, WORLDS[id].name); div('worlds__line', b, LINE[id]);
    b.addEventListener('click', () => { if (on) return; el.classList.add('is-going'); b.classList.add('is-on'); goTo(id); });
  }
  void beside().then(({ second, arena }) => {
    el.hidden = !second && !arena && AT_HOME; if (second) for (const id of Object.keys(WORLDS) as WorldId[]) if (id !== WORLD.id) void hear(id);
    if (!arena) return;
    const b = h('a', 'worlds__one worlds__one--arena', el, { href: arena });
    div('worlds__name', b, 'Proving Ground'); div('worlds__line', b, 'Fight other players, one, three or five to a side, or a boss with up to 25 people. Nothing is saved.');
  });
  return el;
}
