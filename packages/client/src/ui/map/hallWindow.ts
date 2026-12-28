import { DUNGEONS, groundOf, isWide, meantFor, onSheet } from '@frontier/shared';
import { div, placeOf } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import type { Part, Ui } from '../ui.ts';
import { hallSheet, type HallSheet } from './hallPaper.ts';
import { hallPages, pageWith } from './widePaper.ts';
import { createPartyMarks } from './marks.ts';
import { createMates } from './mates.ts';

/** M in a dungeon: the plan, with a veil over every room nobody of us has been in. */
export function createHallMap(ui: Ui, mount: HTMLElement): Part {
  const { state } = ui.g;
  let stale = true;
  const win = ui.windows.create({ id: 'halls', title: 'Map', modal: true, group: 'all', onOpen: () => { stale = true; turned = false; } });
  mount.appendChild(win.el);
  const sheet = div('hallmap', win.body), svgAt = div('hallmap__pins', sheet), pins = div('hallmap__pins', sheet), matesAt = div('hallmap__pins', sheet);
  const mine = div('map__me', sheet), arrow = div(`map__arrow ${iconClass('mk', 'arrow')}`, mine), place = placeOf(mine);
  const mates = createMates(state, matesAt, div('', sheet));
  const pointed = createPartyMarks(ui, sheet, div('hallmap__pins', sheet), () => ({ w: sheet.clientWidth, h: sheet.clientHeight }), (x, z) => { const p = plan().to(x, z); return { x: p.x * k, y: p.y * k }; });
  const side = div('hallmap__side', win.body), leaves = div('hallmap__leaves', win.body), storeys = document.createElement('span'); storeys.className = 'hallmap__storeys'; side.append(storeys);
  /** The page that lies open: mine, until I turn to another. */
  let leaf = '', turned = false;
  const plan = (): HallSheet => { const { id } = state.dungeon!; return hallSheet(id, [...hallPages(id).find((p) => p.id === leaf)?.rooms ?? []][0]); };
  for (const [tone, text] of [['#e6d6ab', 'One floor up'], ['#cdbd93', 'Ground floor'], ['#9fa79b', 'Below']] as const) { const s = document.createElement('span'), i = document.createElement('i'); i.style.background = tone; s.append(i, text); storeys.append(s); }

  /** Rooms I have been in, per copy: another one begins unknown. */
  let copy = '', seen = new Set<string>(), k = 1, turn = NaN, next = 0;
  ui.on('local:dungeon', () => { stale = true; });
  const draw = (): void => {
    const d = state.dungeon!, def = DUNGEONS[d.id], wide = isWide(def), all = hallPages(d.id), s = plan(), page = all.find((p) => p.id === leaf) ?? all[0]!;
    storeys.hidden = wide; leaves.hidden = all.length < 2;
    leaves.replaceChildren(...(all.length < 2 ? [] : all.map((p) => { const b = document.createElement('button'); b.type = 'button'; b.className = `hallmap__leaf${p === page ? ' is-on' : ''}`; b.textContent = p.name; b.addEventListener('click', () => { leaf = p.id; turned = true; stale = true; }); return b; })));
    win.setTitle(`${def.name}. ${meantFor(d.id)}`);
    k = Math.min(1.35, (ui.h - 150) / s.h, (ui.w - 80) / s.w);
    sheet.style.width = `${s.w * k}px`; sheet.style.height = `${s.h * k}px`; sheet.style.backgroundImage = s.image;
    svgAt.innerHTML = `<svg class="hallmap__veil" viewBox="0 0 ${s.w} ${s.h}">${s.veil?.(seen) ?? def.rooms.filter((r) => !seen.has(r.id)).map((r) => `<path d="${s.outline(r.id)}"/>`).join('')}</svg>`;
    pins.replaceChildren();
    const pin = (x: number, z: number, cls: string): HTMLElement => { const e = div(cls, pins), p = s.to(x, z); e.style.left = `${p.x * k}px`; e.style.top = `${p.y * k}px`; return e; };
    const low = Math.min(...def.rooms.map((r) => r.storey));
    // The large ones first: where there is no room for a name there is none.
    const put: { x: number; y: number; name: string }[] = [], names = wide ? def.rooms.filter((r) => page.rooms.has(r.id)).sort((a, b) => s.size!(b.id) - s.size!(a.id)) : def.rooms;
    for (const r of names) {
      if (!seen.has(r.id) || /stair|door|screen/.test(r.id)) continue;
      const m = s.middle(r.id); if (wide) { if (put.some((q) => q.name === r.name || (Math.abs(q.x - m.x) * k < 92 && Math.abs(q.y - m.y) * k < 30))) continue; put.push({ ...m, name: r.name }); }
      const e = div(`hallmap__room ${wide ? '' : r.storey === low ? 'is-low' : r.storey > low + 1 ? 'is-high' : ''}`, pins, r.name.replace(/^The /, ''));
      const boss = def.bosses.find((b) => b.room === r.id), skull = boss ? s.to(boss.x, boss.z + 3) : null;
      // A name and a skull in the same place are neither.
      const up = skull && Math.abs(skull.y - m.y) * k < 26 && Math.abs(skull.x - m.x) * k < 60 ? skull.y * k - 24 : m.y * k;
      e.style.left = `${m.x * k}px`; e.style.top = `${up}px`;
    }
    for (const b of def.bosses) if (seen.has(b.room) && page.rooms.has(b.room)) pin(b.x, b.z + 3, `hallmap__pin is-boss ${d.bosses[b.id] === 'down' ? 'is-down' : ''}`);
    const start = def.checkpoints[0]!, camp = def.checkpoints.find((c) => c.id === d.checkpoint)!;
    const lies = (c: { x: number; z: number; tier?: string }): boolean => { const t = groundOf(d.id).tiers.find((q) => (q.sheet === 0 ? undefined : q.id) === c.tier), r = t?.at(c.x, c.z)?.room.id; return !wide || r === undefined || page.rooms.has(r); };
    if (lies(start)) pin(start.x, start.z + 2, 'hallmap__pin is-door');
    if (camp !== start && lies(camp)) pin(camp.x, camp.z, 'hallmap__pin is-camp');
  };

  return {
    update(_dt, now) {
      const d = state.dungeon, me = state.me;
      if (d && now >= next) {
        next = now + 250;
        const key = `${d.id}@${Math.round(d.startedAt)}`;
        if (key !== copy) { copy = key; seen = new Set(); stale = true; leaf = ''; turned = false; }
        // What any of us has walked through is known to all of us.
        const g = groundOf(d.id);
        for (const m of [...(me ? [me] : []), ...(state.party?.members.filter((x) => x.here && !x.isMe && x.id !== null) ?? [])]) { const e = m === me ? me : state.entities.get(m.id!), r = g.roomAt(onSheet(m.x, e?.sheet ?? 0), m.z); if (m === me && r && !turned) { const p = pageWith(d.id, r.id).id; if (p !== leaf) { leaf = p; stale = true; } } if (r && !seen.has(r.id)) { seen.add(r.id); stale = true; } }
      }
      if (!win.open) return;
      if (!d || !me) { ui.windows.toggle('halls', false); return; }
      if (stale) { stale = false; draw(); }
      const s = plan(), at = s.to(me.x, me.z);
      // On another page than the one I am on there is no arrow.
      place(at.x * k, at.y * k); arrow.style.visibility = at.x < 0 || at.y < 0 || at.x > s.w || at.y > s.h ? 'hidden' : '';
      const deg = Math.round(((Math.PI - me.yaw) * 60) / Math.PI) * 3;
      if (deg !== turn) { turn = deg; arrow.style.rotate = `${deg}deg`; }
      mates.update(d.id, (x, z) => { const p = s.to(x, z); return p.x < 0 || p.y < 0 || p.x > s.w || p.y > s.h ? { x: -1e4, y: -1e4 } : { x: p.x * k, y: p.y * k }; });
      pointed.update(d.id, now);
    },
  };
}
