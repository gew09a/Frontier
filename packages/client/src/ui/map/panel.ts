import { hopDistance, neighbors, NODE_IDS, NODES, siegeReach, TIER_NAMES, type NodeId, type WireModifier, type WireNode } from '@frontier/shared';
import { div, h, keepFocusOut, textOf } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import { bearing, metres, pointOf } from '../logic/compass.ts';
import { amount } from '../logic/format.ts';
import { consider } from '../logic/levels.ts';
import { objective, placeOf, progressText } from '../logic/quests.ts';
import { aThing, capReason, condition, emblemOf, growthOf, holdsDown, isHeld, nameList, nameOf, pressureOf, pushers, readWar, ripeOf, SIDE_NAMES, sideOf, standing, threatText } from '../logic/world.ts';
import type { Calendar } from '../calendar.ts';
import { isHere, isRunning, modifierIcon, modifierText, span } from '../logic/siege.ts';
import type { Tracking } from '../tracking.ts';
import type { Ui } from '../ui.ts';

export interface PanelActions { choose(id: NodeId | null): void; redraw(): void }

const icon = (cls: string, into: HTMLElement) => div(`mp__icon ${cls}`, into);
const heading = (text: string, into: HTMLElement) => h('h3', 'mp__h', into, { text });

/** What the war has changed for a while, here or everywhere. */
function effects(into: HTMLElement, list: readonly WireModifier[], calendar: Calendar): void {
  if (!list.length) return;
  heading('In effect', into);
  for (const m of list) {
    const r = div('mp__quest', into);
    icon(iconClass('mk', modifierIcon(m)), r);
    const t = div('', r);
    div('mp__name', t, m.label);
    div('mp__sub', t, `${modifierText(m)}. ${span(calendar.until(m.untilDay))} left`);
  }
}

function bar(into: HTMLElement, n: WireNode): void {
  const g = growthOf(n);
  const row = div('mp__grow', into);
  row.dataset.tone = g.tone;
  const track = div('mp__track', row);
  div('mp__fill', track).style.width = `${g.fill * 100}%`;
  if (g.next) div('mp__next', row, g.next);
}

/** The whole war at a glance: the count, then what needs somebody, most urgent first. */
export function drawWar(into: HTMLElement, ui: Ui, tracking: Tracking, act: PanelActions, calendar: Calendar): void {
  const { state } = ui.g, nodes = state.world!.nodes, w = readWar(nodes);
  into.replaceChildren();
  const score = div('mp__score', into);
  score.setAttribute('role', 'img');
  score.setAttribute('aria-label', `We hold ${w.ours} nodes, the enemy ${w.theirs}, ${w.open} contested`);
  for (const [k, n, word] of [['ours', w.ours, 'ours'], ['open', w.open, 'contested'], ['theirs', w.theirs, 'theirs']] as const) {
    if (n === 0) continue;
    const c = div(`mp__share is-${k}`, score);
    c.style.flexGrow = String(n);
    div('mp__n', c, String(n));
    div('mp__w', c, word);
  }

  const danger = (id: NodeId) => threatText(nodes, nodes.get(id)!);
  const row = (id: NodeId, art: string, text: string, cls = '') => {
    const b = h('button', `mp__row ${cls}`, into, { type: 'button' });
    keepFocusOut(b);
    icon(art, b);
    const t = div('', b);
    div('mp__name', t, nameOf(id));
    div('mp__sub', t, text);
    b.addEventListener('click', () => act.choose(id));
  };
  // The one under siege has its own card above.
  const besieged = new Set(state.sieges.filter(isRunning).map((s) => s.node));
  const urgent = [...w.threatened.filter((id) => !besieged.has(id)).map((id) => () => row(id, iconClass('mk', 'push'), danger(id), 'is-bad')),
    ...w.rising.map((id) => () => row(id, iconClass('nd', emblemOf(nodes.get(id)!)), condition(nodes, nodes.get(id)!) || `Nearly ready to become ${aThing(growthOf(nodes.get(id)!).next)}`, 'is-bad')),
    ...w.ruined.map((id) => () => row(id, iconClass('nd', 'ruin'), 'In ruins, waiting to be reclaimed'))];
  if (urgent.length || !besieged.size) heading('In danger', into);
  if (urgent.length) for (const f of urgent.slice(0, 4)) f(); else if (!besieged.size) div('mp__none', into, 'Nothing at the moment.');
  effects(into, state.modifiers, calendar);
  if (w.growing.length) { heading('About to grow', into); for (const id of w.growing.slice(0, 3)) row(id, iconClass('mk', 'grow'), `Soon a ${growthOf(nodes.get(id)!).next}`); }
  if (w.held.length) { heading('Held down', into); for (const id of w.held.slice(0, 3)) row(id, iconClass('gl', 'lock'), condition(nodes, nodes.get(id)!)); }

  // A quiet war leaves room to say where a hand is useful; a busy one says that by itself.
  const quiet = 4 - Math.min(4, urgent.length) - w.growing.length - w.held.length;
  if (quiet > 0 && w.young.length) {
    heading('Where to build', into);
    for (const id of w.young.slice(0, quiet)) {
      const g = growthOf(nodes.get(id)!), pct = Math.floor(g.fill * 100);
      row(id, iconClass('nd', emblemOf(nodes.get(id)!)), pct ? `${pct}% of the way to ${aThing(g.next)}` : `Fight or quest here to raise ${aThing(g.next)}`);
    }
  }

  const log = state.quests.log;
  if (log.length) {
    heading('Your quests', into);
    for (const q of log) {
      const b = h('button', `mp__row ${tracking.quest?.def.id === q.def.id ? 'is-followed' : ''}`, into, { type: 'button' });
      keepFocusOut(b);
      icon(iconClass('mk', q.status === 'ready' ? 'ready' : 'goal'), b);
      const t = div('', b);
      div('mp__name', t, q.def.name);
      div('mp__sub', t, [objective(q, state.quests.carrying, nodes), q.status === 'ready' ? '' : progressText(q)].filter(Boolean).join(', '));
      b.addEventListener('click', () => { tracking.follow(q.def.id); act.choose(placeOf(q)); });
    }
  }
}

