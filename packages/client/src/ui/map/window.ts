import { NODE_IDS, NODES, type NodeId } from '@frontier/shared';
import { div, h, keepFocusOut } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import { bearing } from '../logic/compass.ts';
import { goalOf } from '../logic/quests.ts';
import { emblemOf, growthOf, holdsDown, isHeld, nameOf, pressureOf, ripeOf, sideOf, standing } from '../logic/world.ts';
import type { Calendar } from '../calendar.ts';
import { isRunning, mostUrgent, toneOf } from '../logic/siege.ts';
import type { Tracking } from '../tracking.ts';
import type { Part, Ui } from '../ui.ts';
import { besideSpots, MAP_H, MAP_W, nodePoint, toMap } from './geometry.ts';
import { mapOverlay, sizeOf } from './overlay.ts';
import { createPartyMarks } from './marks.ts';
import { createMates } from './mates.ts';
import { drawNode, drawWar } from './panel.ts';
import { mapPaper } from './paper.ts';
import { createSiegeCard } from './siege.ts';

const PANEL_W = 322, GAP = 14;
const isLow = (y: number): boolean => y > MAP_H - 80;

interface Spot { el: HTMLButtonElement; art: HTMLElement; ring: HTMLElement; kind: HTMLElement; badge: HTMLElement; pins: HTMLElement }

/**
 * M: the war on one sheet. Paper (never changes), the war drawn over it (changes with the world),
 * settlements as buttons, and me. The side panel shows the whole war, or the node under the cursor.
 */
