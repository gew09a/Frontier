import { AREAS, PEOPLE, PLACES, TOWN, VALE_STRUCTURES, townDistance, type AreaId, type PersonId } from '@frontier/shared';
import { div, h, keepFocusOut, textOf } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import { dataUri } from '../icons/draw.ts';
import { bearing, metres, pointOf } from '../logic/compass.ts';
import { consider } from '../logic/levels.ts';
import { markClass, worthAMark, type PersonMark } from '../logic/people.ts';
import { areaBand, countText, nearestGoal, openLine, taleTask } from '../logic/tales.ts';
import type { Task, Tracking } from '../tracking.ts';
import type { Ui } from '../ui.ts';
import { drawBuildings } from './buildings.ts';
import { areaAtGoal, spread, townsfolk } from './valeGeometry.ts';

export interface ValeActions { choose(id: AreaId | null): void; redraw(): void; /** Point at somebody on the sheet. */ show(id: PersonId | null): void }
type TaleTask = Extract<Task, { kind: 'tale' }>;

const icon = (cls: string, into: HTMLElement) => div(`mp__icon ${cls}`, into);
const heading = (text: string, into: HTMLElement) => h('h3', 'mp__h', into, { text });
const talesOf = (tracking: Tracking): TaleTask[] => tracking.tasks.filter((t): t is TaleTask => t.kind === 'tale' && !t.asks);
const taleLine = (ui: Ui, t: TaleTask): string => [taleTask(t.t, t.d, ui.g.state.classId ?? 'warrior'), t.ready ? '' : countText(openLine(t.t, t.d))].filter(Boolean).join(' ');
/** The area a tale sends me to now. */
export const placeOfTale = (t: TaleTask, x: number, z: number): AreaId | null => { const g = nearestGoal(t.t.goals, x, z); return g ? areaAtGoal(g.x, g.z) : null; };

/** Nothing chosen: what I have promised, and who else is asking. */
export function drawVale(into: HTMLElement, ui: Ui, tracking: Tracking, people: readonly PersonMark[], act: ValeActions): void {
  const { state } = ui.g, me = state.me!, tales = talesOf(tracking);
  into.replaceChildren();
  heading('Your quests', into);
  if (!tales.length) div('mp__none', into, 'You have given nobody your word yet.');
  for (const t of tales) {
    const b = h('button', `mp__row ${tracking.followed === t ? 'is-followed' : ''}`, into, { type: 'button' });
    keepFocusOut(b);
    icon(iconClass('mk', t.ready ? 'ready' : 'goal'), b);
    const x = div('', b);
    div('mp__name', x, t.name);
    div('mp__sub', x, taleLine(ui, t));
    b.addEventListener('click', () => { tracking.follow(t.id); act.choose(placeOfTale(t, me.x, me.z)); });
  }
  const asking = people.filter((p) => p.mark === 'offer');
  if (asking.length) {
    heading('Waiting to speak with you', into);
    for (const p of asking.slice(0, 6)) {
      const b = h('button', 'mp__row', into, { type: 'button' });
      keepFocusOut(b);
      icon(iconClass('mk', 'offer'), b);
      const x = div('', b);
      div('mp__name', x, PEOPLE[p.id].name);
      div('mp__sub', x, PLACES[PEOPLE[p.id].area].name);
      b.addEventListener('click', () => act.choose(PEOPLE[p.id].area as AreaId));
      b.addEventListener('pointerenter', () => act.show(p.id));
      b.addEventListener('pointerleave', () => act.show(null));
    }
  }
  if (tracking.elsewhere.length > 0) div('mp__none', into, `${tracking.elsewhere.length} more ${tracking.elsewhere.length === 1 ? 'waits' : 'wait'} for you in other countries.`);
}

// ── The town, close up ──────────────────────────────────────────────────────────

const PLAN_W = 292, PLAN_H = 222, PLAN_K = 1.96;
const toPlan = (x: number, z: number) => ({ x: PLAN_W / 2 + (x - TOWN.x) * PLAN_K, y: PLAN_H / 2 - 6 + (z - TOWN.z) * PLAN_K });
let plan = '';
function planPaper(): string {
  if (plan) return plan;
  const near = VALE_STRUCTURES.filter((s) => townDistance(s.x, s.z) < 4), c = toPlan(TOWN.x, TOWN.z), north = toPlan(TOWN.x, TOWN.z - TOWN.wall).y, wall = TOWN.outline.map(([dx, dz], i) => { const p = toPlan(TOWN.x + dx, TOWN.z + dz); return `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`; }).join(''), way = (d: string) => `<path fill="none" stroke="#4a3022" stroke-width="13" d="${d}"/><path fill="none" stroke="#cdb88a" stroke-width="10" d="${d}"/>`;
  return plan = dataUri(`<svg xmlns="http://www.w3.org/2000/svg" width="${PLAN_W}" height="${PLAN_H}" viewBox="0 0 ${PLAN_W} ${PLAN_H}"><path fill="#a99a6c" d="M0 0H${PLAN_W}V${PLAN_H}H0z"/><path d="${wall}z" fill="#b9a77c"/>${way(`M${c.x} ${north - 20}V${c.y}M0 ${c.y}H${PLAN_W}`)}<rect x="${-13 * PLAN_K}" y="${-13 * PLAN_K}" width="${26 * PLAN_K}" height="${26 * PLAN_K}" rx="${5 * PLAN_K}" transform="translate(${c.x} ${c.y}) rotate(-10)" fill="#cdb88a" stroke="#4a3022" stroke-width="1.500"/>${drawBuildings(near, toPlan, PLAN_K, 1.05)}</svg>`);
}

