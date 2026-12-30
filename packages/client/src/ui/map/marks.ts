import { PING_MS, PARTY_MAX, type ZoneId } from '@frontier/shared';
import type { ClientState } from '../../contracts.ts';
import { div, flagOf, placeOf, shownOf, textOf } from '../dom.ts';
import type { Ui } from '../ui.ts';
import { createCrowd } from './crowd.ts';

/** From metres to px of a map, and whether the place lies beyond its rim. Null: not on this piece of it. */
type OnMap = (x: number, z: number) => { x: number; y: number; far?: boolean } | null;

/** The other way round. Every map here is drawn north up and true to scale, so two points say all of it. */
export function fromMap(to: (x: number, z: number) => { x: number; y: number }, px: number, py: number): { x: number; z: number } {
  const o = to(0, 0), u = to(1, 1);
  return { x: (px - o.x) / (u.x - o.x), z: (py - o.y) / (u.y - o.y) };
}

/** Waypoints and pings of my party on a map: the same on the round one and on the big ones. */
export function createMarks(state: ClientState, layer: HTMLElement): { update(zone: string, to: OnMap, now: number): void } {
  const pool = (cls: string) => Array.from({ length: PARTY_MAX }, () => {
    const el = div(cls, layer), name = div('pmark__name', el);
    el.hidden = true;
    let look = '', since = NaN;
    return {
      at: placeOf(el), shown: shownOf(el), far: flagOf(el, 'is-far'), mine: flagOf(el, 'is-mine'), name: textOf(name),
      look(v: string) { if (v !== look) { look = v; el.dataset.class = v; } },
      /** A ping begins anew with every one. Whoever opens the map late sees only what is left of it. */
      from(at: number, now: number) { if (at !== since) { since = at; el.style.setProperty('--gone', `${Math.round(at - now)}ms`); el.classList.remove('is-live'); void el.offsetWidth; el.classList.add('is-live'); } },
    };
  });
  const ways = pool('pmark pmark--way'), pings = pool('pmark pmark--ping');
  let clean = true;
  return {
    update(zone, to, now) {
      // Asked with every picture, and mostly there is nothing: whoever is alone pays nothing for it.
      const members = state.party?.members;
      if (!members) { if (!clean) { clean = true; for (const k of ways) k.shown(false); for (const k of pings) k.shown(false); } return; }
      clean = false;
      for (const [i, k] of ways.entries()) {
        const m = members[i], w = m?.way?.zone === zone ? m.way : undefined, p = w ? to(w.x, w.z) : null;
        k.shown(p !== null);
        if (!m || !p) continue;
        k.look(m.classId); k.mine(m.isMe); k.name(m.isMe ? 'Your waypoint' : `${m.name}'s waypoint`); k.far(p.far === true); k.at(p.x, p.y);
      }
      for (const [i, k] of pings.entries()) {
        const g = state.zone === zone ? state.pings[i] : undefined, m = g && now - g.at < PING_MS ? members.find((x) => x.who === g.who) : undefined, p = g && m ? to(g.x, g.z) : null;
        k.shown(p !== null);
        if (!g || !m || !p) continue;
        k.look(m.classId); k.name(m.name); k.far(p.far === true); k.at(p.x, p.y); k.from(g.at, now);
      }
    },
  };
}

/** This close to my own flag, a double click means the flag. */
const ON_IT = 14;
/** A hand that moved further than this has pushed the map, not pointed at it. */
const STILL = 5;

/**
 * Right click: look here. Double click: my waypoint, or away with it. Both without a key held down, because a Chromebook has a right click
 * (two fingers) and no two systems leave the same keys free for it. `size`: of the surface in its own px, border and all, however much it is zoomed.
 */
