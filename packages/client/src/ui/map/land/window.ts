import { AT_HOME, WORLD, CONTINENT_BOUNDS as B, REGIONS, REGION_IDS, contRoads, contSites, holdOfSite, planOf, landInstalled, regionAt, siteById, siteName, theLand, waystoneAt, type HoldDef, type RegionId, type Site, type WireTown } from '@frontier/shared';
import { ensureLand } from '../../../net/land.ts';
import { landLabour } from '../../../render/env/continent/shared-labour.ts';
import { div, h, keepFocusOut } from '../../dom.ts';
import { iconClass } from '../../icons/index.ts';
import { bearing } from '../../logic/compass.ts';
import { kindOf, outlook, stageIcon } from '../../logic/towns.ts';
import { consider, shownLevel } from '../../logic/levels.ts';
import { powerTag } from '../../parts/rating.ts';
import type { Tracking } from '../../tracking.ts';
import type { NodeId as FrontNodeId } from '@frontier/shared/frontline';
import type { Part, Ui } from '../../ui.ts';
import { REGION_N, type Chart } from './chart.ts';
import { drawHold, drawWar } from '../../windows/war.ts';
import { createHoldsLayer } from './holds.ts';
import { clearOfNodes, createFrontLayer, drawFront, drawNode, landNear, namedByNode } from '../../frontline/map.ts';
import { createHallLayer, drawHalls } from '../../frontline/halls.ts';
import { createGreatLayer, drawGreat } from '../../frontline/great.ts';
import { createTroubleLayer, drawTroubles } from '../../frontline/trouble.ts';
import { createTownsLayer } from './settlements.ts';
import { createFindsLayer } from './finds.ts';
import { createDoings } from './doings.ts';
import { createVisited } from './visited.ts';
import { createPartyMarks } from '../marks.ts';
import { createMates } from '../mates.ts';

/** Metres along a side of the land, and of a pixel of its picture. */
const LAND_M = B.maxX - B.minX, N = 1024, PX = LAND_M / N;
/** The hole one looks through, and the panel beside it. */
const VIEW_W = 760, VIEW_H = 640, SIDE_W = 288;
/** Px per metre: the whole land, and one valley. */
const LEAST = VIEW_H / LAND_M, MOST = 0.62;

/** Which marks appear from how close, and what they look like. */
const MARKS: Readonly<Partial<Record<Site['kind'], readonly [from: number, icon: string, size: number]>>> = {
  capital: [0, iconClass('nd', 'tier4'), 30], town: [0.085, iconClass('mk', 'town'), 21], harbour: [0.12, iconClass('mk', 'town'), 18], gate: [0.085, iconClass('mk', 'travel'), 19], village: [0.15, iconClass('nd', 'tier1'), 18], dungeon: [0.12, iconClass('nd', 'delve'), 20],
  camp: [0.24, iconClass('nd', 'wild'), 17], ruin: [0.24, iconClass('nd', 'ruin'), 17], waystone: [0.2, iconClass('mk', 'travel'), 14], founding: [0.3, iconClass('mk', 'grow'), 14], landmark: [0.3, iconClass('nd', 'landmark'), 17],
};
/** Names stand beside marks from this much closer on. */
const NAMED = 1.5;

interface Mark { s: Site; el: HTMLElement; name: HTMLElement | null; from: number; x: number; z: number }
interface Label { id: RegionId; el: HTMLButtonElement; x: number; z: number; name: HTMLElement; band: HTMLElement }

/**
 * M on the continent: the whole land as one painted sheet to push about and to look at more closely.
 * Countries nobody has set foot in lie under blank paper.
 */
