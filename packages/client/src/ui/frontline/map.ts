import { CONTINENT_BOUNDS as B, regionAt, type RegionId } from '@frontier/shared';
import { FRONT_PLAN, HALLS, TIER_WORDS, isSeat, landAt, landOf, levelOf, nodeOf, powerOf, tierOf, type LandDef, type LandId, type NodeId, helpFor } from '@frontier/shared/frontline';
import { div, h, keepFocusOut } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import type { FrontView, NodeNow } from '../../contracts.ts';
import { powerTag } from '../parts/rating.ts';
import type { Ui } from '../ui.ts';
import { boxOf, frontRuns, groundsOf, type Grid, type Side } from './theatre.ts';
import { outposts as posts } from '../../game/outpostGround.ts';
import { hoursOf } from './post.ts';
import { createOutposts } from './outposts.ts';
import { PHASE_WORDS, boardOf, convoyAt, convoyLine, convoyName, isOurs, nodeName } from './words.ts';

/** The war on the map: who has what, where the front runs, what is being loaded, and everybody on the road where he is by now. */
export interface FrontLayer {
  refresh(now: number): void;
  /** So many points along a side has the sheet's own chart (chart.ts): from then on one sees whose ground is whose, and where the front runs. */ chart(n: number): void;
  /** Everything at once, or one land: the middle and px per metre at which it fills the view. */ whole(land?: LandId): { x: number; z: number; k: number };
  /** From so far off one sees lands, not places: always from very far, and with more than one land known also where all of them are in sight at once. */ afar(k: number): boolean;
  place(toX: (x: number) => number, toY: (z: number) => number, k: number, inside: (x: number, y: number) => boolean): void;
}
/** Px per metre below which one sees lands, however many there are. */
const AFAR = 0.135;
const NS = 'http://www.w3.org/2000/svg';
/** Metres to the right of a node within which a hall's sign would lie on its name: then the name stands below. */
const CROWDS_X = 330, CROWDS_Z = 70;
const SIZE: readonly number[] = [30, 24, 25, 26, 34];
const icon = (id: NodeId, ours: boolean, staging: boolean, fight: boolean): string => iconClass('mk', fight ? 'march' : ours ? 'free_fort' : staging ? 'grow' : isSeat(nodeOf(FRONT_PLAN, id)) ? 'host_stronghold' : 'host_fort');

