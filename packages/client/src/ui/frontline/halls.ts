import { ENEMIES, meantFor } from '@frontier/shared';
import { FRONT_PLAN, hallBoard, hallById, hallOf, landOf, lifeNow, nodeOf, type HallDef, type WireHall } from '@frontier/shared/frontline';
import { div, h, keepFocusOut } from '../dom.ts';
import { foeIcon } from '../icons/index.ts';
import type { Ui } from '../ui.ts';

/** The halls on the map, beside it, on the board over their doors and in the prompt before them. */
const faceOf = (h: HallDef, w: WireHall): string => { const id = h.face[lifeNow(w)]; return foeIcon(Object.hasOwn(ENEMIES, id) ? id : 'unknown'); };
type Halls = Ui['g']['state']['halls'];
/** How it stands by now: what was said, less the time since. */
export const boardNow = (all: Halls, w: WireHall, now: number): ReturnType<typeof hallBoard> => hallBoard(FRONT_PLAN, w, Math.max(0, (w.cold ?? 0) - (now - all.at)));
/** The one before whose door I stand. */
const DOOR_M = 34;
export function hallHere(all: Halls, x: number, z: number): WireHall | null { return all.list.find((w) => { const d = hallById(w.id); return d && Math.hypot(d.at.x - x, d.at.z - z) < DOOR_M; }) ?? null; }
export const hallFace = (w: WireHall): string => faceOf(hallById(w.id)!, w);
/** Under the prompt at a door: how it stands, and for whom it is. Null: this is no hall. */
export function hallAtDoor(all: Halls, zone: string, now: number): string | null {
  const d = hallOf(zone), w = d && all.list.find((o) => o.id === d.id);
  return d && w ? `${boardNow(all, w, now).line}\n${meantFor(d.lives[lifeNow(w)])}` : null;
}

const SIZE = 25;
export interface HallLayer { place(toX: (x: number) => number, toY: (z: number) => number, inside: (x: number, y: number) => boolean): void }
export function createHallLayer(ui: Ui, pins: HTMLElement): HallLayer {
  const marks = new Map<string, { el: HTMLElement; art: HTMLElement; sub: HTMLElement; key: string }>();
  return {
    place(toX, toY, inside) {
      const all = ui.g.state.halls, now = performance.now();
      for (const w of all.list) {
        const d = hallById(w.id); if (!d) continue;
        let m = marks.get(w.id);
        if (!m) { const el = div('land__mark land__node land__hall', pins), art = div('land__art', el), sub = div('land__now', el); div('land__site', el, d.name).style.left = sub.style.left = `${SIZE / 2 + 3}px`; art.style.cssText = `width:${SIZE}px;height:${SIZE}px;margin:${-SIZE / 2}px`; marks.set(w.id, m = { el, art, sub, key: '' }); }
        const cold = (w.cold ?? 0) > now - all.at, key = `${w.done}.${w.of}.${cold}.${w.broken ?? ''}`, x = toX(d.at.x), y = toY(d.at.z);
        if (key !== m.key) { m.key = key; m.art.className = `land__art ${hallFace(w)}`; m.sub.textContent = w.broken ? '' : `${w.done} of ${w.of}`; m.el.classList.toggle('is-ours', w.broken === true || cold); }
        m.el.hidden = !inside(x, y); m.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
      }
    },
  };
}
/** Those of one land. */
export function drawHalls(ui: Ui, into: HTMLElement, land: string, look: (x: number, z: number) => void): void {
  const all = ui.g.state.halls, now = performance.now(), list = all.list.filter((w) => { const d = hallById(w.id); return d && landOf(d.near) === land; });
  if (!list.length) return;
  h('h3', 'mp__h', into, { text: 'Halls' });
  for (const w of list) {
    const d = hallById(w.id); if (!d) continue;
    const b = h('button', 'mp__row land__row war__row', into, { type: 'button' }), s = boardNow(all, w, now); keepFocusOut(b);
    div(`mp__icon ${hallFace(w)}`, b); const text = div('', b); div('mp__name', text, s.name); div('mp__sub', text, `Near ${nodeOf(FRONT_PLAN, d.near).name}. ${s.line}`);
    b.addEventListener('click', () => { look(d.at.x, d.at.z); });
  }
}
