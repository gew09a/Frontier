import { billOf, lineName, madeItem, materialOf, nodesNear, patternOf } from '@frontier/shared/crafts';
import { AT_HOME } from '@frontier/shared';
import { craftStore } from '../../game/craftStore.ts';
import { div, h, keepFocusOut, shownOf, textOf } from '../dom.ts';
import { goodIcon, iconClass, itemIcon } from '../icons/index.ts';
import { bearing, headingOf, metres } from '../logic/compass.ts';
import { WHERE } from '../logic/crafts.ts';
import type { Part, Ui } from '../ui.ts';

/**
 * What I mean to make next, under the quests: what it takes, how much of that I have, and which way the nearest of what is missing lies. Chosen in the window of the
 * trades, and kept by this browser alone.
 */
export interface Pinned { readonly pattern: string; readonly of: string; readonly cut: Parameters<typeof madeItem>[2] }
const KEY = 'frontier.pinned', listening = new Set<() => void>();
let held: Pinned | null = read();
function read(): Pinned | null { try { const v = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Pinned | null; return v && patternOf(v.pattern) && materialOf(v.of) ? v : null; } catch { return null; } }
export const pinnedRecipe = {
  get now(): Pinned | null { return held; },
  is: (p: Pinned): boolean => held?.pattern === p.pattern && held.of === p.of && held.cut === p.cut,
  set(p: Pinned | null): void { held = p; try { if (p) localStorage.setItem(KEY, JSON.stringify(p)); else localStorage.removeItem(KEY); } catch { /* Then only for as long as this page stands. */ } for (const f of listening) f(); },
};
/** So far one is led, how often one looks what is nearest, and how often the arrow turns. */
const NEAR_M = 150, LOOK_MS = 800, TURN_MS = 80;

export function createPinned(ui: Ui, parent: HTMLElement): Part {
  const { state, camera } = ui.g, el = div('pinned', parent), shown = shownOf(el), head = div('pinned__head', el), pic = div('pinned__pic', head), name = textOf(div('pinned__name', head)), off = h('button', 'pinned__off', head, { type: 'button', tabindex: '-1', text: '×', 'aria-label': 'Stop tracking' });
  const list = div('pinned__list', el), way = div('pinned__way', el), wayShown = shownOf(way), arrow = div(`pinned__arrow ${iconClass('mk', 'way')}`, way), where = textOf(div('', way));
  keepFocusOut(off); off.addEventListener('click', () => pinnedRecipe.set(null)); shown(false);
  let dirty = true, short: { id: string; name: string; family: string }[] = [], at: { x: number; z: number; name: string } | null = null, look = 0, turn = 0;
  const again = (): void => { dirty = true; look = 0; };
  listening.add(again); for (const e of ['local:inventory', 'local:crafts'] as const) ui.on(e, again);
  const idOf = (n: string): string => Object.keys(WHERE).find((x) => materialOf(x)?.name === n) ?? '';
  const draw = (): void => {
    const p = held && patternOf(held.pattern), m = held && materialOf(held.of); shown(!!(held && p && m)); short = []; if (!held || !p || !m) return;
    const item = madeItem(p, m, held.cut, m.needs, ''); pic.className = `pinned__pic ${itemIcon(item)}`; name(item.name);
    list.replaceChildren(...billOf(p, m, state.inv?.goods ?? {}).map((l, i) => {
      const called = lineName(l, m, i), id = l.of[0]?.[0] ?? l.rare?.id ?? (i === 0 ? m.id : idOf(called)), r = div(`pinned__line ${l.have < l.need ? 'is-short' : ''}`);
      div(`pinned__stuff ${goodIcon(id)}`, r); div('', r, called); div('pinned__n', r, `${Math.min(l.have, 999)} / ${l.need}`);
      if (l.have < l.need) short.push({ id, name: called, family: l.family }); return r;
    }));
  };
  return {
    update(_dt, now) {
      if (dirty) { dirty = false; draw(); }
      const me = state.me; if (!held || !me) return;
      if (now >= look) {
        look = now + LOOK_MS; at = null; let least = Infinity;
        for (const n of nodesNear(state.zone ?? '', me.x, me.z, NEAR_M)) { const s = short.find((q) => q.id === n.material.id); if (!s || !craftStore.grown(n.id)) continue; const d = Math.hypot(n.x - me.x, n.z - me.z); if (d < least) { least = d; at = { x: n.x, z: n.z, name: s.name }; } }
        const hide = short.find((s) => s.family === 'hide');
        arrow.hidden = at === null; wayShown(true);
        where(at ? `${at.name}, ${metres(least)}` : short.length === 0 ? (AT_HOME ? 'All there. Step up to where it is made' : 'All there. Any bench will do') : hide ? `${hide.name}: off whatever has a skin` : `No ${short[0]!.name} within ${NEAR_M} m`);
      }
      if (at && now >= turn) { turn = now + TURN_MS; arrow.style.rotate = `${Math.round(((bearing(at.x - me.x, at.z - me.z) - headingOf(camera.matrixWorld.elements)) * 90) / Math.PI) * 2}deg`; }
    },
  };
}
