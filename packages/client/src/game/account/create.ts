import { CLASS_IDS, CLASSES, type ClassId } from '@frontier/shared';
import { div, h } from '../../ui/dom.ts';
import { iconClass } from '../../ui/icons/index.ts';
import { classCards } from '../entry.ts';
import { button, createField, createLine, report, type Screen } from './shell.ts';
import { isCharacterName, NAME_RULE, type Problem } from './text.ts';

export interface CreateOptions {
  corner: HTMLElement;
  /** null when there is nothing to go back to: the first character. */
  onBack: (() => void) | null;
  onSelect(classId: ClassId): void;
  onCreate(name: string, classId: ClassId): void;
}
export interface CreateScreen extends Screen { busy(on: boolean): void; fail(p: Problem): void }

export function createCreateScreen(o: CreateOptions): CreateScreen {
  let classId: ClassId = 'warrior';
  const form = h('form', 'form', null, { novalidate: true });
  const line = createLine(form);
  form.insertAdjacentHTML('beforeend', classCards((id) => `<span class="class-card__art ${iconClass('cl', id)}"></span>`));
  const radios = [...form.querySelectorAll<HTMLInputElement>('input[name=class]')];
  const name = createField(form, 'Name', { type: 'text', name: 'character', autocomplete: 'off', maxlength: 16 }, '2 to 16 letters');

  const row = div('form__go', form);
  const go = button(row, 'Create', 'btn--big', 'submit');
  const back = o.onBack ? button(row, 'Back', 'btn--plain') : null;
  back?.addEventListener('click', () => o.onBack!());

  const stage = div('stage');
  const stageName = div('stage__name', stage), what = div('stage__what', stage);
  const paint = () => { stageName.textContent = name.input.value.trim() || CLASSES[classId].name; what.textContent = CLASSES[classId].role; };
  const select = (id: ClassId) => {
    classId = id;
    for (const r of radios) r.checked = r.value === id;
    paint();
    o.onSelect(id);
  };
  for (const r of radios) r.addEventListener('change', () => { if (r.checked) select(CLASS_IDS.find((c) => c === r.value)!); });
  name.input.addEventListener('input', () => { name.fail(null); paint(); });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (go.disabled) return;
    const n = name.input.value.trim();
    if (!isCharacterName(n)) { report({ field: 'name', text: NAME_RULE }, line, { name }); return; }
    o.onCreate(n, classId);
  });

  return {
    title: 'New character', body: form, stage, corner: o.corner,
    focus() { select(classId); name.input.focus(); },
    ...(o.onBack ? { escape: o.onBack } : {}),
    busy(on) { go.disabled = on; if (back) back.disabled = on; if (on) line.say('Creating…'); },
    fail(p) { go.disabled = false; if (back) back.disabled = false; report(p, line, { name }); },
  };
}
