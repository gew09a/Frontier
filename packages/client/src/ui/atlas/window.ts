import { contRoads, landInstalled, siteById, type PersonId } from '@frontier/shared';
import { ensureLand } from '../../net/land.ts';
import { div, h, keepFocusOut } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import { frontRuns } from '../frontline/theatre.ts';
import { outposts } from '../../game/outpostGround.ts';
import { isOurs } from '../frontline/words.ts';
import { bearing } from '../logic/compass.ts';
import { createPartyMarks } from '../map/marks.ts';
import { createMates } from '../map/mates.ts';
import { FRONT_COUNTRIES, FRONT_PLAN, HAUNTS, frontNow, isGone, layNow, outpostNet, outside, theirsAt, type NodeId } from '@frontier/shared/frontline';
import type { NodeNow } from '../../contracts.ts';
import type { Tracking } from '../tracking.ts';
import type { Part, Ui } from '../ui.ts';
import { between, closer, fromX, fromY, keepIn, near, stepOf, toX, toY, wholeContinent, wholeZone, zoneShare, type Eye, type Hole, type Level, type Step } from './camera.ts';
import { createInk, crosses, frontOf, type Area, type Front } from './ink.ts';
import { createHouses } from './houses.ts';
import { LINE_M, createBoard, type Sign, type Tie } from './marks.ts';
import { createSheets, type Sheets } from './sheets.ts';
import { drawSide, quests } from './side.ts';
import { exitSigns, newsSigns, outpostSigns, peopleSigns, placeSigns, roadSigns, wildSigns } from './signs.ts';
import { HOME_ZONE, SEAS, UNCHARTED, ZONE_LINES } from './words.ts';
import made from './sheets/zone.json';

/**
 * M in the second world: the zone as one painted map to push about and to look at more closely, and one step back the continent it belongs to.
 * The painting is made ahead (scripts/worldgen/atlas); lines, signs and names are set on it here. While it is closed it does nothing.
 */
const SIDE_W = 292, HEAD_H = 46, FLY_MS = 460, SIGNS_MS = 1000, ROAD_MS = 200;
const NOTHING: Front = { runs: [] };
/** A line as points so many metres apart: for whoever wants to keep off it. */
function every(line: readonly (readonly [number, number])[], m = LINE_M): (readonly [number, number])[] { const out: (readonly [number, number])[] = []; let left = 0; for (let i = 1; i < line.length; i++) { const [ax, az] = line[i - 1]!, [bx, bz] = line[i]!, l = Math.hypot(bx - ax, bz - az); let d = left; for (; d < l; d += m) out.push([ax + ((bx - ax) * d) / l, az + ((bz - az) * d) / l]); left = d - l; } return out; }
/** Where the name of a country is tried, in parts of the room it has. */
const TRIES = [[0, 0], [0, 0.45], [0, -0.45], [-0.6, 0], [0.6, 0], [-0.5, 0.5], [0.5, -0.5], [-0.5, -0.5], [0.5, 0.5], [0, 0.9], [0, -0.9], [-1, 0], [1, 0]] as const;