export function createFrontLayer(ui: Ui, sheet: HTMLElement, before: Element, pins: HTMLElement, tell: (id: NodeId | null) => void, goTo: (land: LandId) => void, view: { w: number; h: number }): FrontLayer {
  const { state } = ui.g, svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `${B.minX} ${B.minZ} ${B.maxX - B.minX} ${B.maxZ - B.minZ}`); svg.setAttribute('class', 'land__lines land__front');
  sheet.insertBefore(svg, before);
  // Every road takes the colour of whoever has both its ends; where one side meets the other the front runs.
  const roads = FRONT_PLAN.ways.map((w) => { const e = document.createElementNS(NS, 'path'); e.setAttribute('d', `M${w.points.map(([x, z]) => `${Math.round(x)} ${Math.round(z)}`).join('L')}`); e.setAttribute('vector-effect', 'non-scaling-stroke'); svg.appendChild(e); return { w, e, cls: '' }; });
  const marks = FRONT_PLAN.nodes.map((d) => {
    const el = h('button', 'land__mark land__node', pins, { type: 'button', tabindex: '-1', 'aria-label': d.name }), size = SIZE[d.ring]!, art = div('land__art', el), name = div('land__site', el, d.name), sub = div('land__now', el), under = HALLS.some((o) => o.at.x > d.x && o.at.x - d.x < CROWDS_X && Math.abs(o.at.z - d.z) < CROWDS_Z);
    keepFocusOut(el);
    art.style.cssText = `width:${size}px;height:${size}px;margin:${-size / 2}px`; for (const [i, o] of [name, sub].entries()) if (under) { o.style.cssText = `left:0;top:${size / 2 + i * 15 - 2}px;translate:-50% 0`; } else o.style.left = `${size / 2 + 3}px`;
    el.addEventListener('pointerenter', () => { tell(d.id); }); el.addEventListener('pointerleave', () => { tell(null); });
    return { d, el, art, sub, key: '' };
  });
  const parties = new Map<number, HTMLElement>(), known = (id: LandId): boolean => state.front?.lands.find((l) => l.id === id)?.mode !== 'far';
  const outposts = createOutposts(ui, pins, known);
  // From afar: each land by its name, whose it is, and how much of it.
  const lands = FRONT_PLAN.lands.map((l) => {
    const el = h('button', 'land__mark land__whole', pins, { type: 'button', tabindex: '-1', 'aria-label': l.name }), name = div('land__name', el, l.name), sub = div('land__now', el), box = boxOf([l.id]);
    keepFocusOut(el); el.hidden = true; el.addEventListener('click', () => { goTo(l.id); });
    return { l, el, name, sub, x: box.x, z: box.z, key: '' };
  });
  const ground = h('canvas', 'land__whose'), line = document.createElementNS(NS, 'path'), teeth = document.createElementNS(NS, 'path'); sheet.insertBefore(ground, svg);
  for (const [e, cls] of [[line, 'land__line'], [teeth, 'land__line is-ours']] as const) { e.setAttribute('class', cls); e.setAttribute('vector-effect', 'non-scaling-stroke'); svg.appendChild(e); }
  let grid: Grid | null = null, owner: Int16Array | null = null;
  const drawGround = (): void => {
    const f = state.front, g = ground.getContext('2d'); if (!f || !g || !grid || !owner) return;
    const side = FRONT_PLAN.nodes.map((d): Side => { const n = f.nodes.get(d.id); return !n || !known(landOf(d.id)) ? 0 : isOurs(n) ? 1 : 2; }), at = (i: number): Side => (owner![i]! < 0 ? 0 : side[owner![i]!]!), img = g.createImageData(grid.n, grid.n);
    for (let i = 0; i < owner.length; i++) { const s = at(i); if (s) img.data.set(s === 1 ? [24, 128, 116, 74] : [150, 38, 22, 62], i * 4); }
    g.putImageData(img, 0, 0);
    const d = frontRuns((id) => (known(landOf(id)) ? f.nodes.get(id) : { phase: 'enemy' })).map((l) => `M${l.map(([x, z]) => `${Math.round(x)} ${Math.round(z)}`).join('L')}`).join(''); line.setAttribute('d', d); teeth.setAttribute('d', d);
  };
  const whole = (land?: LandId): { x: number; z: number; k: number } => { const there = land ? [land] : FRONT_PLAN.lands.map((l) => l.id).filter(known), b = boxOf(there); return { x: b.x, z: b.z, k: Math.min(view.w / (b.w + 260), view.h / (b.h + 260)) }; };
  let seen: unknown = null, far = AFAR;
  return {
    whole, afar: (k) => k < far,
    chart(n) {
      grid = { n, lo: B.minX, step: (B.maxX - B.minX) / (n - 1) }; ground.width = ground.height = n;
      owner = groundsOf(grid); drawGround();
    },
    refresh() {
      const f = state.front;
      if (!f) return;
      outposts.refresh();
      for (const m of marks) {
        const n = f.nodes.get(m.d.id); if (!n) continue;
        const ours = isOurs(n), word = n.fight ? (n.keeping ? 'under attack' : n.fight.planted ? 'banner under attack' : 'no banner yet') : n.phase === 'staging' ? (n.load?.convoy == null ? 'wagons loading' : 'wagons on the road') : n.phase === 'enemy' && n.cap === 'out' ? 'captain has appeared' : n.phase === 'enemy' && n.street?.won ? `${n.street.won} of 3 streets taken` : '', key = `${ours}${n.phase}${word}`;
        if (key === m.key) continue;
        m.key = key; m.art.className = `land__art ${icon(m.d.id, ours, n.phase === 'staging', !!n.fight)}`; m.sub.textContent = word;
        m.el.classList.toggle('is-ours', ours || n.phase === 'staging'); m.el.classList.toggle('is-hot', !!n.fight);
      }
      if (seen === f.nodes) return;
      seen = f.nodes; drawGround(); far = FRONT_PLAN.lands.filter((l) => known(l.id)).length > 1 ? Math.max(AFAR, whole().k * 1.1) : AFAR;
      for (const q of lands) { const s = f.lands.find((o) => o.id === q.l.id), n = q.l.nodes.filter((d) => { const o = f.nodes.get(d.id); return o && isOurs(o); }).length, key = `${s?.mode}${n}`; if (key === q.key) continue; q.key = key; q.sub.textContent = !s || s.mode === 'far' ? 'Unexplored' : s.mode === 'rest' ? 'Ours, at peace' : `${n} of ${q.l.nodes.length} places ours`; q.el.className = `land__mark land__whole is-${n === q.l.nodes.length ? 'rest' : s?.mode ?? 'far'}`; }
      for (const r of roads) { const a = f.nodes.get(r.w.a), b = f.nodes.get(r.w.b), n = (a && isOurs(a) ? 1 : 0) + (b && isOurs(b) ? 1 : 0), cls = `land__way ${n === 2 ? 'is-ours' : n === 1 ? 'is-front' : 'is-theirs'}`; if (cls !== r.cls) r.e.setAttribute('class', r.cls = cls); }
    },
    place(toX, toY, k, inside) {
      const f = state.front, now = performance.now(), afar = k < far;
      for (const q of lands) { const x = toX(q.x), y = toY(q.z); q.el.hidden = !f || !inside(x, y) || !(afar || !known(q.l.id)); q.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`; }
      for (const m of marks) { const x = toX(m.d.x), y = toY(m.d.z); m.el.hidden = !f || !inside(x, y) || !known(landOf(m.d.id)); m.el.classList.toggle('is-small', afar); m.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; }
      outposts.place(toX, toY, !f || afar, inside);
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
/** A country that is called like its main place is named by that. */
export const namedByNode = (name: string): boolean => FRONT_PLAN.nodes.some((n) => n.name === name);
/** Everything on the map that has a name of its own. */
const NAMED: readonly { readonly x: number; readonly z: number }[] = [...FRONT_PLAN.nodes, ...HALLS.map((o) => o.at)];
/** Where the name of a country is written: in the middle of it, or as little above or below as it takes to leave the names of nodes and halls readable. */
export function clearOfNodes(id: RegionId, x: number, z: number): number {
  const free = (at: number): boolean => regionAt(x, at) === id && NAMED.every((n) => Math.abs(n.x - x) > NAME_X || Math.abs(n.z - at) > NAME_Z);
  for (let by = 0; by <= 420; by += 30) for (const at of [z - by, z + by]) if (free(at)) return at;
  return z;
}

const MODE_WORDS = { far: 'Unexplored', war: 'At war', rest: 'Ours, at peace' } as const;
/** Beside the map: the land one looks at, how awake they are there and how each place stands; who is on the road in it; then the other lands, a line each. */
export function drawFront(ui: Ui, into: HTMLElement, at: LandId, look: (x: number, z: number) => void, goTo: (land: LandId) => void, /** What else belongs to this land, after its places. */ also?: () => void): void {
  const f = ui.g.state.front, now = performance.now(), l = FRONT_PLAN.lands.find((o) => o.id === at), s = f?.lands.find((o) => o.id === at);
  if (!f || !l || !s) return;
  const row = (cls: string, art: string, head: string, sub: string, go: () => void, /** Theirs, and so strong. */ power?: number): void => { const b = h('button', `mp__row land__row ${cls}`, into, { type: 'button' }); keepFocusOut(b); div(`mp__icon ${art}`, b); const t = div('', b); div('mp__name', t, head); if (power !== undefined) powerTag(t, power, powerOf(ui.g.state.me?.level ?? 12)); div('mp__sub', t, sub); b.addEventListener('click', go); };
  if (s.mode === 'far') div('war__word', into, 'This region is unexplored. Take the region before it first.');
  else if (s.won) div('war__word', into, s.mode === 'rest' ? 'This region is ours, and there are no Vhar next to it.' : 'This region is ours. The front is at its border.');
  else {
    const fill = div('war__fill', div('war__held', into)); fill.style.width = `${s.alert}%`;
    div('war__word', into, `Alert: ${['low', 'medium', 'high', 'maximum'][tierOf(s.alert)]!}. The Vhar are sending: ${TIER_WORDS[tierOf(s.alert)]!.toLowerCase()}.`);
  }
  const parties = f.convoys.filter((c) => (c.ours || c.hostile) && (landOf(c.from) === at || landOf(c.via.at(-1)!) === at)).sort((a, b) => Number(a.kind === 'supply') - Number(b.kind === 'supply'));
  if (parties.length) h('h3', 'mp__h', into, { text: 'On the road' });
  for (const c of parties) { const p = convoyAt(f, c, now); row(`war__row ${c.ours ? 'is-free' : 'war__march'}`, iconClass('mk', c.ours ? 'wagon' : 'march'), convoyName(c), convoyLine(f, c, now), () => { look(p.x, p.z); }); }
  if (s.mode !== 'far') {
    h('h3', 'mp__h', into, { text: 'Places' });
    for (const d of l.nodes) { const n = f.nodes.get(d.id); if (n) row(`war__row ${isOurs(n) ? 'is-free' : ''}`, icon(d.id, isOurs(n), n.phase === 'staging', !!n.fight), d.name, standing(f, n, now), () => { look(d.x, d.z); }, isOurs(n) || d.ring === 0 ? undefined : powerOf(levelOf(FRONT_PLAN, d.id, n.tier))); }
  }
  also?.();
  const more = FRONT_PLAN.lands.filter((o) => o !== l);
  if (more.length) h('h3', 'mp__h', into, { text: 'Other regions' });
  for (const o of more) { const q = f.lands.find((e) => e.id === o.id); if (!q) continue; const ours = o.nodes.filter((d) => { const n = f.nodes.get(d.id); return n && isOurs(n); }).length; row(`war__row ${q.mode === 'rest' ? 'is-free' : ''}`, iconClass('mk', q.mode === 'rest' ? 'free_fort' : q.mode === 'war' ? 'march' : 'host_stronghold'), o.name, q.mode === 'war' ? `At war. ${ours} of ${o.nodes.length} places ours` : MODE_WORDS[q.mode], () => { goTo(o.id); }); }
}
/** Whose it is, and what is left to do there; what the first says already the second need not say again. */
const standing = (f: FrontView, n: NodeNow, now: number): string => `${PHASE_WORDS[n.keeping ? 'contested' : n.phase]}. ${boardOf(f, n, now).line.replace(/^(At the front|At peace)\. /, '')}`;
/** The land one looks at: the one whose places are nearest. */
export function landNear(x: number, z: number): LandDef { return landAt(FRONT_PLAN, FRONT_PLAN.nodes.reduce((a, b) => (Math.hypot(b.x - x, b.z - z) < Math.hypot(a.x - x, a.z - z) ? b : a)).id); }
/** One node, under the pointer. */
export function drawNode(ui: Ui, id: NodeId, title: HTMLElement, band: HTMLElement, blurb: HTMLElement, list: HTMLElement): void {
  const f = ui.g.state.front, n = f?.nodes.get(id), d = nodeOf(FRONT_PLAN, id);
  title.textContent = nodeName(id); band.className = 'land__band'; blurb.textContent = d.blurb; list.replaceChildren();
  if (!f || !n) return;
  band.textContent = `${PHASE_WORDS[n.keeping ? 'contested' : n.phase]}. Produces ${d.good}`;
  if (!isOurs(n) && d.ring > 0) powerTag(list, powerOf(levelOf(FRONT_PLAN, id, n.tier)), powerOf(ui.g.state.me?.level ?? 12));
  div('mp__blurb', list, `${boardOf(f, n, performance.now()).line.replace(/^(At the front|At peace)\. /, '')}.`);
  // Whoever has all the ground round it has shut it in.
  if (n.phase === 'enemy') { const cut = posts.shut(id), share = Math.round(posts.share(id) * 100); if (cut) div('mp__blurb', list, 'No soldiers and no wagons get in while the ring around it holds.'); else if (share > 0) div('mp__blurb', list, `We hold ${share}% of the ground around it.`); }
  // Ours for a short time: what lies beyond is not joined before they have dug in.
  if (n.rests) div('mp__blurb', list, `Our soldiers are digging in around it. They move on to the land beyond in about ${hoursOf(n.rests)}.`);
  // Why there are so many of them, or why they get up again.
  const help = n.phase === 'enemy' ? helpFor(ui.g.state.halls.list, id) : null; if (help) div('mp__blurb', list, `${help}.`);
  const goods = Object.entries(n.goods); if (goods.length) div('mp__blurb', list, `In store: ${goods.map(([g, v]) => `${v} ${g}`).join(', ')}.`);
}
