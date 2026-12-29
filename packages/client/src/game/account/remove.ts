import { AT_HOME, CLASSES } from '@frontier/shared';
import { div, h } from '../../ui/dom.ts';
import type { Character } from './api.ts';
import { button, createField, createLine, type Screen } from './shell.ts';
import { sameName, type Problem } from './text.ts';

export interface RemoveScreen extends Screen { busy(on: boolean): void; fail(p: Problem): void }

/** Deleting cannot be undone, so the name has to be typed. The button stays off until it matches. */
export function createRemoveScreen(c: Character, corner: HTMLElement, onKeep: () => void, onDelete: (confirmName: string) => void): RemoveScreen {
  const form = h('form', 'form', null, { novalidate: true });
  h('p', 'form__text', form, { text: `${c.name}, ${AT_HOME ? `level ${c.level} ` : ''}${CLASSES[c.classId].name}, and everything they carry will be gone for good.` });
  const line = createLine(form);
  const name = createField(form, `Type ${c.name} to confirm`, { type: 'text', name: 'confirm', autocomplete: 'off', maxlength: 16 });
  const row = div('form__go', form);
  const keep = button(row, `Keep ${c.name}`, 'btn--plain');
  const go = button(row, `Delete ${c.name}`, 'btn--bad', 'submit');
  let busy = false;
  const paint = () => { go.disabled = busy || !sameName(name.input.value, c.name); keep.disabled = busy; };
  paint();
  name.input.addEventListener('input', paint);
  keep.addEventListener('click', onKeep);
  form.addEventListener('submit', (e) => { e.preventDefault(); if (!go.disabled) onDelete(c.name); });
  return {
    title: `Delete ${c.name}?`, body: form, corner,
    focus: () => name.input.focus(),
    escape: onKeep,
    busy(on) { busy = on; paint(); if (on) line.say('Deleting…'); },
    fail(p) { busy = false; paint(); line.fail(p.text); },
  };
}
