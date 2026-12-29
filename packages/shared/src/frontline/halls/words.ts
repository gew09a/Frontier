import type { Loud } from '../news.ts';
import { isNode, nodeOf } from '../theatre.ts';
import type { FrontPlan, NodeId } from '../types.ts';
import { hallById } from './list.ts';
import { HALL } from './tuning.ts';
import type { Gift, HallDef, HallNews } from './types.ts';
import type { WireHall } from './wire.ts';

/** What one reads of a hall: at its door, on the map, on a board and in the news. By what it does for them, so that a further hall needs no words here. */
interface Said { /** Of a place that has it. */ has: string;  /** While it stands. */ does: (whom: string) => string; /** Nobody at work in it. */ cold: string; /** What it means for those out there. */ lacks: (whom: string) => string; warm: string; broken: (whom: string) => string }
const SAID: Readonly<Record<Gift, Said>> = {
  feeds: { has: 'fed from', does: (w) => `It feeds ${w}: more men in every camp`, cold: 'Nobody is weighing anything', lacks: (w) => `They go hungry at ${w}`, warm: 'They are weighing sacks again', broken: (w) => `Nobody at ${w} will ever eat out of it again` },
  arms: { has: 'armed from', does: (w) => `It arms ${w}: better men in every camp`, cold: 'The fire is out', lacks: (w) => `Nobody mends an axe for ${w}`, warm: 'There is smoke again', broken: (w) => `No more iron for ${w}` },
  mends: { has: 'mended in', does: (w) => `It mends the men of ${w}: some get up again`, cold: 'The light is out', lacks: (w) => `Whoever falls at ${w} stays down`, warm: 'There is a light again', broken: (w) => `Whoever falls at ${w} stays down for good` },
};
const list = (l: readonly string[]): string => (l.length < 2 ? l[0] ?? 'nobody' : `${l.slice(0, -1).join(', ')} and ${l.at(-1)!}`);
/** A name in the middle of a sentence. */
const the = (name: string): string => name.replace(/^The /, 'the ');
export const servedBy = (plan: FrontPlan, h: HallDef): string => list(h.serves.filter((id) => isNode(plan, id)).map((id) => the(nodeOf(plan, id).name)));
/** Hours and minutes, or minutes. */
export function forHow(ms: number): string { const m = Math.max(1, Math.ceil(ms / 60_000)); return m < 60 ? `${m} ${m === 1 ? 'minute' : 'minutes'}` : m % 60 === 0 ? `${m / 60} ${m === 60 ? 'hour' : 'hours'}` : `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')} hours`; }

export const lifeNow = (w: Pick<WireHall, 'broken'>): 0 | 1 => (w.broken ? 1 : 0);
/** `left`: what is left of the cold, reckoned by whoever shows it. `bar`: how near it is to being broken. */
export function hallBoard(plan: FrontPlan, w: WireHall, left = w.cold ?? 0): { name: string; line: string; bar: number | null } {
  const h = hallById(w.id)!, s = SAID[h.gift];
  if (w.broken) return { name: h.name, line: 'It was theirs. Now somebody else is in there', bar: null };
  const count = w.done ? `Cleared ${w.done} of ${w.of} times: then it is broken for good` : `Clear it ${w.of === 2 ? 'twice' : `${w.of} times`}, and it is broken for good`;
  return { name: h.name, line: left > 0 ? `${s.cold}, for ${forHow(left)}. ${count}` : `${s.does(servedBy(plan, h))}. ${count}`, bar: w.done / w.of };
}
/** What a place of theirs has of the halls just now, for whoever wonders why there are so many of them. Null: nothing. */
export function helpFor(all: readonly WireHall[], node: NodeId): string | null {
  const by = all.flatMap((w) => { const h = hallById(w.id); return h && !w.broken && !w.cold && h.serves.includes(node) ? [`${SAID[h.gift].has} ${the(h.name)}`] : []; });
  return by.length ? `They are ${list(by)}` : null;
}
/** Null: nobody needs to be told. */
export function sayHall(plan: FrontPlan, n: HallNews): { text: string; loud: Loud; bad?: true } | null {
  const h = hallById(n.hall); if (!h) return null;
  const s = SAID[h.gift], whom = servedBy(plan, h);
  switch (n.t) {
    // The last one says it all by itself.
    case 'cleared': return n.done >= n.of ? null : { text: `${h.name} has been cleared. ${s.lacks(whom)}, for ${forHow(HALL.cold)}. ${n.counted ? `${n.done} of ${n.of}` : `Still ${n.done} of ${n.of}: it takes others, or another day`}.`, loud: 'land' };
    case 'broken': return { text: `${h.name} is broken for good. ${s.broken(whom)}.`, loud: 'all' };
    case 'warm': return { text: `${s.warm} at ${the(h.name)}.`, loud: 'land', bad: true };
    case 'quiet': return null;
  }
}

