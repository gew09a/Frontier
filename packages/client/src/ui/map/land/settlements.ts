import type { WireTown } from '@frontier/shared';
import { CONTINENT_BOUNDS as B } from '@frontier/shared';
import { div, h, keepFocusOut } from '../../dom.ts';
import { iconClass } from '../../icons/index.ts';
import { borderNow, kindOf, stageIcon } from '../../logic/towns.ts';
import { aimOf } from '../../parts/townWork.ts';
import type { Ui } from '../../ui.ts';

/** Settlements on the map of the land: a mark and a name for each, and how far its country goes. Never a circle: borders lie where people stop walking. */
export interface TownsLayer {
  /** Draw anew where somebody has grown, been founded or gone. */
  refresh(): void;
  place(toX: (x: number) => number, toY: (z: number) => number, k: number, inside: (x: number, y: number) => boolean): void;
  list(region: string): readonly WireTown[];
}
const NS = 'http://www.w3.org/2000/svg', SIZE = [0, 15, 17, 20, 23, 27, 31, 36], FROM = [9, 0.2, 0.17, 0.1, 0.085, 0, 0, 0], NAMED = 1.35;

export function createTownsLayer(ui: Ui, sheet: HTMLElement, before: Element, pins: HTMLElement, tell: (t: WireTown | null) => void): TownsLayer {
  const { state } = ui.g, svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `${B.minX} ${B.minZ} ${B.maxX - B.minX} ${B.maxZ - B.minZ}`); svg.setAttribute('class', 'land__lines land__towns');
  sheet.insertBefore(svg, before);
  /** Where I still have to go for what I took off a board. */
  let spots: { x: number; z: number; el: HTMLElement }[] = [], ofWork: unknown = null;
  let marks: { t: WireTown; el: HTMLElement; name: HTMLElement }[] = [], of: ReadonlyMap<string, WireTown> | null = null, key = '';
  const mineIs = (t: WireTown): boolean => t.steward !== null && t.steward === state.me?.name;
  const pinWork = (): void => {
    const { work, all } = state.towns;
    if (work === ofWork) return;
    ofWork = work;
    for (const s of spots) s.el.remove();
    spots = work.flatMap((w) => (w.state === 'ready' && w.task.kind !== 'deliver' ? [aimOf(w, all)] : w.task.kind === 'deliver' ? [aimOf(w, all)] : w.task.spots.slice(w.have))).flatMap((p) => (p ? [{ x: p.x, z: p.z, el: div(`land__work ${iconClass('mk', 'goal')}`, pins) }] : []));
  };
  return {
    refresh() {
      pinWork();
      const { all } = state.towns;
      if (all === of) return;
      of = all;
      const now = [...all.values()].map((t) => `${t.id}${t.stage}${t.name}${t.steward ?? ''}`).join('|');
      if (now === key) { for (const m of marks) m.t = all.get(m.t.id) ?? m.t; return; }
      key = now;
      svg.replaceChildren();
      for (const m of marks) m.el.remove();
      marks = [];
      for (const t of [...all.values()].sort((a, b) => a.stage - b.stage)) {
        if (t.stage < 1) continue;
        const el = h('button', `land__mark land__town ${mineIs(t) ? 'is-mine' : ''}`, pins, { type: 'button', tabindex: '-1', 'aria-label': `${t.name}, ${kindOf(t)}` }), size = SIZE[t.stage]!;
        keepFocusOut(el);
        const art = div(`land__art ${iconClass('nd', stageIcon(t.stage))}`, el);
        art.style.cssText = `width:${size}px;height:${size}px;margin:${-size / 2}px`;
        const name = div('land__site', el, t.name);
        name.style.left = `${size / 2 + 4}px`;
        el.addEventListener('pointerenter', () => tell(all.get(t.id) ?? t)); el.addEventListener('pointerleave', () => tell(null));
        el.addEventListener('click', () => ui.g.intents.civic({ k: 'look', id: t.id }));
        marks.push({ t, el, name });
        if (t.stage < 3) continue;
        const d = borderNow(all, t.id).map((loop) => `M${loop.map((p) => `${Math.round(p.x)} ${Math.round(p.z)}`).join('L')}Z`).join('');
        const p = document.createElementNS(NS, 'path');
        p.setAttribute('d', d); p.setAttribute('class', `land__country ${mineIs(t) ? 'is-mine' : ''}`); p.setAttribute('vector-effect', 'non-scaling-stroke'); p.setAttribute('stroke-width', t.stage >= 5 ? '2.2' : '1.6'); p.setAttribute('fill-rule', 'evenodd');
        svg.appendChild(p);
      }
    },
    place(toX, toY, k, inside) {
      for (const s of spots) { const x = toX(s.x), y = toY(s.z); s.el.hidden = !inside(x, y); s.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; }
      for (const m of marks) {
        const x = toX(m.t.x), y = toY(m.t.z), from = FROM[m.t.stage]!, on = k >= from && inside(x, y);
        m.el.hidden = !on;
        if (!on) continue;
        m.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
        m.name.hidden = k < from * NAMED;
      }
    },
    list: (region) => [...state.towns.all.values()].filter((t) => t.region === region && t.stage > 0).sort((a, b) => b.stage - a.stage),
  };
}
