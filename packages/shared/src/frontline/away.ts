import { linksOf } from './paths.ts';
import { isOurs, type War } from './state.ts';
import { nodeOf } from './theatre.ts';
import type { FrontPlan, NodeId } from './types.ts';

/** What somebody reads who comes back after a while: what has become of the places meanwhile, and where the front runs now. */
export const AWAY = { /** Shorter than this and he has only been to the door. */ after: 60 * 60_000, lines: 7, /** The book is opened no further back. */ days: 14, /** Lines of it that are kept at hand. */ keep: 400 } as const;
/** A line of the war's book. `at`: ms since 1970. */
export interface BookLine { at: number; node: NodeId | null; kind: string; text: string }
export interface AwayLine { text: string; node: NodeId | null; /** How long ago, in ms. */ ago: number; bad?: true }
export type AwayServerMsg = { t: 'away'; /** How long he has been away. */ ms: number; lines: AwayLine[]; /** Where the front runs. */ front: string };

/** What is worth a line of its own, and how much; everything else has passed by. What becomes of a place itself is told by `fate`. */
const WORTH: Readonly<Record<string, number>> = { won: 10, land: 7, 'hall.broken': 6, answer: 5, 'trouble.does': 5, 'trouble.grown': 3, 'master.lieutenant': 4, 'master.rumour': 2, 'great.fell': 4, grown: 2 };
const BAD: ReadonlySet<string> = new Set(['land', 'answer', 'trouble.does', 'trouble.grown', 'master.lieutenant']);
/** Kinds of the book: a place that has become ours, one that is lost, one that was ours and has held. */
const TAKEN = 'front', LOST = 'lost', KEPT = 'kept', FATE: ReadonlySet<string> = new Set([TAKEN, LOST, KEPT]);
/** What of the book is ever read again. */
export const READ_AGAIN: readonly string[] = [...Object.keys(WORTH), ...FATE, 'wagonLost'];
/** A place that has changed hands five times gets one line, not five. */
function fate(name: string, kinds: readonly string[]): { text: string; bad?: true } {
  const last = kinds.filter((k) => k !== KEPT).at(-1), before = kinds.slice(0, kinds.lastIndexOf(last ?? ''));
  if (last === LOST) return { text: before.includes(TAKEN) ? `${name} was taken, and is lost again.` : `${name} is lost.`, bad: true };
  // Taken, and they have come for it since: whoever reads only that it is ours takes the last night for the day it was won.
  const n = kinds.length - 1 - kinds.lastIndexOf(TAKEN), often = n < 2 ? '' : n === 2 ? ' twice' : ` ${n} times`;
  if (last === TAKEN) return { text: before.includes(LOST) ? (n ? `${name} was lost, is ours again, and has held${often} since.` : `${name} was lost, and is ours again.`) : n ? `${name} is ours, and has held against them${often}.` : `${name} is ours.` };
  return { text: n > 1 ? `They came for ${name} ${n === 2 ? 'twice' : `${n} times`}. It has held.` : `They came for ${name}. It has held.` };
}
const inARow = (l: readonly string[]): string => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`);
/** Places of ours with one of theirs next door. */
export function frontRuns(plan: FrontPlan, w: War): string {
  const at = plan.nodes.filter((n) => isOurs(w.nodes[n.id]) && linksOf(plan, n.id).some((l) => !isOurs(w.nodes[l.to]))).map((n) => n.name);
  if (!at.length) return 'There is nobody left to fight next to anything of ours.';
  return at.length > 4 ? `The front runs at ${at.length} places, from ${at[0]} to ${at.at(-1)}.` : `The front runs at ${inARow(at)}.`;
}
/** Oldest first, and last whoever has marched up and waits for somebody to be there (WAR.attack.welcome). Empty: nothing has happened that he would have to know. */
export function whileAway(plan: FrontPlan, book: readonly BookLine[], ms: number, now: number, w?: War): AwayLine[] {
  const since = book.filter((l) => l.at > now - ms && l.at > now - AWAY.days * 86_400_000), out: (AwayLine & { worth: number })[] = [], seen = new Set<string>();
  for (const l of [...since].reverse()) {
    const ago = Math.max(0, now - l.at);
    if (FATE.has(l.kind) && l.node) {
      if (seen.has(l.node)) continue;
      seen.add(l.node);
      const kinds = since.filter((o) => o.node === l.node && FATE.has(o.kind)).map((o) => o.kind), f = fate(nodeOf(plan, l.node).name, kinds);
      out.push({ ...f, node: l.node, ago, worth: f.bad ? 9 : kinds.includes(TAKEN) ? 8 : 6 });
    } else if (WORTH[l.kind] !== undefined) {
      // Of a trouble that has grown, and of the same sentence twice, the last word is enough.
      const key = `${l.kind.split('.')[0]}:${l.node}:${l.kind.startsWith('trouble') ? '' : l.text}`; if (seen.has(key)) continue;
      seen.add(key); out.push({ text: l.text, node: l.node, ago, worth: WORTH[l.kind]!, ...(BAD.has(l.kind) ? { bad: true as const } : {}) });
    }
  }
  const lost = since.filter((l) => l.kind === 'wagonLost');
  if (lost.length) out.push({ text: lost.length === 1 ? 'A wagon was lost on the road.' : `${lost.length} wagons were lost on the road.`, node: null, ago: now - lost.at(-1)!.at, worth: 1, bad: true });
  for (const c of w?.convoys ?? []) if (c.hostile && c.halted) { const to = c.via.at(-1)!; out.push({ text: `${Math.ceil(c.count)} of them have lit their fires within sight of ${nodeOf(plan, to).name}, and wait.`, node: to, ago: 0, worth: 8, bad: true }); }
  return out.sort((a, b) => b.worth - a.worth || a.ago - b.ago).slice(0, AWAY.lines).sort((a, b) => b.ago - a.ago).map(({ worth: _, ...l }) => l);
}
