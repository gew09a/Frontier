import { DUNGEONS } from '@frontier/shared';
import { div, textOf } from '../dom.ts';
import type { Part, Ui } from '../ui.ts';

/** How far one may walk while reading. */
const CLOSE_M = 5;

/** A slate, a last page, scratches on a wall. */
export function createPageWindow(ui: Ui): Part {
  const { state } = ui.g;
  const win = ui.windows.create({ id: 'page', title: '' });
  const text = textOf(div('page__text', win.body));
  let at = { x: 0, z: 0 };
  ui.on('local:read', ({ fixture }) => {
    const f = state.dungeon ? DUNGEONS[state.dungeon.id].fixtures.find((x) => x.id === fixture) : undefined;
    if (!f?.text) return;
    win.setTitle(f.name);
    text(f.text);
    at = { x: f.x, z: f.z };
    ui.windows.toggle('page', true);
  });
  return { update() { const me = state.me; if (win.open && (!me || !state.dungeon || state.self?.combat || Math.hypot(me.x - at.x, me.z - at.z) > CLOSE_M)) ui.windows.toggle('page', false); } };
}
