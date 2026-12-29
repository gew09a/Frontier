import { forHowMany } from '@frontier/shared/frontline';
import { AT_HOME, trueX, contSites, CONTINENT_BOUNDS as B, edgeAt, PEOPLE, placeAt, PLACE_IDS, PLACES, planOf, type PersonId, type PlaceId, type RegionId } from '@frontier/shared';
import { div, h, keepFocusOut } from '../../dom.ts';
import { iconClass } from '../../icons/index.ts';
import { consider } from '../../logic/levels.ts';
import { markClass, peopleOnMap, worthAMark, type PersonMark } from '../../logic/people.ts';
import { iconOfPlace } from '../../logic/places.ts';
import { areaBand, countText, openLine, taleTask } from '../../logic/tales.ts';
import type { Task, Tracking } from '../../tracking.ts';
import type { Ui } from '../../ui.ts';

/**
 * What the map of the continent knows about me: the places I have found, with the outlines they have in the
 * land, who wants to speak to me, and the ground my quests are about.
 */
export interface Doings {
  /** Something has changed: a quest, a discovery, a new country. */
  redraw(): void;
  /** The sheet has been pushed or looked at more closely. */
  place(k: number, toX: (x: number) => number, toY: (z: number) => number): void;
  /** Beside the map, first: what I have to do in this country. False when that is nothing. */
  quests(into: HTMLElement, region: RegionId): boolean;
  /** And last: what I have seen of it. */
  places(into: HTMLElement, region: RegionId): void;
}
type TaleTask = Extract<Task, { kind: 'tale' }>;
interface Pin { el: HTMLElement; x: number; z: number; from: number; to: number }

const HERE = AT_HOME ? PLACE_IDS.filter((id) => PLACES[id].zone === 'continent') : [];
/** From how close one sees the names of areas, single people instead of one mark for all of a town, and those who are only there to trade. */
const NAMES = 0.15, SINGLY = 0.4, TRADES = 0.46;

/** The line round a place, in metres: the very one its rules use. */
function outlinePath(id: PlaceId, k = 1): string {
  const region = PLACES[id].region, o = region ? planOf(region)?.places.get(id)?.outline : undefined;
  if (!o) return '';
  let d = '';
  for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2, r = edgeAt(o, a) * k; d += `${i ? 'L' : 'M'}${Math.round(o.x + Math.sin(a) * r)} ${Math.round(o.z + Math.cos(a) * r)}`; }
  return `${d}z`;
}

