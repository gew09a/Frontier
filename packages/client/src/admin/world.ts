import { CLASSES, NODE_IDS, SIEGE_DAYS, STAGES, stageForDay, type ClassId, type NodeId, type WireSiege } from '@frontier/shared';
import { isRunning, points, span, stageName, verdict } from '../ui/logic/siege.ts';
import { aThing, emblemOf, growthOf, ripeOf, standing } from '../ui/logic/world.ts';
import { inName } from './actions.ts';
import { failure } from './api.ts';
import type { Desk } from './desk.ts';
import { ask, button, div, h, icon, isHeld, labelled, p, rebuild, segments, select, tell } from './kit.ts';
import { createWarMap } from './map.ts';
import { placeName } from './words.ts';

const HOUR = 3_600_000;
const pace = (d: number): string => (d >= 1 ? `${Number(d.toFixed(2))} game ${d === 1 ? 'day' : 'days'} per hour` : `One game day takes ${span(HOUR / d)}`);
const HELD = { ai: 'Enemy', player: 'Players', neutral: 'Contested' } as const;
const facts = (into: HTMLElement, rows: readonly (readonly [string, string])[]) => { const dl = h('dl', 'facts', into); for (const [k, v] of rows) { h('dt', '', dl, { text: k }); h('dd', '', dl, { text: v }); } };

/** How the world stands, and below a heavy line the controls that change it without asking anybody. */
export function createWorldTab(desk: Desk, mount: HTMLElement): { update(): void } {
  const el = div('world', mount);
  const top = div('world__top', el), mapAt = div('world__map', top), now = div('world__now', top);
  let place: NodeId | null = null, drawn = '';
  const map = createWarMap(mapAt, (id) => { place = place === id ? null : id; map.hot(place); drawn = ''; update(); });
  const tableAt = h('section', '', el, { 'aria-label': 'Places' });
  const hands = createHands(desk, el);

  const update = () => {
    const o = desk.overview;
    if (!o) return;
    hands.update();
    const key = JSON.stringify([{ ...o, serverTime: 0, tick: 0, day: Math.floor(o.day * 50) }, place]);
    if (key === drawn || isHeld()) return;
    drawn = key;
    map.update(desk.nodes, o.sieges, new Map());
    rebuild(now, () => {
      const s = h('section', '', now);
      h('h2', 'sec', s, { text: `Day ${Math.floor(o.day) + 1}` });
      facts(s, [['Pace', pace(o.daysPerRealHour)], ['Database', o.db ? 'Connected' : 'Not reachable'], ['Server load', `${o.tick.mean.toFixed(1)} ms a tick, 5% take over ${o.tick.p95.toFixed(1)} ms`]]);
      const on = h('section', '', now);
      h('h2', 'sec', on, { text: o.online.length === 1 ? 'One player online' : `${o.online.length || 'No'} players online` });
      if (o.online.length) { const l = h('ul', 'who', on); for (const x of o.online) { const li = h('li', '', l); h('b', '', li, { text: x.name }); h('span', '', li, { text: `Level ${x.level} ${CLASSES[x.classId as ClassId]?.name ?? x.classId}, ${x.node ? placeName(x.node) : 'on the road'}` }); } }
      const si = h('section', '', now);
      h('h2', 'sec', si, { text: 'Sieges' });
      if (!o.sieges.length) p('none', si, 'The world is at peace.');
      for (const x of o.sieges) {
        const c = div('sge', si);
        div('sge__n', c, `${placeName(x.node)}: ${stageName(x)}`);
        div('', c, `Meter ${points(x.meter)}, intensity ${x.intensity} of 3, from ${inName(x.from)}`);
        if (isRunning(x)) div('', c, `${verdict(x)}. Day ${Math.min(SIEGE_DAYS, Math.floor(x.days) + 1)} of ${x.totalDays}${x.boss?.alive ? `, ${x.boss.name} is there` : ''}`);
      }
      if (o.modifiers.length) {
        const m = h('section', '', now);
        h('h2', 'sec', m, { text: 'In effect' });
        const l = h('ul', 'who', m);
        for (const x of o.modifiers) { const li = h('li', '', l); h('b', '', li, { text: x.label }); h('span', '', li, { text: `${x.node ? placeName(x.node) : 'Everywhere'}, ${span(Math.max(0, ((x.untilDay - o.day) / o.daysPerRealHour) * HOUR))} left` }); }
      }
    });
    rebuild(tableAt, () => {
      const t = h('table', 'tb', div('scroll', tableAt)), hr = h('tr', '', h('thead', '', t));
      for (const x of ['Place', 'Held by', 'Stands there', 'Growth', 'Enemy pressure', 'May grow to']) h('th', '', hr, { scope: 'col', text: x });
      const b = h('tbody', '', t);
      for (const id of NODE_IDS) {
        const n = desk.nodes.get(id);
        if (!n) continue;
        const r = h('tr', id === place ? 'is-hot' : '', b), g = growthOf(n), c = h('th', '', r, { scope: 'row' });
        icon('nd', emblemOf(n), c, 'tb__i');
        c.append(placeName(id));
        const ripe = ripeOf(desk.nodes, n);
        for (const v of [HELD[n.owner], standing(n), ripe === 'raise' ? `Ready to become ${aThing(g.next)}: needs a directive` : g.next ? `${Math.floor(g.fill * 100)}% to ${g.next}` : 'As far as it goes', n.owner === 'ai' ? '' : ripe === 'take' ? 'Ready to build an Outpost: needs a directive' : `${Math.round(n.pressure)}%`, n.owner === 'ai' ? '' : n.capBy ? `Tier ${n.cap}, held down by ${placeName(n.capBy)}` : 'No limit']) h('td', '', r, { text: v });
      }
    });
  };
  return { update };
}