/** Who lives here. In town on a plan of their own: on the big sheet they would stand on each other's feet. */
function drawPeople(into: HTMLElement, id: AreaId, people: readonly PersonMark[], act: ValeActions): void {
  const here = people.filter((p) => PEOPLE[p.id].area === id);
  if (!here.length) return;
  const pins = new Map<PersonId, HTMLElement>();
  if (id === 'larkwell') {
    const box = div('plan', into);
    box.style.cssText = `width:${PLAN_W}px;height:${PLAN_H}px;background-image:${planPaper()}`;
    const known = here.filter((p) => townsfolk.includes(p.id));
    for (const m of spread(known.map((p) => ({ ...toPlan(PEOPLE[p.id].x, PEOPLE[p.id].z), p })), 25)) {
      const [f, i] = worthAMark(m.p) ? markClass(m.p) : ['en', 'unknown'] as const, e = div(`plan__pin ${iconClass(f, i)}`, box);
      e.style.left = `${m.x}px`; e.style.top = `${m.y}px`;
      pins.set(m.p.id, e);
    }
  }
  const list = div(`folk ${here.length > 4 ? 'is-many' : ''}`, into);
  for (const p of here) {
    const r = div('folk__row', list), d = PEOPLE[p.id], [f, i] = worthAMark(p) ? markClass(p) : ['en', 'unknown'] as const, pin = pins.get(p.id);
    div(`folk__art ${iconClass(f, i)}`, r);
    const t = div('', r);
    div('folk__name', t, d.name);
    div('folk__title', t, d.title);
    const lit = (on: boolean) => { r.classList.toggle('is-lit', on); pin?.classList.toggle('is-lit', on); act.show(on ? p.id : null); };
    for (const e of pin ? [r, pin] : [r]) { e.addEventListener('pointerenter', () => lit(true)); e.addEventListener('pointerleave', () => lit(false)); }
  }
}

/** One area in full. Returns what keeps its distance right as I walk, without touching the buttons. */
export function drawArea(into: HTMLElement, ui: Ui, tracking: Tracking, id: AreaId, people: readonly PersonMark[], act: ValeActions): () => void {
  const { state } = ui.g, me = state.me!, a = AREAS[id], known = state.seen.has(id);
  into.replaceChildren();
  const head = div('mp__head', into);
  div(`mp__emblem ${iconClass('ar', known ? id : 'unknown')}`, head);
  const t = div('', head);
  div('mp__title', t, known ? a.name : 'Unknown ground');
  div(`mp__kind con-${a.levels ? consider(a.levels[0], me.level) : 'safe'}`, t, known ? areaBand(id) : 'You have not been there');
  const away = textOf(div('mp__num', t));
  if (known) div('mp__blurb', into, a.blurb);
  const refresh = () => {
    const now = state.me ?? me, dx = a.x - now.x, dz = a.z - now.z, d = Math.hypot(dx, dz);
    away(d < a.r * 0.8 ? 'You are here' : `${metres(d)} ${pointOf(bearing(dx, dz))} of you`);
  };
  refresh();

  const here = talesOf(tracking).filter((x) => placeOfTale(x, me.x, me.z) === id);
  if (here.length) {
    heading('Your quests here', into);
    for (const x of here) {
      const r = div('mp__quest', into);
      icon(iconClass('mk', x.ready ? 'ready' : 'goal'), r);
      const b = div('', r);
      div('mp__name', b, x.name);
      div('mp__sub', b, taleLine(ui, x));
      const row = div('mp__acts', b);
      const button = (text: string, cls: string, fn: () => void) => { const e = h('button', `btn btn--small ${cls}`, row, { type: 'button', text }); keepFocusOut(e); e.addEventListener('click', fn); return e; };
      if (tracking.followed !== x) button('Follow', '', () => { tracking.follow(x.id); act.redraw(); });
      const drop = button('Give up', 'btn--plain', () => {
        if (drop.dataset.sure) { tracking.giveUp(x.id); drop.disabled = true; } else { drop.dataset.sure = '1'; drop.textContent = 'Really give up?'; drop.className = 'btn btn--small btn--bad'; }
      });
    }
  }
  if (known) { if (people.some((p) => PEOPLE[p.id].area === id)) heading(id === 'larkwell' ? 'Within the walls' : 'You will find here', into); drawPeople(into, id, people, act); }
  return refresh;
}
