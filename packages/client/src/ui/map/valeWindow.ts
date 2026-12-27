import { AREA_IDS, AREAS, PEOPLE, type AreaId, type PersonId } from '@frontier/shared';
import { div, h, keepFocusOut } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import { bearing } from '../logic/compass.ts';
import { consider } from '../logic/levels.ts';
import { markClass, peopleOnMap, worthAMark, type PersonMark } from '../logic/people.ts';
import { areaBand } from '../logic/tales.ts';
import type { Tracking } from '../tracking.ts';
import type { Part, Ui } from '../ui.ts';
import { createPartyMarks } from './marks.ts';
import { createMates } from './mates.ts';
import { smoothLoop } from './contour.ts';
import { areaAtGoal, areaLoop, areaPoint, fogRing, namePoint, personPoint, spread, toVale, VALE_H, VALE_W } from './valeGeometry.ts';
import { drawArea, drawVale, type ValeActions } from './valePanel.ts';
import { valePaper } from './valePaper.ts';

const PANEL_W = 322, GAP = 14;

/** M in Briarvale: the land on one sheet, what I have not seen left blank, and beside it what I came for. */
export function createValeMap(ui: Ui, mount: HTMLElement, tracking: Tracking): Part {
  const { state } = ui.g;
  let stale = true, chosen: AreaId | null = null, hovered: AreaId | null = null, shownFor = '', met = new Set<PersonId>();
  const win = ui.windows.create({ id: 'vale', title: 'Briarvale', modal: true, group: 'all', onOpen: () => { stale = true; chosen = null; shownFor = ''; panel.scrollTop = 0; fit(); } });
  mount.appendChild(win.el);
  const body = div('map', win.body);
  const sheet = div('map__sheet map__sheet--vale', body);
  sheet.style.width = `${VALE_W}px`;
  sheet.style.height = `${VALE_H}px`;

  const over = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  over.setAttribute('viewBox', `0 0 ${VALE_W} ${VALE_H}`);
  over.setAttribute('class', 'map__war');
  sheet.append(over);
  const rings = div('map__pins', sheet);
  /** The outline of an area as it lies in the land, in metres from its middle. */
  const outline = (id: AreaId, k: number, cls: string): string => { const c = areaPoint(id); return `<svg class="${cls}" width="1" height="1"><path d="${smoothLoop(areaLoop(id, k).map((p) => ({ x: p.x - c.x, y: p.y - c.y })))}"/></svg>`; };

  const places = Object.fromEntries(AREA_IDS.map((id) => {
    const at = areaPoint(id), r = AREAS[id].r * 0.86, name = namePoint(id);
    const el = h('button', 'place', sheet, { type: 'button', 'data-area': id });
    keepFocusOut(el);
    el.style.cssText = `left:${at.x}px;top:${at.y}px;width:${r * 2}px;height:${r * 2}px`;
    el.insertAdjacentHTML('afterbegin', outline(id, 0.95, 'place__edge'));
    const label = div('place__label', el);
    label.style.cssText = `left:${name.x - at.x + r}px;top:${name.y - at.y + r}px`;
    const title = div('place__name', label), band = div('place__band', label), blank = div('place__blank', el, '?');
    el.addEventListener('pointerenter', () => { hovered = id; });
    el.addEventListener('pointerleave', () => { if (hovered === id) hovered = null; });
    el.addEventListener('focus', () => { if (el.matches(':focus-visible')) hovered = id; });
    el.addEventListener('blur', () => { if (hovered === id) hovered = null; });
    el.addEventListener('click', () => { chosen = chosen === id ? null : id; });
    return [id, { el, title, band, blank }];
  })) as unknown as Record<AreaId, { el: HTMLButtonElement; title: HTMLElement; band: HTMLElement; blank: HTMLElement }>;

  const marks = div('map__pins', sheet), pins = new Map<PersonId, HTMLElement>();
  const mates = createMates(state, div('map__pins', sheet), div('', sheet));
  const pointed = createPartyMarks(ui, sheet, div('map__pins', sheet), () => ({ w: VALE_W, h: VALE_H }), toVale);
  const mine = div('map__me', sheet), arrow = div(`map__arrow ${iconClass('mk', 'arrow')}`, mine);

  const side = div('map__side map__side--vale', body);
  side.style.width = `${PANEL_W}px`;
  const panel = div('mp', side);
  const legend = div('mp__legend', side);
  for (const [cls, text] of [[iconClass('mk', 'offer'), 'Has something for you'], [iconClass('mk', 'ready'), 'Wants to hear from you'], [iconClass('mk', 'goal'), 'What you are after'], ['key--blank', 'You have not been there']] as const) { const r = div('mp__key', legend); div(`key key--icon ${cls}`, r); div('', r, text); }

  const fit = () => {
    const k = Math.min((ui.h - 104) / VALE_H, (ui.w - 96) / (VALE_W + GAP + PANEL_W));
    body.style.zoom = String(Math.max(0.55, Math.min(1.25, k)));
    // First opening only: drawing the paper costs a moment and nobody needs it before.
    if (!sheet.style.backgroundImage) sheet.style.backgroundImage = valePaper();
  };
  const redraw = () => { stale = true; };
  const act: ValeActions = { choose(id) { chosen = id; hovered = null; }, redraw, show(id) { for (const [k, e] of pins) e.classList.toggle('is-lit', k === id); } };
  ui.on('local:talk', (ev) => { if (!met.has(ev.who)) { met = new Set(met).add(ev.who); redraw(); } });
  for (const e of ['local:tales', 'local:quests', 'local:places', 'level'] as const) ui.on(e, redraw);

  let people: PersonMark[] = [];
  const drawSheet = () => {
    const level = state.me!.level;
    people = peopleOnMap({ seen: state.seen, met, tales: state.tales, level, classId: state.classId ?? 'warrior' });
    let fog = '';
    for (const id of AREA_IDS) {
      const known = state.seen.has(id), p = places[id], a = AREAS[id];
      if (!known) fog += smoothLoop(fogRing(id));
      p.el.classList.toggle('is-blank', !known);
      p.title.textContent = known ? a.name.replace(/^The /, '') : '';
      p.band.textContent = known ? areaBand(id) : '';
      p.band.className = `place__band con-${a.levels ? consider(a.levels[0], level) : 'safe'}`;
      p.blank.hidden = known;
      p.el.setAttribute('aria-label', known ? `${a.name}, ${areaBand(id)}` : 'Unknown ground');
    }
    over.innerHTML = `<path class="fog" d="${fog}"/><path class="fog__edge" d="${fog}"/>`;

    rings.replaceChildren();
    marks.replaceChildren();
    pins.clear();
    const pin = (x: number, y: number, cls: string) => { const e = div(cls, marks); e.style.left = `${x}px`; e.style.top = `${y}px`; return e; };
    // In town only those who have something for me: the rest are on the plan in the panel.
    const shown = people.filter((p) => (PEOPLE[p.id].area === 'larkwell' ? p.mark === 'ready' || p.mark === 'offer' : worthAMark(p)));
    for (const m of spread(shown.map((p) => ({ ...personPoint(p.id), p })), 19)) { const [f, i] = markClass(m.p); pins.set(m.p.id, pin(m.x, m.y, `who-pin is-${f} ${iconClass(f, i)}`)); }
    for (const t of tracking.tasks) {
      if (t.kind !== 'tale' || t.ready) continue;
      const followed = t === tracking.followed;
      for (const g of followed ? t.t.goals : t.t.goals.slice(0, 1)) {
        const at = toVale(g.x, g.z);
        if (g.r > 24) { const c = areaPoint(areaAtGoal(g.x, g.z)), e = div(`zone ${followed ? '' : 'is-faint'}`, rings); e.style.cssText = `left:${c.x}px;top:${c.y}px`; e.innerHTML = outline(areaAtGoal(g.x, g.z), 0.9, 'zone__edge'); }
        else if (g.r >= 14) { const ring = div(`area ${followed ? '' : 'is-faint'}`, rings); ring.style.cssText = `left:${at.x}px;top:${at.y}px;width:${g.r * 2}px;height:${g.r * 2}px`; }
        pin(at.x, at.y, `pin ${followed ? 'is-followed' : ''} ${g.r < 14 ? 'is-spot' : ''} ${iconClass('mk', 'goal')}`);
      }
    }
  };

  let mx = NaN, my = NaN, turn = NaN, nextSlow = 0, pressed = false, scrolledFor = '', refresh: (() => void) | null = null;
  panel.addEventListener('pointerdown', () => {
    pressed = true;
    const off = new AbortController();
    for (const up of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(up, () => { pressed = false; off.abort(); }, { signal: off.signal });
  });
  return {
    update(_dt, now) {
      if (!win.open) return;
      const me = state.me;
      if (state.zone !== 'briarvale' || !me) { ui.windows.toggle('vale', false); return; }
      const focus = hovered ?? chosen;
      // Not under a pressed button, or the click would be lost. Nor under a half-given answer to "Really give up?".
      if (stale && !pressed) { drawSheet(); stale = false; if (!panel.querySelector('[data-sure]:enabled')) shownFor = ''; }
      const key = focus ?? 'all';
      if (key !== shownFor && !pressed) {
        if (key !== scrolledFor) { panel.scrollTop = 0; for (const id of AREA_IDS) places[id].el.classList.toggle('is-chosen', id === focus); }
        shownFor = scrolledFor = key;
        if (focus) refresh = drawArea(panel, ui, tracking, focus, people, act); else { refresh = null; drawVale(panel, ui, tracking, people, act); }
        legend.hidden = focus !== null;
      }
      if (refresh && now > nextSlow) { nextSlow = now + 500; refresh(); }
      mates.update('briarvale', toVale);
      pointed.update('briarvale', now);
      const at = toVale(me.x, me.z), x = Math.round(at.x * 2) / 2, y = Math.round(at.y * 2) / 2;
      if (x !== mx || y !== my) { mx = x; my = y; mine.style.transform = `translate(${x}px,${y}px)`; }
      const deg = Math.round((bearing(Math.sin(me.yaw), Math.cos(me.yaw)) * 60) / Math.PI) * 3;
      if (deg !== turn) { turn = deg; arrow.style.rotate = `${deg}deg`; }
    },
  };
}