export function createAtlas(ui: Ui, mount: HTMLElement, tracking: Tracking): Part {
  const { state } = ui.g, met = new Set<PersonId>(); ui.on('local:talk', (ev) => { met.add(ev.who); stale = true; });
  const win = ui.windows.create({ id: 'land', title: HOME_ZONE, cls: 'win--atlas', modal: true, group: 'all', onOpen: () => {
    fit(); if (!view) build();
    if (!landInstalled()) { void ensureLand().then(() => { stale = true; }, lost); }
    if (level === 'zone') { eye = goal = keepIn(goal, hole); if (!seen) { seen = true; eye = goal = wholeZone(hole); } } else eye = goal = wholeContinent(whole());
    flight = null; stale = moved = true; nextSigns = nextRoad = 0;
  } });
  mount.appendChild(win.el);
  let view: HTMLElement | null = null, parts: ReturnType<typeof lay> | null = null, seen = false, broken = '';
  let hole: Hole = { w: 1200, h: 760, pad: SIDE_W }, level: Level = 'zone', eye: Eye = wholeZone(hole), goal: Eye = eye, last: Eye | null = null, flight: { from: Eye; to: Eye; at: number } | null = null;
  let ties: readonly Tie[] = [], tied = 0;
  let stale = true, moved = true, nextSigns = 0, nextRoad = 0, areas: Area[] = [], front: Front = NOTHING, hover: string | null = null, held = false, turn = NaN, warOf: unknown = null, warAt = -1, along: (readonly [number, number])[] = [], alongFront: (readonly [number, number])[] = [], step_ = 0, inked = '', settled = '', fronts = 0, followed = tracking.followed;
  const lost = (): void => { broken = 'The map could not be loaded. Close it and open it again.'; };
  const whole = (): Hole => ({ ...hole, pad: 0 }), now_ = (): Hole => (level === 'zone' ? hole : whole());
  /** Three to two, or wider where the screen is; the list lies over its right side. */
  function fit(): void { const w = ui.w - 28, hh = Math.min(ui.h - 28, w / 1.5), v = { w: Math.round(Math.min(w, hh * 1.82)), h: Math.round(hh), pad: SIDE_W }; if (v.w === hole.w && v.h === hole.h) return; hole = v; if (view) view.style.cssText = `width:${v.w}px;height:${v.h}px`; }

  function build(): void { view = div('atlas', win.body); view.style.cssText = `width:${hole.w}px;height:${hole.h}px`; parts = lay(view); }
  function lay(v: HTMLElement) {
    const sheets: Sheets = createSheets(v, lost), canvas = h('canvas', 'atlas__ink', v), names = div('atlas__names', v), signs = div('atlas__signs', v), group = div('atlas__signs', v), card = div('atlas__card', v), side = div('atlas__side', v), headline = div('atlas__head', v), tools = div('atlas__tools', v), key = div('atlas__key', v), wait = div('atlas__wait', v, 'Loading map');
    const mates = createMates(state, group, div('', v)), mine = div('map__me atlas__me', v), arrow = div(`map__arrow ${iconClass('mk', 'arrow')}`, mine), pointed = createPartyMarks(ui, v, group, now_, (x, z) => ({ x: toX(eye, now_(), x), y: toY(eye, now_(), z) }));
    const button = (into: HTMLElement, cls: string, label: string, text: string, fn: () => void): HTMLButtonElement => { const b = h('button', cls, into, { type: 'button', 'aria-label': label, title: label, text }); keepFocusOut(b); b.addEventListener('click', fn); return b; };
    const steps = [button(headline, 'atlas__crumb', 'Continent map', 'Continent', () => { go('continent'); }), button(headline, 'atlas__crumb', 'Zone map', HOME_ZONE, () => { go('zone'); })] as const;
    button(tools, 'atlas__tool', 'Zoom in', '+', () => { zoom(1.6); }); button(tools, 'atlas__tool', 'Zoom out', '−', () => { zoom(1 / 1.6); });
    button(tools, 'atlas__tool is-me', 'My position', '', () => { const me = state.me; if (me) look(me.x, me.z); }).append(div(iconClass('mk', 'arrow')));
    key.innerHTML = '<div><span class="is-ours"></span>Ours<span class="is-theirs"></span>Vhar<i></i>Vhar defense line<div class="atlas__shop ic ic-sv-trade"></div>Vendors</div><div><b></b>Main city<b class="is-last"></b>Capital<i class="is-road"></i>Main road<em>All other zones are held by the Vhar</em></div>';
    // Names of kinds of country, of the sea and, one step back, of the zones.
    const says = [
      ...made.names.map((n) => ({ el: div('atlas__area', names, FRONT_COUNTRIES.find((c) => (c.id as string) === n.id)?.name.replace(/^The /, '') ?? ''), x: n.x, z: n.z, on: 'zone' as Level, room: n.room, w: (FRONT_COUNTRIES.find((c) => (c.id as string) === n.id)?.name.length ?? 8) * 10, px: n.x, pz: n.z, there: true })),
      ...SEAS.map((n) => ({ el: div(`atlas__area is-sea ${n.wide ? 'is-wide' : ''}`, names, n.name), x: n.x, z: n.z, on: n.on, room: 1e6, w: 0, px: n.x, pz: n.z, there: true })), ...UNCHARTED.map((n) => ({ el: div('atlas__area is-blank', names, 'Uncharted'), x: n.x, z: n.z, on: 'continent' as Level, room: 1e6, w: 0, px: n.x, pz: n.z, there: true })),
    ];
    const zones: { el: HTMLElement; x: number; z: number; name: string }[] = [], board = createBoard(signs, () => (step_ === 0 ? alongFront : along), (s, el) => { show(s, el); }); board.set('out', exitSigns());
    const show = (s: Sign | null, el: HTMLElement | null): void => { const had = ties.length; ties = s?.ties?.() ?? []; if (had || ties.length) { tied++; moved = true; } card.replaceChildren(); card.hidden = !s?.tip; if (!s?.tip || !el) return; s.tip(card); setCard(toX(eye, now_(), s.x), toY(eye, now_(), s.z), s.size / 2 + 8); };
    const setCard = (x: number, y: number, off: number): void => { const o = now_(), w = card.offsetWidth, hh = card.offsetHeight, right = x + off + w < o.w - o.pad - 8; card.style.transform = `translate(${Math.round(right ? x + off : Math.max(8, x - off - w))}px,${Math.round(Math.max(54, Math.min(o.h - hh - 10, y - hh / 2)))}px)`; };
    card.hidden = true;
    return { sheets, ink: createInk(canvas), names, signs, card, side, tools, key, wait, mates, mine, arrow, pointed, steps, says, zones, board, setCard, group };
  }

  // ── Going about ──
  const look = (x: number, z: number): void => { if (level === 'continent') go('zone'); const k = Math.max(goal.k, wholeZone(hole).k * 2.4), to = keepIn({ x, z, k }, hole); flight = null; goal = to; if (ui.calm) eye = goal; moved = true; };
  const go = (to: Level): void => {
    if (!parts || to === level) return; parts.sheets.fetchContinent(); hover = null; parts.card.hidden = true;
    if (to === 'continent') { last = goal; goal = wholeContinent(whole()); } else goal = last && last.k > wholeZone(hole).k * 1.05 ? last : wholeZone(hole);
    // Both holes have another middle: the eye is moved by as much, so that nothing jumps.
    const shift = (hole.pad / 2 / eye.k) * (to === 'continent' ? 1 : -1); eye = { ...eye, x: eye.x + shift }; level = to; flight = ui.calm ? null : { from: eye, to: goal, at: performance.now() }; if (ui.calm) eye = goal; stale = moved = true;
  };
  const zoom = (by: number, px = (hole.w - (level === 'zone' ? hole.pad : 0)) / 2, py = hole.h / 2): void => {
    if (level === 'continent') { if (by > 1 && !flight) { last = null; go('zone'); } return; }
    if (flight) return; const all = wholeZone(hole).k;
    if (by < 1 && goal.k <= all * 1.02) { last = null; go('continent'); return; }
    goal = closer(goal, hole, by, px, py); if (ui.calm) eye = goal; moved = true;
  };
  let from: { x: number; y: number } | null = null, pulled = 0, wheel = 0;
  const at = (e: MouseEvent): { x: number; y: number } => { const r = view!.getBoundingClientRect(), s = r.width / hole.w || 1; return { x: (e.clientX - r.left) / s, y: (e.clientY - r.top) / s }; }, onMap = (e: Event): boolean => !(e.target as Element).closest('.atlas__side, .atlas__tools, .atlas__head');
  win.body.addEventListener('pointerdown', (e) => { if (view && e.button === 0 && onMap(e)) { from = at(e); pulled = 0; } });
  win.body.addEventListener('pointermove', (e) => {
    if (!view || !parts) return; const p = at(e);
    if (from && level === 'zone' && !flight) { const dx = p.x - from.x, dy = p.y - from.y; pulled += Math.hypot(dx, dy); if (pulled > 4) { if (!held) { held = true; view.setPointerCapture(e.pointerId); view.classList.add('is-held'); } goal = eye = keepIn({ ...eye, x: eye.x - dx / eye.k, z: eye.z - dy / eye.k }, hole); moved = true; } from = p; }
    const c = parts.sheets.continent, was = hover; hover = level === 'continent' && !flight && c && onMap(e) ? parts.ink.zoneAt(fromX(eye, whole(), p.x), fromY(eye, whole(), p.y), c) : null;
    if (level === 'continent') { if (hover !== was) { moved = true; view.classList.toggle('is-home', hover === HOME_ZONE); parts.card.replaceChildren(); parts.card.hidden = !hover; if (hover) { div('atlas__cardhead', parts.card, hover); div('atlas__cardline', parts.card, ZONE_LINES[hover] ?? ''); div('atlas__cardline is-dim', parts.card, hover === HOME_ZONE ? 'Click to open the zone map.' : 'Not open yet.'); } } if (hover) parts.setCard(p.x, p.y + 6, 18); }
  });
  for (const up of ['pointerup', 'pointercancel'] as const) win.body.addEventListener(up, () => { from = null; held = false; view?.classList.remove('is-held'); });
  win.body.addEventListener('click', (e) => { if (level === 'continent' && hover === HOME_ZONE && onMap(e)) { last = null; go('zone'); } });
  win.body.addEventListener('wheel', (e) => {
    if (!view || (e.target as Element).closest('.atlas__side')) return; e.preventDefault(); const p = at(e), by = Math.exp(-Math.max(-120, Math.min(120, e.deltaY)) * 0.0024), t = performance.now();
    // One turn of the wheel takes one step out, however long the finger goes on: the next one has to be a new one.
    const fresh = t - wheel > 220; wheel = t; const edge = level === 'continent' || (by < 1 && goal.k <= wholeZone(hole).k * 1.02); if (edge && !fresh) return;
    if (level === 'continent' && by > 1 && hover !== null && hover !== HOME_ZONE) return; zoom(by, p.x, p.y);
  }, { passive: false });
  window.addEventListener('resize', () => { if (win.open) { fit(); goal = eye = level === 'zone' ? keepIn(goal, hole) : wholeContinent(whole()); flight = null; stale = moved = true; } });

  // ── What is on it ──
  const redraw = (now: number): void => {
    const p = parts!, f = state.front; p.side.hidden = level !== 'zone'; for (const [i, b] of p.steps.entries()) b.classList.toggle('is-here', (i === 0) === (level === 'continent')); view!.classList.toggle('is-continent', level === 'continent');
    const c = p.sheets.continent; if (c && !p.zones.length) for (const z of c.zones) { const el = div(`atlas__zone ${z.name === HOME_ZONE ? 'is-home' : ''}`, p.names); for (const w of z.name.length > 11 ? [z.name.slice(0, z.name.lastIndexOf(' ')), z.name.slice(z.name.lastIndexOf(' ') + 1)] : [z.name]) div('', el, w); if (z.name === HOME_ZONE) { heldBar = div('', div('atlas__held', el)); heldBy = div('atlas__heldby', el); } p.zones.push({ el, x: z.at[0] * 10, z: z.at[1] * 10, name: z.name }); }
    if (f && heldBar && heldBy) { const all = FRONT_PLAN.nodes.length, own = [...f.nodes.values()].filter(isOurs).length; heldBar.style.width = `${(own / all) * 100}%`; heldBy.textContent = `${own} of ${all} places ours`; }
    if (level !== 'zone' || !landInstalled()) return;
    if (f && (warOf !== f.nodes || warAt !== outposts.version)) { warOf = f.nodes; warAt = outposts.version; const own = FRONT_PLAN.nodes.map((d) => { const n = f.nodes.get(d.id); return n !== undefined && isOurs(n); }); const moving = outposts.front(); if (moving) { const lay = layNow(moving).side; p.sheets.tint((n) => (lay[n] === 'ours' ? 1 : lay[n] === 'theirs' ? 2 : 0), outpostNet(FRONT_PLAN)); } else p.sheets.tint((n) => (own[n] ? 1 : 2)); const of = (id: NodeId): NodeNow | undefined => f.nodes.get(id), before = outside(FRONT_PLAN, of); front = frontOf(frontRuns(of), (n) => before(FRONT_PLAN.nodes[n]!.id), moving ? (x, z) => { const t = theirsAt(moving, x, z); return t === null ? null : !t; } : undefined); alongFront = front.runs.flatMap((r) => every(r.points)); along = [...contRoads().flatMap((r) => every(r.points.map((q) => [q.x, q.z] as const))), ...alongFront]; inked = ''; fronts++; }
    if (f) { p.board.set('places', placeSigns(ui, f, look)); p.board.set('posts', outpostSigns(f)); }
     p.board.set('wild', wildSigns(ui));
    areas = [...HAUNTS.filter((q) => !isGone(frontNow(), q.id)).map((q): Area => ({ x: q.x, z: q.z, r: q.r * 1.25, look: 'foes' })), ...quests(tracking).filter((t) => tracking.pinned.includes(t.id) || t === tracking.followed).sort((a) => (a === tracking.followed ? 1 : -1)).flatMap((t) => (t === tracking.followed ? t.t.goals : t.t.goals.slice(0, 1)).map((q): Area => ({ x: q.x, z: q.z, r: q.r, look: t === tracking.followed ? 'followed' : 'quest' })))];
    const t = tracking.followed, aim = t ? tracking.aim(t) : null; p.board.set('people', peopleSigns(state, met, aim)); p.board.set('goal', t && aim && Number.isFinite(aim.x) && aim.r !== Infinity ? [{ key: 'goal', x: aim.x, z: aim.z, look: 'is-goal', icon: iconClass('mk', t.ready ? 'ready' : 'goal'), size: 27, from: 0, dx: 0, dy: FRONT_PLAN.nodes.some((d) => Math.hypot(d.x - aim.x, d.z - aim.z) < d.r) && stepOf(eye.k, hole) < 2 ? -27 : -15, tip: (card) => { div('atlas__cardhead', card, t.name); } }] : []);
    const was = p.side.scrollTop; drawSide(ui, tracking, p.side, look); p.side.scrollTop = was; void now;
  };
  let moving = false, heldBar: HTMLElement | null = null, heldBy: HTMLElement | null = null; const houses = createHouses();
  const place = (): void => {
    const p = parts!, o = now_(), dense = ui.scale * Math.min(2, window.devicePixelRatio || 1), step = (step_ = stepOf(eye.k, hole)) as Step, share = zoneShare(eye.k, o), key = `${eye.x}|${eye.z}|${eye.k}|${o.w}|${o.h}|${o.pad}|${dense}|${hover}|${p.sheets.continent !== null}|${areas.map((a) => a.x + a.look).join()}|${tied}`; moved = false;
    p.sheets.place(eye, o, dense, moving); const still = share > 0.98; p.signs.hidden = !still; if (still) p.board.place(eye, o, step, moving);
    // A name of a country gives way: to signs, to their names and to the front, by a few steps within its country; else it is left out.
    const anew = settled !== `${step}|${Math.round(Math.log(eye.k) * 60)}|${warOf === null}|${fronts}`; if (anew && still) settled = `${step}|${Math.round(Math.log(eye.k) * 60)}|${warOf === null}|${fronts}`;
    const placed = new Set<object>();
    for (const n of p.says) {
      let on = n.on === (share > 0.6 ? 'zone' : 'continent') && (n.on === 'continent' ? share < 0.2 : still);
      if (on && n.w) { if (anew) { const at_ = step > 1 || n.room * eye.k < 21 ? undefined : TRIES.map(([a, b]) => [n.x + a * n.room, n.z + b * n.room] as const).find(([x, z]) => { const px = toX(eye, o, x), py = toY(eye, o, z); return p.board.free(eye, o, px, py, n.w + 10, 22) && p.says.every((q) => q === n || !q.w || !q.there || !placed.has(q) || Math.abs(toX(eye, o, q.px) - px) > (q.w + n.w) / 2 + 14 || Math.abs(toY(eye, o, q.pz) - py) > 26) && !crosses(front, eye, o, px, py, n.w + 8, 22); }); n.there = at_ !== undefined; placed.add(n); if (at_) [n.px, n.pz] = at_; } on = n.there; }
      n.el.hidden = !on; if (on) n.el.style.transform = `translate(${toX(eye, o, n.px).toFixed(1)}px,${toY(eye, o, n.pz).toFixed(1)}px) translate(-50%,-50%)`;
    }
    if (key !== inked && landInstalled()) { inked = key; p.ink.draw(eye, o, dense, { step, front, areas, ties, hover, houses: houses.all, continent: p.sheets.continent, set: `${settled}|${p.board.version}`, free: (x, y, w, hh) => p.board.free(eye, o, x, y, w, hh) && p.says.every((n) => n.el.hidden || !n.w || Math.abs(toX(eye, o, n.px) - x) > (n.w + w) / 2 || Math.abs(toY(eye, o, n.pz) - y) > (14 + hh) / 2) }); }
    for (const n of p.zones) { n.el.hidden = share > 0.2; const me = state.me, y = toY(eye, o, n.z), under = n.name === HOME_ZONE && me && Math.abs(toY(eye, o, me.z) - y) < 58 ? toY(eye, o, me.z) + 58 : y; if (!n.el.hidden) n.el.style.transform = `translate(${toX(eye, o, n.x).toFixed(1)}px,${under.toFixed(1)}px) translate(-50%,-50%)`; n.el.classList.toggle('is-over', n.name === hover); }
  };

  for (const e of ['local:tales', 'local:places', 'local:ways', 'level'] as const) ui.on(e, () => { stale = true; });
  return {
    update(dt, now) {
      if (!win.open) return;
      const me = state.me, there = state.zone === 'continent'; if (!me || (!there && !state.desk)) { ui.windows.toggle('land', false); return; }
      const p = parts; if (!p) return;
      const ready = p.sheets.ready && landInstalled(); p.wait.hidden = ready && !broken; if (broken) p.wait.textContent = broken; if (!ready) return;
      if (tracking.followed !== followed) { followed = tracking.followed; stale = true; }
      if (level === 'continent' && p.sheets.continent && !p.zones.length) stale = true;
      if (stale || now > nextSigns) { stale = false; nextSigns = now + SIGNS_MS; redraw(now); moved = true; }
      if (level === 'zone' && now > nextRoad) { nextRoad = now + ROAD_MS; if (state.front) p.board.set('road', roadSigns(state.front, now)); p.board.set('news', newsSigns(state)); moved = true; }
      // Out to the continent once its sheet is there; in between the zone stays where it is.
      if (flight) { if (!p.sheets.continent) flight.at = now; const t = Math.min(1, (now - flight.at) / FLY_MS), s = t * t * (3 - 2 * t); eye = between(flight.from, flight.to, s); if (t >= 1) flight = null; moved = true; }
      else if (eye !== goal) { eye = near(eye, goal) ? goal : between(eye, goal, 1 - Math.exp(-dt * 15)); moved = true; }
      if (state.front && level === 'zone' && !flight && stepOf(eye.k, hole) === 2 && houses.step(state.front, eye, hole)) { inked = ''; moved = true; }
      const goes = held || flight !== null || eye !== goal; if (goes !== moving) { moving = goes; moved = true; }
      if (moved) place();
      const o = now_(), here = there ? me : siteById('portal') ?? FRONT_PLAN.start, x = toX(eye, o, here.x), y = toY(eye, o, here.z);
      p.mine.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; const deg = Math.round((bearing(Math.sin(me.yaw), Math.cos(me.yaw)) * 60) / Math.PI) * 3; if (deg !== turn) { turn = deg; p.arrow.style.rotate = `${deg}deg`; }
      p.mates.update('continent', (mx, mz) => { const px = toX(eye, o, mx), py = toY(eye, o, mz); return px > -20 && py > -20 && px < o.w + 20 && py < o.h + 20 ? { x: px, y: py } : null; }); p.pointed.update('continent', now);
    },
  };
}
