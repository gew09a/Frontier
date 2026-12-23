import { CONTINENT_BOUNDS as B, HOLDS, fedBy, holdDef, type HoldDef, type RegionId } from '@frontier/shared';
import { div, h, keepFocusOut } from '../../dom.ts';
import { iconClass } from '../../icons/index.ts';
import { grownOver, holdIcon, ownerOf } from '../../logic/war.ts';
import type { Ui } from '../../ui.ts';

/** The Host on the map of the land: a mark for every hold in countries one knows, who feeds whom, and whoever is marching. */
export interface HoldsLayer {
  /** Draw anew where one has changed hands. */
  refresh(known: (r: RegionId) => boolean): void;
  place(toX: (x: number) => number, toY: (z: number) => number, k: number, inside: (x: number, y: number) => boolean, known: (r: RegionId) => boolean): void;
  /** Light the chain a hold hangs on; null: put it out. */
  light(d: HoldDef | null): void;
}
const NS = 'http://www.w3.org/2000/svg';
const SIZE: Readonly<Record<HoldDef['kind'], number>> = { watch: 17, camp: 18, works: 19, toll: 19, fort: 23, stronghold: 29, kiln: 38 };
/** Px per metre from which it is there, and from which it has a name. */
const FROM: Readonly<Record<HoldDef['kind'], readonly [number, number]>> = { watch: [0.17, 0.34], camp: [0.17, 0.34], works: [0.17, 0.34], toll: [0.17, 0.34], fort: [0.11, 0.22], stronghold: [0, 0.13], kiln: [0, 0] };

export function createHoldsLayer(ui: Ui, sheet: HTMLElement, before: Element, pins: HTMLElement, tell: (d: HoldDef | null) => void): HoldsLayer {
  const { state } = ui.g, svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `${B.minX} ${B.minZ} ${B.maxX - B.minX} ${B.maxZ - B.minZ}`); svg.setAttribute('class', 'land__lines land__war');
  sheet.insertBefore(svg, before);
  const marks = HOLDS.map((d) => {
    const el = h('button', `land__mark land__hold is-${d.kind}`, pins, { type: 'button', tabindex: '-1', 'aria-label': d.name }), size = SIZE[d.kind], art = div('land__art', el), name = div('land__site', el, d.name);
    keepFocusOut(el);
    art.style.cssText = `width:${size}px;height:${size}px;margin:${-size / 2}px`; name.style.left = `${size / 2 + 3}px`; el.hidden = true;
    el.addEventListener('pointerenter', () => { tell(d); layer.light(d); }); el.addEventListener('pointerleave', () => { tell(null); layer.light(null); });
    return { d, el, art, name, key: '' };
  });
  let parties: { el: HTMLElement; id: string }[] = [], lit = '', marched = '';
  const line = (d: string, cls: string): void => { const e = document.createElementNS(NS, 'path'); e.setAttribute('d', d); e.setAttribute('class', cls); e.setAttribute('vector-effect', 'non-scaling-stroke'); svg.appendChild(e); };
  let chosen: HoldDef | null = null;
  const redrawLines = (): void => {
    svg.replaceChildren();
    for (const m of state.war.marches) { const b = holdDef(m.to); if (b) line(`M${m.x} ${m.z}L${b.x} ${b.z}`, 'land__march'); }
    if (!chosen) return;
    const own = ownerOf(state.war);
    for (let d: HoldDef | null = chosen, n = 0; d && n < 5; n++) { const up = fedBy(d.id); if (up) line(`M${up.x} ${up.z}L${d.x} ${d.z}`, `land__feed ${own(up.id) === 'host' ? '' : 'is-cut'}`); d = up; }
    for (const id of chosen.feeds) { const f = holdDef(id)!; line(`M${chosen.x} ${chosen.z}L${f.x} ${f.z}`, `land__feed is-next ${own(chosen.id) === 'host' ? '' : 'is-cut'}`); }
  };
  const layer: HoldsLayer = {
    refresh() {
      for (const m of marks) {
        const v = state.war.holds.get(m.d.id)!, key = `${v.owner}${v.strength}${v.down ?? ''}`;
        if (key === m.key) continue;
        m.key = key; m.art.className = `land__art ${iconClass('mk', holdIcon(m.d, v.owner))}`;
        m.el.classList.toggle('is-free', v.owner === 'free'); m.el.classList.toggle('is-weak', v.owner === 'host' && v.strength < 2);
      }
      const now = JSON.stringify(state.war.marches), glow = chosen?.id ?? '';
      if (now === marched && glow === lit) return;
      if (now !== marched) { for (const p of parties) p.el.remove(); parties = state.war.marches.map((m) => { const el = div(`land__mark land__party ${iconClass('mk', 'march')}`, pins); el.title = `${m.men} on their way to ${holdDef(m.to)?.name ?? m.to}`; return { el, id: m.id }; }); }
      marched = now; lit = glow;
      redrawLines();
    },
    place(toX, toY, k, inside, known) {
      for (const m of marks) {
        const { d } = m, x = toX(d.x), y = toY(d.z), [from, named] = FROM[d.kind], on = k >= from && (known(d.region) || d.kind === 'kiln') && inside(x, y) && !grownOver(state, d);
        m.el.hidden = !on;
        if (!on) continue;
        m.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
        m.name.hidden = k < named;
      }
      for (const p of parties) { const m = state.war.marches.find((q) => q.id === p.id); if (!m) { p.el.hidden = true; continue; } const x = toX(m.x), y = toY(m.z); p.el.hidden = !inside(x, y); p.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; }
    },
    light(d) { chosen = d; layer.refresh(() => true); },
  };
  return layer;
}
