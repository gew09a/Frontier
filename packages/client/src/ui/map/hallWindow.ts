import { DUNGEONS, groundOf, meantFor } from '@frontier/shared';
import { div, placeOf } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import type { Part, Ui } from '../ui.ts';
import { hallSheet } from './hallPaper.ts';
import { createPartyMarks } from './marks.ts';
import { createMates } from './mates.ts';

/** M in a dungeon: the plan, with a veil over every room nobody of us has been in. */
export function createHallMap(ui: Ui, mount: HTMLElement): Part {
  const { state } = ui.g;
  let stale = true;
  const win = ui.windows.create({ id: 'halls', title: 'Map', modal: true, group: 'all', onOpen: () => { stale = true; } });
  mount.appendChild(win.el);
  const sheet = div('hallmap', win.body), svgAt = div('hallmap__pins', sheet), pins = div('hallmap__pins', sheet), matesAt = div('hallmap__pins', sheet);
  const mine = div('map__me', sheet), arrow = div(`map__arrow ${iconClass('mk', 'arrow')}`, mine), place = placeOf(mine);
  const mates = createMates(state, matesAt, div('', sheet));
  const pointed = createPartyMarks(ui, sheet, div('hallmap__pins', sheet), () => ({ w: sheet.clientWidth, h: sheet.clientHeight }), (x, z) => { const p = hallSheet(state.dungeon!.id).to(x, z); return { x: p.x * k, y: p.y * k }; });
  const side = div('hallmap__side', win.body);
  for (const [tone, text] of [['#e6d6ab', 'One floor up'], ['#cdbd93', 'Ground floor'], ['#9fa79b', 'Below']] as const) { const s = document.createElement('span'), i = document.createElement('i'); i.style.background = tone; s.append(i, text); side.append(s); }

  /** Rooms I have been in, per copy: another one begins unknown. */
  let copy = '', seen = new Set<string>(), k = 1, turn = NaN, next = 0;
  ui.on('local:dungeon', () => { stale = true; });
  const draw = (): void => {
    const d = state.dungeon!, def = DUNGEONS[d.id], s = hallSheet(d.id);
    win.setTitle(`${def.name}. ${meantFor(d.id)}`);
    k = Math.min(1.35, (ui.h - 150) / s.h, (ui.w - 80) / s.w);
    sheet.style.width = `${s.w * k}px`; sheet.style.height = `${s.h * k}px`; sheet.style.backgroundImage = s.image;
    svgAt.innerHTML = `<svg class="hallmap__veil" viewBox="0 0 ${s.w} ${s.h}">${def.rooms.filter((r) => !seen.has(r.id)).map((r) => `<path d="${s.outline(r.id)}"/>`).join('')}</svg>`;
    pins.replaceChildren();
    const pin = (x: number, z: number, cls: string): HTMLElement => { const e = div(cls, pins), p = s.to(x, z); e.style.left = `${p.x * k}px`; e.style.top = `${p.y * k}px`; return e; };
    const low = Math.min(...def.rooms.map((r) => r.storey));
    for (const r of def.rooms) {
      if (!seen.has(r.id) || /stair|door|screen/.test(r.id)) continue;
      const m = s.middle(r.id), e = div(`hallmap__room ${r.storey === low ? 'is-low' : r.storey > low + 1 ? 'is-high' : ''}`, pins, r.name.replace(/^The /, ''));
      const boss = def.bosses.find((b) => b.room === r.id), skull = boss ? s.to(boss.x, boss.z + 3) : null;
      // A name and a skull in the same place are neither.
      const up = skull && Math.abs(skull.y - m.y) * k < 26 && Math.abs(skull.x - m.x) * k < 60 ? skull.y * k - 24 : m.y * k;
      e.style.left = `${m.x * k}px`; e.style.top = `${up}px`;
    }
    for (const b of def.bosses) if (seen.has(b.room)) pin(b.x, b.z + 3, `hallmap__pin is-boss ${d.bosses[b.id] === 'down' ? 'is-down' : ''}`);
    const start = def.checkpoints[0]!, camp = def.checkpoints.find((c) => c.id === d.checkpoint)!;
    pin(start.x, start.z + 2, 'hallmap__pin is-door');
    if (camp !== start) pin(camp.x, camp.z, 'hallmap__pin is-camp');
  };

  return {
    update(_dt, now) {
      const d = state.dungeon, me = state.me;
      if (d && now >= next) {
        next = now + 250;
        const key = `${d.id}@${Math.round(d.startedAt)}`;
        if (key !== copy) { copy = key; seen = new Set(); stale = true; }
        // What any of us has walked through is known to all of us.
        const g = groundOf(d.id);
        for (const m of [...(me ? [me] : []), ...(state.party?.members.filter((x) => x.here && !x.isMe && x.id !== null) ?? [])]) { const r = g.roomAt(m.x, m.z); if (r && !seen.has(r.id)) { seen.add(r.id); stale = true; } }
      }
      if (!win.open) return;
      if (!d || !me) { ui.windows.toggle('halls', false); return; }
      if (stale) { stale = false; draw(); }
      const s = hallSheet(d.id), at = s.to(me.x, me.z);
      place(at.x * k, at.y * k);
      const deg = Math.round(((Math.PI - me.yaw) * 60) / Math.PI) * 3;
      if (deg !== turn) { turn = deg; arrow.style.rotate = `${deg}deg`; }
      mates.update(d.id, (x, z) => { const p = s.to(x, z); return { x: p.x * k, y: p.y * k }; });
      pointed.update(d.id, now);
    },
  };
}
