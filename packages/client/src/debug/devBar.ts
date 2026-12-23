import { FLYING, REGIONS, REGION_IDS } from '@frontier/shared';
import type { Game } from '../game/Game.ts';

/** Buttons beside the numbers of F3, where the server allows them: fly, go somewhere, hurry. */
export interface DevBar { show(on: boolean): void }

const PACES = [1, 2, 4, 8] as const;

export function createDevBar(root: HTMLElement, game: Game): DevBar {
  const el = document.createElement('div');
  el.className = 'dev-bar';
  el.hidden = true;
  root.appendChild(el);
  const button = (text: string, title: string, fn: () => void): HTMLButtonElement => {
    const b = document.createElement('button');
    b.type = 'button'; b.tabIndex = -1; b.textContent = text; b.title = title;
    // The keys belong to the game, whatever was clicked last.
    b.addEventListener('mousedown', (e) => e.preventDefault());
    b.addEventListener('click', fn);
    el.append(b);
    return b;
  };
  const fly = button('Fly (F4)', 'Forward goes where you look. Space up, X down, Shift faster.', () => game.intents.fly());
  const to = document.createElement('select');
  to.title = 'Go to a region of the continent';
  to.append(new Option('Go to…', ''), ...REGION_IDS.map((r) => new Option(`${REGIONS[r].name} (${REGIONS[r].levels.join(' to ')})`, r)));
  to.addEventListener('change', () => { if (to.value) game.intents.dev({ k: 'goto', to: to.value }); to.value = ''; to.blur(); });
  el.append(to);
  let pace = 0;
  const faster = button('Pace ×1', 'How fast you walk and fly', () => { pace = (pace + 1) % PACES.length; const factor = PACES[pace]!; faster.textContent = `Pace ×${factor}`; faster.classList.toggle('is-on', factor > 1); game.intents.dev({ k: 'speed', factor }); });
  let timer = 0;
  return {
    show(on) {
      el.hidden = !on || !game.state.dev;
      clearInterval(timer);
      if (!el.hidden) timer = window.setInterval(() => { fly.classList.toggle('is-on', game.prediction.state.mode === FLYING); el.hidden = !game.state.dev; }, 250);
    },
  };
}
