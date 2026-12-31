import { div, h, keepFocusOut } from '../dom.ts';
import { toX, toY, type Eye, type Hole, type Step } from './camera.ts';
import { over as overlap, setNames, type Rect, type Side, type Spot, type Tag } from './labels.ts';

/** A line between two spots of the map; `up`: to whoever stands above it. */
export interface Tie { readonly from: { readonly x: number; readonly z: number }; readonly to: { readonly x: number; readonly z: number }; readonly up?: boolean }
/** One sign on the map, and the name beside it. */
export interface Sign {
  /** Its own within its group. */ readonly key: string; readonly x: number; readonly z: number;
  /** Class names, for colour. */ readonly look: string; /** A drawn sign (glyphs.ts), or one of the painted ones by its class. */ readonly svg?: string; readonly icon?: string; readonly size: number;
  /** From which step on it is there, and up to which. */ readonly from: Step; readonly to?: Step;
  readonly name?: string; /** Under the name, while something is going on. */ readonly sub?: string; /** From which step on it has its name. */ readonly named?: Step; readonly rank?: number; readonly must?: boolean; /** Where its name would rather stand. */ readonly side?: Side;
  /** Px beside the spot: it hangs on something else. */ readonly dx?: number; readonly dy?: number;
  /** Gives way to another of its group that would lie under it. */ readonly shy?: boolean;
  /** What is drawn on the map while somebody points at it. */ readonly ties?: () => readonly Tie[]; readonly tip?: (card: HTMLElement) => void; readonly go?: () => void;
}
interface Held { s: Sign; said: string; el: HTMLElement; name: HTMLElement | null; spot: Spot | null; w: number; h: number; on: boolean; hid: boolean }
export interface Board { /** All of one kind: what is new comes, what is not named any more goes. */ set(group: string, signs: readonly Sign[]): void; place(e: Eye, o: Hole, step: Step, /** On its way to another closeness: names are set again only now and then, and for good when it is there. */ moving: boolean): void; /** Whether something of this size, with its middle there, lies on no sign and no name. */ free(e: Eye, o: Hole, x: number, y: number, w: number, h: number): boolean; readonly over: Sign | null; /** Another number whenever names have been set anew. */ readonly version: number }
const FONTS = { town: '700 14.5px Inter, sans-serif', place: '600 13px Inter, sans-serif', other: '500 12px Inter, sans-serif' } as const;
const SHY_PX = 17;
/** So many metres lie between two points of `lines`. */
export const LINE_M = 45;