export function createMapWindow(ui: Ui, mount: HTMLElement, tracking: Tracking, calendar: Calendar): Part {
  const { state } = ui.g;
  let stale = true, chosen: NodeId | null = null, hovered: NodeId | null = null, shownFor = '';
  const win = ui.windows.create({ id: 'map', title: 'The war for the Frontier', modal: true, group: 'all', onOpen: () => { stale = true; chosen = null; shownFor = ''; panel.scrollTop = 0; fit(); } });
  mount.appendChild(win.el);
  const day = div('mp__day');
  win.el.querySelector('.win__title')!.after(day);

  const body = div('map', win.body);
  const sheet = div('map__sheet', body);
  sheet.style.width = `${MAP_W}px`;
  sheet.style.height = `${MAP_H}px`;
  const over = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  over.setAttribute('viewBox', `0 0 ${MAP_W} ${MAP_H}`);
  over.setAttribute('class', 'map__war');
  sheet.append(over);
  const free = div('map__pins', sheet);

  const spots = Object.fromEntries(NODE_IDS.map((id) => {
    const at = nodePoint(id);
    const el = h('button', 'spot', sheet, { type: 'button', 'data-node': id, 'aria-label': nameOf(id) });
    keepFocusOut(el);
    el.style.left = `${at.x}px`; el.style.top = `${at.y}px`;
    const ring = div('spot__ring', el);
    const art = div('spot__art ic', el);
    div(`spot__siege ${iconClass('mk', 'blaze')}`, el);
    const badge = div('spot__badge ic', el), pins = div('spot__pins', el);
    // The southernmost has no room below.
    const label = div(`spot__label ${isLow(at.y) ? 'is-beside' : ''}`, el);
    div('spot__name', label, nameOf(id).replace(/^The /, ''));
    const kind = div('spot__kind', label);
    el.addEventListener('pointerenter', () => { hovered = id; });
    el.addEventListener('pointerleave', () => { if (hovered === id) hovered = null; });
    el.addEventListener('focus', () => { if (el.matches(':focus-visible')) hovered = id; });
    el.addEventListener('blur', () => { if (hovered === id) hovered = null; });
    el.addEventListener('click', () => { chosen = chosen === id ? null : id; });
    return [id, { el, art, ring, kind, badge, pins } satisfies Spot];
  })) as unknown as Record<NodeId, Spot>;

  const mates = createMates(state, div('map__pins', sheet), div('', sheet));
  const pointed = createPartyMarks(ui, sheet, div('map__pins', sheet), () => ({ w: MAP_W, h: MAP_H }), toMap);
  const mine = div('map__me', sheet);
  const arrow = div(`map__arrow ${iconClass('mk', 'arrow')}`, mine);

  const side = div('map__side', body);
  side.style.width = `${PANEL_W}px`;
  const siegeAt = div('', side);
  siegeAt.id = 'map-siege';
  const siege = createSiegeCard(ui, siegeAt, (id) => { chosen = id; hovered = null; });
  let siegesAt = 0, lines = '';
  const panel = div('mp', side);
  const legend = div('mp__legend', side);
  for (const [cls, text] of [['front', 'Front line'], ['push', 'Enemy pressure'], ['chain', 'Held down by a bigger one'], ['ring', 'Growth to the next size']] as const) { const r = div('mp__key', legend); div(`key key--${cls}`, r); div('', r, text); }

  const fit = () => {
    const k = Math.min((ui.h - 104) / MAP_H, (ui.w - 96) / (MAP_W + GAP + PANEL_W));
    body.style.zoom = String(Math.max(0.6, Math.min(1.25, k)));
    // First opening only: drawing the paper costs a moment and nobody needs it before.
    if (!sheet.style.backgroundImage) sheet.style.backgroundImage = mapPaper();
  };
  const redraw = () => { stale = true; };
  const act = { choose(id: NodeId | null) { chosen = id; hovered = null; }, redraw };
  ui.on('local:world', redraw);
  ui.on('local:quests', redraw);
  ui.on('local:sieges', () => {
    siegesAt = performance.now();
    // The bar moves every second and has its own way of doing so. The sheet only cares who and where.
    const now = [...state.sieges.map((s) => `${s.id}${s.stage}${toneOf(s)}`), ...state.modifiers.map((m) => m.id)].join();
    if (now !== lines) { lines = now; stale = true; }
  });

  const taken = NODE_IDS.map((id) => { const at = nodePoint(id); return { ...at, r: 0, ...(isLow(at.y) ? { named: 'right' as const } : {}) }; });
  const drawSheet = () => {
    const { nodes, day: d } = state.world!;
    day.textContent = `Day ${Math.floor(d) + 1}`;
    over.innerHTML = mapOverlay(nodes, state.sieges);
    for (const [i, id] of NODE_IDS.entries()) {
      const n = nodes.get(id), s = spots[id];
      s.el.hidden = !n;
      taken[i]!.r = n ? sizeOf(n) / 2 : 0;
      if (!n) continue;
      const g = growthOf(n), p = pressureOf(n), threat = p === 'high' || p === 'dire';
      s.el.style.setProperty('--s', `${sizeOf(n)}px`);
      s.el.style.setProperty('--f', g.next ? g.fill.toFixed(3) : '0');
      s.el.dataset.side = sideOf(n);
      s.el.dataset.tone = g.tone;
      s.el.classList.toggle('is-threat', threat);
      const war = state.sieges.find((x) => x.node === id && isRunning(x));
      s.el.dataset.siege = war ? toneOf(war) : '';
      s.el.classList.toggle('is-holder', holdsDown(nodes, id).length > 0);
      s.el.setAttribute('aria-label', `${nameOf(id)}, ${standing(n)}`);
      s.art.className = `spot__art ${iconClass('nd', emblemOf(n))}`;
      s.kind.textContent = standing(n);
      const ripe = ripeOf(nodes, n);
      s.el.classList.toggle('is-ripe', ripe !== null);
      s.badge.className = ripe ? `spot__badge ${iconClass('nd', 'hold1')}` : threat ? `spot__badge ${iconClass('gl', 'loose')}` : isHeld(n) ? 'spot__badge' : g.tone === 'growing' && g.fill >= 0.6 ? `spot__badge ${iconClass('mk', 'grow')}` : 'spot__badge';
      s.pins.replaceChildren();
    }
    free.replaceChildren();
    for (const q of state.quests.log) {
      const goal = goalOf(q), cls = `pin ${tracking.quest?.def.id === q.def.id ? 'is-followed' : ''} ${iconClass('mk', q.status === 'ready' ? 'ready' : 'goal')}`;
      const home = NODE_IDS.find((id) => Math.hypot(NODES[id].x - goal.x, NODES[id].z - goal.z) < NODES[id].radius);
      // A goal in the middle of a settlement would hide it; it hangs beside the picture instead.
      if (home) { div(cls, spots[home].pins); continue; }
      const at = toMap(goal.x, goal.z);
      const area = div('area', free);
      area.style.cssText = `left:${at.x}px;top:${at.y}px;width:${goal.r * 2}px;height:${goal.r * 2}px`;
      const pin = div(cls, free);
      pin.style.left = `${at.x}px`; pin.style.top = `${at.y}px`;
    }
  };

  let mx = NaN, my = NaN, turn = NaN, nextSlow = 0, pressed = false, scrolledFor = '', refresh: (() => void) | null = null;
  panel.addEventListener('pointerdown', () => {
    pressed = true;
    const off = new AbortController();
    for (const up of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(up, () => { pressed = false; off.abort(); }, { signal: off.signal });
  });
  return {
    update(dt, now) {
      if (!win.open) return;
      const me = state.me;
      if (!state.world || !me) { ui.windows.toggle('map', false); return; }
      const focus = hovered ?? chosen;
      // The world changes every few seconds. Not under a pressed button, or the click would be lost.
      // Nor under a half-given answer to "Really give up?".
      if (stale && !pressed) { drawSheet(); stale = false; if (!panel.querySelector('[data-sure]:enabled')) shownFor = ''; }
      const key = `${focus ?? 'war'}`;
      if (key !== shownFor && !pressed) {
        if (key !== scrolledFor) { panel.scrollTop = 0; for (const id of NODE_IDS) spots[id].el.classList.toggle('is-chosen', id === focus); }
        shownFor = scrolledFor = key;
        if (focus) refresh = drawNode(panel, ui, tracking, focus, act, calendar); else { refresh = null; drawWar(panel, ui, tracking, act, calendar); }
        legend.hidden = focus !== null;
      }
      siege.update(focus ? state.sieges.find((s) => s.node === focus) ?? null : mostUrgent(state.sieges) ?? state.sieges[0] ?? null, focus === null, siegesAt, dt, now);
      // Distances change as I walk with the map open; twice a second is plenty.
      if (refresh && now > nextSlow) { nextSlow = now + 500; refresh(); }
      mates.update('frontier', (x, z) => besideSpots(toMap(x, z), taken));
      pointed.update('frontier', now);
      const at = besideSpots(toMap(me.x, me.z), taken), x = Math.round(at.x * 2) / 2, y = Math.round(at.y * 2) / 2;
      if (x !== mx || y !== my) { mx = x; my = y; mine.style.transform = `translate(${x}px,${y}px)`; }
      const deg = Math.round((bearing(Math.sin(me.yaw), Math.cos(me.yaw)) * 60) / Math.PI) * 3;
      if (deg !== turn) { turn = deg; arrow.style.rotate = `${deg}deg`; }
    },
  };
}