export function pointOut(ui: Ui, surface: HTMLElement, size: () => { w: number; h: number }, to: (x: number, z: number) => { x: number; y: number }, note?: HTMLElement): { update(zone?: ZoneId): void } {
  const { state, intents } = ui.g;
  let down = { x: 0, y: 0 }, shows: ZoneId | null = null;
  const placeAt = (e: MouseEvent): { px: number; py: number; x: number; z: number } | null => {
    // A map of another land than the one I am in: only the one who runs the game opens that, and not to show his party something.
    if (!state.party || !state.zoneDef || (shows !== null && shows !== state.zone) || (e.target instanceof Element && e.target.closest('.land__tools, .atlas__tools, .atlas__side, .atlas__head'))) return null;
    const r = surface.getBoundingClientRect(), s = size(), px = ((e.clientX - r.left) / r.width) * s.w - surface.clientLeft, py = ((e.clientY - r.top) / r.height) * s.h - surface.clientTop, p = fromMap(to, px, py), b = state.zoneDef.bounds;
    return p.x >= b.minX && p.x <= b.maxX && p.z >= b.minZ && p.z <= b.maxZ ? { px, py, ...p } : null;
  };
  surface.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; }, { capture: true });
  surface.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    const p = Math.hypot(e.clientX - down.x, e.clientY - down.y) < STILL ? placeAt(e) : null;
    if (p) intents.ping(p.x, p.z);
  });
  if (note) surface.addEventListener('dblclick', (e) => {
    const p = placeAt(e);
    if (!p) return;
    const way = state.party?.members.find((m) => m.isMe)?.way, on = way && way.zone === state.zone ? to(way.x, way.z) : null;
    intents.waypoint(on && Math.hypot(on.x - p.px, on.y - p.py) < ON_IT ? null : { x: p.x, z: p.z });
  });
  const shown = note ? shownOf(note) : null;
  if (note) { note.className = 'pmark__note'; note.textContent = 'Right click: ping. Double click: waypoint'; }
  return { update(zone) { shows = zone ?? null; shown?.(state.party !== null); } };
}

/** For the one who runs the game: a click with Ctrl held, and he is there. Before anything on the map hears of it. */
function goByMap(ui: Ui, surface: HTMLElement, size: () => { w: number; h: number }, to: (x: number, z: number) => { x: number; y: number }): { update(zone: ZoneId): void } {
  const { state, intents } = ui.g;
  let zone: ZoneId | null = null, note: HTMLElement | null = null;
  surface.addEventListener('click', (e) => {
    if (!state.desk || !zone || !e.ctrlKey) return;
    e.preventDefault(); e.stopPropagation();
    const r = surface.getBoundingClientRect(), s = size(), p = fromMap(to, ((e.clientX - r.left) / r.width) * s.w - surface.clientLeft, ((e.clientY - r.top) / r.height) * s.h - surface.clientTop);
    intents.dev({ k: 'toPoint', zone, x: Math.round(p.x * 10) / 10, z: Math.round(p.z * 10) / 10 });
  }, { capture: true });
  // Written down only for him: on nobody else's page there is so much as a hidden word of it.
  return { update(z) { zone = z; if (state.desk) note ??= div('map__go', surface, 'Ctrl + click: go there'); if (note) note.hidden = !state.desk; } };
}

/** Both of it on one of the big maps, and for the one who runs the game everybody besides. */
export function createPartyMarks(ui: Ui, surface: HTMLElement, layer: HTMLElement, size: () => { w: number; h: number }, to: (x: number, z: number) => { x: number; y: number }): { update(zone: ZoneId, now: number): void } {
  const crowd = createCrowd(ui.g.state, layer), marks = createMarks(ui.g.state, layer), hand = pointOut(ui, surface, size, to, div('', surface)), go = goByMap(ui, surface, size, to);
  return {
    update(zone, now) {
      const s = size(), inside = (x: number, z: number): { x: number; y: number } | null => { const p = to(x, z); return p.x > -20 && p.y > -20 && p.x < s.w + 20 && p.y < s.h + 20 ? p : null; };
      hand.update(zone); go.update(zone);
      crowd.update(zone, inside);
      marks.update(zone, inside, now);
    },
  };
}
