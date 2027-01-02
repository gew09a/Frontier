import { nodesNear } from '@frontier/shared/crafts';
import { craftStore } from '../../game/craftStore.ts';
import { AT_HOME, groundOf, onSheet, NODE_IDS, NODES, PEOPLE, isDungeon, teaches, type PersonId } from '@frontier/shared';
import type { ClientEntity } from '../../contracts.ts';
import { div, flagOf, h, keepFocusOut, placeOf, shownOf } from '../dom.ts';
import { iconClass, shopIcon } from '../icons/index.ts';
import { MAP_H, MAP_W, toMap } from '../map/geometry.ts';
import { spotOfMate } from '../map/mates.ts';
import { spotOfPerson, strangers } from '../map/crowd.ts';
import { createLiveSheet, type LiveSheet } from '../map/land/sheet.ts';
import { mapPaper } from '../map/paper.ts';
import { frontNear, runsNow } from '../frontline/behind.ts';
import { dotsNear } from '../frontline/post.ts';
import { BENCH_ICON, benchesNow } from '../frontline/benches.ts';
import { frontHouses, holderAt } from '../atlas/onRound.ts';
import { HALL_K, hallSheet } from '../map/hallPaper.ts';
import { hallPages, pageWith } from '../map/widePaper.ts';
import { createMarks, pointOut } from '../map/marks.ts';
import { toVale, VALE_H, VALE_W } from '../map/valeGeometry.ts';
import { valePaper } from '../map/valePaper.ts';
import { markOf } from '../logic/quests.ts';
import { emblemOf } from '../logic/world.ts';
import { temperOf } from '../logic/levels.ts';
import { signOf, type Tracking } from '../tracking.ts';
import type { Part, Ui } from '../ui.ts';

/** Px across the hole, and px per metre in the open: about as far as I can see anyway. */
const SIZE = 138, OPEN_K = 1.3, HALF = SIZE / 2;
/** Marks at the rim keep this far inside it. */
const RIM = HALF - 11;
/** Enemies further away than this are nobody's business yet. */
const FOE_M = 42;
/** The land follows my feet on every fourth frame or so; what moves on it, less often still. */
const LAND_MS = 60, DOTS_MS = 200;
const DOTS = 40, PINS = 24;
/** Whoever is out for us shows on it from so far away. */
const HUNT_M = 320;
/** Metres of the way there that are dotted on it, from my feet on. */
const TRAIL_M = 130;

/** `k`: px of the round map per unit of the sheet. A unit is a metre, except indoors, where one looks closer. */
interface Sheet { paper(): string; w: number; h: number; k?: number; /** Units per metre. */ per?: number; to(x: number, z: number): { x: number; y: number }; /** A land too large for one picture: this one follows the player. */ live?: LiveSheet }
const SHEETS: Readonly<Record<string, Sheet>> = {
  briarvale: { paper: () => valePaper(true), w: VALE_W, h: VALE_H, to: toVale },
  frontier: { paper: () => mapPaper(true), w: MAP_W, h: MAP_H, to: toMap },
};
const SVG = 'http://www.w3.org/2000/svg';
/** One line twice: ink below, and lighter dots on it. */
function drawnOn(layer: HTMLElement): SVGPathElement[] { const at = document.createElementNS(SVG, 'svg'); at.setAttribute('class', 'mini__way'); layer.append(at); return ['is-ink', 'is-dots'].map((c) => { const e = document.createElementNS(SVG, 'path'); e.setAttribute('class', c); at.append(e); return e; }); }
const sheetOf = (zone: string, room?: string): Sheet | null => { if (!isDungeon(zone)) return SHEETS[zone] ?? null; const s = hallSheet(zone, room); return { paper: () => s.image, w: s.w, h: s.h, k: 0.62, per: HALL_K, to: s.to }; };

/**
 * The round map in the corner, north up. One picture of the whole country slides under a hole; marks
 * are laid on that picture, so walking moves a single layer and nothing is drawn anew.
 */
