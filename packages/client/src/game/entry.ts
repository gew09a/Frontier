import { CLASSES, CLASS_IDS, type ClassId } from '@frontier/shared';
import { isCharacterName, NAME_RULE } from './account/text.ts';
import { createRoomChoice, type RoomChoice } from './roomChoice.ts';
import { createWorldChoice } from './worlds.ts';
import './worlds.css';

const LAST_KEY = 'frontier.lastCharacter';

/** Shield, flame, bow. Drawn on a 32 px grid, stroked in the class colour. */
const EMBLEMS: Record<ClassId, string> = {
  warrior: '<path d="M16 3 27 7v8c0 7-4.6 11.6-11 14C9.6 26.6 5 22 5 15V7z"/><path d="M16 9v13M11 13.5h10"/>',
  mage: '<path d="M17 3c1.500 5 8 8 8 15.500a9 9 0 0 1-18 0c0-4 2-6 3.500-8.500.5 2.500 1.500 3.500 3 4C13 10 14 6 17 3z"/><path d="M16 27c-2.500 0-4-1.700-4-4 0-2 1.700-3 3.500-5 2.500 2 4.500 3 4.500 5.200 0 2.300-1.700 3.800-4 3.800z"/>',
  ranger: '<path d="M9 3c9 2.500 14 8 14 13S18 26.500 9 29"/><path d="M9 3v26M3 16h25M24 12.500l4 3.500-4 3.500M3 13l3 3-3 3"/>',
};

export interface EntryOptions {
  root: HTMLElement;
  /** The Proving Ground: there is no other world to choose, and the class can be changed at any time. */
  proving?: boolean;
  /** Its room that the address names. */
  room?: string | null;
  name: string | null;
  classId: ClassId | null;
  onSelect(classId: ClassId): void;
  onPlay(name: string, classId: ClassId, room?: string): void;
}

export interface EntryScreen {
  /** Shown in place of the hint; clears the busy state. */
  fail(message: string): void;
  /** `share` 0..1: how much of the world is ready. */
  busy(on: boolean, share?: number): void;
  dispose(): void;
}

function remembered(): { name?: string; classId?: ClassId } {
  try { return JSON.parse(localStorage.getItem(LAST_KEY) ?? '{}') as { name?: string; classId?: ClassId }; } catch { return {}; }
}

export function rememberCharacter(name: string, classId: ClassId): void {
  try { localStorage.setItem(LAST_KEY, JSON.stringify({ name, classId })); } catch { /* private mode */ }
}

/** The three classes to choose from, as radio buttons named "class". */
export const classCards = (emblem: (id: ClassId) => string): string => `
    <fieldset class="entry__classes">
      <legend>Choose a class</legend>
      ${CLASS_IDS.map((id) => {
        const c = CLASSES[id];
        return `<label class="class-card" style="--class:${c.color}">
          <input type="radio" name="class" value="${id}">
          ${emblem(id)}
          <span class="class-card__name">${c.name}</span>
          <span class="class-card__role">${c.role}</span>
          <span class="class-card__blurb">${c.blurb}</span>
        </label>`;
      }).join('')}
    </fieldset>`;

/** Name and class, nothing else: how to get into a server that keeps nothing (`--ephemeral`). */
export function createEntryScreen(o: EntryOptions): EntryScreen {
  const last = remembered();
  let classId: ClassId = o.classId ?? CLASS_IDS.find((c) => c === last.classId) ?? 'warrior';

  const form = document.createElement('form');
  form.className = 'entry';
  form.noValidate = true;
  form.innerHTML = `
    <h1 class="entry__title">Frontier</h1>
    ${classCards((id) => `<svg viewBox="0 0 32 32" aria-hidden="true">${EMBLEMS[id]}</svg>`)}
    <div class="entry__go">
      <label class="entry__name">Name
        <input name="name" type="text" maxlength="16" autocomplete="off" spellcheck="false" placeholder="2 to 16 letters">
      </label>
      <button type="submit">Play <kbd>Enter</kbd></button>
    </div>
    <p class="entry__message" role="status" aria-live="polite"></p>
    <p class="entry__sandbox">Sandbox: nothing is saved</p>`;
  o.root.appendChild(form);
  let rooms: RoomChoice | null = null;
  if (o.proving) {
    form.classList.add('is-arena'); rooms = createRoomChoice(form, form.querySelector('.entry__go')!, o.room ?? null);
    form.querySelector('.entry__title')!.textContent = 'Proving Ground';
    form.querySelector('.entry__sandbox')!.textContent = 'Fight other players, one, three or five to a side, a boss with a group, or enemies on your own. You can change your class, gear and talents at any time. Nothing is saved.';
  } else form.insertBefore(createWorldChoice(form), form.querySelector('.entry__classes'));

  const nameInput = form.querySelector<HTMLInputElement>('input[name=name]')!;
  const button = form.querySelector<HTMLButtonElement>('button')!;
  const message = form.querySelector<HTMLElement>('.entry__message')!;
  const radios = [...form.querySelectorAll<HTMLInputElement>('input[name=class]')];

  const say = (text: string, error = false) => {
    message.textContent = text;
    message.classList.toggle('is-error', error);
  };
  const select = (id: ClassId) => {
    classId = id;
    for (const r of radios) r.checked = r.value === id;
    o.onSelect(id);
  };
  for (const r of radios) r.addEventListener('change', () => { if (r.checked) select(r.value as ClassId); });

  nameInput.value = o.name ?? last.name ?? '';
  nameInput.addEventListener('input', () => say(''));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (button.disabled) return;
    const name = nameInput.value.trim();
    if (!isCharacterName(name)) {
      say(NAME_RULE, true);
      nameInput.focus();
      return;
    }
    const to = rooms?.read();
    if (to && 'why' in to) { say(to.why, true); return; }
    o.onPlay(name, classId, to?.room);
  });

  select(classId);
  nameInput.focus();

  return {
    fail(text) { button.disabled = false; say(text, true); },
    busy(on, share = 1) { button.disabled = on; say(!on ? '' : share < 1 ? `Building the world… ${Math.floor(share * 100)}%` : 'Entering the world…'); },
    dispose() { rooms?.dispose(); form.remove(); },
  };
}
