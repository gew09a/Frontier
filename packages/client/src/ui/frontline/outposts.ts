import { FRONT_PLAN, landOf, nodeOf, picketName, siegeSpot, type LandId } from '@frontier/shared/frontline';
import { div } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import type { Ui } from '../ui.ts';
import { picketBoard } from './words.ts';

/** On the map: the pickets along the roads, whose they are, and our siege camps before the places of theirs. */
export interface Outposts { refresh(): void; place(toX: (x: number) => number, toY: (z: number) => number, hide: boolean, inside: (x: number, y: number) => boolean): void }
const upper = (s: string): string => s[0]!.toUpperCase() + s.slice(1);
export function createOutposts(ui: Ui, pins: HTMLElement, known: (id: LandId) => boolean): Outposts {
  const { state } = ui.g, posts = FRONT_PLAN.pickets.map((d) => ({ d, el: div('land__mark land__post', pins), key: '' })), camps = new Map<string, { el: HTMLElement; x: number; z: number }>();
  return {
    refresh() {
      const f = state.front; if (!f) return;
      for (const q of posts) {
        const p = f.pickets.get(q.d.id), key = p ? `${p.by}${p.men}${p.hold ?? ''}` : ''; if (key === q.key || !p) continue;
        q.key = key; q.el.className = `land__mark land__post is-${p.by}${p.hold !== undefined ? ' is-hot' : ''} ${iconClass('mk', p.by === 'ours' ? 'free_watch' : 'host_watch')}`; q.el.title = `${upper(picketName(FRONT_PLAN, q.d.id))}. ${picketBoard(p).line}`;
      }
      for (const n of f.nodes.values()) {
        const had = camps.get(n.id), at = n.siege && n.phase === 'enemy' ? siegeSpot(FRONT_PLAN, n.id, n.siege.from) : null;
        if (!at) { had?.el.remove(); camps.delete(n.id); continue; }
        const c = had ?? { el: div('land__mark land__post', pins), x: 0, z: 0 }; c.x = at.x; c.z = at.z; camps.set(n.id, c);
        c.el.className = `land__mark land__post is-ours is-camp ${iconClass('mk', n.siege!.built >= 1 ? 'free_camp' : 'grow')}`; c.el.title = `Siege camp before ${nodeOf(FRONT_PLAN, n.id).name}`;
      }
    },
    place(toX, toY, hide, inside) {
      const put = (el: HTMLElement, wx: number, wz: number, off: boolean): void => { const x = toX(wx), y = toY(wz); el.hidden = off || !inside(x, y); if (!el.hidden) el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; };
      for (const q of posts) put(q.el, q.d.x, q.d.z, hide || !q.key || q.key.startsWith('line') || !known(landOf(q.d.near)));
      for (const c of camps.values()) put(c.el, c.x, c.z, hide);
    },
  };
}