export function createBoard(layer: HTMLElement, /** Points along roads and the front, metres: names keep off them. */ lines: () => readonly (readonly [number, number])[], hover: (s: Sign | null, el: HTMLElement | null) => void): Board {
  const groups = new Map<string, Map<string, Held>>(), pen = document.createElement('canvas').getContext('2d'), widths = new Map<string, number>();
  let version = 0, moved: Rect[] = [], boxes: Rect[] = [], boxesAt = { x: 0, y: 0 }, stale = true, solved = NaN, was: Step | -1 = -1, over: Sign | null = null;
  const wide = (text: string, font: string): number => { const key = font + text; let w = widths.get(key); if (w === undefined) { if (pen) pen.font = font; widths.set(key, w = pen ? pen.measureText(text).width + 2 : text.length * 7); } return w; };
  const make = (s: Sign): Held => {
    const el = h('button', `sig ${s.look}`, layer, { type: 'button', tabindex: '-1', 'aria-label': s.name ?? s.key }); keepFocusOut(el);
    const art = div(`sig__art ${s.icon ?? ''}`, el); art.style.cssText = `width:${s.size}px;height:${s.size}px;margin:${-s.size / 2}px`; if (s.svg) art.innerHTML = s.svg;
    const held: Held = { s, said: '', el, name: null, spot: null, w: 0, h: 0, on: false, hid: true }; el.hidden = true;
    if (s.name) { const name = div('sig__name', el), font = s.look.includes('is-town') ? FONTS.town : s.look.includes('is-place') ? FONTS.place : FONTS.other; div('', name, s.name); if (s.sub) div('sig__sub', name, s.sub); held.name = name; held.w = Math.max(wide(s.name, font), s.sub ? wide(s.sub, FONTS.other) : 0); held.h = (s.look.includes('is-town') ? 17 : 15) + (s.sub ? 14 : 0); }
    el.addEventListener('pointerenter', () => { over = held.s; hover(held.s, el); }); el.addEventListener('pointerleave', () => { if (over === held.s) { over = null; hover(null, null); } });
    el.addEventListener('click', () => held.s.go?.());
    return held;
  };
  /** Which are there at this step, and where their names go. Moving the map changes nothing of that; coming closer does. */
  const solve = (e: Eye, o: Hole, step: Step): void => {
    const all = [...groups.values()].flatMap((g) => [...g.values()]), there: Held[] = [];
    for (const q of all) { const { s } = q; q.on = step >= s.from && (s.to === undefined || step <= s.to); if (!q.on) continue; if (s.shy && there.some((p) => p.s.shy && Math.hypot(toX(e, o, p.s.x) - toX(e, o, s.x), toY(e, o, p.s.z) - toY(e, o, s.z)) < SHY_PX)) { q.on = false; continue; } there.push(q); }
    const still = there.filter((q) => q.s.dx === undefined && !q.s.shy && !q.s.look.includes('is-moving'));
    const tags = still.map((q): Tag => ({ x: toX(e, o, q.s.x), y: toY(e, o, q.s.z), r: q.s.size / 2, w: q.name && step >= (q.s.named ?? q.s.from) ? q.w : 0, h: q.h, rank: q.s.rank ?? 0, ...(q.s.must ? { must: true } : {}), ...(q.s.side ? { side: q.s.side } : {}) })), going = there.filter((q) => q.s.look.includes('is-moving')).map((q): Rect => { const x = toX(e, o, q.s.x), y = toY(e, o, q.s.z), r = q.s.size / 2 + 2; return { x0: x - r, y0: y - r, x1: x + r, y1: y + r }; }), spots = setNames(tags, going, lines().map(([x, z]) => [toX(e, o, x), toY(e, o, z)] as const), LINE_M * e.k); moved = going;
    for (const q of all) q.spot = null; still.forEach((q, i) => { q.spot = spots[i]!; }); boxes = tags.flatMap((t, i): Rect[] => { const p = spots[i], mark = { x0: t.x - t.r, y0: t.y - t.r, x1: t.x + t.r, y1: t.y + t.r }; return p ? [mark, { x0: t.x + p.dx, y0: t.y + p.dy, x1: t.x + p.dx + t.w, y1: t.y + p.dy + t.h }] : [mark]; }); boxesAt = { x: toX(e, o, 0), y: toY(e, o, 0) }; version++;
    for (const q of all) if (q.name) { q.name.hidden = q.spot === null; if (q.spot) { q.name.style.transform = `translate(${q.spot.dx.toFixed(1)}px,${q.spot.dy.toFixed(1)}px)`; q.name.style.textAlign = q.spot.side === 'left' ? 'right' : q.spot.side === 'right' ? 'left' : 'center'; q.name.style.width = `${Math.ceil(q.w)}px`; } }
  };
  return {
    get over() { return over; }, get version() { return version; },
    free(e, o, x, y, w, hh) { const dx = boxesAt.x - toX(e, o, 0), dy = boxesAt.y - toY(e, o, 0), me: Rect = { x0: x + dx - w / 2, y0: y + dy - hh / 2, x1: x + dx + w / 2, y1: y + dy + hh / 2 }; return boxes.every((b) => overlap(me, b) === 0); },
    set(group, signs) {
      let g = groups.get(group); if (!g) groups.set(group, g = new Map());
      const now = new Set(signs.map((s) => s.key)); for (const [key, q] of g) if (!now.has(key)) { q.el.remove(); g.delete(key); stale = true; if (over === q.s) { over = null; hover(null, null); } }
      for (const s of signs) {
        const said = `${s.look}|${s.size}|${s.from}|${s.to ?? ''}|${s.name ?? ''}|${s.sub ?? ''}|${s.icon ?? ''}|${s.svg ?? ''}`, had = g.get(s.key);
        if (had && had.said === said) { if (over === had.s) over = s; if (!s.look.includes('is-moving') && (had.s.x !== s.x || had.s.z !== s.z)) stale = true; had.s = s; continue; }
        const q = make(s); q.said = said; if (had) { if (over === had.s) { over = null; hover(null, null); } had.el.remove(); } g.set(s.key, q); stale = true;
      }
    },
    place(e, o, step, moving) {
      // Whoever is on the road may walk into a name: then the names are set again.
      let n = 0; for (const g of groups.values()) for (const q of g.values()) if (q.on && q.s.look.includes('is-moving')) { const m = moved[n++], x = toX(e, o, q.s.x), y = toY(e, o, q.s.z), dx = toX(e, o, 0) - boxesAt.x, dy = toY(e, o, 0) - boxesAt.y; if (!m || Math.abs((m.x0 + m.x1) / 2 + dx - x) > 14 || Math.abs((m.y0 + m.y1) / 2 + dy - y) > 14) { if (solved === e.k) stale = true; break; } }
      if (stale || step !== was || Math.abs(e.k / solved - 1) > (moving ? 0.05 : 0.0005)) { solve(e, o, step); stale = false; was = step; solved = e.k; }
      for (const g of groups.values()) for (const q of g.values()) {
        const x = toX(e, o, q.s.x) + (q.s.dx ?? 0), y = toY(e, o, q.s.z) + (q.s.dy ?? 0), hid = !q.on || x < -90 || y < -40 || x > o.w - o.pad + 10 || y > o.h + 40;
        if (hid !== q.hid) { q.hid = hid; q.el.hidden = hid; } if (!hid) q.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
      }
    },
  };
}
