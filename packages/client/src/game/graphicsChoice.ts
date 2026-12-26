import type { ClientSettings } from '../contracts.ts';
import { CHOICES, graphicsNow, type Graphics } from '../render/graphics.ts';
import { switchGraphics } from './looks.ts';

const ASKED = 'frontier.potato-asked';
/** Whether the game has offered it before on this machine. */
export const offeredBefore = (): boolean => { try { return localStorage.getItem(ASKED) !== null; } catch { return false; } };

/** What a school machine looks like from inside: a Chromebook, or little memory and few cores. Only the words change for it. */
export function looksWeak(n: { userAgent: string; hardwareConcurrency?: number; deviceMemory?: number }): boolean {
  return /\bCrOS\b/.test(n.userAgent) || ((n.deviceMemory ?? 8) <= 4 && (n.hardwareConcurrency ?? 8) <= 4);
}

/**
 * The same choice as in the settings, in a corner of the screens before the world: the way in is where a weak machine suffers first, and the
 * settings lie behind it.
 */
export function createGraphicsChoice(root: HTMLElement, settings: ClientSettings): { show(on: boolean): void } {
  const el = document.createElement('div'), label = document.createElement('label'), word = document.createElement('span'), select = document.createElement('select'), note = document.createElement('p');
  el.className = 'gfx'; select.name = 'graphics';
  word.textContent = settings.graphics === 'auto' && looksWeak(navigator) ? 'Slow computer? Graphics' : 'Graphics';
  for (const c of CHOICES) { const o = document.createElement('option'); o.value = c.id; o.textContent = c.name; select.append(o); }
  label.append(word, select); el.append(label, note); root.appendChild(el);
  const paint = (): void => { select.value = graphicsNow(); note.textContent = CHOICES.find((c) => c.id === graphicsNow())!.note; };
  paint();
  // The game's own keys would swallow the arrows and the space bar.
  for (const e of ['keydown', 'keyup'] as const) el.addEventListener(e, (ev) => ev.stopPropagation());
  select.addEventListener('change', () => {
    const how = switchGraphics(settings, select.value as Graphics);
    if (how === 'anew') { note.textContent = 'One moment…'; select.disabled = true; } else paint();
    if (how === 'lost') note.textContent = 'This browser keeps nothing, so it could not remember that.';
  });
  return { show(on) { el.hidden = !on; if (on) paint(); } };
}

/** In the world, once in the life of this machine: the picture stays far too slow, and there is one that is made for that. */
export function offerPotato(root: HTMLElement, settings: ClientSettings, inWorld: () => boolean, fighting: () => boolean): void {
  try { localStorage.setItem(ASKED, '1'); } catch { /* then it is asked again another day */ }
  const el = document.createElement('div'), text = document.createElement('p'), row = document.createElement('div'), yes = document.createElement('button'), no = document.createElement('button');
  el.className = 'rescue'; el.setAttribute('role', 'status');
  text.textContent = 'The picture is very slow on this computer. Potato graphics are made for that: coarser, but much quicker. The game loads again for it, and you come back to where you stand.';
  yes.type = no.type = 'button'; yes.textContent = 'Switch to Potato graphics'; no.textContent = 'No, thanks';
  row.append(yes, no); el.append(text, row); root.appendChild(el);
  const gone = (): void => { el.remove(); clearInterval(timer); };
  // Whoever leaves the world has the same choice before him anyway. In a fight it makes room: it lies where the bar of a boss stands.
  const timer = window.setInterval(() => { if (!inWorld()) gone(); else el.hidden = fighting(); }, 250);
  no.addEventListener('click', () => { text.textContent = 'All right. You will find it under Esc, View, whenever you want it.'; row.remove(); window.setTimeout(gone, 5000); });
  yes.addEventListener('click', () => { yes.disabled = no.disabled = true; if (switchGraphics(settings, 'potato', inWorld()) !== 'anew') gone(); else text.textContent = 'One moment…'; });
}
