import { CONTINENT_BOUNDS as B, regionAt, type RegionId } from '@frontier/shared';
import { FRONT_PLAN, TIER_WORDS, isSeat, nodeOf, tierOf, type NodeId } from '@frontier/shared/frontline';
import { div, h, keepFocusOut } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import type { FrontView, NodeNow } from '../../contracts.ts';
import type { Ui } from '../ui.ts';
import { PHASE_WORDS, boardOf, convoyAt, convoyLine, convoyName, isOurs, nodeName } from './words.ts';

/** The war on the map: who has what, where the front runs, what is being loaded, and everybody on the road where he is by now. */
export interface FrontLayer { refresh(now: number): void; place(toX: (x: number) => number, toY: (z: number) => number, k: number, inside: (x: number, y: number) => boolean): void }
const NS = 'http://www.w3.org/2000/svg';
const SIZE: readonly number[] = [30, 24, 25, 26, 34];
const icon = (id: NodeId, ours: boolean, staging: boolean, fight: boolean): string => iconClass('mk', fight ? 'march' : ours ? 'free_fort' : staging ? 'grow' : isSeat(nodeOf(FRONT_PLAN, id)) ? 'host_stronghold' : 'host_fort');

export function createFrontLayer(ui: Ui, sheet: HTMLElement, before: Element, pins: HTMLElement, tell: (id: NodeId | null) => void): FrontLayer {
  const { state } = ui.g, svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `${B.minX} ${B.minZ} ${B.maxX - B.minX} ${B.maxZ - B.minZ}`); svg.setAttribute('class', 'land__lines land__front');
  sheet.insertBefore(svg, before);
  // Every road takes the colour of whoever has both its ends; where one side meets the other the front runs.
  const roads = FRONT_PLAN.ways.map((w) => { const e = document.createElementNS(NS, 'path'); e.setAttribute('d', `M${w.points.map(([x, z]) => `${Math.round(x)} ${Math.round(z)}`).join('L')}`); e.setAttribute('vector-effect', 'non-scaling-stroke'); svg.appendChild(e); return { w, e, cls: '' }; });
  const marks = FRONT_PLAN.nodes.map((d) => {
    const el = h('button', 'land__mark land__node', pins, { type: 'button', tabindex: '-1', 'aria-label': d.name }), size = SIZE[d.ring]!, art = div('land__art', el), name = div('land__site', el, d.name), sub = div('land__now', el);
    keepFocusOut(el);
    art.style.cssText = `width:${size}px;height:${size}px;margin:${-size / 2}px`; name.style.left = sub.style.left = `${size / 2 + 3}px`;
    el.addEventListener('pointerenter', () => { tell(d.id); }); el.addEventListener('pointerleave', () => { tell(null); });
    return { d, el, art, sub, key: '' };
  });
  const parties = new Map<number, HTMLElement>();
  let seen: unknown = null;
  return {
    refresh() {
      const f = state.front;
      if (!f) return;
      for (const m of marks) {
        const n = f.nodes.get(m.d.id); if (!n) continue;
        const ours = isOurs(n), word = n.fight ? (n.keeping ? 'under attack' : n.fight.planted ? 'banner under attack' : 'no banner yet') : n.phase === 'staging' ? (n.load?.convoy == null ? 'wagons loading' : 'wagons on the road') : n.phase === 'enemy' && n.cap === 'out' ? 'captain out' : '', key = `${ours}${n.phase}${word}`;
        if (key === m.key) continue;
        m.key = key; m.art.className = `land__art ${icon(m.d.id, ours, n.phase === 'staging', !!n.fight)}`; m.sub.textContent = word;
        m.el.classList.toggle('is-ours', ours || n.phase === 'staging'); m.el.classList.toggle('is-hot', !!n.fight);
      }
      if (seen === f.nodes) return;
      seen = f.nodes;
      for (const r of roads) { const a = f.nodes.get(r.w.a), b = f.nodes.get(r.w.b), n = (a && isOurs(a) ? 1 : 0) + (b && isOurs(b) ? 1 : 0), cls = `land__way ${n === 2 ? 'is-ours' : n === 1 ? 'is-front' : 'is-theirs'}`; if (cls !== r.cls) r.e.setAttribute('class', r.cls = cls); }
    },
    place(toX, toY, _k, inside) {
      const f = state.front, now = performance.now();
      for (const m of marks) { const x = toX(m.d.x), y = toY(m.d.z); m.el.hidden = !f || !inside(x, y); m.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; }
      const there = new Set<number>();
      for (const c of f?.convoys ?? []) {
        there.add(c.id);
        let el = parties.get(c.id);
        if (!el) { parties.set(c.id, el = div(`land__mark land__party land__convoy ${c.ours ? 'is-ours' : 'is-theirs'} ${iconClass('mk', c.ours ? 'wagon' : 'march')}`, pins)); el.title = convoyName(c); }
        const p = convoyAt(f!, c, now), x = toX(p.x), y = toY(p.z);
        el.hidden = !inside(x, y); el.classList.toggle('is-beset', c.beset === true); el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
      }
      for (const [id, el] of parties) if (!there.has(id)) { el.remove(); parties.delete(id); }
    },
  };
}