/** The direct controls. They look different from everything else on purpose. */
function createHands(desk: Desk, mount: HTMLElement): { update(): void } {
  const el = h('section', 'hands', mount, { 'aria-label': 'Direct controls' });
  const head = div('hands__h', el);
  h('h2', '', head, { text: 'Direct controls' });
  p('', head, 'These act on the live world at once. They do not go through the inbox. Every use is written to the audit log.');
  const grid = div('hands__g', el);
  const act = async (what: string, detail: string, yes: string, go: () => Promise<unknown>) => {
    if (await ask({ title: what, tone: 'danger', yes, body: (into) => { p('', into, detail); } }) === null) return;
    try { await go(); tell('Done. It is in the audit log.'); } catch (err) { tell(failure(err).message, 'bad'); }
    void desk.refresh();
  };

  const clock = h('section', 'hand', grid);
  h('h3', '', clock, { text: 'Time' });
  const speed = p('hand__now', clock, '');
  const scale = h('input', 'in', null, { type: 'number', min: 0.01, max: 10_000, step: 'any', inputmode: 'decimal' });
  const scaleL = labelled(clock, 'Game days per real hour', scale);
  const row = div('row', clock);
  button('Set the pace', 'b--ember', row, () => {
    const v = Number(scale.value);
    if (!(v > 0 && v <= 10_000)) { scaleL.error('A number above 0 and up to 10,000.'); scale.focus(); return; }
    scaleL.error('');
    void act('Change how fast time passes?', `${pace(v)}. Sieges, growth and the DM's schedule all follow this clock.`, 'Set the pace', () => desk.api.clock({ scale: v }));
  });
  button('Back to normal', 'b--plain', row, () => void act('Go back to the configured pace?', 'Time passes again as the server is configured.', 'Go back to normal', () => desk.api.clock({ scale: null })));
  const days = h('input', 'in', null, { type: 'number', min: 0.1, max: 30, step: 'any', value: 1, inputmode: 'decimal' });
  const daysL = labelled(clock, 'Skip ahead, in game days', days);
  button('Skip ahead', 'b--ember', clock, () => {
    const v = Number(days.value);
    if (!(v > 0 && v <= 30)) { daysL.error('A number above 0 and up to 30.'); days.focus(); return; }
    daysL.error('');
    void act(`Skip ${v} ${v === 1 ? 'day' : 'days'}?`, 'Everything that would have happened in that time happens now: strongholds grow, sieges move on and can be lost. It cannot be undone.', 'Skip ahead', () => desk.api.clock({ advanceDays: v }));
  });

  const declare = h('section', 'hand', grid);
  h('h3', '', declare, { text: 'Declare a siege' });
  let town = 'stonewake', heat = 1;
  const townAt = div('', declare);
  const heatBox = div('fl', declare);
  div('fl__l', heatBox, 'Intensity');
  heatBox.append(segments('Intensity', ['1 Small', '2 Strong', '3 Overwhelming'].map((label, i) => ({ id: String(i + 1), label })), '1', (v) => { heat = Number(v); }));
  button('Declare it', 'b--ember', declare, () => void act(`Declare a siege on ${inName(town)}?`, 'It begins at once, without the guardrails the DM has to respect, and everyone in the game is told.', 'Declare the siege', () => desk.api.declareSiege(town as NodeId, heat)));

  const list = div('hand hand--wide', grid);
  let towns = '', ids = '';
  const sliders = new Map<string, { box: HTMLElement; now: HTMLElement }>();
  const siegeCard = (s: WireSiege) => {
    const box = div('hs', list);
    h('h4', '', box, { text: `Siege of ${placeName(s.node)}` });
    const cur = p('hand__now', box, '');
    const slide = (label: string, min: number, max: number, step: number, v: number, say: (n: number) => string) => {
      const r = h('input', 'range', null, { type: 'range', min, max, step });
      r.value = String(v);
      const l = labelled(box, label, r), out = h('output', 'fl__c', l.el.querySelector('.fl__l'), { text: say(v) });
      r.addEventListener('input', () => { out.textContent = say(Number(r.value)); });
      return r;
    };
    const meter = slide('Meter', -99, 99, 1, Math.round(s.meter), (n) => points(n)), day = slide('Day', 0, SIEGE_DAYS, 0.1, Math.round(s.days * 10) / 10, (n) => `${n.toFixed(1)}, ${STAGES[stageForDay(n)].label}`);
    const r = div('row', box);
    button('Set the meter', 'b--ember', r, () => void act(`Set the meter to ${points(Number(meter.value))}?`, `Everyone near ${inName(s.node)} sees it move.`, 'Set the meter', () => desk.api.setSiege(s.id, { meter: Number(meter.value) })));
    button('Set the day', 'b--ember', r, () => void act(`Move this siege to day ${Number(day.value).toFixed(1)}?`, `It enters the stage “${STAGES[stageForDay(Number(day.value))].label}”.`, 'Set the day', () => desk.api.setSiege(s.id, { day: Number(day.value) })));
    const e = div('row', box);
    button('End: players win', 'b--plain', e, () => void act(`End the siege of ${inName(s.node)} as a victory?`, 'The stronghold behind it loses a level, unless it is the Heartland, and everyone who helped gets their reward.', 'End it as a victory', () => desk.api.endSiege(s.id, 'victory')));
    button('End: the town falls', 'b--red-line', e, () => void act(`End the siege of ${inName(s.node)} as a defeat?`, 'The town shrinks or falls. Players keep their gear and experience.', 'End it as a defeat', () => desk.api.endSiege(s.id, 'defeat')));
    sliders.set(s.id, { box, now: cur });
  };

  return {
    update() {
      const o = desk.overview;
      if (!o) return;
      speed.textContent = `Now: ${pace(o.daysPerRealHour)}.`;
      const running = o.sieges.filter(isRunning), can = NODE_IDS.filter((id) => { const n = desk.nodes.get(id); return n?.owner === 'player' && n.tier > 0 && !n.ruined && !running.some((s) => s.node === id); });
      if (can.join() !== towns && !isHeld()) {
        towns = can.join();
        if (!can.includes(town as NodeId)) town = can[0] ?? '';
        townAt.replaceChildren();
        labelled(townAt, 'Town', select(can.map((id) => ({ id, label: `${placeName(id)} (${standing(desk.nodes.get(id)!)})` })), town, (v) => { town = v; }));
      }
      // Rebuilt only when a siege comes or goes, so nobody's slider jumps while the meter creeps.
      if (running.map((s) => s.id).join() !== ids || !list.childElementCount) {
        ids = running.map((s) => s.id).join();
        sliders.clear(); list.replaceChildren();
        h('h3', '', list, { text: 'Running sieges' });
        if (!running.length) p('none', list, 'There is none to control.');
        running.forEach(siegeCard);
      }
      for (const s of running) sliders.get(s.id)!.now.textContent = `Now: meter ${points(s.meter)}, day ${s.days.toFixed(1)}, ${stageName(s)}.`;
    },
  };
}