export function createDoings(ui: Ui, tracking: Tracking, sheet: HTMLElement, before: Element, view: HTMLElement, visited: (r: RegionId) => boolean, look: (x: number, z: number) => void): Doings {
  const { state } = ui.g, size = B.maxX - B.minX;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', `${B.minX} ${B.minZ} ${size} ${size}`);
  svg.setAttribute('class', 'land__lines');
  sheet.insertBefore(svg, before);
  const layer = div('land__layer', view), pins: Pin[] = [];
  const met = new Set<PersonId>();
  ui.on('local:talk', (ev) => { met.add(ev.who); });

  const pin = (x: number, z: number, cls: string, from = 0, to = Infinity): HTMLElement => { const el = div(cls, layer); pins.push({ el, x, z, from, to }); return el; };
  const tales = (): TaleTask[] => tracking.tasks.filter((t): t is TaleTask => t.kind === 'tale' && tracking.pinned.includes(t.id));
  const folk = (): PersonMark[] => peopleOnMap({ seen: state.seen, met, tales: state.tales, level: state.me?.level ?? 1, classId: state.classId ?? 'warrior' }, 'continent');

  return {
    redraw() {
      layer.replaceChildren();
      pins.length = 0;
      const level = state.me?.level ?? 1;
      let known = '', zones = '';
      for (const id of HERE) {
        const p = PLACES[id];
        if (!state.seen.has(id)) continue;
        // Towns that stand on a site of the land have their sign already.
        if (p.hub && contSites().some((s) => Math.hypot(s.x - p.x, s.z - p.z) < 60)) continue;
        if (!p.hub) known += `<path class="land__area" vector-effect="non-scaling-stroke" d="${outlinePath(id)}"/>`;
        const el = pin(p.x, p.z, `land__place ${p.hub ? 'is-hub' : ''}`, NAMES);
        if (p.hub) div(`land__art ${iconClass(...iconOfPlace(id))}`, el);
        div('land__site', el, p.name);
        if (!p.hub) div(`land__levels con-${p.levels ? consider(p.levels[0], level) : 'safe'}`, el, areaBand(id));
      }
      for (const t of tales()) {
        const followed = t === tracking.followed;
        for (const g of followed ? t.t.goals : t.t.goals.slice(0, 1)) {
          const at = g.r > 24 ? placeAt('continent', g.x, g.z) : null;
          if (at) zones += `<path class="land__zone ${followed ? '' : 'is-faint'}" vector-effect="non-scaling-stroke" d="${outlinePath(at, 0.96)}"/>`;
          pin(g.x, g.z, `pin ${followed ? 'is-followed' : ''} ${g.r < 14 ? 'is-spot' : ''} ${iconClass('mk', t.ready ? 'ready' : 'goal')}`);
        }
      }
      svg.innerHTML = known + zones;

      // From afar one mark for a whole town; close up everybody has their own.
      const people = folk().filter(worthAMark), towns = new Map<PlaceId, 'ready' | 'offer'>();
      for (const p of people) {
        const d = PEOPLE[p.id], urgent = p.mark === 'ready' || p.mark === 'offer', [f, i] = markClass(p);
        const el = pin(trueX(d.x), d.z, `who-pin is-${f} ${iconClass(f, i)}`, urgent ? SINGLY : TRADES);
        el.title = d.name;
        if (urgent && towns.get(d.area) !== 'ready') towns.set(d.area, p.mark as 'ready' | 'offer');
      }
      for (const [id, mark] of towns) pin(PLACES[id].x, PLACES[id].z, `who-pin is-mk land__asking ${iconClass('mk', mark)}`, 0, SINGLY);
    },
    place(k, toX, toY) {
      for (const p of pins) {
        const on = k >= p.from && k < p.to;
        p.el.hidden = !on;
        if (on) p.el.style.transform = `translate(${toX(p.x).toFixed(1)}px,${toY(p.z).toFixed(1)}px)`;
      }
    },
    quests(into, region) {
      const mine = visited(region) ? tracking.tasks.filter((t): t is TaleTask => t.kind === 'tale' && t.d.region === region) : [];
      if (mine.length) h('h3', 'mp__h', into, { text: 'Your quests' });
      for (const t of mine) {
        const b = h('button', `mp__row land__row ${t === tracking.followed ? 'is-followed' : ''}`, into, { type: 'button' });
        keepFocusOut(b);
        div(`mp__icon ${iconClass('mk', t.ready ? 'ready' : 'goal')}`, b);
        const x = div('', b);
        div('mp__name', x, t.name);
        div('mp__sub', x, [taleTask(t.t, t.d, state.classId ?? 'warrior'), t.ready ? '' : countText(openLine(t.t, t.d)), t.ready || !t.d.front || !t.d.group ? '' : `(${forHowMany(t.d.group)!.toLowerCase()})`].filter(Boolean).join(' '));
        b.addEventListener('click', () => { tracking.follow(t.id); const g = t.t.goals[0]; if (g) look(g.x, g.z); });
      }
      return mine.length > 0;
    },
    places(into, region) {
      const level = state.me?.level ?? 1, seen = HERE.filter((id) => PLACES[id].region === region && state.seen.has(id) && !PLACES[id].hub), all = HERE.filter((id) => PLACES[id].region === region && !PLACES[id].hub).length;
      if (!all) return;
      h('h3', 'mp__h', into, { text: `Places you have found, ${seen.length} of ${all}` });
      for (const id of seen) {
        const p = PLACES[id], b = h('button', 'mp__row land__row', into, { type: 'button' });
        keepFocusOut(b);
        div(`mp__icon ${iconClass(...iconOfPlace(id))}`, b);
        const x = div('', b);
        div('mp__name', x, p.name);
        div(`mp__sub con-${p.levels ? consider(p.levels[0], level) : 'safe'}`, x, areaBand(id));
        b.addEventListener('click', () => look(p.x, p.z));
      }
    },
  };
}
