import { REGIONS, gripWord, type HoldDef, type RegionId } from '@frontier/shared';
import { div, h, keepFocusOut } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import { consider } from '../logic/levels.ts';
import { gripNow, grownOver, holdIcon, holdsIn, kindName, loadOf, nameOf, span, standOf, supplyLine, taskOf } from '../logic/war.ts';
import type { Ui } from '../ui.ts';

/** The war in one country, beside the map: how tight the grip is, what is on the march, and every hold with who has it. */
export function drawWar(ui: Ui, into: HTMLElement, region: RegionId, look: (x: number, z: number) => void): void {
  const { state } = ui.g, { war } = state, grip = gripNow(war, region), now = performance.now(), level = state.me?.level ?? 1;
  h('h3', 'mp__h', into, { text: 'The Host' });
  const bar = div('war__grip', into), fill = div('war__fill', bar);
  fill.style.width = `${Math.round(grip * 100)}%`;
  div('war__word', into, `${gripWord(grip)}. ${grip > 0.001 ? `${Math.max(1, Math.round(grip * 100))} in a hundred.` : ''}`);
  for (const m of war.marches) {
    const to = holdsIn(region).find((d) => d.id === m.to);
    if (!to) continue;
    const eta = Math.max(0, m.eta * 1000 - (now - war.marchesAt)), b = h('button', 'mp__row land__row war__march', into, { type: 'button' });
    keepFocusOut(b);
    div(`mp__icon ${iconClass('mk', 'march')}`, b);
    const x = div('', b);
    div('mp__name', x, `${m.men} from ${nameOf(m.from)}`); div('mp__sub', x, eta < 60_000 ? `At ${to.name} any moment` : `To ${to.name}, there in ${span(eta)}`);
    b.addEventListener('click', () => look(m.x, m.z));
  }
  for (const d of holdsIn(region)) {
    if (grownOver(state, d)) continue;
    const v = war.holds.get(d.id)!, b = h('button', `mp__row land__row war__row ${v.owner === 'free' ? 'is-free' : ''}`, into, { type: 'button' });
    keepFocusOut(b);
    div(`mp__icon ${iconClass('mk', holdIcon(d, v.owner))}`, b);
    const x = div('', b), n = div('mp__name', x, d.name);
    div(`war__level land__band con-${consider(d.level, level)}`, n, String(d.level));
    div('mp__sub', x, standOf(v, now));
    b.addEventListener('click', () => look(d.x, d.z));
  }
}
/** One hold, under the pointer. */
export function drawHold(ui: Ui, d: HoldDef, title: HTMLElement, band: HTMLElement, blurb: HTMLElement, list: HTMLElement): void {
  const { state } = ui.g, v = state.war.holds.get(d.id)!, now = performance.now();
  title.textContent = d.name;
  band.textContent = `${kindName(d)}, level ${d.level}, ${REGIONS[d.region].name}`; band.className = `land__band con-${consider(d.level, state.me?.level ?? 1)}`;
  blurb.textContent = `${standOf(v, now)}. ${supplyLine(state.war, d)}`;
  list.replaceChildren();
  if (v.owner === 'host') div('mp__blurb', list, `${taskOf(d, v)}.`);
  if (d.trade) div('mp__blurb', list, `Its wagons carry ${loadOf(d)}.`);
  if (d.feeds.length) div('mp__blurb', list, `${v.owner === 'host' ? 'It feeds' : 'It used to feed'} ${d.feeds.length > 6 ? `${d.feeds.length} others` : d.feeds.map(nameOf).join(', ')}.`);
}
