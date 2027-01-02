import { AT_HOME, isLastWord, type ClassId, type TaleDef, type WireTale } from '@frontier/shared';
import { countText, goalLines, isErrand, isOnTheWay, labelFor, taleTask } from './tales.ts';

/** What stands under the name of a quest in the corner of the screen: every goal of it on a line of its own. Worked out without a page. */
export interface TrackLine {
  readonly text: string; readonly count: string;
  /** `later`: its turn comes when the others are done. `back`: all is done, and somebody wants to hear of it. */ readonly state: 'open' | 'done' | 'later' | 'back';
  /** The arrow goes to this one. */ readonly at: boolean; /** So far along, for whoever wants to know whether something has happened. */ readonly have: number;
}
/**
 * All there is to do for it. Ticked what is done; what comes later stands there too, so that one sees what the quest is about from the first moment
 * (in the first world not: there nobody has spoken of it yet). Once everything is done only one line is left: whom to go back to.
 */
export function taleLines(t: WireTale, d: TaleDef, c: ClassId, at?: number): TrackLine[] {
  const ready = t.status === 'ready', one = (text: string, state: TrackLine['state']): TrackLine => ({ text, count: '', state, at: true, have: 0 });
  if (isErrand(d)) return [one(labelFor(d, d.goals[0]!.label, c), 'open')];
  if (ready && !isOnTheWay(d)) return [one(taleTask(t, d, c), 'back')];
  const all = goalLines(d, t.parts), work = all.filter((l, i) => !isLastWord(d.goals[i]!) && !l.closed), last = ready || work.every((l) => l.done), out: TrackLine[] = [], begun = new Set(all.flatMap((l) => (l.or && l.have > 0 ? [l.or] : []))), named = new Set<string>();
  for (const [i, l] of all.entries()) {
    const word = isLastWord(d.goals[i]!), done = ready ? !word : l.done && !word, later = !done && (word ? !last : l.later);
    if ((l.closed && !done) || (l.or && begun.has(l.or) && l.have === 0) || (later && AT_HOME)) continue;
    // One of several is enough: that is said before the first of them, and "or" before the others.
    const more = l.or && !begun.has(l.or) ? (named.has(l.or) ? 'or ' : all.some((o) => o !== l && o.or === l.or) ? 'Choose one: ' : '') : ''; if (l.or) named.add(l.or);
    out.push({ text: more ? `${more}${l.label[0]!.toLowerCase()}${l.label.slice(1)}` : l.label, count: countText(l), state: done ? 'done' : later ? 'later' : 'open', at: !done && !later && (at === undefined ? !out.some((o) => o.at) : at === i || (ready && word)), have: l.have });
  }
  return out.length ? out : [one(taleTask(t, d, c), 'open')];
}

/** How many lines of a quest are shown, and how many more there are to be done. */
export interface Shown { readonly lines: readonly TrackLine[]; readonly more: number }
/** So many of them, and no fewer than what matters: first goes what is done, then what comes later, then whatever stands last; the one the arrow goes to stays longest. */
export function shorten(lines: readonly TrackLine[], n: number): Shown {
  if (lines.length <= n) return { lines, more: 0 };
  const worth = (l: TrackLine, i: number): number => (l.at ? 0 : l.state === 'done' ? 300 : l.state === 'later' ? 200 : 100) + i, keep = new Set(lines.map((l, i) => ({ l, v: worth(l, i) })).sort((a, b) => a.v - b.v).slice(0, n).map((o) => o.l));
  return { lines: lines.filter((l) => keep.has(l)), more: lines.filter((l) => !keep.has(l) && l.state !== 'done').length };
}
/**
 * How many lines each quest gets, so that all of them fit into `room` px: the longest gives one up first, the lowest of those that are as long, and the followed one
 * (`whole`) never. `px`: the height of a quest with so many lines. What is left over when even the names do not fit is not shown: the answer has fewer entries then.
 */
export function shareOut(rows: readonly { readonly lines: number; readonly whole: boolean }[], room: number, px: (lines: number, whole: boolean) => number): number[] {
  const out = rows.map((r) => r.lines), sum = (): number => out.reduce((n, l, i) => n + px(l, rows[i]!.whole), 0);
  while (sum() > room) {
    let at = -1; for (const [i, r] of rows.entries()) if (i < out.length && !r.whole && out[i]! > 0 && (at < 0 || out[i]! >= out[at]!)) at = i;
    if (at >= 0) { out[at]!--; continue; }
    // Only names are left. The last of them goes, but never the followed one.
    const last = out.length - 1; if (last < 1 || rows[last]!.whole) break; out.pop();
  }
  return out;
}