/** Metres a name of a country keeps from the name of a node, across and down. */
const NAME_X = 560, NAME_Z = 95;
/** Where the name of a country is written: in the middle of it, or as little above or below as it takes to leave the names of the nodes readable. */
export function clearOfNodes(id: RegionId, x: number, z: number): number {
  const free = (at: number): boolean => regionAt(x, at) === id && FRONT_PLAN.nodes.every((n) => Math.abs(n.x - x) > NAME_X || Math.abs(n.z - at) > NAME_Z);
  for (let by = 0; by <= 420; by += 30) for (const at of [z - by, z + by]) if (free(at)) return at;
  return z;
}

/** Beside the map: everybody on the road, then land after land how awake they are and how each node stands. */
export function drawFront(ui: Ui, into: HTMLElement, look: (x: number, z: number) => void): void {
  const f = ui.g.state.front, now = performance.now();
  if (!f) return;
  const row = (cls: string, art: string, head: string, sub: string, x: number, z: number): void => { const b = h('button', `mp__row land__row ${cls}`, into, { type: 'button' }); keepFocusOut(b); div(`mp__icon ${art}`, b); const t = div('', b); div('mp__name', t, head); div('mp__sub', t, sub); b.addEventListener('click', () => { look(x, z); }); };
  const parties = [...f.convoys].filter((c) => c.ours || c.hostile).sort((a, b) => Number(a.kind === 'supply') - Number(b.kind === 'supply'));
  if (parties.length) h('h3', 'mp__h', into, { text: 'On the road' });
  for (const c of parties) { const p = convoyAt(f, c, now); row(`war__row ${c.ours ? 'is-free' : 'war__march'}`, iconClass('mk', c.ours ? 'wagon' : 'march'), convoyName(c), convoyLine(f, c, now), p.x, p.z); }
  for (const l of FRONT_PLAN.lands) {
    const s = f.lands.find((o) => o.id === l.id); if (!s) continue;
    h('h3', 'mp__h', into, { text: l.name });
    if (s.won) div('war__word', into, 'This land is ours.');
    else {
      const fill = div('war__fill', div('war__held', into)); fill.style.width = `${s.alert}%`;
      div('war__word', into, `They are ${['hardly awake', 'awake', 'on the march', 'coming with everything'][tierOf(s.alert)]!}. ${TIER_WORDS[tierOf(s.alert)]}, for now.`);
    }
    for (const d of l.nodes) { const n = f.nodes.get(d.id); if (n) row(`war__row ${isOurs(n) ? 'is-free' : ''}`, icon(d.id, isOurs(n), n.phase === 'staging', !!n.fight), d.name, standing(f, n, now), d.x, d.z); }
  }
}
/** Whose it is, and what is left to do there; what the first says already the second need not say again. */
const standing = (f: FrontView, n: NodeNow, now: number): string => `${PHASE_WORDS[n.keeping ? 'contested' : n.phase]}. ${boardOf(f, n, now).line.replace(/^(The front is next door|At peace)\. /, '')}`;
/** One node, under the pointer. */
export function drawNode(ui: Ui, id: NodeId, title: HTMLElement, band: HTMLElement, blurb: HTMLElement, list: HTMLElement): void {
  const f = ui.g.state.front, n = f?.nodes.get(id), d = nodeOf(FRONT_PLAN, id);
  title.textContent = nodeName(id); band.className = 'land__band'; blurb.textContent = d.blurb; list.replaceChildren();
  if (!f || !n) return;
  band.textContent = `${PHASE_WORDS[n.keeping ? 'contested' : n.phase]}. Gives ${d.good}`;
  div('mp__blurb', list, `${boardOf(f, n, performance.now()).line.replace(/^(The front is next door|At peace)\. /, '')}.`);
  const goods = Object.entries(n.goods); if (goods.length) div('mp__blurb', list, `In store: ${goods.map(([g, v]) => `${v} ${g}`).join(', ')}.`);
}
