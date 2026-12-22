import { NODE_IDS, NODES, type NodeId, type WireSiege } from '@frontier/shared';
import { isRunning } from '../ui/logic/siege.ts';
import { emblemOf, sideOf, standing, type Nodes } from '../ui/logic/world.ts';
import { iconClass } from '../ui/icons/index.ts';
import { MAP_H, MAP_W, nodePoint } from '../ui/map/geometry.ts';
import { mapOverlay, sizeOf } from '../ui/map/overlay.ts';
import { mapPaper } from '../ui/map/paper.ts';
import { div, h } from './kit.ts';

export interface WarMap {
  /** `marks`: what to write beside a place, for the actions that happen there. */
  update(nodes: Nodes, sieges: readonly WireSiege[], marks: ReadonlyMap<NodeId, string>): void;
  hot(id: NodeId | null): void;
}

/** The players' own war map, at any width. */
export function createWarMap(mount: HTMLElement, pick: (id: NodeId) => void): WarMap {
  const frame = div('wm', mount), sheet = div('wm__sheet', frame);
  frame.style.aspectRatio = `${MAP_W} / ${MAP_H}`;
  sheet.style.width = `${MAP_W}px`; sheet.style.height = `${MAP_H}px`;
  const over = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  over.setAttribute('viewBox', `0 0 ${MAP_W} ${MAP_H}`);
  over.setAttribute('class', 'wm__war');
  sheet.append(over);
  new ResizeObserver(() => {
    const w = frame.clientWidth;
    if (!w) return;
    sheet.style.zoom = String(w / MAP_W);
    if (!sheet.style.backgroundImage) sheet.style.backgroundImage = mapPaper();
  }).observe(frame);
  const spots = NODE_IDS.map((id) => {
    const at = nodePoint(id), low = at.y > MAP_H - 80;
    const el = h('button', 'ws', sheet, { type: 'button', 'data-place': id });
    el.style.left = `${at.x}px`; el.style.top = `${at.y}px`;
    const art = div('ws__art', el), fire = div(`ws__fire ${iconClass('mk', 'blaze')}`, el), no = div('ws__no', el);
    const label = div(`ws__l ${low ? 'is-beside' : ''}`, el);
    div('ws__n', label, NODES[id].name.replace(/^The /, ''));
    const kind = div('ws__k', label);
    el.addEventListener('click', () => pick(id));
    return { id, el, art, fire, no, kind };
  });
  let drawn = '';
  return {
    update(nodes, sieges, marks) {
      const key = JSON.stringify([[...nodes.values()], sieges.map((s) => [s.id, s.node, s.from, s.stage]), [...marks]]);
      if (key === drawn) return;
      drawn = key;
      // Drawn from numbers and place ids only; nothing anybody wrote gets in here.
      over.innerHTML = mapOverlay(nodes, sieges);
      for (const s of spots) {
        const n = nodes.get(s.id), mark = marks.get(s.id) ?? '';
        s.el.hidden = !n;
        if (!n) continue;
        s.el.style.setProperty('--s', `${sizeOf(n)}px`);
        s.el.dataset.side = sideOf(n);
        s.art.className = `ws__art ${iconClass('nd', emblemOf(n))}`;
        s.fire.hidden = !sieges.some((x) => x.node === s.id && isRunning(x));
        s.no.hidden = !mark;
        s.no.textContent = mark;
        s.kind.textContent = standing(n);
        s.el.setAttribute('aria-label', `${NODES[s.id].name}, ${standing(n)}${mark ? `, action ${mark}` : ''}`);
      }
    },
    hot(id) { for (const s of spots) s.el.classList.toggle('is-hot', s.id === id); },
  };
}