export function createLandMap(ui: Ui, mount: HTMLElement, tracking: Tracking): Part {
  const { state } = ui.g, visited = createVisited();
  const win = ui.windows.create({ id: 'land', title: AT_HOME ? WORLD.land : WORLD.name, modal: true, group: 'all', onOpen: () => {
    fit();
    // The one who runs the game opens it from anywhere, and then the land may still have to be fetched.
    if (!landInstalled()) { void ensureLand().then(() => { if (win.open) { begin(); centre(); stale = true; } }, () => { wait.textContent = 'The map could not be fetched.'; }); return; }
    begin(); centre(); stale = true;
  } });
  mount.appendChild(win.el);
  const body = div('land', win.body), view = div('land__view', body), sheet = div('land__sheet', view), side = div('land__side map__side', body);
  view.style.cssText = `width:${VIEW_W}px;height:${VIEW_H}px`; side.style.cssText = `width:${SIDE_W}px;height:${VIEW_H}px`;
  sheet.style.cssText = `width:${N}px;height:${N}px`;
  const paper = h('canvas', 'land__paper', sheet, { width: N, height: N }), lines = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), fog = h('canvas', 'land__fog', sheet, { width: REGION_N, height: REGION_N });
  lines.setAttribute('viewBox', `${B.minX} ${B.minZ} ${LAND_M} ${LAND_M}`); lines.setAttribute('class', 'land__lines');
  sheet.insertBefore(lines, fog);
  const names = div('land__layer', view), pins = div('land__layer', view), mates = createMates(state, div('land__layer', view), div('', view)), mine = div('map__me', view), arrow = div(`map__arrow ${iconClass('mk', 'arrow')}`, mine), goal = div(`pin is-followed ${iconClass('mk', 'goal')}`, view), wait = div('land__wait', view, 'Unrolling the map');
  const tools = div('land__tools', view);
  const tool = (text: string, label: string, fn: () => void): void => { const b = h('button', 'land__tool', tools, { type: 'button', 'aria-label': label, text }); keepFocusOut(b); b.addEventListener('click', fn); };
  tool('+', 'Closer', () => zoom(1.5)); tool('−', 'Further', () => zoom(1 / 1.5)); tool('◎', 'Where I am', () => { k = Math.max(k, 0.16); centre(); place(); });
  if (!AT_HOME) tool('▦', 'All of it', () => { goLand(); });
  const doings = createDoings(ui, tracking, sheet, fog, view, (r) => visited.has(r), (x, z) => { cx = x; cz = z; k = Math.max(k, 0.3); moved = true; });
  const title = div('land__title', side), band = div('land__band', side), blurb = div('mp__blurb', side), list = div('land__list', side);

  let over: WireTown | null = null, hold: HoldDef | null = null;
  const towns = createTownsLayer(ui, sheet, fog, pins, (t) => { over = t; shown = ''; });
  const war = createHoldsLayer(ui, sheet, fog, pins, (d) => { hold = d; shown = ''; });
  let node: FrontNodeId | null = null;
  const front = AT_HOME ? null : createFrontLayer(ui, sheet, fog, pins, (id) => { node = id; shown = ''; }, (land) => { goLand(land); }, { w: VIEW_W, h: VIEW_H });
  const goLand = (land?: string): void => { if (!front) return; const v = front.whole(land); cx = v.x; cz = v.z; k = v.k; moved = true; shown = ''; };
  const trouble = AT_HOME ? null : createTroubleLayer(ui, pins), great = AT_HOME ? null : createGreatLayer(ui, pins), halls = AT_HOME ? null : createHallLayer(ui, pins);
  const goThere = (x: number, z: number): void => { cx = x; cz = z; k = Math.max(k, 0.3); moved = true; };

  const finds = createFindsLayer(ui, pins);

  // ── The view: a point of the land in the middle, and how close one looks ──
  let k = WORLD.countries ? 0.27 : 0.17, cx = 0, cz = 0, moved = true, chart: Chart | null = null, asked = false, stale = true, shown = '', hovered: RegionId | null = null;
  const marks: Mark[] = [], labels: Label[] = [];
  const clamp = (): void => { k = Math.max(LEAST, Math.min(MOST, k)); const w = VIEW_W / 2 / k, hh = VIEW_H / 2 / k, in_ = (v: number, half: number, lo: number, hi: number): number => (half * 2 >= hi - lo ? (lo + hi) / 2 : Math.max(lo + half, Math.min(hi - half, v))); cx = in_(cx, w, B.minX - 300, B.maxX + 300); cz = in_(cz, hh, B.minZ, B.maxZ); };
  const toX = (x: number): number => (x - cx) * k + VIEW_W / 2, toY = (z: number): number => (z - cz) * k + VIEW_H / 2;
  /** Where I am, or where one goes to get to me while I am in another land. */
  const spot = (): { x: number; z: number } => { const me = state.me; return me && state.zone === 'continent' ? me : siteById('briarvale_gate') ?? { x: 0, z: 0 }; };
  const centre = (): void => { ({ x: cx, z: cz } = spot()); moved = true; };
  /** Closer or further, keeping what lies under (px, py) where it is. */
  const zoom = (by: number, px = VIEW_W / 2, py = VIEW_H / 2): void => { const x = cx + (px - VIEW_W / 2) / k, z = cz + (py - VIEW_H / 2) / k; k *= by; k = Math.max(LEAST, Math.min(MOST, k)); cx = x - (px - VIEW_W / 2) / k; cz = z - (py - VIEW_H / 2) / k; moved = true; };
  const place = (): void => {
    clamp(); moved = false;
    doings.place(k, toX, toY);
    sheet.style.transform = `translate(${toX(B.minX).toFixed(1)}px,${toY(B.minZ).toFixed(1)}px) scale(${(k * PX).toFixed(5)})`;
    const inside = (x: number, y: number): boolean => x > -60 && y > -40 && x < VIEW_W + 60 && y < VIEW_H + 40;
    for (const l of labels) { const x = toX(l.x), y = toY(l.z); l.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%) scale(${Math.min(1.7, 0.78 + k * 2.4).toFixed(2)})`; l.el.classList.toggle('is-out', !inside(x, y)); l.el.style.opacity = front?.afar(k) ? '0' : k > 0.36 ? '0.35' : ''; }
    for (const m of marks) {
      const x = toX(m.x), y = toY(m.z), on = k >= m.from && visited.has(m.s.region) && inside(x, y);
      m.el.hidden = !on;
      if (!on) continue;
      m.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
      // Where somebody lives by now, the land need not say that somebody could.
      if (m.s.kind === 'founding' && ((state.towns.all.get(m.s.id)?.stage ?? 0) > 0 || holdOfSite(m.s.id))) { m.el.hidden = true; continue; }
      if (m.name) m.name.hidden = k < m.from * NAMED;
    }
    towns.place(toX, toY, k, inside);
    war.place(toX, toY, k, inside, (r) => visited.has(r));
    finds.place(toX, toY, k, inside);
    front?.place(toX, toY, k, inside); trouble?.place(toX, toY, inside); great?.place(toX, toY, inside); halls?.place(toX, toY, inside);
  };

  const pointed = createPartyMarks(ui, view, div('land__layer', view), () => ({ w: VIEW_W, h: VIEW_H }), (x, z) => ({ x: toX(x), y: toY(z) }));

  const cursor = { x: 0, z: 0 };
  let from: { x: number; y: number } | null = null;
  const at = (e: MouseEvent): { x: number; y: number } => { const r = view.getBoundingClientRect(), s = r.width / VIEW_W || 1; return { x: (e.clientX - r.left) / s, y: (e.clientY - r.top) / s }; };
  view.addEventListener('pointerdown', (e) => { if ((e.target as Element).closest('.land__tools')) return; from = at(e); view.setPointerCapture(e.pointerId); view.classList.add('is-held'); });
  view.addEventListener('pointermove', (e) => { const p = at(e); if (from) { cx -= (p.x - from.x) / k; cz -= (p.y - from.y) / k; from = p; moved = true; } cursor.x = cx + (p.x - VIEW_W / 2) / k; cursor.z = cz + (p.y - VIEW_H / 2) / k; hovered = regionAt(cursor.x, cursor.z); });
  for (const up of ['pointerup', 'pointercancel'] as const) view.addEventListener(up, () => { from = null; view.classList.remove('is-held'); });
  view.addEventListener('pointerleave', () => { hovered = null; });
  view.addEventListener('wheel', (e) => { e.preventDefault(); const p = at(e); zoom(Math.exp(-Math.max(-120, Math.min(120, e.deltaY)) * 0.0022), p.x, p.y); }, { passive: false });
  const fit = (): void => { body.style.zoom = String(Math.max(0.55, Math.min(1.3, Math.min((ui.h - 96) / VIEW_H, (ui.w - 90) / (VIEW_W + SIDE_W + 14))))); };

  // ── What is on it ──
  const begin = (): void => {
    if (asked) return;
    asked = true;
    const path = (pts: readonly { x: number; z: number }[]): string => `M${pts.map((p) => `${Math.round(p.x)} ${Math.round(p.z)}`).join('L')}`;
    const line = (d: string, cls: string, w: number): void => { const e = document.createElementNS('http://www.w3.org/2000/svg', 'path'); e.setAttribute('d', d); e.setAttribute('class', cls); e.setAttribute('vector-effect', 'non-scaling-stroke'); e.style.strokeWidth = `${w}px`; lines.append(e); };
    for (const r of theLand().rivers) {
      // Thin at the spring, wide at the end: in three pieces, which is what a pen does too.
      const p = r.points, third = Math.max(2, Math.ceil(p.length / 3));
      for (let i = 0; i < p.length - 1; i += third) { const piece = p.slice(i, i + third + 1), w = Math.max(1.2, Math.min(4.6, (piece[Math.floor(piece.length / 2)]!.half * 2) / 11)); line(path(piece), 'land__bank', w + 1.6); line(path(piece), r.kind === 'lava' ? 'land__river is-fire' : 'land__river', w); }
    }
    for (const r of contRoads()) { line(path(r.points), 'land__verge', r.paved ? 3.6 : 2.6); line(path(r.points), r.paved ? 'land__road' : 'land__road is-dirt', r.paved ? 1.9 : 1.2); }
    for (const id of REGION_IDS) for (const l of planOf(id)?.lanes ?? []) { line(path(l), 'land__verge', 2.2); line(path(l), 'land__road is-dirt', 1); }
    for (const id of REGION_IDS) {
      const el = h('button', 'land__region', names, { type: 'button', 'data-region': id });
      keepFocusOut(el);
      labels.push({ id, el, x: 0, z: 0, name: div('land__name', el, REGIONS[id].name), band: div('land__levels', el) });
      if (!AT_HOME && namedByNode(REGIONS[id].name)) el.style.display = 'none';
    }
    for (const s of contSites()) {
      const how = MARKS[s.kind];
      // The places of the second world are there already, by the war's own marks.
      if (!how || (front && s.kind === 'camp')) continue;
      const el = div(`land__mark is-${s.kind}`, pins), art = div(`land__art ${how[1]}`, el), w = waystoneAt(s), p = s.kind === 'waystone' ? w : s;
      art.style.cssText = `width:${how[2]}px;height:${how[2]}px;margin:${-how[2] / 2}px`; el.hidden = true;
      marks.push({ s, el, name: s.kind === 'waystone' || s.kind === 'founding' ? null : div('land__site', el, siteName(s)), from: how[0], x: p.x, z: p.z });
    }
    landLabour().ask({ k: 'chart', o: { x0: B.minX + PX / 2, z0: B.minZ + PX / 2, step: PX, n: N, whole: true } }, (c) => {
      chart = c; wait.hidden = true;
      paper.getContext('2d')?.putImageData(new ImageData(new Uint8ClampedArray(c.rgba), N, N), 0, 0);
      settle(c); stale = true; if (c.region) front?.chart(c.region, REGION_N);
    });
  };
  /** A region's name stands in the thick of it, wherever that is. */
  const settle = (c: Chart): void => {
    if (!c.region) return;
    const m = LAND_M / (REGION_N - 1);
    for (const l of labels) {
      const id = REGION_IDS.indexOf(l.id) + 1; let sx = 0, sz = 0, n = 0;
      for (let j = 0; j < REGION_N; j += 2) for (let i = 0; i < REGION_N; i += 2) if (c.region[j * REGION_N + i] === id) { sx += i; sz += j; n++; }
      l.x = B.minX + (sx / Math.max(1, n)) * m; l.z = B.minZ + (sz / Math.max(1, n)) * m;
      if (!AT_HOME) l.z = clearOfNodes(l.id, l.x, l.z);
    }
    moved = true;
  };
  /** Blank paper over what one does not know. The canvas is small; stretching it is what makes the edges soft. */
  const drawFog = (): void => {
    const g = fog.getContext('2d');
    if (!g || !chart?.region) return;
    const img = g.createImageData(REGION_N, REGION_N), known = REGION_IDS.map((id) => visited.has(id));
    for (let i = 0; i < chart.region.length; i++) {
      const r = chart.region[i]!, x = i % REGION_N, y = Math.floor(i / REGION_N), rag = Math.sin(x * 0.7 + Math.sin(y * 0.31) * 2) * Math.sin(y * 0.6 + Math.sin(x * 0.23) * 2) * 14;
      img.data.set([196 + rag * 0.4, 177 + rag * 0.4, 133 + rag * 0.3, r > 0 && !known[r - 1] ? 226 + rag : 0], i * 4);
    }
    g.putImageData(img, 0, 0);
  };
  const drawSide = (id: RegionId | null): void => {
    const r = id ? REGIONS[id] : null, known = id !== null && visited.has(id), level = state.me?.level ?? 1;
    // Far away one looks at lands, close by at countries.
    const land = front ? landNear(hovered ? cursor.x : cx, hovered ? cursor.z : cz) : null;
    title.textContent = r ? r.name : 'The sea';
    band.textContent = r && AT_HOME ? `Levels ${r.levels[0]} to ${r.levels[1]}` : ''; band.className = `land__band ${r && AT_HOME ? `con-${consider(r.levels[0], level)}` : ''}`;
    blurb.textContent = !r ? 'Nobody has charted it, and few who tried came back to say why.' : known ? r.blurb : 'You have not been there. The paper is blank, and whoever sold it to you was honest about that.';
    list.replaceChildren();
    if (land) { title.textContent = land.name; band.textContent = hovered ? REGIONS[hovered].name : ''; band.className = 'land__band'; blurb.textContent = state.front?.lands.find((l) => l.id === land.id)?.mode === 'far' ? 'Whoever drew this part had not been there either.' : land.blurb; if (r && hovered && known) powerTag(list, shownLevel(r.levels[0]), shownLevel(level), shownLevel(r.levels[1])); drawTroubles(ui, list, goThere); drawGreat(ui, list, goThere); drawFront(ui, list, land.id, goThere, goLand, () => { drawHalls(ui, list, land.id, goThere); }); }
    if (!r || !known) return;
    const here = towns.list(r.id);
    if (here.length) h('h3', 'mp__h', list, { text: 'Settlements' });
    for (const t of here) { const b = h('button', 'mp__row land__row', list, { type: 'button' }); keepFocusOut(b); div(`mp__icon ${iconClass('nd', stageIcon(t.stage))}`, b); div('mp__name', b, t.name); b.addEventListener('click', () => { cx = t.x; cz = t.z; k = Math.max(k, 0.3); moved = true; }); }
    doings.quests(list, id!);
    if (AT_HOME) drawWar(ui, list, r.id, goThere);
    for (const [kind, head] of [['capital', 'Towns'], ['town', !contSites().some((s) => s.region === id && s.kind === 'capital') ? 'Towns' : ''], ['harbour', ''], ['village', 'Villages'], ['dungeon', 'Places people do not come back from'], ['landmark', 'Worth the walk']] as const) {
      const all = contSites().filter((s) => s.region === id && s.kind === kind);
      if (!all.length) continue;
      if (head) h('h3', 'mp__h', list, { text: head });
      for (const s of all) { const b = h('button', 'mp__row land__row', list, { type: 'button' }); keepFocusOut(b); div(`mp__icon ${kind === 'landmark' ? iconClass('nd', 'wild') : MARKS[kind]![1]}`, b); div('mp__name', b, siteName(s)); b.addEventListener('click', () => { cx = s.x; cz = s.z; k = Math.max(k, 0.32); moved = true; }); }
    }
    finds.count(list, id!);
    doings.places(list, id!);
  };

  const drawTown = (t: WireTown): void => {
    title.textContent = t.name; band.textContent = kindOf(t); band.className = 'land__band';
    blurb.textContent = outlook(t, state.towns.all);
    list.replaceChildren();
    div('mp__blurb', list, t.stage >= 3 ? 'The dashed line is how far its country goes. Click for its book.' : 'Click for its book.');
  };

  for (const e of ['local:tales', 'local:places', 'local:ways', 'local:finds', 'level'] as const) ui.on(e, () => { stale = true; });

  let side_: RegionId | null = null;
  let turn = NaN, nextLook = 0, nextWord = 0, followed = tracking.followed, drawn: unknown = null, fought: unknown = null;
  return {
    update(_dt, now) {
      const me = state.me;
      const there = state.zone === 'continent';
      if (!me || (!there && !state.desk)) { if (win.open) ui.windows.toggle('land', false); return; }
      if (there && now > nextLook) { nextLook = now + 1000; if (visited.step(me.name || 'me', me.x, me.z, state.ways)) stale = true; }
      if (!win.open || !asked) return;
      if (tracking.followed !== followed) { followed = tracking.followed; stale = true; }
      if (stale) {
        stale = false; moved = true; shown = '';
        drawFog();
        doings.redraw(); finds.redraw();
        for (const l of labels) { const known = visited.has(l.id), [lo, hi] = REGIONS[l.id].levels; l.el.classList.toggle('is-blank', !known); l.band.textContent = front && !known ? '' : `${shownLevel(lo)}–${shownLevel(hi)}`; l.band.className = `land__levels con-${consider(lo, me.level)}`; }
        for (const m of marks) m.el.classList.toggle('is-known', state.ways.has(m.s.id));
      }
      towns.refresh(); war.refresh((r) => visited.has(r));
      if (state.towns !== drawn) { drawn = state.towns; moved = true; shown = ''; }
      if (state.war !== fought) { fought = state.war; moved = true; shown = ''; }
      // Wheels turn, and clocks run, while one looks at it.
      if (front) { front.refresh(now); moved = true; if (now > nextWord) { nextWord = now + 1000; shown = ''; } }
      if (moved) place();
      const here = spot(), id = hovered ?? regionAt(here.x, here.z), key = `${id}`;
      if (key !== shown) { shown = key; if (node) drawNode(ui, node, title, band, blurb, list); else if (over) drawTown(over); else if (hold) drawHold(ui, hold, title, band, blurb, list); else { const was = list.scrollTop; drawSide(id); list.scrollTop = id === side_ ? was : 0; side_ = id; } for (const l of labels) l.el.classList.toggle('is-chosen', l.id === id); }
      mates.update('continent', (x, z) => { const px = toX(x), py = toY(z); return px > -20 && py > -20 && px < VIEW_W + 20 && py < VIEW_H + 20 ? { x: px, y: py } : null; });
      pointed.update('continent', now);
      mine.style.transform = `translate(${toX(here.x).toFixed(1)}px,${toY(here.z).toFixed(1)}px)`;
      const deg = Math.round((bearing(Math.sin(me.yaw), Math.cos(me.yaw)) * 60) / Math.PI) * 3;
      if (deg !== turn) { turn = deg; arrow.style.rotate = `${deg}deg`; }
      // Quests of people have their marks from doings.ts.
      const t = tracking.followed, g = t && t.kind !== 'tale' ? tracking.aim(t) : null, aimed = there && g !== null && Number.isFinite(g.x) && g.r !== Infinity;
      goal.hidden = !aimed;
      if (aimed) goal.style.transform = `translate(${toX(g.x).toFixed(1)}px,${toY(g.z).toFixed(1)}px)`;
    },
  };
}
