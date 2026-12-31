import { FRONT_PLAN, nodeOf, picketName, siegeSpot, troubleBoard, type NodeDef, type OutpostDef, type WireConvoy, type WireHall, type WirePicket, type WireTrouble } from '@frontier/shared/frontline';
import { outposts, type BandNow } from '../../game/outpostGround.ts';
import { animate, div, flagOf, shownOf, textOf } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import type { Announcer } from '../parts/announce.ts';
import { SIGN_PX } from '../parts/sign.ts';
import type { TopStack } from '../parts/topStack.ts';
import type { Part, Ui } from '../ui.ts';
import { boardNow, hallFace, hallHere } from './halls.ts';
import { bandFace, bandNear, isBusy, postFace } from './post.ts';
import { faceOf, troubleHere } from './trouble.ts';
import { boardOf, convoyAt, convoyLine, convoyName, isOurs, nodeName, picketBoard } from './words.ts';

const cap = (s: string): string => s[0]!.toUpperCase() + s.slice(1);
const FULL_MS = 7000, LOOK_MS = 300, NEAR_M = 105, ROAD_M = 34, CAMP_M = 34, POST_M = 48;
/** The board over a node one stands in, or a wagon one walks beside: whose it is, what is left to do, and how long it will take. */
export function createFrontSign(ui: Ui, parent: HTMLElement, stack: TopStack, announcer: Announcer): Part & { readonly shown: boolean } {
  const { state } = ui.g, el = div('sign sign--area sign--war sign--front', parent);
  el.hidden = true;
  const shown = shownOf(el), full = flagOf(el, 'is-full'), free = flagOf(el, 'is-free');
  div('sign__chain', el); div('sign__chain sign__chain--r', el);
  const board = div('sign__board', el), art = div('sign__art ic', board), text = div('sign__text', board), name = textOf(div('sign__name', div('sign__head', text))), line = textOf(div('sign__line', text)), bar = div('war__held', text), fill = div('war__fill', bar);
  let at: NodeDef | null = null, cart: WireConvoy | null = null, ill: WireTrouble | null = null, hall: WireHall | null = null, post: WirePicket | null = null, camp: OutpostDef | null = null, band: BandNow | null = null, key = '', until = 0, next = 0, on = false;
  const look = (now: number): void => {
    const me = state.me, f = state.front;
    at = null; cart = null; ill = null; hall = null; post = null; camp = null; band = null;
    if (!me || !f || state.zone !== 'continent') return;
    // Whoever walks beside a wagon wants to know of the wagon, until it is there.
    let best = ROAD_M;
    for (const c of f.convoys) { const p = convoyAt(f, c, now), d = Math.hypot(p.x - me.x, p.z - me.z); if (d < best) { best = d; cart = c; } }
    for (const n of FRONT_PLAN.nodes) if (Math.hypot(n.x - me.x, n.z - me.z) < Math.max(NEAR_M, n.r) + (key.startsWith(n.id) ? 8 : 0) || n.camps.some((c) => Math.hypot(c.x - me.x, c.z - me.z) < c.r + 32)) at = n;
    // Our siege camp speaks for the place it is meant for.
    if (!at) for (const n of f.nodes.values()) { const c = n.siege ? siegeSpot(FRONT_PLAN, n.id, n.siege.from) : null; if (c && Math.hypot(c.x - me.x, c.z - me.z) < CAMP_M) at = nodeOf(FRONT_PLAN, n.id); }
    // In a place it is the place that matters, unless somebody is at the wagon.
    if (at && !(cart as WireConvoy | null)?.beset) cart = null; else if (cart) at = null;
    if (!at && !(cart as WireConvoy | null)?.beset) for (const p of FRONT_PLAN.pickets) if (Math.hypot(p.x - me.x, p.z - me.z) < p.r + 34) { const w = f.pickets.get(p.id); if (w && w.by !== 'line') { post = w; cart = null; } }
    // An outpost of the front, and whoever is on the way to one: what is a fight itself, or ours to hold, comes first.
    if (!(cart as WireConvoy | null)?.beset) { const d = outposts.near(me.x, me.z, POST_M + (key.startsWith('camp:') ? 8 : 0)); if (d && !(at && Math.hypot(at.x - me.x, at.z - me.z) < at.r)) { camp = d; at = null; cart = null; } else if (!at && !cart) band = bandNear(me.x, me.z, ROAD_M, now); }
    // Trouble behind the lines goes before everything that is not a fight itself.
    const near = troubleHere(state.trouble, me.x, me.z); if (near && !cart?.beset && !(at && f.nodes.get(at.id)?.fight)) { if (!camp || !isBusy(outposts.now(camp.id))) { ill = near; at = null; cart = null; post = null; camp = null; band = null; } }
    // A door stands far enough from everything else that one looks at it alone.
    const door = hallHere(state.halls, me.x, me.z); if (door && !ill && !cart && !at && !post && !camp && !band) hall = door;
  };
  return {
    get shown() { return on; },
    update(_dt, now) {
      if (now >= next) { next = now + LOOK_MS; look(now); }
      const f = state.front, n = at && f?.nodes.get(at.id);
      if (!f || (!n && !cart && !ill && !hall && !post && !camp && !band)) { if (on) { on = false; key = ''; shown(false); stack.set('sign', SIGN_PX.none); } return; }
      const face = camp ? postFace(outposts.now(camp.id), now) : band ? bandFace(band, now) : null, said = ill ? troubleBoard(ill) : hall ? boardNow(state.halls, hall, now) : null, b = face ? face.board : said ? { line: said.line, bar: (said.bar ?? 0) > 0 ? said.bar : null, hot: true } : post ? picketBoard(post) : n ? boardOf(f, n, now) : { line: convoyLine(f, cart!, now), bar: cart!.beset ? 1 - (cart!.hurt ?? 0) : null, hot: cart!.beset === true }, k = face ? face.key : post ? `p${post.id}${post.by}${post.hold !== undefined}` : hall ? `h${hall.id}.${hall.done}.${hall.broken ?? ''}` : ill ? `t${ill.id}.${ill.stage}.${ill.left}.${ill.keeper ?? ''}` : n ? `${n.id}${n.phase}${n.cap}${n.camps.join()}${n.fight?.wave ?? ''}${n.keeping ?? ''}${n.inside ?? ''}${n.street?.won ?? ''}${n.street?.push?.out ?? ''}` : `c${cart!.id}${cart!.beset ?? ''}`, mine = face ? face.ours : post ? post.by === 'ours' : ill ? false : hall ? hall.broken === true : n ? isOurs(n) || n.phase === 'staging' : cart!.ours;
      if (k !== key) {
        if (!on && !ui.calm) animate(el, [{ translate: '0 -70px', opacity: 0 }, { translate: '0 5px', opacity: 1, offset: 0.7 }, { translate: '0 0' }], 320);
        key = k; on = true; until = Math.max(now, announcer.titleUntil) + FULL_MS;
        art.className = `sign__art ${face ? iconClass('mk', face.art) : post ? iconClass('mk', mine ? 'free_fort' : 'march') : ill ? faceOf(ill) : hall ? hallFace(hall) : n ? iconClass('mk', mine ? 'free_fort' : at!.ring === 4 ? 'host_stronghold' : 'host_fort') : iconClass('mk', cart!.ours ? 'wagon' : 'march')}`;
        name(face ? face.name : post ? cap(picketName(FRONT_PLAN, post.id).replace(/^the /, '')) : said ? said.name : n ? nodeName(n.id) : convoyName(cart!)); free(mine);
        shown(true);
      }
      line(b.line);
      bar.hidden = b.bar === null; if (b.bar !== null) fill.style.width = `${Math.round(b.bar * 100)}%`;
      const open = now < until || b.hot || cart !== null || band !== null || n?.phase === 'staging';
      full(open);
      stack.set('sign', open ? SIGN_PX.full : SIGN_PX.mini);
    },
  };
}