/** One node in full. Returns what keeps its distance right as I walk, without touching the buttons. */
export function drawNode(into: HTMLElement, ui: Ui, tracking: Tracking, id: NodeId, act: PanelActions, calendar: Calendar): () => void {
  const { state } = ui.g, nodes = state.world!.nodes, n = nodes.get(id)!, def = NODES[id], me = state.me;
  into.replaceChildren();
  const head = div('mp__head', into);
  head.dataset.side = sideOf(n);
  div(`mp__emblem ${iconClass('nd', emblemOf(n))}`, head);
  const t = div('', head);
  div('mp__title', t, nameOf(id));
  div('mp__kind', t, `${standing(n)}, ${SIDE_NAMES[sideOf(n)].toLowerCase()}`);
  bar(into, n);
  const g = growthOf(n);
  if (n.owner !== 'ai' && g.next && n.need > 0 && Number.isFinite(n.need)) div('mp__num', into, `${amount(n.xp)} of ${amount(n.need)} growth`);

  const note = (text: string, art: string, cls = '') => { const r = div(`mp__note ${cls}`, into); icon(art, r); div('', r, text); };
  const p = pressureOf(n);
  if (p !== 'none' && !state.sieges.some((s) => s.node === id && isRunning(s))) note(`Enemy pressure ${Math.round(n.pressure)}%, from ${nameList(pushers(nodes, id)) || 'the north'}`, iconClass('mk', 'push'), p === 'some' ? '' : 'is-bad');
  if (ripeOf(nodes, n) === 'take') note('The enemy is ready to build here. It waits for orders.', iconClass('nd', 'hold1'), 'is-bad');
  const c = condition(nodes, n), why = capReason(nodes, n);
  if (why) note(`${isHeld(n) ? c : `Can grow to ${TIER_NAMES[n.cap]} at most`}. ${why}`, iconClass('gl', 'lock'));
  if (c && !isHeld(n)) note(`${c}.`, iconClass(n.owner === 'ai' || n.ruined ? 'nd' : 'mk', n.owner === 'ai' ? 'hold3' : n.ruined ? 'ruin' : 'grow'));
  const down = holdsDown(nodes, id);
  if (down.length) note(`Too close for ${nameList(down)} to grow any further.`, iconClass('gl', 'lock'));

  const facts = h('dl', 'mp__facts', into);
  const fact = (k: string, v: string, cls = '') => { h('dt', '', facts, { text: k }); return h('dd', cls, facts, { text: v }); };
  let refresh = () => {};
  if (me) {
    const away = textOf(fact('From you', ''));
    refresh = () => {
      const now = state.me ?? me, dx = def.x - now.x, dz = def.z - now.z, d = Math.hypot(dx, dz);
      away(d < def.radius ? 'You are here' : `${metres(d)} ${pointOf(bearing(dx, dz))}`);
    };
    refresh();
    fact('Enemies', `Level ${def.mobLevel[0]} to ${def.mobLevel[1]}`, `con-${consider(def.mobLevel[0], me.level)}`);
  }
  fact('Roads to', nameList(neighbors(id)));
  if (n.owner === 'ai') {
    const prey = NODE_IDS.filter((o) => nodes.get(o)?.owner === 'player' && nodes.get(o)!.tier >= 1 && hopDistance(id, o) <= siegeReach(id, n.stronghold));
    fact('Can march on', prey.length ? nameList(prey) : 'Nobody from here');
  }
  const far = hopDistance('cinder_throne', id);
  if (n.owner !== 'ai') fact('Heartland', `${far} ${far === 1 ? 'road' : 'roads'} away`);

  effects(into, state.modifiers.filter((m) => isHere(m, id)), calendar);
  const here = state.quests.log.filter((q) => placeOf(q) === id);
  if (here.length) {
    heading('Your quests here', into);
    for (const q of here) {
      const r = div('mp__quest', into);
      icon(iconClass('mk', q.status === 'ready' ? 'ready' : 'goal'), r);
      const x = div('', r);
      div('mp__name', x, q.def.name);
      div('mp__sub', x, [objective(q, state.quests.carrying, nodes), q.status === 'ready' ? '' : progressText(q)].filter(Boolean).join(', '));
      const row = div('mp__acts', x);
      const button = (text: string, cls: string, fn: () => void) => { const b = h('button', `btn btn--small ${cls}`, row, { type: 'button', text }); keepFocusOut(b); b.addEventListener('click', fn); return b; };
      if (tracking.quest?.def.id !== q.def.id) button('Follow', '', () => { tracking.follow(q.def.id); act.redraw(); });
      const drop = button('Give up', 'btn--plain', () => {
        if (drop.dataset.sure) { tracking.giveUp(q.def.id); drop.disabled = true; } else { drop.dataset.sure = '1'; drop.textContent = 'Really give up?'; drop.className = 'btn btn--small btn--bad'; }
      });
    }
  }
  return refresh;
}
