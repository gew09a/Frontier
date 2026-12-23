import { FINDS, FIND_REGIONS, type FindDef, type FindId, type RegionId } from '@frontier/shared';
import { div, h } from '../../dom.ts';
import { iconClass } from '../../icons/index.ts';
import { findIcon, tallyOf } from '../../logic/finds.ts';
import type { Ui } from '../../ui.ts';

/** Finds on the map of the land: what I have found, and what somebody has told me of. */
export interface FindsLayer { redraw(): void; place(toX: (x: number) => number, toY: (z: number) => number, k: number, inside: (x: number, y: number) => boolean): void; count(into: HTMLElement, region: RegionId): void }
const FROM = 0.17, NAMED = 0.42;
/** A scrap of map is not that exact: so many metres off, always the same way. */
const OFF = 24;
export function createFindsLayer(ui: Ui, pins: HTMLElement): FindsLayer {
  const { state } = ui.g;
  let marks: { f: FindDef; el: HTMLElement; name: HTMLElement; x: number; z: number }[] = [], of: unknown = null;
  return {
    redraw() {
      if (state.finds === of) return;
      of = state.finds;
      for (const m of marks) m.el.remove();
      marks = [];
      for (const [id, s] of state.finds) {
        const f = FINDS[id as FindId];
        if (!f) continue;
        const el = div(`land__mark land__find ${s === 0 ? 'is-told' : s >= 2 ? 'is-done' : ''}`, pins), vague = s === 0 && f.kind === 'cache';
        div(`land__art ${s === 0 ? iconClass('fd', 'told') : findIcon(f.kind)}`, el);
        const name = div('land__site', el, s === 0 ? (vague ? 'Somewhere here' : 'Something') : f.name);
        el.title = name.textContent!;
        marks.push({ f, el, name, x: f.x + (vague ? OFF : 0), z: f.z - (vague ? OFF : 0) });
      }
    },
    place(toX, toY, k, inside) {
      for (const m of marks) { const x = toX(m.x), y = toY(m.z), on = k >= FROM && inside(x, y); m.el.hidden = !on; if (!on) continue; m.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; m.name.hidden = k < NAMED; }
    },
    count(into, region) { if (!FIND_REGIONS.includes(region)) return; const t = tallyOf(state.finds, region); if (t.of) h('h3', 'mp__h', into, { text: `Finds, ${t.have} of ${t.of}` }); },
  };
}
