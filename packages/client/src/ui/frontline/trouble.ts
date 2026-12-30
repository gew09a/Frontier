import { ENEMIES, regionAt } from '@frontier/shared';
import { FRONT_PLAN, TROUBLES, nodeOf, stageNow, troubleBoard, troubleSpot, whoIn, type WireTrouble } from '@frontier/shared/frontline';
import { div, h, keepFocusOut } from '../dom.ts';
import { foeIcon, iconClass } from '../icons/index.ts';
import type { Ui } from '../ui.ts';

/** Trouble behind the lines on the map, beside it, and on the board over the place (frontline/sign.ts). */
export const faceOf = (t: WireTrouble): string => { const p = troubleSpot(FRONT_PLAN, t), id = whoIn(TROUBLES[t.kind].face, regionAt(p.x, p.z), 0); return foeIcon(Object.hasOwn(ENEMIES, id) ? id : 'unknown'); };
/** The one I stand at. */
export function troubleHere(list: readonly WireTrouble[], x: number, z: number): WireTrouble | null { return list.find((t) => { const p = troubleSpot(FRONT_PLAN, t); return Math.hypot(p.x - x, p.z - z) < p.r + stageNow(t).far + 24; }) ?? null; }
const SIZE = 25;
const inWords = (ms: number): string => { const m = Math.round(ms / 60_000); return m < 90 ? `${m} minutes` : `${Math.round(m / 60)} hours`; };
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
  const list = ui.g.state.trouble, { council } = ui.g.state, now = performance.now(), row = (art: string, head: string, sub: string, x: number, z: number): void => { const b = h('button', 'mp__row land__row war__row', into, { type: 'button' }); keepFocusOut(b); div(`mp__icon ${art}`, b); const text = div('', b); div('mp__name', text, head); div('mp__sub', text, sub); b.addEventListener('click', () => { look(x, z); }); };
  // What is announced comes first: one has to be there in time.
  if (council.list.length) h('h3', 'mp__h', into, { text: 'News' });
  for (const w of council.list) { const n = nodeOf(FRONT_PLAN, w.node), left = w.ms - (now - council.at); row(iconClass('mk', w.kind === 'night' ? 'march' : 'wagon'), w.kind === 'night' ? `Attack on ${n.name}` : `Bounty at ${n.name}`, `${w.text}${left > 60_000 ? `, ${w.kind === 'night' ? 'in' : 'for'} ${inWords(left)}` : w.kind === 'night' ? '. The attack has started' : ''}.`, n.x, n.z); }
  if (!list.length) return;
  h('h3', 'mp__h', into, { text: 'Threats behind the front' });
  for (const t of list) {
    const s = troubleBoard(t), p = troubleSpot(FRONT_PLAN, t);
    row(faceOf(t), s.name, `Near ${nodeOf(FRONT_PLAN, t.node).name}. ${s.line}`, p.x, p.z);
  }
}
