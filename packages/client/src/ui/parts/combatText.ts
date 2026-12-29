import type { School } from '@frontier/shared';
import { MARK_TALENTS } from '@frontier/shared/frontline';
import type { ClientEntity } from '../../contracts.ts';
import { div } from '../dom.ts';
import { FCT_LIFE, fctPose, LaneBook, MERGE_MS, nullWord, QUITS, type FctPose, type FctStyle, type Side } from '../logic/fct.ts';
import { amount } from '../logic/format.ts';
import type { Part, Ui } from '../ui.ts';

const POOL = 56;
/** With a thin space, or the outline glues the sign to the first digit. */
const MINUS = '\u2212\u2009';

interface Floater {
  el: HTMLElement;
  text: Text;
  live: boolean;
  owner: number;
  /** Last known anchor: numbers finish their flight even if the owner is gone. */
  x: number; y: number; z: number;
  style: FctStyle;
  side: Side; lane: number; span: 1 | 2;
  born: number;
  key: string; total: number; merged: number;
  cls: string;
  lx: number; ly: number; ls: number; la: number;
}

export function createCombatText(ui: Ui): Part {
  const { state } = ui.g;
  const layer = div('fcts', ui.layers.world);
  const pool: Floater[] = Array.from({ length: POOL }, () => {
    const el = div('fct', layer);
    el.hidden = true;
    const text = document.createTextNode('');
    div('fct__t', el).appendChild(text);
    return { el, text, live: false, owner: -1, x: 0, y: 0, z: 0, style: 'direct', side: 1, lane: 0, span: 1, born: 0, key: '', total: 0, merged: 0, cls: '', lx: NaN, ly: NaN, ls: NaN, la: NaN };
  });
  let cursor = 0;
  /** One lane book per owner and side. */
  const books = new Map<number, [LaneBook, LaneBook]>();
  const at = { x: 0, y: 0, depth: 0 };
  const pose: FctPose = { x: 0, y: 0, scale: 1, alpha: 1 };

  const anchor = (f: Floater, e: ClientEntity | undefined) => {
    if (!e) return;
    f.x = e.x; f.z = e.z;
    f.y = e.y + (e.view?.height ?? 1.8) * (e.state === 'dead' ? 0.35 : 0.62);
  };

  const spawn = (owner: number, text: string, style: FctStyle, side: Side, school: School | '', key = '', value = 0) => {
    const e = state.entities.get(owner);
    if (!e) return;
    const now = performance.now();
    let f = pool[cursor]!;
    for (let i = 0; i < POOL && f.live; i++) { cursor = (cursor + 1) % POOL; f = pool[cursor]!; }
    cursor = (cursor + 1) % POOL;
    let pair = books.get(owner);
    if (!pair) books.set(owner, (pair = [new LaneBook(), new LaneBook()]));
    f.live = true; f.owner = owner; f.style = style; f.side = side; f.born = now; f.key = key; f.total = value; f.merged = now;
    f.span = style === 'crit' || style === 'healcrit' || style === 'hurtcrit' ? 2 : 1;
    f.lane = pair[side === 1 ? 0 : 1].take(now, now + FCT_LIFE[style] * 0.8, f.span);
    f.text.data = text;
    const cls = `fct fct--${style}${school ? ` s-${school}` : ''}${side === -1 ? ' is-left' : ''}`;
    if (cls !== f.cls) { f.cls = cls; f.el.className = cls; }
    f.el.style.zIndex = f.span === 2 || style === 'wordbig' ? '2' : '';
    f.el.hidden = false;
    f.lx = f.ls = f.la = NaN;
    anchor(f, e);
  };

  /** Adds to a young number with the same key instead of starting another. */
  const merge = (key: string, value: number, prefix: string): boolean => {
    const now = performance.now();
    for (const f of pool) {
      if (!f.live || f.key !== key || now - f.merged > MERGE_MS) continue;
      f.total += value;
      f.merged = now;
      f.text.data = prefix + amount(f.total);
      // Back to the start of its readable phase, without the hop.
      f.born = Math.max(f.born, now - 220);
      return true;
    }
    return false;
  };

  /** Whom I struck last, or who struck me. */
  let fought = -1;
  ui.on('dmg', (ev) => {
    const me = state.me?.id;
    // What the hound does is mine as well, only quieter.
    const hound = state.entities.get(ev.src)?.meta.owner === me && me !== undefined, mine = ev.src === me || hound, onMe = ev.dst === me;
    if (!mine && !onMe) return;
    fought = mine ? ev.dst : ev.src;
    if (ev.how === 'dodge') { spawn(ev.dst, onMe ? 'Dodged' : 'Missed', 'word', onMe ? -1 : 1, '', `dodge:${ev.dst}`); return; }
    if (ev.absorbed && ev.amt <= 0) {
      const key = `ward:${ev.dst}`;
      if (!merge(key, ev.absorbed, 'Ward ')) spawn(ev.dst, `Ward ${amount(ev.absorbed)}`, 'word', onMe ? -1 : 1, '', key, ev.absorbed);
      return;
    }
    if (ev.immune || ev.amt <= 0) {
      const key = `null:${ev.dst}`;
      if (!merge(key, 0, '')) spawn(ev.dst, nullWord(state.entities.get(ev.dst)), 'word', onMe ? -1 : 1, '', key);
      else for (const f of pool) if (f.live && f.key === key) f.text.data = nullWord(state.entities.get(ev.dst));
      return;
    }
    if (onMe) {
      const key = ev.kind === 'dot' ? `hurt:${ev.abil}` : '';
      if (key && merge(key, ev.amt, MINUS)) return;
      spawn(ev.dst, `${MINUS}${amount(ev.amt)}${ev.how === 'block' ? ' blocked' : ''}`, ev.crit ? 'hurtcrit' : 'hurt', -1, '', key, ev.amt);
      return;
    }
    if (ev.kind === 'dot') {
      const key = `dot:${ev.dst}:${ev.abil}`;
      if (!merge(key, ev.amt, '')) spawn(ev.dst, amount(ev.amt), 'dot', -1, ev.school, key, ev.amt);
      return;
    }
    if (hound) { spawn(ev.dst, `${amount(ev.amt)}${ev.crit ? '!' : ''}`, 'auto', -1, ev.school); return; }
    if (ev.crit) spawn(ev.dst, `${amount(ev.amt)}!`, 'crit', 1, ev.school);
    else spawn(ev.dst, amount(ev.amt), ev.kind === 'auto' ? 'auto' : 'direct', ev.kind === 'auto' ? -1 : 1, ev.school);
  });

  ui.on('heal', (ev) => {
    const me = state.me?.id;
    if (ev.src !== me && ev.dst !== me) return;
    // Pure overheal on a full bar is noise.
    if (ev.amt <= 0) return;
    if (ev.kind === 'hot') {
      const key = `hot:${ev.dst}:${ev.abil}`;
      if (!merge(key, ev.amt, '+')) spawn(ev.dst, `+${amount(ev.amt)}`, 'hot', 1, '', key, ev.amt);
    } else spawn(ev.dst, `+${amount(ev.amt)}${ev.crit ? '!' : ''}`, ev.crit ? 'healcrit' : 'heal', 1, '');
  });

  ui.on('castStop', (ev) => {
    if (ev.reason !== 'interrupted' && ev.reason !== 'stunned') return;
    if (ev.src === state.me?.id) return;
    const e = state.entities.get(ev.src);
    if (e?.hostile) spawn(ev.src, 'Interrupted!', ev.by === state.me?.id ? 'wordbig' : 'word', 1, '');
  });
  // Something marked on my gear has done what it is there for: its name, once in a while. What pays every second does not say so every second.
  const said = new Map<string, number>();
  ui.on('proc', (ev) => {
    const m = MARK_TALENTS[ev.talent], me = state.me?.id, now = performance.now();
    if (!m || me === undefined || now - (said.get(m.mark) ?? -Infinity) < 20_000) return;
    said.set(m.mark, now); spawn(me, m.name, 'wordbig', 1, '');
  });
  ui.on('evade', (ev) => {
    if (state.targetId === ev.id) spawn(ev.id, 'Evade', 'word', 1, '');
    // Whoever has just been fighting it is told why; whoever only looks on is not.
    if (ev.why && fought === ev.id) { fought = -1; ui.g.bus.emit({ e: 'local:notice', text: QUITS[ev.why], kind: 'error' }); }
  });

  return {
    update(_dt, now) {
      for (const f of pool) {
        if (!f.live) continue;
        const life = FCT_LIFE[f.style];
        const t = (now - f.born) / life;
        if (t >= 1) { f.live = false; f.el.hidden = true; continue; }
        anchor(f, state.entities.get(f.owner));
        const visible = ui.g.project(f.x, f.y, f.z, at);
        fctPose(Math.max(0, t), life, f.side, f.lane, f.span, f.span === 2, ui.calm, pose);
        const x = Math.round(at.x / ui.scale + pose.x), y = Math.round(at.y / ui.scale + pose.y), s = Math.round(pose.scale * 50) / 50;
        if (x !== f.lx || y !== f.ly || s !== f.ls) { f.lx = x; f.ly = y; f.ls = s; f.el.style.transform = `translate3d(${x}px,${y}px,0) scale(${s})`; }
        const a = visible ? Math.round(pose.alpha * 20) / 20 : 0;
        if (a !== f.la) { f.la = a; f.el.style.opacity = String(a); }
      }
      if (books.size > 64) for (const id of books.keys()) if (!state.entities.has(id)) books.delete(id);
    },
  };
}
