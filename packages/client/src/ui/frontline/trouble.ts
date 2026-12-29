import { ENEMIES, regionAt } from '@frontier/shared';
import { FRONT_PLAN, TROUBLES, nodeOf, stageNow, troubleBoard, troubleSpot, whoIn, type WireTrouble } from '@frontier/shared/frontline';
import { div, h, keepFocusOut } from '../dom.ts';
import { foeIcon } from '../icons/index.ts';
import type { Ui } from '../ui.ts';

/** Trouble behind the lines on the map, beside it, and on the board over the place (frontline/sign.ts). */
export const faceOf = (t: WireTrouble): string => { const p = troubleSpot(FRONT_PLAN, t), id = whoIn(TROUBLES[t.kind].face, regionAt(p.x, p.z), 0); return foeIcon(Object.hasOwn(ENEMIES, id) ? id : 'unknown'); };
/** The one I stand at. */
export function troubleHere(list: readonly WireTrouble[], x: number, z: number): WireTrouble | null { return list.find((t) => { const p = troubleSpot(FRONT_PLAN, t); return Math.hypot(p.x - x, p.z - z) < p.r + stageNow(t).far + 24; }) ?? null; }
const SIZE = 25;
export interface TroubleLayer { place(toX: (x: number) => number, toY: (z: number) => number, inside: (x: number, y: number) => boolean): void }
export function createTroubleLayer(ui: Ui, pins: HTMLElement): TroubleLayer {
  const marks = new Map<number, { el: HTMLElement; art: HTMLElement; sub: HTMLElement; key: string }>();
  return {
    place(toX, toY, inside) {
      const list = ui.g.state.trouble;
      for (const [id, m] of marks) if (!list.some((t) => t.id === id)) { m.el.remove(); marks.delete(id); }
      for (const t of list) {
        let m = marks.get(t.id);
        if (!m) { const el = div('land__mark land__node land__trouble', pins), art = div('land__art', el), sub = div('land__now', el); art.style.cssText = `width:${SIZE}px;height:${SIZE}px;margin:${-SIZE / 2}px`; sub.style.left = `${SIZE / 2 + 3}px`; marks.set(t.id, m = { el, art, sub, key: '' }); }
        const key = `${t.stage}`, p = troubleSpot(FRONT_PLAN, t), x = toX(p.x), y = toY(p.z);
        if (key !== m.key) { m.key = key; m.art.className = `land__art ${faceOf(t)}`; m.sub.textContent = troubleBoard(t).name; m.el.classList.toggle('is-hot', t.stage > 0); }
        m.el.hidden = !inside(x, y); m.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
      }
    },
  };
}
export function drawTroubles(ui: Ui, into: HTMLElement, look: (x: number, z: number) => void): void {
  const list = ui.g.state.trouble;
  if (!list.length) return;
  h('h3', 'mp__h', into, { text: 'Behind the lines' });
  for (const t of list) {
    const s = troubleBoard(t), p = troubleSpot(FRONT_PLAN, t), b = h('button', 'mp__row land__row war__row', into, { type: 'button' }); keepFocusOut(b);
    div(`mp__icon ${faceOf(t)}`, b); const text = div('', b); div('mp__name', text, s.name); div('mp__sub', text, `Near ${nodeOf(FRONT_PLAN, t.node).name}. ${s.line}`);
    b.addEventListener('click', () => { look(p.x, p.z); });
  }
}