export function createMinimap(ui: Ui, parent: HTMLElement, tracking: Tracking, openMap: () => void, sight: (e: ClientEntity) => boolean = () => true): Part {
  const { state } = ui.g;
  const el = h('button', 'mini', null, { type: 'button', tabindex: '-1', 'aria-label': 'Map' });
  parent.prepend(el);
  keepFocusOut(el);
  el.addEventListener('click', openMap);
  const shown = shownOf(el), out = flagOf(el, 'is-out');
  shown(false);
  const hole = div('mini__hole', el), land = div('mini__land', hole), slide = placeOf(land);
  const frontLine = drawnOn(div('mini__layer mini__front', land)), goalRings = div('mini__layer', land), trail = drawnOn(div('mini__layer', land)), dotsAt = div('mini__layer', land), pinsAt = div('mini__layer', land), matesAt = div('mini__layer', land), marks = createMarks(state, div('mini__layer', land));
  const arrow = div(`mini__me ${iconClass('mk', 'arrow')}`, hole);
  div('mini__rim', el);
  div('mini__n', el, 'N');
  const rim = div(`mini__goal ${iconClass('mk', 'goal')}`, el), rimShown = shownOf(rim), rimAt = placeOf(rim);
  rimShown(false);

  const mark = (into: HTMLElement, cls: string) => { const e = div(cls, into); e.hidden = true; let last = cls, way = ''; return { shown: shownOf(e), at: placeOf(e), turn(rad: number) { const v = `${Math.round((rad * 180) / Math.PI)}deg`; if (v !== way) { way = v; e.style.setProperty('--turn', v); } }, look(v: string) { if (v !== last) { last = v; e.className = v; } } }; };
  const dots = Array.from({ length: DOTS }, () => mark(dotsAt, 'mini__dot')), pins = Array.from({ length: PINS }, () => mark(pinsAt, 'mini__pin ic')), mates = Array.from({ length: 4 }, () => mark(matesAt, 'mini__mate')), others: ReturnType<typeof mark>[] = [], rings = Array.from({ length: 6 }, () => { const e = div('mini__ring', goalRings); e.hidden = true; return { e, shown: shownOf(e), at: placeOf(e), r: 0 }; });
  let usedDots = 0, usedPins = 0;

  /** The continent has no paper of its own; a piece of it is painted wherever I am. */
  const continent = (): Sheet => { const live = createLiveSheet(AT_HOME ? undefined : frontHouses(() => state.front)); return { paper: () => 'none', w: live.size, h: live.size, to: (x, z) => ({ x: x - live.at.x, y: z - live.at.z }), live }; };
  let sheet: Sheet | null = null, ground: Sheet | null = null, zone = '', nextLand = 0, nextDots = 0, turn = NaN, icon = 'goal', K = OPEN_K;
  /** In a wide dungeon: the page of the plan I am on. */
  const pageNow = (): string => { const me = state.me; if (!me || !isDungeon(zone) || hallPages(zone).length < 2) return ''; const r = groundOf(zone).roomAt(onSheet(me.x, me.sheet), me.z)?.id; return r === undefined ? page : pageWith(zone, r).id; };
  let page = '';
  const enter = (z: string) => {
    zone = z; page = pageNow();
    ground?.live?.canvas.remove();
    sheet = sheetOf(z, isDungeon(z) ? [...hallPages(z).find((p) => p.id === page)?.rooms ?? []][0] : undefined) ?? (z === 'continent' ? (ground ??= continent()) : null);
    shown(sheet !== null);
    if (!sheet) return;
    K = sheet.k ?? OPEN_K;
    land.style.width = `${sheet.w * K}px`;
    land.style.height = `${sheet.h * K}px`;
    land.style.backgroundImage = sheet.paper();
    if (sheet.live) land.prepend(sheet.live.canvas);
  };

  /** Icon for somebody on foot or something on the ground, or '' for none. */
  const pinOf = (e: ClientEntity): string => {
    if (e.kind !== 'npc' && e.kind !== 'object') return '';
    const m = markOf(e, state.quests.carrying !== null, false);
    if (m) return m === 'hand' && e.kind === 'object' ? 'mini__pin is-thing ic ic-mk-goal' : `mini__pin ${iconClass('mk', m)}`;
    const who = PEOPLE[e.meta.who as PersonId], cls = state.classId;
    return who?.vendor ? `mini__pin is-trade ${shopIcon(who.vendor)}` : who?.bank ? `mini__pin is-trade ${iconClass('sv', 'bank')}` : who?.trainer && cls && teaches(who, cls) ? `mini__pin is-trade ${iconClass('sv', 'train')}` : '';
  };

  const populate = (s: Sheet) => {
    const me = state.me!;
    let d = 0, p = 0;
    if (state.world) for (const id of NODE_IDS) {
      const n = state.world.nodes.get(id);
      if (!n || p >= PINS || Math.hypot(NODES[id].x - me.x, NODES[id].z - me.z) > HALF / K + 14) continue;
      const at = s.to(NODES[id].x, NODES[id].z), pin = pins[p++]!;
      pin.look(`mini__pin is-node ${iconClass('nd', emblemOf(n))}`); pin.at(at.x * K, at.y * K); pin.shown(true);
    }
    for (const e of state.entities.values()) {
      if (e.isSelf || e.state === 'dead') continue;
      const dist = Math.hypot(e.x - me.x, e.z - me.z);
      if (e.hostile || e.kind === 'player') {
        // Those of my party have marks of their own, below.
        if (d >= DOTS || dist > FOE_M || state.party?.members.some((m) => m.id === e.id) || !sight(e)) continue;
        const at = s.to(e.x, e.z), dot = dots[d++]!;
        dot.look(e.hostile ? `mini__dot is-${temperOf(e, me.level)}${tracking.wants(e) ? ' is-wanted' : ''}` : 'mini__dot');
        dot.at(at.x * K, at.y * K); dot.shown(true);
        continue;
      }
      if (p >= PINS || dist > HALF / K / (s.per ?? 1) + 6 || !sight(e)) continue;
      const look = pinOf(e);
      if (!look) continue;
      const at = s.to(e.x, e.z), pin = pins[p++]!;
      pin.look(look); pin.at(at.x * K, at.y * K); pin.shown(true);
    }
    // Where one can make things: a sign of its own, larger than what people trade in.
    if (!AT_HOME && zone === 'continent') for (const b of benchesNow(state)) { if (p >= PINS || Math.hypot(b.x - me.x, b.z - me.z) > HALF / K + 6) continue; const at = s.to(b.x, b.z), pin = pins[p++]!; pin.look(`mini__pin is-bench ${BENCH_ICON}`); pin.at(at.x * K, at.y * K); pin.shown(true); }
    // Whoever runs for help, and whoever is out for us: at the rim, where he is too far away for this map.
    const out = (x: number, z: number, look: string): void => { if (p >= PINS) return; const at = atRim(x, z), pin = pins[p++]!; pin.look(`mini__pin ${look}`); pin.at(at.x, at.y); pin.shown(true); };
    for (const r of state.deep.runs) { const e = state.entities.get(r.id); if (e && e.state !== 'dead') out(e.x, e.z, `is-runner ${iconClass('mk', 'runner')}`); }
    for (const q of state.deep.hunts) if (!q.home && Math.hypot(q.x - me.x, q.z - me.z) < HUNT_M) out(q.x, q.z, `is-hunt ${iconClass('mk', 'march')}`);
    // What there is to take: small, and only where it has grown.
    for (const n of nodesNear(state.zone ?? '', me.x, me.z, HALF / K + 4).filter((q) => !q.tree)) {
      if (d >= DOTS - 6 || !craftStore.grown(n.id)) continue;
      const at = s.to(n.x, n.z), dot = dots[d++]!; dot.look(`mini__dot is-stuff is-${n.material.family}`); dot.at(at.x * K, at.y * K); dot.shown(true);
    }
    // The front near me: camps in the colour of whoever has them, and who is on the road between them.
    if (zone === 'continent') for (const q of dotsNear(me.x, me.z, HALF / K + 6, performance.now())) { if (d >= DOTS) break; const at = s.to(q.x, q.z), dot = dots[d++]!; dot.look(`mini__dot is-post is-${q.look}`); dot.at(at.x * K, at.y * K); dot.shown(true); }
    // My party: the same mark as on the big map. Whoever is further away than this map reaches is a dot at its rim that points to him, and whoever is behind a door of this land stands at the door.
    let n = 0;
    const put = (k: ReturnType<typeof mark>, m: { classId: string; dead: boolean }, spot: { x: number; z: number; exact: boolean }, cls: string): void => {
      const far = (HALF / K / (s.per ?? 1)) * 0.86, dx = spot.x - me.x, dz = spot.z - me.z, l = Math.hypot(dx, dz) || 1, f = Math.min(1, far / l), at = s.to(me.x + dx * f, me.z + dz * f);
      k.look(`mini__mate${cls} ${iconClass('cl', m.classId)}${m.dead ? ' is-dead' : ''}${spot.exact ? '' : ' is-there'}${f < 1 ? ' is-far' : ''}`); k.turn(f < 1 ? Math.atan2(dx, -dz) : 0); k.at(at.x * K, at.y * K); k.shown(true);
    };
    for (const m of state.party?.members ?? []) {
      const spot = m.isMe || n >= mates.length ? null : spotOfMate(m, zone);
      if (!spot) continue;
      const e = spot.exact ? state.entities.get(m.id!) : undefined;
      put(mates[n++]!, m, e ? { ...spot, x: e.x, z: e.z } : spot, '');
    }
    // The one who runs the game sees everybody.
    let o = 0;
    if (state.desk) for (const p of strangers(state)) { const spot = spotOfPerson(state, p, zone); if (spot) put(others[o++] ??= mark(matesAt, 'mini__mate'), p, spot, ' is-other'); }
    for (; o < others.length; o++) others[o]!.shown(false);
    for (; n < mates.length; n++) mates[n]!.shown(false);
    for (let i = d; i < usedDots; i++) dots[i]!.shown(false);
    for (let i = p; i < usedPins; i++) pins[i]!.shown(false);
    usedDots = d; usedPins = p;

    // Where the followed task lies: as ground I am looking for, or as an arrow at the rim while it is far.
    const task = tracking.followed;
    let r = 0;
    if (task?.kind === 'tale' && !task.ready) for (const g of task.t.goals) {
      if (r >= rings.length || g.r < 14) continue;
      const at = s.to(g.x, g.z), ring = rings[r++]!;
      if (ring.r !== g.r) { ring.r = g.r; ring.e.style.width = ring.e.style.height = `${g.r * 2 * K}px`; ring.e.style.margin = `${-g.r * K}px 0 0 ${-g.r * K}px`; }
      ring.at(at.x * K, at.y * K); ring.shown(true);
    }
    for (; r < rings.length; r++) rings[r]!.shown(false);
  };

  /** The next stretch of the way to it, as somebody would dot it on his map: round the corners, not from square to square. */
  let trailOf: unknown = null, trailAt = -1, cornerX = NaN, cornerY = NaN;
  const dotTheWay = (s: Sheet) => {
    const task = tracking.followed, me = state.me!, g = task && tracking.aim(task), w = task && g && Math.hypot(g.x - me.x, g.z - me.z) > Math.min(g.r, 28) ? tracking.way(task) : null, o = s.to(0, 0);
    if ((w?.line ?? null) === trailOf && (w?.at ?? -1) === trailAt && o.x === cornerX && o.y === cornerY) return; trailOf = w?.line ?? null; trailAt = w?.at ?? -1; cornerX = o.x; cornerY = o.y;
    let d = '', gone = 0; const at = (i: number): string => { const p = s.to(w!.line[i]!.x, w!.line[i]!.z); return `${(p.x * K).toFixed(1)} ${(p.y * K).toFixed(1)}`; }, mid = (i: number): string => { const a = w!.line[i]!, b = w!.line[i + 1]!, p = s.to((a.x + b.x) / 2, (a.z + b.z) / 2); return `${(p.x * K).toFixed(1)} ${(p.y * K).toFixed(1)}`; };
    if (w) for (let i = w.at; i < w.line.length - 1 && gone < TRAIL_M; i++) { gone += Math.hypot(w.line[i + 1]!.x - w.line[i]!.x, w.line[i + 1]!.z - w.line[i]!.z); d += d ? `Q${at(i)} ${mid(i)}` : `M${mid(i)}`; }
    for (const e of trail) e.setAttribute('d', d);
  };

  /** The front, where it comes near: whoever sees it here knows how far he may go. */
  let frontSaid = '';
  let holder = '';
  const drawFront = (s: Sheet): void => {
    // The rim says on whose ground I stand.
    if (!AT_HOME) { const who = zone === 'continent' ? holderAt(state.front, state.me!.x, state.me!.z) : ''; if (who !== holder) { holder = who; el.dataset.held = who; } }
    const me = state.me!, f = state.front, d = f && zone === 'continent' ? frontNear(runsNow(f.nodes), me.x, me.z, HALF / K + 20).map((r) => `M${r.map(([x, z]) => { const p = s.to(x, z); return `${(p.x * K).toFixed(1)} ${(p.y * K).toFixed(1)}`; }).join('L')}`).join('') : '';
    if (d !== frontSaid) { frontSaid = d; for (const e of frontLine) e.setAttribute('d', d); }
  };

  /** What my party points at. Beyond the rim it lies at the rim, in its direction. */
  const atRim = (x: number, z: number) => { const me = state.me!, s = sheet!, far = (HALF / K / (s.per ?? 1)) * 0.84, dx = x - me.x, dz = z - me.z, l = Math.hypot(dx, dz) || 1, f = Math.min(1, far / l), p = s.to(me.x + dx * f, me.z + dz * f); return { x: p.x * K, y: p.y * K, far: f < 1 }; };
  /** Only pings here: a double click would open the map and close it again. */
  pointOut(ui, hole, () => ({ w: SIZE, h: SIZE }), (x, z) => { const per = K * (sheet?.per ?? 1), me = state.me!; return { x: HALF + (x - me.x) * per, y: HALF + (z - me.z) * per }; });

  const pointAtGoal = () => {
    const task = tracking.followed, me = state.me!;
    if (!task) { rimShown(false); out(false); return; }
    const g = tracking.aim(task), known = Number.isFinite(g.r) && Number.isFinite(g.x); let dx = (g.x - me.x) * K, dy = (g.z - me.z) * K, d = Math.hypot(dx, dy); const far = d > RIM;
    // At the rim it shows the way there; on the map itself, the place.
    if (far && known) { const l = tracking.lead(task); dx = (l.x - me.x) * K; dy = (l.z - me.z) * K; d = Math.hypot(dx, dy) || 1; }
    rimShown(Number.isFinite(d) && g.r !== Infinity);
    out(far);
    const k = far ? RIM / d : 1;
    rimAt(HALF + dx * k, HALF + dy * k);
    const want = signOf(task);
    if (want !== icon) { icon = want; rim.className = `mini__goal ${iconClass('mk', want)}`; }
  };

  return {
    update(_dt, now) {
      const me = state.me;
      if (!me) return;
      if ((state.zone ?? '') !== zone || (now >= nextDots && pageNow() !== page)) enter(state.zone ?? '');
      if (!sheet) return;
      if (now >= nextLand) {
        nextLand = now + LAND_MS;
        // A new piece has another corner: everything on it has to be set out again at once.
        if (sheet.live?.follow(me.x, me.z)) nextDots = 0;
        const at = sheet.to(me.x, me.z);
        slide(HALF - at.x * K, HALF - at.y * K);
        const deg = Math.round(((Math.PI - me.yaw) * 60) / Math.PI) * 3;
        if (deg !== turn) { turn = deg; arrow.style.rotate = `${deg}deg`; }
        pointAtGoal();
        marks.update(zone, atRim, now);
      }
      if (now >= nextDots) { nextDots = now + DOTS_MS; populate(sheet); dotTheWay(sheet); drawFront(sheet); }
    },
  };
}
